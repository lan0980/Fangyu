const catalog = {
  battery: [
    "电池状态",
    "电量、充电状态与电池温度",
    "设备",
    "#009a73",
    "读取本机电池报告",
  ],
  storage: [
    "存储空间",
    "查看内置总容量与可用空间",
    "设备",
    "#4468e5",
    "仅读取容量，不访问文件内容",
  ],
  memory: [
    "运行内存",
    "可用内存与系统总量",
    "设备",
    "#8d54de",
    "读取本机整体内存统计",
  ],
  network: [
    "网络状态",
    "连接类型与互联网可用性",
    "设备",
    "#1576da",
    "查看连接类型、无线网络制式或运营商。网络名称仅在授权且系统允许时显示",
  ],
  uptime: [
    "开机时长",
    "从本次启动开始计时",
    "设备",
    "#137f94",
    "读取含休眠的系统运行时间",
  ],
  phone: [
    "设备信息",
    "机型与 Android 版本",
    "设备",
    "#556781",
    "读取品牌和系统基本信息，不读取序列号",
  ],
  note: [
    "随手记",
    "一张便签，随时改写",
    "效率",
    "#b26a0d",
    "仅在应用内保存文字",
  ],
  habit: [
    "习惯打卡",
    "一张卡片记录多项习惯，上下滑动切换",
    "生活",
    "#108569",
    "在本机保存打卡日期",
  ],
  counter: [
    "计数器",
    "自定名称与每次增减的步长",
    "效率",
    "#cf5966",
    "本地保存数值",
  ],
  world: [
    "世界时钟",
    "跨时区查看当地日期和时间",
    "生活",
    "#4959cd",
    "使用系统时钟和时区表",
  ],
  watch: [
    "秒表",
    "开始、分段与暂停",
    "效率",
    "#047f97",
    "使用本地时间计算时长",
  ],
  calendar: [
    "月历",
    "翻月查看，点日期写日程",
    "生活",
    "#dc5c45",
    "独立日程，仅存本机，不读取系统日历",
  ],
  planet: [
    "星轨",
    "估算今天的月相和照明度",
    "生活",
    "#7456d7",
    "使用本地日期估算",
  ],
  water: [
    "饮水记录",
    "轻点一下，记录每一杯水",
    "生活",
    "#1689e3",
    "仅在本机记录杯数",
  ],
  day: ["纪念日", "重要日期与倒计时", "效率", "#fa713b", "仅读取系统日期"],
  server: [
    "服务器监控",
    "CPU、内存和上行速率",
    "设备",
    "#223859",
    "手动读取你指定的 HTTPS 指标地址",
  ],
  timer: [
    "专注计时",
    "可暂停的专注倒计时",
    "效率",
    "#385bf4",
    "使用本地计时器",
  ],
  cloud: [
    "城市天气",
    "当地天气、逐小时气温与降水概率",
    "生活",
    "#299ddc",
    "向 Open-Meteo 发送手选城市坐标，或授权后在前台发送大致位置",
  ],
  todo: [
    "今日清单",
    "记录和勾选今天的任务",
    "效率",
    "#bf8011",
    "仅在本机保存清单",
  ],
  clock: [
    "时钟与天气",
    "时钟、日期与城市天气",
    "生活",
    "#4073d2",
    "读取本机时钟，向 Open-Meteo 发送手选城市坐标，或授权后在前台发送大致位置",
  ],
};

const kind = (k) => catalog[k][5]?.type || k;
const appVersion = window.Fangyu?.appVersion?.() || "3.2-preview.11";
let updatePrefs = {
  accepted: false,
  enabled: true,
  beta: appVersion.includes("-preview."),
  last: 0,
  seen: "",
};
let updateChannel = appVersion.includes("-preview.") ? "preview" : "stable";
let appearance = "system";
let tab = "home",
  filter = "推荐",
  edit = false,
  mode = 0,
  seq = 5,
  installed = ["clock", "server", "timer", "todo", "habit", "world"],
  off = new Set(),
  cards = [],
  draft = { title: "项目上线", type: "day", days: 18 };
const templates = {
  day: "days",
  timer: "minutes",
  todo: "tasks",
  note: "text",
  counter: "step",
  habit: "goal",
  world: "city",
  water: "ml",
};
const date = () => new Date(),
  pad = (n) => String(n).padStart(2, "0"),
  hm = (d = date()) => pad(d.getHours()) + ":" + pad(d.getMinutes());
const today = (d = date()) =>
  Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
function md(day = today()) {
  let d = new Date(day * 86400000);
  return (
    d.getUTCMonth() +
    1 +
    "月" +
    d.getUTCDate() +
    "日  周" +
    "日一二三四五六"[d.getUTCDay()]
  );
}
function validate(v) {
  if (
    !v ||
    !Object.prototype.hasOwnProperty.call(templates, v.type) ||
    typeof v.type !== "string" ||
    typeof v.title !== "string" ||
    !v.title.trim() ||
    v.title.trim().length > 16
  )
    throw Error("请检查模板类型和标题（1～16 字）");
  const { type } = v,
    prop = templates[type],
    value = v[prop];
  if (Object.keys(v).some((k) => !["title", "type", prop].includes(k)))
    throw Error("含有不支持的字段");
  if (type === "note" && (typeof value !== "string" || value.length > 1000))
    throw Error("便签限 1000 字");
  if (type === "world" && !Object.prototype.hasOwnProperty.call(zones, value))
    throw Error("请从列表中选择城市");
  if (type === "world" && typeof value !== "string")
    throw Error("城市应为文字");
  if (
    type === "counter" &&
    (!Number.isInteger(value) || value < 1 || value > 9999)
  )
    throw Error("步长应为 1～9999 的整数");
  if (type === "habit" && (!Number.isInteger(value) || value < 1 || value > 7))
    throw Error("每周目标为 1～7 天");
  if (
    type === "water" &&
    (!Number.isInteger(value) || value < 1 || value > 2000)
  )
    throw Error("每杯容量限 1～2000 ml");
  if (type === "day" && (!Number.isInteger(value) || value < 0 || value > 9999))
    throw Error("天数应为 0～9999 的整数");
  if (type === "timer" && (!Number.isInteger(value) || value < 1 || value > 99))
    throw Error("计时应为 1～99 的整数分钟");
  if (
    type === "todo" &&
    (!Array.isArray(value) ||
      value.length > 20 ||
      !value.length ||
      value.some((t) => typeof t !== "string" || !t.trim() || t.length > 48))
  )
    throw Error("请填写 1～20 项任务，每项限 48 字");
  return {
    title: v.title.trim(),
    type,
    [prop]: type === "todo" ? value.map((t) => t.trim()) : value,
  };
}
function register(k, raw) {
  let def = validate(raw),
    a = catalog[def.type];
  catalog[k] = [def.title, "自建 · " + a[0], a[2], a[3], a[4], def];
}
function instance(k, id, name, def = catalog[k][5]) {
  let c = { id, k, name: name || def?.title || catalog[k][0] };
  switch (def?.type || k) {
    case "timer":
      c.duration = c.sec = (def?.minutes || 25) * 60;
      c.until = 0;
      break;
    case "day":
      c.target = today() + (def?.days ?? 30);
      break;
    case "todo":
      c.tasks = def
        ? [...def.tasks]
        : ["整理设计稿", "检查服务器", "阅读 20 分钟"];
      c.done = def ? [] : [0];
      break;
    case "note":
      c.text = def?.text || "";
      break;
    case "counter":
      c.count = 0;
      c.step = def?.step || 1;
      break;
    case "habit":
      c.history = [];
      c.goal = def?.goal || 5;
      break;
    case "world":
      c.city = def?.city || "伦敦";
      break;
    case "watch":
      c.start = 0;
      c.elapsed = 0;
      c.laps = [];
      break;
    case "calendar":
      c.entries = {};
      break;
    case "water":
      c.ml = def?.ml || 250;
      c.cups = 0;
      c.date = today();
      break;
    case "clock":
    case "cloud":
      c.auto = "ask";
      c.city = k === "cloud" ? "成都" : "重庆";
      break;
  }
  return c;
}
let addedId = null;
function add(k, name, top = true) {
  let c = instance(k, ++seq, name);
  if (top) {
    addedId = c.id;
    // Reserve a new slot after a custom layout without filling deliberate gaps.
    for (const cols of [2, 4]) {
      if (!cards.some((v) => v.grid?.[cols] != null)) continue;
      const entries = layout([...cards, c], cols);
      if (c.grid == null) c.grid = {};
      c.grid[cols] = entries[entries.length - 1].cell;
    }
  }
  top ? cards.unshift(c) : cards.push(c);
  return c;
}
const key = "fangyu.v1";
let storageError = false,
  lastSaved;
const hasFiles = !!window.Fangyu?.loadWorkspace;

function persist() {
  try {
    let defs = {};
    for (let k of installed) if (catalog[k][5]) defs[k] = catalog[k][5];
    const json = JSON.stringify({
      installed,
      off: [...off],
      seq,
      cards,
      defs,
      updateChannel,
      updatePrefs,
      channelBuild: appVersion,
      appearance,
      deskStyle,
    });
    if (json !== lastSaved) {
      if (hasFiles) {
        if (!window.Fangyu.saveWorkspace(json)) throw Error("写入失败");
      } else localStorage.setItem(key, json);
      lastSaved = json;
    }
    storageError = false;
  } catch {
    storageError = true;
  }
}
function restore() {
  const native = hasFiles ? window.Fangyu.loadWorkspace() : null;
  const raw = native ?? localStorage.getItem(key);
  if (raw === null) {
    installed.forEach((k) =>
      add(k, k === "server" ? "上海 · 云主机 01" : null, false),
    );
    return;
  }
  const saved = JSON.parse(raw);
  for (let [k, def] of Object.entries(saved.defs)) {
    if (!/^user[0-9]+$/.test(k)) throw Error();
    register(k, def);
  }
  const types = new Set(saved.installed),
    ids = new Set();
  if (
    !Number.isSafeInteger(saved.seq) ||
    saved.seq < 0 ||
    types.size !== saved.installed.length ||
    saved.installed.some(
      (k) => !Object.prototype.hasOwnProperty.call(catalog, k),
    ) ||
    saved.off.some((k) => !types.has(k))
  )
    throw Error();
  for (let c of saved.cards) {
    if (
      !types.has(c.k) ||
      !Number.isSafeInteger(c.id) ||
      ids.has(c.id) ||
      c.id > saved.seq ||
      typeof c.name !== "string"
    )
      throw Error();
    ids.add(c.id);
  }
  if (native != null) lastSaved = raw;
  deskStyle = deskPrefs(saved.deskStyle);
  installed = saved.installed;
  if (["system", "light", "dark"].includes(saved.appearance))
    appearance = saved.appearance;
  if (
    saved.channelBuild === appVersion &&
    ["stable", "preview"].includes(saved.updateChannel)
  )
    updateChannel = saved.updateChannel;
  const prefs = saved.updatePrefs;
  if (prefs) {
    updatePrefs.accepted = prefs.accepted === true;
    updatePrefs.enabled = prefs.enabled !== false;
    updatePrefs.beta =
      typeof prefs.beta === "boolean" ? prefs.beta : updatePrefs.beta;
    if (Number.isSafeInteger(prefs.last)) updatePrefs.last = prefs.last;
    if (typeof prefs.seen === "string") updatePrefs.seen = prefs.seen;
  }
  off = new Set(saved.off);
  seq = saved.seq;
  cards = saved.cards;
  if (hasFiles && native == null) {
    persist();
    if (!storageError && window.Fangyu.loadWorkspace() === lastSaved)
      localStorage.removeItem(key);
  }
}
function resetWater() {
  for (let c of cards)
    if (kind(c.k) === "water" && c.date !== today()) {
      c.cups = 0;
      c.date = today();
    }
}
function icon(k) {
  let a = catalog[k];
  return `<div class="icon" style="--symbol:${a[3]};color:${a[3]};background:${a[3]}18">${I(kind(k), 24)}</div>`;
}

function countdown(c) {
  const n = c.target - today();
  return `${hills}<h3>${esc(c.name)}</h3><div><span class="n">${n === 0 ? "今天" : Math.abs(n)}</span> ${n === 0 ? "" : n > 0 ? "天后" : "天前"}</div><small>${new Date(c.target * 86400000).getUTCFullYear()} 年 ${md(c.target)}</small>`;
}

function visibleCard(c) {
  return !c.hidden && !off.has(c.k);
}
