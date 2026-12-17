const $ = (s) => document.querySelector(s),
  page = $("#page"),
  overlay = $("#overlay"),
  esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const paths = {
  home: "M5 3h5v10H3V5Q3 3 5 3ZM14 3h5q2 0 2 2v3h-7ZM3 17h7v4H5q-2 0-2-2ZM14 12h7v7q0 2-2 2h-5Z",
  store:
    "M8 7V5q0-2 2-2h4q2 0 2 2v2M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM3 12h18M8 11v3m8-3v3",
  make: "M4 15 15 4q2-2 4 0l1 1q2 2 0 4L9 20l-6 1ZM14 6l5 5M5 3v5M2.5 5.5h5M18 16v5M15.5 18.5h5",
  manage:
    "M4 4h16q1 0 1 1v3q0 1-1 1H4Q3 9 3 8V5q0-1 1-1ZM5 9v9q0 2 2 2h10q2 0 2-2V9M10 13h4",
  plus: "M5 12h14M12 5v14",
  edit: "M3 7h5m4 0h9M3 17h10m4 0h4M8 4v6m9 4v6",
  server:
    "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 12h18M7 7.5h.1M7 16.5h.1M13 7.5h4M13 16.5h4",
  arrow: "m9 6 6 6-6 6",
  close: "M5 5l14 14M19 5 5 19",
  check: "M4 12l5 5L20 6",
  timer: "M12 6a8 8 0 1 0 .01 0M10 2h4M12 14l3-4M18 7l2-2",
  todo: "M9 5h12M9 12h12M9 19h12M2 5l1 1 2-2M2 12l1 1 2-2M2 19l1 1 2-2",
  play: "M7 4l13 8-13 8z",
  pause: "M8 5v14m8-14v14",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5",
  import: "M12 2v13m-5-5 5 5 5-5M3 15v5h18v-5",
  clock: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M12 6v6l4 2",
  cloud: "M6 19a4 4 0 0 1 0-8 6 6 0 0 1 12-1 4.5 4.5 0 0 1 0 9z",
  code: "m7 7-5 5 5 5M17 7l5 5-5 5M14 3l-4 18",
  day: "M3 5h18v16H3zM3 10h18M7 3v4M17 3v4M8 15h3",
  planet: "M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M5 12C-9 28 34 -4 18 10",
  water: "M12 2C9 7 5 11 5 15a7 7 0 1 0 14 0c0-4-4-8-7-13Z",
  up: "m6 14 6-6 6 6",
  down: "m6 10 6 6 6-6",
  info: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M12 11v6M12 7v.5",
  flag: "M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0",
  update: "M4 10a8 8 0 1 1 1.4 7M4 5v5h5M12 16V8m-3 3 3-3 3 3",
  reset: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
};
const I = (name, w = 21) =>
  `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="${name === "play" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${w >= 22 ? 1.68 : 1.86}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.info}"/></svg>`;
const B = (act, label, cl = "btn", title = "") =>
    `<button class="${cl}" data-act="${act}" ${title ? 'aria-label="' + esc(title) + '"' : ""}>${label}</button>`,
  R = (act, ico, title, blue = false) =>
    B(act, I(ico), "round" + (blue ? " blue" : ""), title);
let toastTimer;
function toast(t) {
  $("#toast").textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 2400);
}
function brand() {
  return '<svg viewBox="14 14 80 80" width="48" height="48" aria-hidden="true"><path fill="white" d="M30 39Q30 31 38 31H51V51H30Z"/><path fill="#bcece8" d="M57 31H70Q78 31 78 39V60L68 52Q62 47 57 50Z"/><path fill="#b4d4ff" d="M30 57H46L37 66Q33 70 30 69Z"/><path fill="white" d="M32 75Q36 75 42 69L56 56Q60 53 64 56L78 68V70Q78 78 70 78H38Q34 78 32 75Z"/></svg>';
}
const sheetIcons = {
  设置与帮助: "settings",
  使用说明: "book",
  方屿公告: "bell",
  外观: "palette",
  检查更新: "update",
  发现新版本: "update",
  安装确认: "import",
  模块详情: "manage",
  添加服务器卡片: "server",
  添加主机: "server",
  全部服务: "health",
  服务状态: "health",
  添加卡片: "plus",
  自定义桌面: "palette",
  目标进度: "goal",
  自动获取本地天气: "cloud",
  数码账本: "gear",
  编辑设备: "edit",
  添加设备: "plus",
};
function sheet(title, body, symbol = sheetIcons[title] || "info") {
  cancelSpeed();
  overlay.innerHTML = `<section class="sheet"><div role="dialog" aria-label="${title}"><div class="between sheetTitle"><span class="sheetMark">${I(symbol, 20)}</span><h2>${title}</h2>${R("close", "close", "关闭")}</div>${body}</div></section>`;
}
function closeSheet() {
  cancelSpeed();
  $("#calendar")?.close();
  overlay.innerHTML = "";
}
let seed = 31;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
function svg(w, h, body) {
  return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
}
function ridge(points, col, amp) {
  let d = "M0 190";
  for (let x = 0; x < 370; x++) {
    let i = Math.floor(x / 37),
      y =
        points[i] +
        ((points[i + 1] - points[i]) * (x % 37)) / 37 +
        amp * (Math.sin(x * 0.25) * 0.45 + Math.cos(x * 0.87) * 0.26 + rnd());
    d += "L" + x + " " + y.toFixed(1);
  }
  return `<path fill="${col}" d="${d}V190Z"/>`;
}
const mountain = svg(
  370,
  183,
  `<defs><linearGradient id="sky" x2=".25" y2="1"><stop stop-color="#254eae"/><stop offset=".57" stop-color="#719fea"/><stop offset="1" stop-color="#ffcf9f"/></linearGradient><radialGradient id="halo"><stop stop-color="#ffdea1" stop-opacity=".8"/><stop offset="1" stop-color="#ffdfbc" stop-opacity="0"/></radialGradient></defs><rect width="370" height="183" fill="url(#sky)"/><circle cx="256" cy="102" r="91" fill="url(#halo)"/><circle cx="256" cy="102" r="22" fill="#fff1be"/><g class="nightSky"><circle cx="264" cy="95" r="19" fill="#263a62"/>${rep(72, (i) => `<circle cx="${(i * 137) % 370}" cy="${(i * 47 + i * i * 13 + 5) % 89}" r="${i % 5 === 0 ? 1 : 0.55}" fill="white" opacity=".72"/>`)}</g>${rep(26, () => `<ellipse cx="${rnd() * 380}" cy="${82 + 45 * rnd()}" rx="${10 + rnd() * 55}" ry="${rnd() * 1.7}" fill="#ffeacd" opacity=".23"/>`)}${ridge([100, 104, 115, 116, 118, 112, 101, 116, 97, 80, 95], "#859cd1", 3)}${ridge([86, 108, 113, 122, 126, 130, 122, 117, 126, 112, 103], "#5e81c4", 2)}${ridge([134, 140, 133, 142, 144, 132, 134, 125, 112, 105, 88], "#345fa4", 2)}${ridge([112, 116, 124, 140, 144, 153, 148, 140, 135, 122, 111], "#224580", 2)}${ridge([128, 136, 146, 151, 161, 165, 159, 149, 145, 128, 119], "#112e60", 1)}${rep(
    210,
    (i) => {
      let x = i * 1.8,
        y = 167 - Math.abs(x - 180) * 0.22,
        h = rnd() * 13 + 2;
      return `<path fill="#112e60" d="M${x} ${y - h}l2 ${h + 6}h-4Z"/>`;
    },
  )}<path d="M176 71q4-1 6 3 1-4 6-5m9-11q4 0 6 3 0-4 5-4m-4 23q3-1 5 2 1-3 4-4" stroke="#284579" fill="none" stroke-width="1.3"/>`,
);
const hills = svg(
  340,
  154,
  `<circle cx="275" cy="86" r="56" fill="#ffbd79"/><circle cx="275" cy="86" r="43" fill="#ffde94"/><path fill="#faa65e" d="M140 154 239 79l31 23 55-34 40 21v70z"/><path fill="#ea6939" d="m130 154 52-14 74-63 35 44 44-23 15 24v40z"/><path fill="#ac3e29" d="m192 154 64-77-15 40 16 10-18 16 101-34v52z"/><path stroke="#6f3420" stroke-width="2" d="M256 78V35"/><path fill="#ee4f32" d="M257 35q10-6 17 0t18 0l-1 17q-7 7-18 1t-16-1z"/><path fill="#fff" opacity=".75" d="M185 65q7-12 17-7 8-21 25 0 8-2 9 7z"/>`,
);
function spark(i, large = false) {
  let c = ["#6eabff", "#5ee5bc", "#be9dfd"][i],
    a = [
      "0,26 5,22 9,25 14,18 18,17 21,21 27,17 31,7 34,11 39,15 43,12 47,20 52,17 58,19 63,9 69,13 72,6 77,16 83,20 87,13 93,16 100,9",
      "0,25 7,23 12,14 18,19 23,19 31,15 38,16 41,10 45,14 52,11 55,17 62,13 67,16 72,11 76,14 83,7 90,10 96,6 100,9",
      "0,25 8,25 14,20 18,24 24,22 31,7 38,25 46,22 50,19 54,24 62,20 68,9 73,19 78,17 81,25 86,24 93,12 100,21",
    ][i];
  return `<svg viewBox="0 0 100 32" preserveAspectRatio="none" style="${large ? "width:100%;height:105px" : ""}"><defs><linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><polygon points="0,33 ${a} 100,33" fill="url(#g${i})"/><polyline points="${a}" fill="none" stroke="${c}" stroke-width="${large ? ".8" : "1.65"}" stroke-linejoin="round"/></svg>`;
}
