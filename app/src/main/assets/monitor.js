const probeRequests = new Map();
window.onProbe = (id, code, ms, expires, error, body) => {
  probeRequests.get(id)?.({ code, ms, expires, error, body });
  probeRequests.delete(id);
};
function probeAddress(text, provider = "") {
  const s = text.trim();
  if (!s) return "";
  if (/[\\?#\s]/.test(s) || /^(?!https:)\w+:\/\//i.test(s))
    throw Error("请填写不含参数或凭据的 HTTPS 地址");
  const url = new URL(endpoint(/^https:\/\//i.test(s) ? s : "https://" + s));
  if (provider === "better" && !url.pathname.endsWith("/index.json"))
    url.pathname = url.pathname.replace(/\/+$/, "") + "/index.json";
  if (
    provider === "statuspage" &&
    !url.pathname.endsWith("/api/v2/status.json")
  )
    url.pathname = url.pathname.replace(/\/+$/, "") + "/api/v2/status.json";
  if (url.port === "0" || url.href.length > 500)
    throw Error("请检查地址长度和端口");
  return url.href;
}
function callProbe(url, cloud) {
  return new Promise((resolve) => {
    if (!window.Fangyu?.probeService) return resolve({ error: "android" });
    const id = ++request;
    const timeout = setTimeout(
      () => window.onProbe(id, 0, 0, 0, "timeout", ""),
      20000,
    );
    probeRequests.set(id, (result) => {
      clearTimeout(timeout);
      resolve(result);
    });
    try {
      window.Fangyu.probeService(id, url, cloud);
    } catch {
      window.onProbe(id, 0, 0, 0, "network", "");
    }
  });
}
const probeLabels = {
  running: "实例运行中",
  passed: "实例检查通过",
  stopped: "实例已停机",
  impaired: "实例检查异常",
  unknown: "实例状态未知",
  up: "运行正常",
  web: "网站可访问",
  down: "服务异常",
  degraded: "部分异常",
  maintenance: "维护中",
  dns: "域名解析失败",
  timeout: "连接超时",
  tls: "证书或 TLS 异常",
  address: "地址无效",
  network: "连接失败",
  login: "需要授权",
  denied: "拒绝访问",
  redirect: "地址已跳转",
  missing: "路径不存在",
  rate: "请求过多",
  http: "HTTP 异常",
  format: "未识别状态",
  limit: "响应过大",
  resource: "未找到监测项",
  android: "请使用新版安卓端",
  stale: "数据已过期",
};
const probeOK = (s) => ["up", "web", "running", "passed"].includes(s);
function decodeProbe(r, mode, resource = "") {
  const { code, body = "", error } = r;
  const automatic = mode === "auto",
    website = mode === "website";
  if (error && !(error === "limit" && (automatic || website)))
    return { state: error };
  if (code < 200 || code >= 300)
    return {
      state:
        { 401: "login", 403: "denied", 404: "missing", 429: "rate" }[code] ||
        (code >= 300 && code < 400 ? "redirect" : "http"),
    };
  if (website) return { state: "web" };
  let obj;
  try {
    obj = JSON.parse(body);
  } catch {}
  const normalize = (s) =>
    typeof s === "string" ? s.trim().toLowerCase() : "";
  if (mode === "instance") {
    const { schema, provider, state, checkedAt } = obj || {};
    if (
      schema !== "fangyu.instance.v1" ||
      !["aliyun", "tencent", "aws"].includes(provider) ||
      !Number.isSafeInteger(checkedAt) ||
      !["running", "stopped", "passed", "impaired", "unknown"].includes(state)
    )
      return { state: "format" };
    const age = Date.now() - checkedAt;
    return {
      state: age > 900000 || age < -60000 ? "stale" : state,
      checkedAt,
      provider,
    };
  }
  if (mode === "better") {
    let s = obj?.data?.attributes?.aggregate_state;
    if (resource) {
      const list = Array.isArray(obj?.included) ? obj.included : [];
      const matches = list.filter(
        (v) =>
          v?.type === "status_page_resource" &&
          v.attributes?.public_name === resource,
      );
      if (matches.length !== 1) return { state: "resource" };
      s = matches[0].attributes.status;
    }
    return {
      state:
        {
          operational: "up",
          degraded: "degraded",
          downtime: "down",
          maintenance: "maintenance",
        }[normalize(s)] || "format",
    };
  }
  if (mode === "statuspage") {
    const s = normalize(obj?.status?.indicator);
    return {
      state:
        {
          none: "up",
          minor: "degraded",
          major: "down",
          critical: "down",
          maintenance: "maintenance",
        }[s] || "format",
    };
  }
  const token = normalize(
    typeof obj === "object" ? obj?.status : (obj ?? body),
  );
  const version =
    typeof obj?.version === "string" ? obj.version.slice(0, 32) : "";
  if (
    obj?.ok === false ||
    /^(down|failed|unhealthy|fail|error|out_of_service|offline|stopped)$/.test(
      token,
    )
  )
    return { state: "down", version };
  if (token === "degraded" || token === "maintenance")
    return { state: token, version };
  if (
    obj?.ok === true ||
    /^(ok|up|healthy|operational|pass|online)$/.test(token)
  )
    return { state: "up", version };
  return {
    state:
      automatic &&
      !(obj && typeof obj === "object" && ("status" in obj || "ok" in obj))
        ? "web"
        : "format",
  };
}
async function observeService(url, mode, resource) {
  if (!url) return null;
  const remote = ["better", "statuspage", "instance"].includes(mode);
  return parseReading(url,mode,resource,await callProbe(url,remote));
}
function parseReading(url,mode,resource,r) {
  // A login page with HTTP 200 must never count as a passing health check.
  const strict =
    mode === "auto" && /\/(health(z|check)?|readyz|livez)\/?$/i.test(url);
  const result = decodeProbe(r, strict ? "health" : mode, resource);
  if (
    typeof result.state !== "string" ||
    !Object.prototype.hasOwnProperty.call(probeLabels, result.state)
  )
    result.state = "format";
  return {
    ...result,
    code: r.code || 0,
    ms: r.code > 0 ? r.ms : null,
    expires: r.expires || 0,
    ok: probeOK(result.state),
  };
}
function monitorReading(c) {
  const latest = c.latest || {};
  const r = latest.cloud;
  if (r?.checkedAt && Date.now() - r.checkedAt < 900000)
    nextSnapshotExpiry = Math.min(nextSnapshotExpiry, r.checkedAt + 900000);
  if (r?.checkedAt && Date.now() - r.checkedAt >= 900000)
    return { ...latest, cloud: { ...r, state: "stale", ok: false } };
  return latest;
}
function monitorStatus(c) {
  if (!c.latest)
    return c.failed
      ? "上次读取失败"
      : c.data
        ? c.data.ok
          ? "上次正常"
          : "上次异常"
        : "等待检测";
  const { local, cloud } = monitorReading(c);
  if (local && cloud)
    return (
      "本机" +
      (local.ok
        ? "可达"
        : local.state === "down"
          ? "异常"
          : " · " + probeLabels[local.state]) +
      " · 云端" +
      (cloud.state === "up" ? "正常" : probeLabels[cloud.state])
    );
  return (local ? "" : "云端 · ") + probeLabels[(local || cloud).state];
}
const activeMonitors = () =>
  cards.filter(
    (c) => c.k === "health" && visibleCard(c) && (c.url || c.statusUrl),
  );
function saveReading(c,local,cloud,at) {
  const prior = c.latest,
    primary = local || cloud;
  c.latest = { local, cloud, at };
  c.history = [
    ...(c.history || []),
    { at, l: local?.state, r: cloud?.state, ms: primary.ms },
  ].slice(-48);
  c.failed = !primary.ok;
  if (primary.ok) {
    c.at = at;
    c.data = { ok: true, version: primary.version || "", ms: primary.ms };
  }
  return prior;
}
function monitorKey(c) {
  return JSON.stringify([c.id,c.checkMode,c.url,c.statusUrl,c.provider,c.resource]);
}
let lastPlan;
function syncBackground() {
  if (!window.Fangyu?.planMonitors) return;
  const entries = new Map();
  for (const c of activeMonitors()) {
    if (c.autoProbe !== false)
      entries.set(monitorKey(c), { c, url:c.url, statusUrl:c.statusUrl });
  }
  for (const c of cards) {
    if (kind(c.k) !== "server" || !visibleCard(c)) continue;
    [c,...(c.hosts || [])].forEach((h,i) => {
      if (h.url && h.autoMetrics !== false)
        entries.set(JSON.stringify([c.id,i,h.url]), { c,h,url:h.url,metrics:true });
    });
  }
  let dirty = false;
  if (!document.hidden) {
    for (const row of JSON.parse(Fangyu.takeReadings())) {
      const record = entries.get(row.key);
      if (!record) continue;
      const {c,h} = record;
      if (h) {
        if (row.at <= (h.attemptedAt || h.at || 0)) continue;
        h.attemptedAt = row.at;
        try {
          if (row.local?.code !== 200 || row.local.error) throw Error();
          h.data = parseMetrics(JSON.parse(row.local.body));
          h.at = row.at;
          h.failed = false;
        } catch { h.failed = true; }
      } else {
        if (row.at <= (c.latest?.at || 0)) continue;
        const local = c.url && row.local ? parseReading(c.url,c.checkMode || "health",null,row.local) : null;
        const cloud = c.statusUrl && row.cloud ? parseReading(c.statusUrl,c.provider,c.resource,row.cloud) : null;
        if (!local && !cloud) continue;
        saveReading(c,local,cloud,row.at);
        if ($("#monitorLive")?.dataset.id === String(c.id)) $("#monitorLive").innerHTML = monitorReport(c);
      }
      dirty = true;
    }
  }
  const plan = JSON.stringify(Array.from(entries, ([key,{c,h,url,statusUrl,metrics}]) =>
    ({key,url,statusUrl,metrics,at:h ? h.attemptedAt || h.at : c.latest?.at})));
  if (plan !== lastPlan) {
    Fangyu.planMonitors(plan);
    lastPlan = plan;
  }
  if (dirty) {
    if ($("#monitorList")) $("#monitorList").innerHTML = monitorList();
    needsPaint = true;
    persist();
  }
}
document.addEventListener("visibilitychange",syncBackground);
async function checkMonitor(c, manual = false) {
  if (refreshing.has(c.id) || !activeMonitors().includes(c)) return;
  const key = monitorKey(c);
  refreshing.add(c.id);
  needsPaint = true;
  try {
    const [local, cloud] = await Promise.all([
      observeService(c.url, c.checkMode || "health"),
      observeService(c.statusUrl, c.provider, c.resource),
    ]);
    if (!activeMonitors().includes(c)) return;
    if (key !== monitorKey(c)) return;
    const prior = saveReading(c,local,cloud,Date.now());
    const changed =
      prior &&
      (prior.local?.state !== local?.state ||
        prior.cloud?.state !== cloud?.state);
    persist();
    if (!document.hidden && (manual || changed))
      toast(c.name + " · " + monitorStatus(c));
  } finally {
    refreshing.delete(c.id);
    needsPaint = true;
    if ($("#monitorLive")?.dataset.id === String(c.id))
      $("#monitorLive").innerHTML = monitorReport(c);
    if ($("#monitorList")) $("#monitorList").innerHTML = monitorList();
  }
}
let monitorBatch = false;
async function refreshMonitors() {
  if (monitorBatch) return toast("正在逐台检测");
  monitorBatch = true;
  try {
    for (const c of activeMonitors()) {
      if (document.hidden || off.has("health")) break;
      await checkMonitor(c);
    }
  } finally {
    monitorBatch = false;
  }
}
let nextSnapshotExpiry = Infinity;
function monitorTick() {
  if (!document.hidden) syncBackground();
  if (Date.now() >= nextSnapshotExpiry) {
    nextSnapshotExpiry = Infinity;
    needsPaint = true;
    const open = activeMonitors().find(
      (c) => String(c.id) === $("#monitorLive")?.dataset.id,
    );
    if (open) $("#monitorLive").innerHTML = monitorReport(open);
    if ($("#monitorList")) $("#monitorList").innerHTML = monitorList();
  }
  if (document.hidden || edit || lifting() || monitorBatch || refreshing.size) return;
  const expired = at => !at || Date.now() < at || Date.now() - at >= 60000;
  const due = activeMonitors().find(c => c.autoProbe !== false && expired(c.latest?.at));
  if (due) return checkMonitor(due);
  for (const c of cards) {
    if (kind(c.k) !== "server" || !visibleCard(c)) continue;
    const h = [c,...(c.hosts || [])].find(host =>
      host.url && host.autoMetrics !== false && expired(host.attemptedAt || host.at));
    if (h) return refresh(c,h,true);
  }
}
function saveMonitor(c) {
  const provider = $("#provider").value,
    checkMode = $("#checkMode").value;
  const url = probeAddress($("#url").value),
    statusUrl = probeAddress($("#statusUrl").value, provider);
  if (!url && !statusUrl) return toast("请填写网址或云端状态页");
  const resource =
    statusUrl && provider === "better" ? $("#resource").value.trim() : "";
  const name = $("#label").value.trim();
  if (
    c.url !== url ||
    (c.statusUrl || "") !== statusUrl ||
    (c.url && (c.checkMode || "health") !== checkMode) ||
    (statusUrl && c.provider !== provider) ||
    (c.resource || "") !== resource
  ) {
    for (const key of ["at", "data", "failed", "latest", "history"])
      delete c[key];
  }
  Object.assign(c, {
    url,
    statusUrl,
    provider,
    resource,
    checkMode,
    name:
      name && name !== "服务状态"
        ? name
        : new URL(url || statusUrl).hostname.slice(0, 28),
    autoProbe: $("#autoProbe").checked,
  });
  paint();
  return checkMonitor(c, true);
}
function monitorBars(c, source) {
  const log = c.history || [];
  if (log.length < 1) return "";
  return `<div class="probeBars" aria-label="最近 ${log.length} 次检测，从左到右由旧到新">${log.map((v) => `<i class="${probeOK(v[source]) ? "pass" : "issue"}"></i>`).join("")}${"<i></i>".repeat(Math.max(0, 24 - log.length))}</div>`;
}
function monitorCard(c) {
  const { local, cloud, at } = monitorReading(c),
    main = local || cloud;
  const headline = refreshing.has(c.id)
    ? "检测中…"
    : main
      ? probeLabels[main.state]
      : monitorStatus(c);
  const note =
    cloud && local
      ? "云端 · " + probeLabels[cloud.state]
      : main
        ? (local ? "本机" : "云端") + (main.code ? " · HTTP " + main.code : "")
        : c.url
          ? "点开重新检测"
          : "点此添加网址或状态页";
  return {
    cls: "wide compact health probeCard",
    body: `<div class="between"><h3 class="row">${I("health", 18)}<span>${esc(c.name)}</span></h3><small>${at ? stamp({ at }) : ""}</small></div>
  <div class="probeHead ${main && !main.ok ? "issue" : ""}">${esc(headline)}</div>
  ${main ? monitorBars(c, local ? "l" : "r") : ""}
  <div class="between"><span class="${cloud && !cloud.ok ? "issue" : ""}">${esc(note)}</span><small>${main?.ms != null ? main.ms + " ms" : ""}</small></div>`,
  };
}
function probeReport(c, r, remote) {
  const title = remote
    ? c.provider === "instance"
      ? "云端 · 实例"
      : c.resource || "云端 · 整页状态"
    : "本机网络";
  const days = Math.floor((r.expires - Date.now()) / 86400000);
  const tips = {
    running: "仅代表云主机处于运行状态，应用健康需单独检测。",
    passed: "EC2 实例与系统状态检查通过，未检测应用。",
    stale: "快照已超过 15 分钟或时间不准确，请更新快照。",
    dns: "检查域名拼写和当前网络的 DNS。",
    network: "本机未能连接，不能据此判定服务器停机。",
    timeout: remote
      ? "请检查状态页是否可从当前网络访问。"
      : c.statusUrl
        ? "本机未在规定时间内收到响应。"
        : "可添加独立云端状态页交叉核对。",
    tls: "请检查系统时间及服务端证书链，连接未放行。",
    login: "请使用无需登录的公开状态地址，不要填写密钥。",
    denied: "请检查访问权限或区域限制。",
    rate: "请降低检测频率，稍后重试。",
    missing: "请确认路径。健康接口与网站首页可能不同。",
    redirect: "请填写跳转后的最终 HTTPS 地址。",
    format: remote
      ? "请核对云端平台和状态页地址。"
      : "接口需返回 ok、UP 或受支持的 JSON。普通网页请选择网站模式。",
    resource: "按公开名称精确匹配一个监测项，留空可看整页。",
    web: "仅确认网址响应，未验证业务健康。",
    limit: "请使用更精简的状态接口。",
  };
  return `<section class="panel probeReport"><div class="between"><b>${esc(title)}</b><strong class="${r.ok ? "pass" : "issue"}">${probeLabels[r.state]}</strong></div>
  ${monitorBars(c, remote ? "r" : "l")}
  <small>${[r.code ? "HTTP " + r.code : "", r.ms != null ? (remote ? "状态页请求 " : "") + r.ms + " ms" : "", esc(r.version || "")].filter(Boolean).join("　·　")}</small>
  ${r.checkedAt ? `<small>${esc(r.provider)} · 采集于 ${stamp({ at: r.checkedAt })}</small>` : ""}
  ${r.expires ? `<small class="${days <= 14 ? "issue" : ""}">${remote ? "状态页" : ""}证书 · ${new Date(r.expires).toLocaleDateString("zh-CN")} 到期${days <= 14 ? " · 请留意" : ""}</small>` : ""}
  ${tips[r.state] ? `<p>${tips[r.state]}</p>` : ""}</section>`;
}
function monitorReport(c) {
  const { local, cloud, at } = monitorReading(c);
  if (!at) return c.failed ? "<p>上次未能读取，请保存并重新检测。</p>" : "";
  const rows = c.history || [];
  return `<div class="between probeTime"><small>${stamp({ at })} 检测 · ${c.autoProbe === false ? "手动" : "自动"}</small><small>${refreshing.has(c.id) ? "正在检测…" : "最近 " + rows.length + " 次"}</small></div>
  ${local ? probeReport(c, local, false) : ""}${cloud ? probeReport(c, cloud, true) : ""}
  ${cloud?.ok && local && !local.ok ? "<p>云端报告正常，本机检测未通过。请核对两处监测目标、网络和访问权限。</p>" : ""}
  <details><summary>查看检测记录</summary>${rows
    .slice()
    .reverse()
    .map(
      (v) =>
        `<div class="probeLog"><small>${stamp(v)}</small><span>${[v.l && probeLabels[v.l], v.r && "云端" + probeLabels[v.r]].filter(Boolean).join(" · ")}</span><small>${v.ms != null ? v.ms + " ms" : "—"}</small></div>`,
    )
    .join("")}</details>`;
}
function monitorList() {
  return cards
    .filter((c) => c.k === "health")
    .map((c) =>
      B(
        "detail:" + c.id,
        `<b>${esc(c.name)}</b><small>${refreshing.has(c.id) ? "检测中…" : esc(monitorStatus(c))}　${c.latest ? stamp(c.latest) : ""}</small>`,
        "btn full probeItem",
      ),
    )
    .join("");
}
function monitorOverview() {
  sheet(
    "全部服务",
    `<div class="grid2 gap">${B("monitorRefresh", "全部检测", "btn blue")}${B("monitorNew", "添加服务")}</div><div id="monitorList">${monitorList()}</div>`,
  );
}
function monitorSheet(c) {
  sheet(
    "服务状态",
    `<div class="monitor">${c.url || c.statusUrl ? `<div class="grid2 gap">${B("monitorOne:" + c.id, I("reset", 16) + " 立即检测")}${B("monitorAll", "全部服务")}</div>` : ""}<div id="monitorLive" data-id="${c.id}">${monitorReport(c)}</div>
  <label>名称<input id="label" maxlength="28" class="field" value="${esc(c.name === "服务状态" ? "" : c.name)}" placeholder="默认使用域名"></label>
  <label>网站或健康接口<input id="url" class="field" inputmode="url" maxlength="500" value="${esc(c.url || "")}" placeholder="example.com 或 example.com/health"></label>
  <select id="checkMode" class="field" aria-label="检测方式"><option value="auto">自动识别 · 网站或健康接口</option><option value="website">网站 · 仅检查 HTTP 2xx</option><option value="health">健康接口 · 检查返回状态</option></select>
  <details ${c.statusUrl ? "open" : ""}><summary>云端状态页 · 可单独使用</summary>
  <p>海外主机不便直连时，可只填手机能打开的公开状态页。仅查询已有监测结果。</p>
  <select class="field" id="provider" aria-label="云端平台"><option value="better">Better Stack</option><option value="statuspage">Atlassian Statuspage</option><option value="instance">云主机快照 · 阿里云 / 腾讯云 / AWS</option></select>
  <input class="field" aria-label="云端状态页地址" id="statusUrl" inputmode="url" maxlength="500" placeholder="status.example.com" value="${esc(c.statusUrl || "")}">
  <label id="resourceRow">监测项名称（可选）<input class="field" maxlength="120" id="resource" value="${esc(c.resource || "")}" placeholder="默认显示整个状态页"></label>
  <p id="instanceHint" hidden>填写由方屿采集脚本生成的 HTTPS 快照网址。云账号仅在采集端使用，快照有效期 15 分钟。</p>
  <p id="betterHint">无状态页？可在 Better Stack 创建网址监测并加入公开状态页，再粘贴该页网址。请先确认服务名称等信息可以公开。</p></details>
  <label class="probeAuto"><input type="checkbox" id="autoProbe" ${c.autoProbe !== false ? "checked" : ""}>自动检测 · 前台每分钟，后台受系统调度限制</label>
  <small>仅访问填写的 HTTPS 地址，请勿输入密钥。更换目标或检测方式会重置记录。</small>
  ${B("service:" + c.id, "保存并检测", "btn blue full")}
  <div class="grid2 gap">${c.url || c.statusUrl ? B("about:health", "管理模块") : B("monitorAll", "全部服务")}${B("monitorNew", "添加服务")}</div>
  ${B("remove:" + c.id, "从桌面移除此卡片", "tiny")}</div>`,
  );
  $("#checkMode").value = c.checkMode || (c.url ? "health" : "auto");
  const provider = $("#provider");
  provider.value = c.provider || "better";
  provider.onchange = () => {
    $("#resourceRow").hidden = $("#betterHint").hidden =
      provider.value !== "better";
    $("#instanceHint").hidden = provider.value !== "instance";
  };
  provider.onchange();
}
