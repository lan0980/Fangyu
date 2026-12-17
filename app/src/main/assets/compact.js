// Management groups retain their expanded state while changing module settings.
let showSpare = false;
function managementPage() {
  const active = [], spare = [];
  for (const k of installed) {
    const n = cards.filter(c => c.k === k).length;
    const status = off.has(k) ? "已停用" : n ? n + " 张" : catalog[k][5] ? "自建" : "";
    (n ? active : spare).push(
      B("about:" + k, icon(k) + "<b>" + esc(catalog[k][0]) + "</b><small>" +
        status + "</small>" + I("arrow", 15), "moduleLine"));
  }
  const group = rows => '<div class="list">' + rows.join("") + '</div>';
  return '<div class="between manageTitle"><h3>已添加卡片 · ' + active.length +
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
    c.habits ||= [];
    c.habitIndex = c.habits.push({name, goal, history:[]});
  } else Object.assign(activeHabit(c), {name, goal});
  paint();
  details(c);
}
function flipEntry(c, dir) {
  if (!c || edit) return;
  const type = kind(c.k);
  if (type === "server") return flipHost(c, dir);
  const count = type === "gear" ? c.devices?.length : (c.habits?.length || 0) + 1;
  if (!(count > 1)) return;
  const key = type === "gear" ? "featured" : "habitIndex";
  c[key] = ((c[key] || 0) + dir + count) % count;
  persist();
  const face = page.querySelector('[data-card="' + c.id + '"] .deck');
  if (!face) return;
  transitionEntry(face, type === "gear" ? gearCard(c).body : habitFace(c), dir);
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
  for (const child of face.children) enterEntry(child, dir);
  face.animate([
    {boxShadow:"inset 0 " + (dir * -5) + "px 0 #80baffaa"},
    {boxShadow:"inset 0 0 0 transparent"}
  ], {duration:460,easing:"ease-out"});
}

// Keep the original form controls, including their min/max and input listeners.
function openCalendar(input) {
  if ($("#calendar")) return;
  const now = isoDay(today()), min = input.min || "0001-01-01", max = input.max || "9999-12-31";
  const value = input.value || now;
  let selected = value < min ? min : value > max ? max : value;
  let [year, month] = selected.split("-").map(Number);
  const two = n => String(n).padStart(2,"0");
  const prefix = () => String(year).padStart(4,"0") + "-" + two(month);
  const box = document.createElement("dialog");
  box.id = "calendar";
  box.setAttribute("aria-label","选择日期");
  box.innerHTML = '<div class="between"><button aria-label="上个月">‹</button><label><input aria-label="年份" type="number" min="1" max="9999" inputmode="numeric"> 年</label><b></b><button aria-label="下个月">›</button></div>' +
    '<div class="monthGrid"></div><div class="between"><button>取消</button><button>今天</button><button class="pill blue">确定</button></div>';
  const [prev,next,cancel,todayBtn,ok] = box.querySelectorAll("button");
  const y = box.querySelector("input"), grid = box.querySelector(".monthGrid");
  function render() {
    y.value = year;
    box.querySelector("b").textContent = month + " 月";
    const key = prefix(), start = new Date(key + "-01T00:00:00Z");
    const offset = (start.getUTCDay()+6)%7;
    start.setUTCMonth(month,0);
    prev.disabled = key <= min.slice(0,7);
    next.disabled = key >= max.slice(0,7);
    todayBtn.disabled = now < min || now > max;
    ok.disabled = selected.slice(0,7) !== key;
    grid.innerHTML = Array.from("一二三四五六日", s => "<small>" + s + "</small>").join("") +
      rep(start.getUTCDate(), i => {
        const day = key + "-" + two(i+1);
        return '<button data-day="' + day + '" aria-pressed="' + (day === selected) +
          '" style="grid-column:' + ((offset+i)%7+1) + '"' +
          (day < min || day > max ? " disabled" : "") + ">" + (i+1) + "</button>";
      });
  }
  function move(dir) {
    month += dir;
    if (month < 1) {year--; month=12;}
    if (month > 12) {year++; month=1;}
    render();
  }
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  y.onchange = () => {
    if (y.validity.valid && y.value) {
      year = Math.min(+max.slice(0,4), Math.max(+min.slice(0,4), y.valueAsNumber));
      if (prefix() < min.slice(0,7)) month = +min.slice(5,7);
      if (prefix() > max.slice(0,7)) month = +max.slice(5,7);
    }
    render();
  };
  grid.onclick = e => { if(e.target.dataset.day) {selected = e.target.dataset.day; render();} };
  todayBtn.onclick = () => { selected=now; [year,month]=now.split("-").map(Number); render(); };
  cancel.onclick = () => box.close();
  ok.onclick = () => {
    box.close();
    input.value = selected;
    for (const event of ["input","change"]) input.dispatchEvent(new Event(event,{bubbles:true}));
  };
  document.body.append(box);
  box.onclose = () => box.remove();
  render();
  box.showModal();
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
function setupSpeed(controls, values, refresh) {
  controls.insertAdjacentHTML("afterend",
    '<div class="speedPanel">' + deviceView("network") + wifiControl() +
    '<div class="speedMeter"><strong id="rate">— Mbps</strong><div id="trace" aria-hidden="true"></div></div>' +
    '<small role="status" id="speedMessage">仅点击后测速 · Cloudflare · 最多约 8 MB 流量</small>' +
    '<button class="btn blue full" id="testSpeed">开始测速</button></div>');
  const button = $("#testSpeed"), message = $("#speedMessage"), rate = $("#rate"), trace = $("#trace");
  if (!window.Fangyu?.testSpeed) {
    button.disabled = true;
    message.textContent = "请在方屿安卓版中测速";
    return;
  }
  button.onclick = () => {
    if (pendingSpeed) return;
    const id = ++speedSerial;
    const timer = setTimeout(() => {
      window.Fangyu?.cancelSpeed?.(id);
      window.speedResult(id, 0);
    }, 15000);
    pendingSpeed = {id, values, button, message, rate, trace, timer, refresh, samples:[]};
    values.b = "";
    trace.replaceChildren();
    rate.textContent = "连接中…";
    button.disabled = true;
    button.textContent = "测速中…";
    message.textContent = "正在连接 Cloudflare，最多约 8 MB 流量";
    refresh();
    try { window.Fangyu.testSpeed(id); }
    catch { window.speedResult(id, 0); }
  };
}
function showRate(test, speed) {
  const {values, rate, trace, samples} = test;
  values.b = speed.toFixed(speed < 1 ? 3 : 2);
  rate.textContent = Number(values.b) + " Mbps";
  samples.push(speed);
  const peak = Math.max(...samples);
  trace.innerHTML = samples.map(v => '<i style="height:'+Math.max(5,v/peak*100)+'%"></i>').join("");
  test.refresh();
}
window.speedProgress = (id, speed, ms) => {
  const t = pendingSpeed;
  if (t?.id !== id || !Number.isFinite(speed) || speed <= 0) return;
  t.message.textContent = "实时均速 · " + (ms/1000).toFixed(1) + " 秒 · " + (speed/8).toFixed(2) + " MB/s";
  showRate(t, speed);
};
window.speedResult = (id, speed) => {
  const t = pendingSpeed;
  if (t?.id !== id) return;
  clearTimeout(t.timer);
  pendingSpeed = null;
  t.button.disabled = false;
  t.button.textContent = "重新测速";
  if (!Number.isFinite(speed) || speed <= 0) {
    t.values.b = "";
    t.trace.replaceChildren();
    t.rate.textContent = "— Mbps";
    t.message.textContent = "测速未完成，请检查网络后重试";
    t.refresh();
    return;
  }
  t.message.textContent = "实测均速 " + (speed/8).toFixed(2) + " MB/s · 实际用时受下载源影响";
  showRate(t, speed);
};
