// Management groups retain their expanded state while changing module settings.
let showSpare = false;
function managementPage() {
  const active = [], spare = [];
  const hidden = cards.filter(c => c.hidden).map(c => B((off.has(c.k) ? "about:" + c.k : "restore:" + c.id),
    icon(c.k) + "<b>" + esc(c.name) + "</b><small>" + (off.has(c.k) ? "先启用模块" : "恢复到桌面") + "</small>" + I("arrow",15), "moduleLine"));
  for (const k of installed) {
    const n = cards.filter(c => c.k === k).length;
    const status = off.has(k) ? "已停用" : n ? n + " 张" : catalog[k][5] ? "自建" : "";
    (n ? active : spare).push(
      B("about:" + k, icon(k) + "<b>" + esc(catalog[k][0]) + "</b><small>" +
        status + "</small>" + I("arrow", 15), "moduleLine"));
  }
  const group = rows => '<div class="list">' + rows.join("") + '</div>';
  return (hidden.length ? '<h3 class="gap">已隐藏 · ' + hidden.length + "</h3>" + group(hidden) : "") +
    '<div class="between manageTitle"><h3>已添加卡片 · ' + active.length +
    '</h3>' + B("pick", I("plus", 16) + " 添加卡片", "pill") + '</div>' +
    (active.length ? group(active) : '<p class="sub">暂无桌面卡片</p>') +
    (spare.length ? '<details id="spare"' + (showSpare || !active.length ? " open" : "") +
      '><summary>暂无卡片 · ' + spare.length + '</summary>' + group(spare) + '</details>' : "") +
    '<div class="between manageTitle"><small>已安装 ' + installed.length +
    ' 个模块</small>' + B("tab:store", "浏览工具箱", "link") + '</div>';
}
document.addEventListener("toggle", e => {
  if (e.target.id === "spare") showSpare = e.target.open;
}, true);

// Keep the first habit on the original card for compatibility with old saves.
function activeHabit(c) {
  return c.habits?.[c.habitIndex - 1] || c;
}
function entryButton(c, index, count) {
  return B("nextEntry:" + c.id, ((index || 0) + 1) + "/" + count + " ›",
    "entryNext", "切换到下一项");
}
function habitFace(c) {
  const h = activeHabit(c);
  return '<div class="between habitTitle"><h3>' + I("habit", 17) + esc(h.name) + '</h3>' +
    (c.habits?.length ? entryButton(c, c.habitIndex, c.habits.length + 1) : "") +
    '</div><div class="week">' + marks(h) + '</div>' +
    B("mark:" + c.id, h.history.includes(today()) ? "今日已打卡" : "今日打卡", "pill");
}
function habitDetails(c) {
  const h = activeHabit(c);
  const all = [c, ...(c.habits || [])];
  return '<div class="habitTabs">' + all.map((v, i) =>
      B("chooseHabit:" + c.id + ":" + i, esc(v.name), v === h ? "pill blue" : "pill")
    ).join("") + B("newHabit:" + c.id, "＋ 添加习惯", "pill") +
    '</div><div class="habitPanel">' + marks(h) +
    B("mark:" + c.id, h.history.includes(today()) ? "撤销今日打卡" : "今日打卡", "btn blue full") +
    '<div class="between"><small>' + (all.length > 1 ? "桌面上下滑动切换" : "每项独立记录") + '</small>' +
    B("editHabit:" + c.id, "编辑习惯", "link") + '</div></div>';
}
function habitEditor(c, adding) {
  const h = adding ? {name:"",goal:5} : activeHabit(c);
  sheet(adding ? "添加习惯" : "编辑习惯",
    '<label>习惯名称<input class="field" id="label" maxlength="16" placeholder="例如 阅读" value="' +
    esc(h.name) + '"></label><label>每七天目标（天）<input class="field" type="number" min="1" max="7" id="amount" value="' +
    h.goal + '"></label><div class="grid2">' + B("detail:" + c.id, "取消", "btn") +
    B("saveHabit:" + c.id + (adding ? ":new" : ""), "保存", "btn blue") + '</div>' +
    (!adding && c.habits?.length ? B("deleteHabit:" + c.id, "删除此习惯", "tiny") : ""), "habit");
}
function saveHabit(c, adding) {
  const name = $("#label").value.trim(), goal = $("#amount").valueAsNumber;
  validate({type:"habit", title:name, goal});
  if (adding) {
    if (!c.habits) c.habits = [];
    c.habitIndex = c.habits.push({name, goal, history:[]});
  } else Object.assign(activeHabit(c), {name, goal});
  paint();
  details(c);
}
function flipEntry(c, dir) {
  if (!c || edit) return;
  const type = kind(c.k);
  if (type === "server") return flipHost(c, dir);
  const count = type === "gear" ? gearPages(c) : (c.habits?.length || 0) + 1;
  if (!(count > 1)) return;
  const key = type === "gear" ? "gearPage" : "habitIndex";
  c[key] = ((c[key] || 0) + dir + count) % count;
  persist();
  const face = page.querySelector('[data-card="' + c.id + '"] .deck');
  if (!face) return;
  const gear = type === "gear" && gearCard(c);
  if (gear) face.classList.toggle("overview", gear.cls.includes("overview"));
  transitionEntry(face, gear ? gear.body : habitFace(c), dir);
}

function enterEntry(el, dir) {
  if (!el || reducedMotion.matches) return;
  el.animate?.([
    {transform:"translateY(" + dir * 46 + "px) scale(.96)", opacity:0},
    {opacity:1, offset:.72},
    {transform:"none", opacity:1}
  ], {duration:330,easing:"cubic-bezier(.2,.72,.2,1)"});
}
function transitionEntry(face, html, dir) {
  face.innerHTML = html;
  if (reducedMotion.matches) return;
  // 连续点按时固定页码和打卡按钮，只让习惯名称和记录滑入。
  const moving = face.classList.contains("habit")
    ? face.querySelectorAll(".habitTitle h3, .week")
    : face.children;
  for (const child of moving) enterEntry(child, dir);
  face.animate([
    {boxShadow:"inset 0 " + (dir * -5) + "px 0 #80baffaa"},
    {boxShadow:"inset 0 0 0 transparent"}
  ], {duration:460,easing:"ease-out"});
}

// Keep the original form controls, including their min/max and input listeners.
function openCalendar(input) {
  if ($("#calendar")) return;
  const now = isoDay(today()), min = input.min || "0001-01-01", max = input.max || "9999-12-31";
  if (max < min) return toast("请先检查日期范围");
  const parse = s => s.split("-").map(Number);
  const lower = parse(min), upper = parse(max);
  let parts = parse(input.value || now);
  const box = document.createElement("dialog");
  box.id = "calendar";
  box.setAttribute("aria-label","选择日期");
  box.innerHTML = '<div class="between"><strong>选择日期</strong><small></small></div>' +
    '<div class="wheels">' + ["年","月","日"].map(unit =>
      '<div tabindex="0" role="spinbutton" aria-label="' + unit + '"><div></div></div>').join("") +
    '</div><div class="between"><button>取消</button><button>今天</button><button class="pill blue">确定</button></div>';
  const [cancel, todayBtn, ok] = box.querySelectorAll("button");
  const wheels = [...box.querySelector(".wheels").children], step = 40;
  const iso = () => parts.map((n,i) => String(n).padStart(i ? 2 : 4,"0")).join("-");
  function render(source = -1) {
    let atMin = true, atMax = true;
    wheels.forEach((wheel,i) => {
      const [year,month] = parts;
      const days = [31,year%4 || (!(year%100) && year%400) ? 28 : 29,31,30,31,30,31,31,30,31,30,31];
      const low = atMin ? lower[i] : 1;
      const high = atMax ? upper[i] : [9999,12,days[month-1]][i];
      const n = parts[i] = Math.max(low,Math.min(high,parts[i]));
      atMin = atMin && n === lower[i];
      atMax = atMax && n === upper[i];
      wheel.setAttribute("aria-valuemin",low);
      wheel.setAttribute("aria-valuemax",high);
      wheel.setAttribute("aria-valuenow",n);
      wheel.low = low;
      // Virtualize the year column even when the form accepts years 1–9999.
      const track = wheel.firstChild;
      track.style.height = (high-low+5)*step + "px";
      let html = "";
      for (let v = Math.max(low,n-6); v <= Math.min(high,n+6); v++)
        html += '<span aria-hidden="true" data-n="'+v+'" class="'+(v === n ? "chosen" : "")+'" style="top:'+
          (v-low+2)*step+'px">'+v+"年月日"[i]+'</span>';
      if (track.innerHTML !== html) track.innerHTML = html;
      if (source !== i) wheel.scrollTop = (n-low)*step;
    });
    box.querySelector("small").textContent = iso();
  }
  wheels.forEach((wheel,i) => {
    wheel.onscroll = () => {
      const n = wheel.low + Math.round(wheel.scrollTop/step);
      if (parts[i] !== n) { parts[i] = n; render(i); }
      clearTimeout(wheel.settle);
      wheel.settle = setTimeout(() => wheel.scrollTop = (parts[i]-wheel.low)*step, 120);
    };
    wheel.onclick = e => {
      if (e.target.dataset.n) { parts[i] = +e.target.dataset.n; render(); }
    };
    wheel.onkeydown = e => {
      const move = {ArrowUp:-1,ArrowDown:1,PageUp:-10,PageDown:10}[e.key];
      if (!move) return;
      e.preventDefault();
      parts[i] += move;
      render();
    };
  });
  todayBtn.disabled = now < min || now > max;
  todayBtn.onclick = () => { parts = parse(now); render(); };
  cancel.onclick = () => box.close();
  ok.onclick = () => {
    box.close();
    input.value = iso();
    for (const event of ["input","change"]) input.dispatchEvent(new Event(event,{bubbles:true}));
  };
  document.body.append(box);
  box.onclose = () => {
    wheels.forEach(w => clearTimeout(w.settle));
    box.remove();
  };
  box.showModal();
  render();
}
function interceptDate(e) {
  if (!e.target.matches?.('input[type="date"]:enabled') || typeof HTMLDialogElement === "undefined") return;
  if (e.type === "keydown" && !["Enter"," "].includes(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  openCalendar(e.target);
}
document.addEventListener("click",interceptDate,true);
document.addEventListener("keydown",interceptDate,true);

// SSIDs and carrier names stay in the in-memory device snapshot.
function wifiControl() {
  queueMicrotask(() => {
    refreshWifiControl();
    pollDevice(true);
  });
  return '<div id="wifiControl" hidden></div>';
}
function refreshWifiControl() {
  $("#limits")?.syncNetwork?.();
  const box = $("#wifiControl"), d = snapshot.network;
  if (!box) return;
  box.hidden = d?.kind !== "Wi-Fi" || !!d.name || !window.Fangyu?.requestWifiName;
  if (box.hidden) return;
  box.innerHTML = d.namePermission
    ? "<small>系统未提供网络名称，可检查系统定位开关。</small>"
    : B("wifiName", "显示 Wi-Fi 名称", "pill") +
      (box.dataset.asked
        ? "<small>未获得精确位置权限，可在系统设置中授权。</small>"
        : "<small>可选，需允许前台精确位置。名称仅在本机显示。</small>");
}
window.refreshNetwork = (afterPermission = false) => {
  const box = $("#wifiControl");
  if (afterPermission && box) box.dataset.asked = "yes";
  pollDevice(true);
};

let speedSerial = 0, pendingSpeed;
function cancelSpeed() {
  if (!pendingSpeed) return;
  const { id, timer } = pendingSpeed;
  pendingSpeed = null;
  clearTimeout(timer);
  window.Fangyu?.cancelSpeed?.(id);
}

function speedLine(samples, duration) {
  if (!Array.isArray(samples) || !samples.length) return "";
  const points = samples.slice(-128).filter(p => Array.isArray(p) && p.every(Number.isFinite));
  if (!points.length) return "";
  const top = Math.max(.001, ...points.map(p => p[1]));
  let path = "M0 48";
  for (const [time, rate] of points) {
    const x = Math.min(300, time * 300 / duration), y = 48 - rate / top * 44;
    path += " L" + x.toFixed(2) + " " + y.toFixed(2);
  }
  const end = path.split(" L").pop().split(" ");
  return '<svg class="speedLine" viewBox="0 0 300 52" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M0 4H300M0 26H300M0 48H300" fill="none" stroke="currentColor" opacity=".16" stroke-dasharray="3 4"/>' +
    '<path d="' + path + 'V50H0Z" fill="currentColor" opacity=".1"/>' +
    '<path d="' + path + '" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' +
    '<circle cx="'+end[0]+'" cy="'+end[1]+'" r="3" fill="currentColor"/></svg>';
}
function speedNumber(n) {
  return Number(n.toFixed(n < 1 ? 3 : 2));
}
function setupSpeed(controls, values, refresh) {
  controls.insertAdjacentHTML("afterend",
    '<div class="speedPanel">' + deviceView("network") + wifiControl() +
    '<div class="units" id="speedModes" role="group" aria-label="测速时长"><button data-sec="60" aria-pressed="true">标准 60 秒</button><button data-sec="30" aria-pressed="false">快速 30 秒</button></div>' +
    '<div class="speedMeter"><strong id="rate">— Mbps</strong><small id="elapsed">0 / 60 秒</small></div>' +
    '<div class="between"><b id="liveEstimate"></b><small id="speedSource"></small></div><div id="trace" aria-hidden="true"></div><div class="between"><small id="peak">峰值 —</small><small id="steady">稳定均速 —</small></div>' +
    '<div class="between"><small>流量上限</small><div class="units" id="limits" role="group" aria-label="测试数据上限"><button data-mb="500">500 MB</button><button data-mb="2000">2 GB</button><button data-mb="8000">8 GB</button></div></div>' +
    '<small role="status" id="speedMessage"></small><button class="btn blue full" id="testSpeed">开始测速</button></div>');
  const button = $("#testSpeed"), message = $("#speedMessage"), rate = $("#rate"), trace = $("#trace");
  const modes = [...$("#speedModes").children], limits = [...$("#limits").children];
  const metered = () => !!snapshot.network?.metered || snapshot.network?.kind === "移动网络";
  const defaultLimit = () => snapshot.network?.validated && !metered() ? 8000 : 500;
  let seconds = 60, limit = defaultLimit(), armed = false, customLimit = false;
  const options = [...modes, ...limits];
  let hasResult = false;
  function select(keepResult = false) {
    armed = false;
    for (const b of options) b.setAttribute("aria-pressed", b.dataset.sec ? +b.dataset.sec === seconds : +b.dataset.mb === limit);
    if (keepResult) return;
    hasResult = false;
    button.textContent = "开始测速";
    if (!values.samples?.length) $("#elapsed").textContent = "0 / " + seconds + " 秒";
    message.textContent = "使用 Cloudflare，最多下载 " + (limit < 1000 ? "500 MB" : limit/1000 + " GB") + " 测试数据，达到上限会提前停止。";
  }
  for (const b of options) b.onclick = () => {
    if (b.dataset.sec) seconds = +b.dataset.sec;
    else { customLimit = true; limit = +b.dataset.mb; }
    select();
  };
  $("#limits").syncNetwork = () => {
    if (pendingSpeed || customLimit || limit === defaultLimit()) return;
    limit = defaultLimit();
    select(!armed && hasResult);
  };
  select();
  if (values.samples?.length && values.b) {
    trace.innerHTML = speedLine(values.samples,values.seconds);
    $("#elapsed").textContent = "上次 · " + values.seconds + " 秒";
    rate.textContent = values.b + " Mbps";
    $("#peak").textContent = "峰值 " + values.peak + " Mbps";
    $("#steady").textContent = "稳定均速 " + values.b + " Mbps";
    $("#speedSource").textContent = "上次测速估算";
  }
  if (!window.Fangyu?.testSpeed) {
    button.disabled = true;
    message.textContent = "请在方屿安卓版中测速";
    return;
  }
  function clearReadings() {
    trace.textContent = "";
    $("#peak").textContent = "峰值 —";
    $("#steady").textContent = "稳定均速 —";
    $("#elapsed").textContent = "0 / " + seconds + " 秒";
  }
  button.onclick = () => {
    if (pendingSpeed) {
      const id = pendingSpeed.id;
      window.Fangyu.cancelSpeed?.(id);
      return window.speedResult(id, -4);
    }
    if (metered() && !armed) {
      armed = true;
      button.textContent = "确认使用流量测速";
      message.textContent = "当前网络可能计费，本次最多下载 " + limit + " MB 测试数据，可能产生流量费用。";
      return;
    }
    const id = ++speedSerial;
    const timer = setTimeout(() => {
      window.Fangyu?.cancelSpeed?.(id);
      window.speedResult(id, 0);
    }, (seconds+18)*1000);
    hasResult = true;
    pendingSpeed = {id, seconds, values, button, message, rate, trace, timer, refresh, clearReadings, options, samples:[], peak:0};
    values.b = "";
    values.samples = [];
    $("#speedSource").textContent = "当前网络";
    clearReadings();
    rate.textContent = "连接中…";
    options.forEach(b => b.disabled = true);
    button.textContent = "停止测速";
    message.textContent = "正在连接 Cloudflare，收到数据后开始计时";
    refresh();
    try { window.Fangyu.testSpeed(id, seconds, limit, armed); }
    catch { window.speedResult(id, 0); }
    armed = false;
  };
}
window.speedProgress = (id, speed, ms, stable = 0, bytes = 0) => {
  const t = pendingSpeed;
  if (t?.id !== id || !Number.isFinite(speed) || speed < 0 || !(ms > 0)) return;
  const seconds = Math.min(ms/1000,t.seconds);
  t.samples.push([seconds,speedNumber(speed)]);
  if (ms - (t.previous || 0) >= 400) t.peak = Math.max(t.peak,speed);
  t.previous = ms;
  t.trace.innerHTML = speedLine(t.samples,t.seconds);
  t.rate.textContent = speedNumber(speed) + " Mbps";
  $("#elapsed").textContent = Math.floor(seconds) + " / " + t.seconds + " 秒";
  $("#peak").textContent = "峰值 " + speedNumber(t.peak) + " Mbps";
  $("#steady").textContent = stable > 0 ? "稳定均速 " + speedNumber(stable) + " Mbps" : "升速中…";
  t.message.textContent = (speed/8).toFixed(2) + " MB/s · 已接收 " + (bytes/1e6).toFixed(1) + " MB";
  t.values.b = String(speedNumber(stable || speed));
  t.refresh();
};
window.speedResult = (id, speed) => {
  const t = pendingSpeed;
  if (t?.id !== id) return;
  clearTimeout(t.timer);
  pendingSpeed = null;
  t.options.forEach(b => b.disabled = false);
  t.button.textContent = "重新测速";
  if (!Number.isFinite(speed) || speed <= 0) {
    t.values.b = "";
    t.clearReadings();
    $("#speedSource").textContent = "未完成";
    t.rate.textContent = "— Mbps";
    t.message.textContent = ({
      "-2":"已达流量上限，未完成全程测速。可调高上限或选快速模式。",
      "-3":"网络已切换或需要确认流量，请重新测速。",
      "-4":"已停止，未保存本次测速。"
    })[speed] || "测速未完成，请检查网络后重试";
    // 测速期间收到的网络读数可能早于停止通知，先同步上限，再补读切换后的网络。
    $("#limits").syncNetwork();
    if (speed === -3) pollDevice(true);
  } else {
    Object.assign(t.values,{b:String(speedNumber(speed)),samples:t.samples,seconds:t.seconds,peak:speedNumber(t.peak)});
    $("#speedSource").textContent = "本次稳定均速";
    t.rate.textContent = t.values.b + " Mbps";
    t.message.textContent = "稳定均速 " + (speed/8).toFixed(2) + " MB/s · 已排除开头约 3 秒，实际耗时受下载源影响";
  }
  t.refresh();
};
