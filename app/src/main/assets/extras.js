Object.assign(paths, {
  battery: "M3 6h15v12H3z M21 10v4 M6 9v6 M9 9v6 M12 9v6",
  storage: "M3 14l3-9h12l3 9v5H3z M3 14h18 M6 16.5h2",
  memory:
    "M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3",
  network: "M2 8q10-9 20 0M5 12q7-7 14 0m-11 4q4-4 8 0m-4 4h.01",
  uptime: "M2 12h5l3-9 4 18 3-9h5",
  phone: "M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2 M10 18h4",
  note: "M4 3h16v12l-6 6H4z M14 21v-6h6 M8 8h8 M8 12h4",
  habit: "M20 12a8 8 0 1 1-6-8M8 11l4 4 9-10",
  counter: "M9 3L6 21M18 3l-3 18M4 9h17M3 15h17",
  world:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18 M12 3q-8 9 0 18Q20 12 12 3",
  watch: paths.timer,
  calendar: paths.day,
  minus: "M5 12h14",
  bell: "M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 20q2 2 4 0M12 4V2",
  book: "M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1zM12 6v14",
  settings:
    "M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M9 4l1-2h4l1 2 2 1 3 0 2 4-2 2v2l2 2-2 4h-3l-2 1-1 2h-4l-1-2-2-1H4l-2-4 2-2v-2L2 9l2-4h3z",
});
const deviceKeys = [
  "battery",
  "storage",
  "memory",
  "network",
  "uptime",
  "phone",
];
let snapshot = {},
  readAt = 0,
  serial = 0,
  lastKeys = "";
function pollDevice(force = false) {
  if (document.hidden || tab !== "home" || !window.Fangyu?.readDevice) return;
  const keys = [
    ...new Set(
      cards
        .filter((c) => !off.has(c.k) && deviceKeys.includes(c.k))
        .map((c) => c.k),
    ),
  ].join(",");
  if (!keys) {
    lastKeys = "";
    return;
  }
  if (!force && keys === lastKeys && Date.now() - readAt < 15000) return;
  lastKeys = keys;
  readAt = Date.now();
  window.Fangyu.readDevice(++serial, keys);
}
window.receiveDevice = (id, data) => {
  if (id !== serial) return;
  try {
    snapshot = JSON.parse(data);
  } catch {
    snapshot = {};
  }
  document
    .querySelectorAll("[data-reading]")
    .forEach((el) => (el.innerHTML = reading(el.dataset.reading)));
};
const capacity = (bytes) => (bytes / 1073741824).toFixed(1) + " GiB";
function reading(k) {
  const d = snapshot[k];
  if (!d)
    return (
      "<strong>—</strong><small>" +
      (window.Fangyu?.readDevice ? "暂未获取读数" : "请在安卓版查看") +
      "</small>"
    );
  let value, hint, pct;
  switch (k) {
    case "battery":
      pct = d.percent;
      value = pct + "%";
      hint =
        (d.full ? "已充满" : d.charging ? "充电中" : "使用中") +
        (d.temperature != null ? " · " + d.temperature + "°C" : "");
      break;
    case "storage": {
      const gb = (bytes) => Number((bytes / 1e9).toFixed(1)) + " GB";
      pct = Math.round(100 * (1 - d.available / d.total));
      value = gb(d.total);
      hint =
        (d.device ? "内置存储" : "数据分区") + " · 可用 " + gb(d.available);
      break;
    }
    case "memory":
      pct = Math.round(100 * (1 - d.available / d.total));
      value = pct + "%";
      hint = "可用 " + capacity(d.available) + " / " + capacity(d.total);
      break;
    case "network":
      value = d.kind;
      hint =
        d.kind === "未连接"
          ? "离线"
          : (d.validated ? "可上网" : "未验证") +
            (d.metered ? " · 按流量计费" : "");
      break;
    case "phone":
      value = "Android " + d.release;
      hint = d.brand + " · " + d.model + " · API " + d.sdk;
      break;
    case "uptime":
      value = Math.floor(d.seconds / 86400) + " 天";
      hint =
        (Math.floor(d.seconds / 3600) % 24) +
        " 小时 " +
        (Math.floor(d.seconds / 60) % 60) +
        " 分钟";
      break;
  }
  return `<strong class="n">${esc(value)}</strong>${pct != null ? `<div class="gauge"><i style="width:${pct}%"></i></div>` : ""}<small>${esc(hint)}</small>`;
}
function deviceView(k) {
  return `<div class="reading" data-reading="${k}">${reading(k)}</div>`;
}
const zones = {
  伦敦: "Europe/London",
  纽约: "America/New_York",
  东京: "Asia/Tokyo",
  北京: "Asia/Shanghai",
  新加坡: "Asia/Singapore",
  悉尼: "Australia/Sydney",
  巴黎: "Europe/Paris",
  洛杉矶: "America/Los_Angeles",
  迪拜: "Asia/Dubai",
  柏林: "Europe/Berlin",
  曼谷: "Asia/Bangkok",
  首尔: "Asia/Seoul",
};
const citySelect = (city, id) =>
  `<select id="${id}" class="field">${Object.keys(zones)
    .map((k) => `<option ${k === city ? "selected" : ""}>${k}</option>`)
    .join("")}</select>`;
function worldCities(c) {
  return Array.from(
    new Set(
      [c.city, ...(c.otherCities || []), "北京", "纽约", "伦敦", "东京"].filter(
        (city) => Object.prototype.hasOwnProperty.call(zones, city),
      ),
    ),
  ).slice(0, 3);
}
function zoned(city) {
  const date = new Date(),
    timeZone = zones[city];
  return `<div class="n">${date.toLocaleTimeString("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false })}</div><small>${date.toLocaleDateString("zh-CN", { timeZone, month: "short", day: "numeric", weekday: "short" })}</small>`;
}
function elapsed(c) {
  return c.elapsed + (c.start ? Math.max(0, Date.now() - c.start) : 0);
}
function watchText(ms) {
  let n = Math.floor(ms / 1000);
  return (
    (n >= 3600 ? Math.floor(n / 3600) + ":" : "") +
    pad(Math.floor(n / 60) % 60) +
    ":" +
    pad(n % 60)
  );
}
function liveExtra() {
  refreshMoon();
  pollDevice();
  document.querySelectorAll("[data-watch]").forEach((el) => {
    let c = cards.find((c) => c.id == el.dataset.watch);
    if (c) el.textContent = watchText(elapsed(c));
  });
  document.querySelectorAll("[data-zone]").forEach((el) => {
    if (el.dataset.minute != Math.floor(Date.now() / 60000)) {
      el.dataset.minute = Math.floor(Date.now() / 60000);
      el.innerHTML = zoned(el.dataset.zone);
    }
  });
}
function marks(c) {
  let days = Array.from({ length: 7 }, (_, i) => today() - 6 + i);
  return `<div class="marks">${days.map((d) => `<i class="${c.history.includes(d) ? "marked" : ""}">${"日一二三四五六"[new Date(d * 86400000).getUTCDay()]}</i>`).join("")}</div><small>近七天　${days.filter((d) => c.history.includes(d)).length} / ${c.goal} 天</small>`;
}
function extraCard(c) {
  let k = kind(c.k),
    id = c.id,
    content = "",
    title = esc(c.name);
  const smallButton = (s, l) =>
    B(s + ":" + id, I(l, 19), "round", s === "minus" ? "减少" : "增加");
  if (deviceKeys.includes(k)) content = deviceView(k);
  else
    switch (k) {
      case "habit":
        content =
          marks(c) +
          B(
            "mark:" + id,
            c.history.includes(today()) ? "今日已打卡" : "今日打卡",
            "pill",
          );
        break;
      case "world":
        return {
          cls: "compact extra world",
          body:
            '<div class="zoneGroup">' +
            worldCities(c)
              .map(
                (city) =>
                  `<div><h3>${esc(city)}</h3><div data-zone="${esc(city)}">${zoned(city)}</div></div>`,
              )
              .join("") +
            "</div>",
        };
      case "note":
        content = `<p>${esc(c.text || "点这里写下灵感…")}</p><small>${c.text.length} 字</small>`;
        break;
      case "counter":
        content = `<div class="n">${c.count}</div><div class="between">${smallButton("minus", "minus")}<small>± ${c.step}</small>${smallButton("plus", "plus")}</div>`;
        break;
      case "watch":
        content = `<div class="n" data-watch="${id}">${watchText(elapsed(c))}</div>${B("watch:" + id, c.start ? "暂停" : "开始", "pill")}`;
        break;
      case "calendar":
        content = `<div class="n">${md()}</div><p>${esc(c.entries[today()] || "点开月历，添加日程")}</p>`;
        break;
      default:
        return null;
    }
  return {
    cls: "compact extra " + k,
    body: `<h3>${I(k, 18)} ${title}</h3>${content}`,
  };
}
function monthView(c, n = today()) {
  const date = new Date(n * 86400000),
    year = date.getUTCFullYear(),
    month = date.getUTCMonth();
  const start = Date.UTC(year, month, 1) / 86400000,
    end = Date.UTC(year, month + 1, 1) / 86400000;
  const act = "month:" + c.id + ":";
  return `<div class="between">${B(act + (start - 1), "‹", "round", "上个月")}<b>${year} 年 ${month + 1} 月</b>${B(act + end, "›", "round", "下个月")}</div><div class="month">${[..."一二三四五六日"].map((s) => "<small>" + s + "</small>").join("")}${"<i></i>".repeat(((start % 7) + 10) % 7)}${Array.from({ length: end - start }, (_, i) => B(act + (start + i), i + 1, (start + i === n ? "chosen " : "") + (c.entries[start + i] ? "marked" : "") + (start + i === today() ? " today" : ""))).join("")}</div>
 <label>${md(n)}<input class="field" id="event" maxlength="100" placeholder="当天安排，清空后保存即可删除" value="${esc(c.entries[n] || "")}"></label>${B("event:" + c.id + ":" + n, "保存日程", "btn full blue")}${B(act + today(), "回到今天", "tiny")}`;
}
function extraDetails(c, selected) {
  const k = kind(c.k),
    id = c.id;
  if (deviceKeys.includes(k))
    return (
      deviceView(k) +
      "<p>" +
      catalog[k][4] +
      "。仅在桌面前台每 15 秒读取一次，不上传。" +
      (k === "storage"
        ? "优先显示 Android 报告的内置总容量，按十进制 GB 计算，可用空间可能包含可回收缓存。无法获取时单独标明数据分区。进度条表示已占用比例。"
        : k === "memory"
          ? "百分比为非可用容量占比。"
          : "") +
      "</p>" +
      B("refreshDevice:" + id, "立即刷新", "btn full blue")
    );
  const label = `<label>卡片名称<input id="label" class="field" maxlength="16" value="${esc(c.name)}"></label>`;
  const save = B("apply:" + id, "保存设置", "btn full blue");
  switch (k) {
    case "calendar":
      return monthView(c, selected);
    case "watch":
      return `<div class="big n" data-watch="${id}">${watchText(elapsed(c))}</div><div class="grid2">${B("watch:" + id, c.start ? "暂停" : "开始", "btn blue")}${B("lap:" + id, "记一圈")}</div>${B("clearWatch:" + id, "重置秒表", "tiny")}${c.laps
        .map(
          (t, i) =>
            "<p>第 " +
            (i + 1) +
            " 圈　" +
            watchText(t - (c.laps[i - 1] || 0)) +
            "　累计 " +
            watchText(t) +
            "</p>",
        )
        .reverse()
        .join("")}`;
    case "world":
      return (
        "<p>小卡显示首个城市，拉宽后三地并排。重复城市会自动补齐。</p>" +
        worldCities(c)
          .map(
            (city, i) =>
              ["首个城市", "第二个城市", "第三个城市"][i] +
              citySelect(city, "zone" + (i ? i + 1 : "")),
          )
          .join("") +
        save
      );
    case "habit":
      return (
        marks(c) +
        B(
          "mark:" + id,
          c.history.includes(today()) ? "撤销今日打卡" : "今日打卡",
          "btn full",
        ) +
        label +
        '每七天目标<input class="field" id="amount" type="number" min="1" max="7" value="' +
        c.goal +
        '">' +
        save
      );
    case "note":
      return (
        label +
        '正文<textarea class="field" id="note" rows="6" maxlength="1000">' +
        esc(c.text) +
        "</textarea>" +
        save
      );
    case "counter":
      return (
        label +
        '每次增减<input type="number" class="field" id="amount" value="' +
        c.step +
        '">当前数值<input type="number" class="field" id="count" value="' +
        c.count +
        '">' +
        save
      );
  }
}
function toggleWatch(c) {
  if (c.start) {
    c.elapsed = elapsed(c);
    c.start = 0;
  } else c.start = Date.now();
}
function applyExtra(c) {
  let type = kind(c.k),
    name = $("#label")?.value.trim();
  if (type === "world") {
    c.city = $("#zone").value;
    c.otherCities = [$("#zone2").value, $("#zone3").value];
    c.otherCities = worldCities(c).slice(1);
    return;
  }
  if (!name) throw Error("请输入卡片名称");
  if (type === "note") c.text = $("#note").value;
  else {
    const prop = templates[type],
      value = $("#amount").valueAsNumber;
    validate({ type, title: name, [prop]: value });
    if (type === "counter") {
      let count = $("#count").valueAsNumber;
      if (!Number.isInteger(count) || Math.abs(count) > 999999)
        throw Error("请输入最多六位整数");
      c.count = count;
    }
    c[prop] = value;
  }
  c.name = name;
}
