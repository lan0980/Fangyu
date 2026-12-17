Object.assign(catalog, {
  balance: [
    "DeepSeek 余额",
    "查看账户余额与可用状态",
    "监控",
    "#315ae6",
    "单次密钥只发给 DeepSeek，保存余额和时间",
  ],
  quota: [
    "API 余量",
    "查询剩余次数、点数或 Token",
    "监控",
    "#128875",
    "手动读取你的 HTTPS 额度接口",
  ],
  health: [
    "服务状态",
    "检查服务健康、版本与响应耗时",
    "监控",
    "#047da7",
    "手动访问你自己的 HTTPS 健康接口",
  ],
  plugins: [
    "模块总览",
    "统计已安装、启用和停用的插件",
    "监控",
    "#7657c4",
    "仅统计方屿内部模块",
  ],
  ledger: [
    "用量预算",
    "手动记录月度或项目开销和余量",
    "监控",
    "#ba6139",
    "仅在本机保存预算和已用量",
  ],
});
Object.assign(paths, {
  balance: "M20 8H5a3 3 0 0 1 0-6h12v6M2 5v13q0 3 3 3h15V8m0 4h-6v5h6",
  quota: "M3 12a9 9 0 0 0 18 0h-9V3a9 9 0 0 0-9 9M16 3v5h5q-1-4-5-5",
  health: paths.uptime,
  plugins: paths.manage,
  ledger: paths.book,
});
function serviceCard(c) {
  let d = c.data,
    value = "",
    note = "",
    bar = "";
  switch (c.k) {
    case "plugins":
      value = installed.length - off.size + " 个已启用";
      note = `已安装 ${installed.length}　·　停用 ${off.size}　·　桌面 ${cards.filter((v) => !off.has(v.k)).length} 张`;
      break;
    case "balance":
      if (d) {
        value = d.sums.map((v) => v.currency + " " + v.total).join("　");
        note = d.available ? "账户可用" : "账户不可用";
      }
      break;
    case "health":
      if (d) {
        value = d.ok ? "运行正常" : "服务异常";
        note = d.ms + " ms　" + esc(d.version);
      }
      break;
    case "ledger":
    case "quota":
      if (d) {
        value = "剩余 " + d.remaining + " " + esc(d.unit);
        note = "总量 " + d.total + " " + esc(d.unit);
        const ratio = Math.min(100, (100 * d.remaining) / d.total);
        bar = `<div class="meter"><i style="width:${ratio}%;background:${ratio < 15 ? "#da653b" : "#14897d"}"></i></div>`;
      }
      break;
    default:
      return null;
  }
  return {
    cls: "wide service " + c.k,
    body: `<div class="between"><h3 class="row">${I(c.k, 20)}${esc(c.name)}</h3><small>${c.k === "plugins" ? "本机" : c.failed ? "上次读取失败" : d ? stamp(c) : "待设置"}</small></div>
 <strong>${value || catalog[c.k][1]}</strong>${bar}<small>${c.failed ? (d ? "保留上次结果 · " + stamp(c) : "点此重试") : note || "点此设置"}</small>`,
  };
}
function serviceDetails(c) {
  const action = B("service:" + c.id, "保存并刷新", "btn full blue");
  const label = `<label>名称<input class="field" id="label" maxlength="20" value="${esc(c.name)}"></label>`;
  const summary = `<div class="card service">${serviceCard(c).body}</div>`;
  switch (c.k) {
    case "plugins":
      return (
        summary +
        installed
          .map((k) =>
            B(
              "about:" + k,
              esc(catalog[k][0]) + " · " + (off.has(k) ? "已停用" : "启用中"),
              "btn full",
            ),
          )
          .join("")
      );
    case "balance":
      return (
        summary +
        '<p>使用自己的 API 密钥向 api.deepseek.com 查询一次。方屿不保存密钥，余额会留在本机桌面。请留意旁人或截屏。</p><input type="password" id="secret" autocomplete="off" autocapitalize="off" spellcheck="false" class="field" maxlength="256" placeholder="输入本次查询密钥">' +
        B("service:" + c.id, "查询余额", "btn full blue")
      );
    case "ledger": {
      const d = c.data;
      return (
        summary +
        label +
        `<label>总预算<input class="field" id="total" type="number" value="${d?.total ?? ""}"></label><label>累计已用<input class="field" id="used" type="number" value="${d?.used ?? 0}"></label><label>单位<input class="field" id="unit" maxlength="10" value="${esc(d?.unit || "元")}"></label>` +
        B("service:" + c.id, "保存预算", "btn full blue")
      );
    }
    default:
      return (
        summary +
        label +
        `<label>只读 HTTPS 地址<input class="field" id="url" type="url" maxlength="500" value="${esc(c.url || "")}" placeholder="https://example.com/status"></label>
 <p>仅手动读取。请填写自己的接口，不含密钥或查询参数。返回 JSON 示例</p>
 <code>${c.k === "quota" ? '{"remaining":760,"total":1000,"unit":"次"}' : '{"ok":true,"version":"1.2"}'}</code>` +
        action
      );
  }
}
function parseService(k, r, ms) {
  if (k === "balance") {
    if (
      typeof r?.is_available !== "boolean" ||
      !Array.isArray(r.balance_infos) ||
      !r.balance_infos.length ||
      r.balance_infos.length > 2
    )
      throw Error();
    const sums = r.balance_infos.map((v) => {
      if (
        !["USD", "CNY"].includes(v.currency) ||
        !/^-?[0-9]{1,14}([.][0-9]{1,10})?$/.test(String(v.total_balance))
      )
        throw Error();
      return { currency: v.currency, total: String(v.total_balance) };
    });
    return { sums, available: r.is_available };
  }
  if (k === "quota") {
    if (
      !Number.isFinite(r?.total) ||
      r.total <= 0 ||
      !Number.isFinite(r.remaining) ||
      r.remaining < 0 ||
      r.remaining > r.total ||
      typeof r.unit !== "string" ||
      !r.unit.trim() ||
      r.unit.length > 12
    )
      throw Error();
    return { total: r.total, remaining: r.remaining, unit: r.unit };
  }
  if (typeof r?.ok !== "boolean") throw Error();
  return {
    ok: r.ok,
    version: typeof r.version === "string" ? r.version.slice(0, 32) : "",
    ms,
  };
}
async function readService(c, secret) {
  refreshing.add(c.id);
  const current = () => cards.includes(c) && !off.has(c.k);
  toast("正在读取…");
  try {
    const start = performance.now(),
      r = await readJson(c.url, secret);
    if (!current()) return;
    c.data = parseService(c.k, r, Math.round(performance.now() - start));
    c.at = Date.now();
    c.failed = false;
    toast("已更新 · " + c.name);
  } catch {
    if (!current()) return;
    c.failed = true;
    toast(
      c.k === "balance"
        ? "查询失败，请检查密钥与网络"
        : "读取失败，请检查网络与接口格式",
    );
  } finally {
    refreshing.delete(c.id);
    persist();
    needsPaint = true;
    tick();
  }
}
function requestService(c) {
  if (refreshing.has(c.id)) return toast("正在读取，请稍候");
  let secret;
  if (c.k === "balance") {
    secret = $("#secret").value.trim();
    $("#secret").value = "";
    if (!/^[a-zA-Z0-9_.-]{8,256}$/.test(secret)) return toast("请检查密钥格式");
  } else {
    const name = $("#label").value.trim();
    if (!name) return toast("请填写名称");
    if (c.k === "ledger") {
      const total = $("#total").valueAsNumber,
        used = $("#used").valueAsNumber,
        unit = $("#unit").value.trim();
      if (!unit || !(total > 0 && total <= 1e12 && used >= 0 && used <= total))
        return toast("请填写单位并检查预算和用量");
      c.data = { total, used, unit, remaining: +(total - used).toFixed(8) };
      c.at = Date.now();
      c.name = name;
      return paint();
    }
    const url = endpoint($("#url").value.trim());
    if (url !== c.url) {
      delete c.at;
      delete c.data;
      delete c.failed;
    }
    c.url = url;
    c.name = name;
  }
  paint();
  return readService(c, secret);
}
