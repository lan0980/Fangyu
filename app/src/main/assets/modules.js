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
function readJson(url) {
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
    window.Fangyu.readMetrics(id, url);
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
const refreshing = new Set();
async function refresh(c) {
  if (refreshing.has(c.id)) return toast("正在刷新中");
  const server = c.k === "server",
    city = c.city,
    url = c.url;
  const current = () =>
    cards.includes(c) && !off.has(c.k) && c.city === city && c.url === url;
  refreshing.add(c.id);
  toast("正在获取数据…");
  try {
    let data;
    if (server) {
      const r = await readJson(endpoint(url));
      if (
        !r ||
        !percent(r.cpu) ||
        !percent(r.memory) ||
        !Number.isFinite(r.upload) ||
        r.upload < 0
      )
        throw Error("读取失败，请检查网络和指标格式");
      data = [r.cpu, r.memory, r.upload].map((n) => +n.toFixed(1));
    } else {
      const [lat, lon] = cities[city];
      const w = (
        await readJson(
          "https://api.open-meteo.com/v1/forecast?latitude=" +
            lat +
            "&longitude=" +
            lon +
            "&current=temperature_2m,relative_humidity_2m,weather_code",
        )
      )?.current;
      if (
        !w ||
        !Number.isFinite(w.temperature_2m) ||
        !percent(w.relative_humidity_2m) ||
        !percent(w.weather_code)
      )
        throw Error("天气暂不可用，请稍后重试");
      data = {
        temp: Math.round(w.temperature_2m),
        humidity: w.relative_humidity_2m,
        sky: weatherName(w.weather_code),
      };
    }
    if (!current()) return;
    c.data = data;
    c.at = Date.now();
    c.failed = false;
    toast("已更新 · " + c.name);
  } catch (e) {
    if (!current()) return;
    c.failed = true;
    toast(e.message);
  } finally {
    refreshing.delete(c.id);
    persist();
    if (current() && tab === "home") {
      if ($(".sheet")) needsPaint = true;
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
function moon() {
  const phase =
    ((((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.53059) % 1) +
      1) %
    1;
  return (
    "<h2>" +
    ["新月", "蛾眉月", "上弦月", "盈凸月", "满月", "亏凸月", "下弦月", "残月"][
      Math.round(phase * 8) % 8
    ] +
    "</h2><p>照明度约 " +
    Math.round(50 * (1 - Math.cos(2 * Math.PI * phase))) +
    "%　·　月相估算</p>"
  );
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
function draw(c) {
  let { k, id } = c,
    t = kind(k),
    cls = "wide",
    body = "",
    name = esc(c.name);

  if (t === "clock" || t === "cloud") cls += " clock";
  if (t === "clock") {
    let w = c.data;
    body = `${mountain}<div class="between" style="align-items:flex-start"><div><div class="num" data-clock>${hm()}</div><div class="date">${md()}</div></div><div style="text-align:right"><span class="row" style="gap:5px">${I("cloud", 25)}<span class="n" style="font-size:28px">${w ? w.temp : "–"}°</span></span>${esc(c.city)} · ${w ? w.sky : "天气"}</div></div><div class="between" style="font-size:12px"><span>${c.failed ? "刷新失败 · " : ""}${w ? stamp(c) + " · Open-Meteo" : "轻点选择城市并刷新"}</span><span>${w ? "湿度　" + w.humidity + "%" : ""}</span></div>`;
  }
  if (t === "cloud") {
    const w = c.data;
    body = `${mountain}<div class="between"><div><h3>${esc(c.city)}　·　${w ? w.sky : "城市天气"}</h3><div class="num">${w ? w.temp : "–"}°</div></div>${I("cloud", 48)}</div><div class="between" style="font-size:12px"><span>${c.failed ? "刷新失败 · " : ""}${w ? stamp(c) + " · Open-Meteo" : "轻点选择城市并刷新"}</span><span>${w ? "湿度　" + w.humidity + "%" : ""}</span></div>`;
  }
  if (t === "server") {
    cls += " server";
    body = server(c);
  }
  if (t === "timer") {
    cls = "compact timer";
    body = `<h3 class="row">${I("timer", 19)}${name}</h3><div class="n" data-time="${id}">${timer(c)}</div><div class="between"><span class="small">${c.until ? "专注中" : c.sec === c.duration ? "准备开始" : c.sec ? "已暂停" : "已完成"}</span>${B("play:" + id, I(c.until ? "pause" : "play", 16), "round blue", "开始或暂停")}</div>`;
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
    cls += " hero";
    body = space + "<h3>星轨 · 今日</h3>" + moon();
  }
  if (t === "water") {
    body = `<div class="between"><h3 class="row">${icon(k)}${name}</h3>${B("cup:" + id, "喝一杯", "pill")}</div><div class="n big">${c.cups * (c.ml || 250)} <small>/ 2000 ml</small></div>`;
  }
  let extra = extraCard(c);
  if (extra) ({ cls, body } = extra);
  return `<div class="${cls.startsWith("wide") ? "wide" : ""}"><div class="card ${cls}" style="margin:0" role="button" tabindex="0" data-act="detail:${id}">${body}</div>${edit ? `<div class="editbar">${B("up:" + id, I("up"), "", "前移")}${B("down:" + id, I("down"), "", "后移")}${B("remove:" + id, "移除", "red")}</div>` : ""}</div>`;
}

function details(c, selected) {
  let t = kind(c.k),
    id = c.id,
    main = "";
  switch (t) {
    case "server":
      main = `<div class="card server">${server(c)}</div><p>${c.url ? "最近成功读取　" + stamp(c) : "当前是示例数据。填写自己的地址后可读取真实指标。"}</p>
 <label>卡片名称<input class="field" id="label" maxlength="20" value="${esc(c.name)}"></label>
 <label>HTTPS 指标地址<input class="field" type="url" id="url" placeholder="https://example.com/metrics.json" value="${esc(c.url || "")}"></label>
 <p>仅手动读取。请勿填写密钥。接口应返回 JSON，前两项为百分比，上行为 MB/s。</p><code>{"cpu":28,"memory":64,"upload":3.8}</code>
 ${B("fetch:" + id, "保存并刷新", "btn full blue")}${B("add:server", I("plus", 18) + "添加另一台服务器", "btn full")}`;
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
      main = `<h2>${esc(c.city)}　${c.data ? c.data.temp + "° " + c.data.sky : ""}</h2><p>${stamp(c)} · 数据来自 Open-Meteo</p><label>选择城市<select class="field" id="city">${Object.keys(
        cities,
      )
        .map((s) => `<option ${s === c.city ? "selected" : ""}>${s}</option>`)
        .join(
          "",
        )}</select></label><p>刷新时仅发送所选城市的坐标，不使用手机定位。</p>${B("fetch:" + id, "刷新天气", "btn full blue")}`;
      break;
    case "water":
      main = `<h2>今日已喝 ${c.cups} 杯</h2><p>每日按本地日期重新计数。</p>${B("cup:" + id, "喝一杯 · " + (c.ml || 250) + " ml", "btn full blue")}${B("undo:" + id, "撤销一杯", "tiny")}`;
      break;
    case "day":
      main = `<label>名称<input class="field" maxlength="16" id="label" value="${esc(c.name)}"></label><label>目标日期<input class="field" type="date" id="target" value="${new Date(c.target * 86400000).toISOString().slice(0, 10)}"></label>${B("days:" + id, "保存修改", "btn full blue")}`;
      break;
    default:
      main = extraDetails(c, selected);
      break;
    case "planet":
      main = moon() + "<p>用平均朔望月和当前时间估算，供日常参考。</p>";
      break;
  }
  sheet(
    esc(c.name),
    '<div class="panel">' +
      main +
      "</div>" +
      B("about:" + c.k, "管理此模块", "btn full") +
      B("remove:" + id, "从桌面移除此卡片", "tiny"),
  );
}
