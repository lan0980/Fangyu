const cities = {
  重庆: [29.56, 106.55],
  成都: [30.57, 104.07],
  北京: [39.9, 116.4],
  上海: [31.23, 121.47],
  深圳: [22.54, 114.06],
  广州: [23.13, 113.26],
  杭州: [30.27, 120.16],
  武汉: [30.59, 114.3],
  南京: [32.06, 118.8],
  西安: [34.34, 108.94],
  长沙: [28.23, 112.94],
  昆明: [25.04, 102.71],
};
function weatherName(code) {
  return code === 0
    ? "晴"
    : code <= 2
      ? "多云"
      : code === 3
        ? "阴"
        : code <= 48
          ? "雾"
          : code <= 67
            ? "雨"
            : code <= 77
              ? "雪"
              : code <= 82
                ? "阵雨"
                : code <= 86
                  ? "阵雪"
                  : "雷雨";
}
function stamp(c) {
  if (!c.at) return "尚未刷新";
  const d = new Date(c.at);
  return d.getMonth() + 1 + "/" + d.getDate() + " " + hm(d);
}
const pending = new Map();
let request = 0;
function readJson(url, temporaryKey) {
  return new Promise((resolve, reject) => {
    if (!window.Fangyu) return reject(Error("请使用安卓版联网刷新"));
    const id = ++request;
    const timeout = setTimeout(() => window.onMetrics(id, null), 18000);
    pending.set(id, (s) => {
      clearTimeout(timeout);
      try {
        resolve(JSON.parse(s));
      } catch {
        reject(Error("返回内容不是 JSON"));
      }
    });
    if (temporaryKey) window.Fangyu.readBalance(id, temporaryKey);
    else window.Fangyu.readMetrics(id, url);
  });
}
window.onMetrics = (id, s) => {
  pending.get(id)?.(s);
  pending.delete(id);
};
function endpoint(s) {
  let u;
  try {
    u = new URL(s);
  } catch {
    throw Error("请输入完整的 HTTPS 指标地址");
  }
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    s.length > 500
  )
    throw Error("只接受无凭据、无查询参数的 HTTPS 地址");
  return u.href;
}
const percent = (n) => Number.isFinite(n) && n >= 0 && n <= 100;
function parseMetrics(r) {
  if (
    !r ||
    !percent(r.cpu) ||
    !percent(r.memory) ||
    !Number.isFinite(r.upload) ||
    r.upload < 0
  )
    throw Error("读取失败，请检查网络和指标格式");
  return  [r.cpu, r.memory, r.upload].map((n) => +n.toFixed(1));
}
const refreshing = new Set();
async function refresh(c, host = currentHost(c), silent = false) {
  if (refreshing.has(c.id)) return toast("正在刷新中");
  const url = host.url;
  host.attemptedAt = Date.now();
  const current = () =>
    cards.includes(c) &&
    visibleCard(c) &&
    host.url === url &&
    (host === c || c.hosts?.includes(host));
  refreshing.add(c.id);
  if (!silent) toast("正在获取数据…");
  try {
    let data;

    const r = await readJson(endpoint(url));
    data = parseMetrics(r);
    if (!current()) return;
    host.data = data;
    host.at = Date.now();
    host.failed = false;
    if (!silent) toast("已更新 · " + host.name);
  } catch (e) {
    if (!current()) return;
    host.failed = true;
    if (!silent) toast(e.message);
  } finally {
    refreshing.delete(c.id);
    persist();
    if (current() && tab === "home") {
      if ($(".sheet") || edit || lifting()) needsPaint = true;
      else paint();
    }
  }
}
function server(c) {
  const demo = !c.url,
    values = demo
      ? c.name.includes("02")
        ? [16, 32, 1.7]
        : [28, 64, 3.8]
      : c.data || ["—", "—", "—"];
  return `<div class="between"><h3 class="row">${I("server", 19)}${esc(c.name)}</h3><span class="tag"><b class="dot"></b>${demo ? "示例" : c.failed ? "刷新失败" : c.at ? "已读取" : "待刷新"}</span></div><div class="metrics">${["CPU", "内存", "上行速率"].map((m, i) => `<div><small>${m}</small><div class="n">${values[i]}<em>${["%", "%", "MB/s"][i]}</em></div>${demo ? spark(i) : ""}</div>`).join("")}</div>${demo ? "" : "<small>最近读取　" + stamp(c) + "</small>"}`;
}
function remain(c) {
  return c.until
    ? Math.max(0, Math.ceil((c.until - Date.now()) / 1000))
    : c.sec;
}
function timer(c) {
  let s = remain(c);
  return pad(Math.floor(s / 60)) + ":" + pad(s % 60);
}
function draw(c, entry, cols) {
  let { k, id } = c,
    t = kind(k),
    cls = "wide",
    body = "",
    name = esc(c.name);

  if (t === "clock" || t === "cloud")
    cls += " clock" + (c.data?.hours?.length ? " hasHours" : "");
  if (t === "clock") {
    let w = c.data;
    body = `${mountain}<div class="between" style="align-items:flex-start"><div><div class="num" data-clock>${hm()}</div><div class="date">${md()}</div></div><div style="text-align:right"><span class="row" style="gap:5px">${I("cloud", 25)}<span class="n" style="font-size:28px">${w ? w.temp : "–"}°</span></span><span class="cityCaption">${esc(c.city)} · ${w ? w.sky : "天气"}</span></div></div>${hourlyChart(c, true)}<div class="between" style="font-size:12px"><span>${c.failed ? "刷新失败 · " : ""}${w ? stamp(c) + " · Open-Meteo" : "轻点定位或选择城市"}</span><span>${w ? "湿度　" + w.humidity + "%" : ""}</span></div>`;
  }
  if (t === "cloud") {
    const w = c.data;
    body = `${mountain}<div class="between"><div><h3>${esc(c.city)} · ${w ? w.sky : "天气"}</h3><div class="num">${w ? w.temp : "–"}°</div></div>${I("cloud", 48)}</div>${hourlyChart(c, true)}<div class="between" style="font-size:12px"><span>${c.failed ? "刷新失败 · " : ""}${w ? stamp(c) + " · Open-Meteo" : "轻点定位或选择城市"}</span><span>${w ? "湿度　" + w.humidity + "%" : ""}</span></div>`;
  }

  if (t === "server") {
    cls += " server";
    body = serverDeck(c);
    if (c.hosts?.length) cls += " deck";
  }
  if (t === "timer") {
    cls = "compact timer";
    body = `<h3 class="row">${I("timer", 19)}${name}</h3><div class="n" data-time="${id}">${timer(c)}</div><div class="between controls"><span class="small">${c.until ? "专注中" : c.sec === c.duration ? "准备开始" : c.sec ? "已暂停" : "已完成"}</span><div class="row">${B("reset:" + id, I("reset", 17), "round", "重置计时")}${B("play:" + id, I(c.until ? "pause" : "play", 16), "round blue", "开始或暂停")}</div></div>`;
  }
  if (t === "todo") {
    cls = "compact todo";
    body = `<div class="between"><h3>${name}</h3>${I("todo", 18)}</div><div>${c.tasks
      .slice(0, 3)
      .map((s, i) =>
        B(
          "task:" + id + ":" + i,
          "<i>" +
            (c.done.includes(i) ? I("check", 12) : "") +
            "</i><span>" +
            esc(s) +
            "</span>",
          "task " + (c.done.includes(i) ? "done" : ""),
        ),
      )
      .join(
        "",
      )}</div><div style="height:4px;background:#edd9a4;border-radius:3px"><div style="height:100%;border-radius:3px;width:${(100 * c.done.length) / (c.tasks.length || 1)}%;background:#d39925"></div></div>`;
  }
  if (t === "day") {
    cls += " countdown";
    body = countdown(c);
  }
  if (t === "planet") {
    cls += " hero lunar";
    body = "<h3>星轨 · 今日</h3>" + moon();
  }
  if (t === "water") {
    body = `<div class="between"><h3 class="row">${icon(k)}${name}</h3>${B("cup:" + id, "喝一杯", "pill")}</div><div class="n big">${c.cups * (c.ml || 250)} <small>/ 2000 ml</small></div>`;
  }
  if (t === "water") cls += " water";
  let extra =
    (t === "gear" && gearCard(c)) ||
    (t === "goal" && goalCard(c)) ||
    toolCard(c) ||
    extraCard(c) ||
    serviceCard(c);
  if (extra) ({ cls, body } = extra);
  const span = entry?.span ?? cardSpan(c);
  const placement = entry ? gridStyle(entry.cell, span, cols) : "";
  cls = cls.replace(/^wide\b/, "").trim();
  return `<div class="tile ${span === 2 ? "wide" : ""}" data-card="${id}" style="${placement}"><div class="card ${span === 2 ? "wide" : "square"} ${cls}" style="margin:0" role="button" tabindex="0" data-act="detail:${id}">${body}</div>${edit && entry ? editControls(c, span, entry.cell, cols) : ""}</div>`;
}

function details(c, selected) {
  if (c.k === "health") return monitorSheet(c);
  let t = kind(c.k),
    id = c.id,
    main = "";
  switch (t) {
    case "server":
      main = hostEditor(c);
      break;
    case "timer":
      main = `<div class="n big" data-time="${id}">${timer(c)}</div><div class="grid2 gap">${B("play:" + id, c.until ? "暂停" : "开始", "btn blue")}${B("reset:" + id, "重置")}</div><p>退出后继续计算时间，结束时仅在应用内提示。</p>
 <label>专注时长（分钟）<input class="field" type="number" id="minutes" min="1" max="99" value="${c.duration / 60}"></label>${B("duration:" + id, "应用时长并重置", "btn full")}`;
      break;
    case "todo":
      main = `<p>桌面展示前三项，清单保留到手动删除。</p><input class="field" maxlength="48" id="newtask" placeholder="任务内容">${B("taskadd:" + id, "添加到清单", "btn full blue")}${c.tasks.map((s, i) => '<div class="taskline">' + B("task:" + id + ":" + i, (c.done.includes(i) ? "✓　" : "○　") + esc(s), "") + B("drop:" + id + ":" + i, "删除", "muted") + "</div>").join("")}`;
      break;
    case "clock":
    case "cloud":
      main = weatherEditor(c);
      break;
    case "water":
      main = `<h2>今日已喝 ${c.cups} 杯</h2><p>每日按本地日期重新计数。</p>${B("cup:" + id, "喝一杯 · " + (c.ml || 250) + " ml", "btn full blue")}${B("undo:" + id, "撤销一杯", "tiny")}`;
      break;
    case "day":
      main = `<label>名称<input class="field" maxlength="16" id="label" value="${esc(c.name)}"></label><label>目标日期<input class="field" type="date" id="target" value="${new Date(c.target * 86400000).toISOString().slice(0, 10)}"></label>${B("days:" + id, "保存修改", "btn full blue")}`;
      break;
    default:
      main = extraDetails(c, selected) || serviceDetails(c);
      break;
    case "planet":
      main =
        '<div class="hero lunar"><h3>星轨 · 今日</h3>' +
        moon() +
        "</div><p>按平均朔望月估算受光面，北向朝上，供日常参考。</p><small>月面纹理 · NASA / GSFC / Arizona State University，LROC</small>";
      break;
  }
  sheet(
    esc(t === "server" ? currentHost(c).name : t === "habit" ? activeHabit(c).name : c.name),
    '<div class="panel">' +
      main +
      "</div>" +
      B("about:" + c.k, "管理此模块", "btn full") +
      B("remove:" + id, "从桌面移除此卡片", "tiny"),
    t,
  );
}
