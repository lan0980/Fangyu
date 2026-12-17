const presets = {
  day: { title: "项目上线", type: "day", days: 18 },
  timer: { title: "午间阅读", type: "timer", minutes: 15 },
  todo: {
    title: "出门前",
    type: "todo",
    tasks: ["带上钥匙", "检查窗户", "带上雨伞"],
  },
  note: { title: "灵感便签", type: "note", text: "今天想到的第一件事…" },
  counter: { title: "完成组数", type: "counter", step: 1 },
  habit: { title: "睡前阅读", type: "habit", goal: 5 },
  world: { title: "伦敦时间", type: "world", city: "伦敦" },
  water: { title: "每天喝水", type: "water", ml: 250 },
};
const guidance = {
  day: [
    "目标天数",
    "从添加卡片当天算起，可填 0～9999 天。之后可在卡片中改日期。",
  ],
  timer: ["时长（分钟）", "填 1～99 的整数。可在桌面开始、暂停和重置。"],
  todo: ["初始任务", "每行一项，最多 20 项，每项限 48 字。桌面会展示前三项。"],
  note: ["便签内容", "最多 1000 字。保存后点卡片就能继续写。"],
  counter: ["每次增减", "填写 1～9999 的整数。每张卡片都从 0 开始。"],
  habit: ["七天目标", "填 1～7，代表最近七天计划打卡的天数。"],
  world: ["城市", "时间和日期随城市时区变化。模块名用于管理，桌面显示城市。"],
  water: ["每杯容量（毫升）", "填 1～2000，轻点记录一杯。每日按本地日期重置。"],
};
let imported = false;
function previewOf(def) {
  return draw(instance(def.type, 0, null, def));
}
function create() {
  const type = draft.type,
    prop = templates[type],
    [label, hint] = guidance[type];
  let form;
  if (mode === 2)
    form = `<div class="dropbox">${I("import", 32)}<h2>导入模块</h2><p>选择 JSON 或 ZIP。ZIP 根目录只放一个<br>module.json，解压后最大 256 KB。</p>${B("file", "选择文件", "btn full blue")}<div class="grid2">${B("download", "示例 JSON", "tiny")}${B("archive", "示例 ZIP", "tiny")}</div></div>`;
  else {
    const picker = `<div class="choices">${Object.keys(presets)
      .map((k) =>
        B("preset:" + k, icon(k) + catalog[k][0], type === k ? "chosen" : ""),
      )
      .join("")}</div>`;
    const control =
      type === "todo" || type === "note"
        ? `<textarea class="field" rows="3" id="value">${esc(type === "todo" ? draft.tasks.join("\n") : draft.text)}</textarea>`
        : type === "world"
          ? citySelect(draft.city, "value")
          : `<input type="number" class="field" inputmode="numeric" id="value" value="${draft[prop]}">`;
    form = `<div class="between"><h3>选择基础功能</h3><small>${mode ? "载入代码示例" : "8 种模板"}</small></div>${picker}
 <div class="panel">${mode ? `<div class="between"><b>模块定义</b><span class="tag">JSON</span></div><textarea id="draft" spellcheck="false" aria-label="模块配置">${esc(JSON.stringify(draft, null, 2))}</textarea><small>title 是名称，type 选择功能，${prop} 设置${label}。</small>` : `<label>模块名称<input class="field" maxlength="16" id="title" value="${esc(draft.title)}"></label><label>${label}${control}</label>`}
 <p class="sub">${hint}</p><div class="between">${B("example", "还原示例", "link")}${B("preview", I("check", 17) + "检查并预览", "btn blue")}</div></div>`;
  }
  return (
    `<div class="switch">${["手动编辑", "代码编辑", "文件导入"].map((s, i) => B("mode:" + i, s, i === mode ? "on" : "")).join("")}</div>` +
    form +
    (mode === 2 && !imported
      ? ""
      : `<div class="between group"><h2>卡片预览</h2><small id="previewTitle">${catalog[type][0]}</small></div><div class="preview" inert>${previewOf(draft)}</div><p id="feedback" class="sub">保存后可在「工具箱 → 管理」中找到，原文件可以移走。</p>
 ${mode === 2 ? B("revise", "编辑导入内容", "btn full") : ""}
 ${B("save", I("plus", 18) + "保存模块并添加到桌面", "btn full blue")}
 <div class="grid2 gap">${B("download", "导出 JSON")}${B("archive", "导出 ZIP")}</div>`)
  );
}
function parse() {
  if (mode === 2) return draft;
  if (mode === 1) return validate(JSON.parse($("#draft").value));
  const type = draft.type,
    val = $("#value").value;
  return validate({
    title: $("#title").value,
    type,
    [templates[type]]:
      type === "todo"
        ? val.trim().split("\n")
        : ["note", "world"].includes(type)
          ? val
          : val
            ? Number(val)
            : null,
  });
}
document.addEventListener("input", (e) => {
  if (
    tab !== "make" ||
    mode === 2 ||
    !["title", "value", "draft"].includes(e.target.id)
  )
    return;
  try {
    const def = parse();
    draft = def;
    $(".preview").innerHTML = previewOf(def);
    $("#previewTitle").textContent = catalog[def.type][0];
    $("#feedback").textContent = "预览已同步 · 仅在本机保存";
  } catch (err) {
    $("#feedback").textContent =
      err instanceof SyntaxError ? "请检查 JSON 格式" : err.message;
    $(".preview").textContent = $("#feedback").textContent;
  }
});
function download(def, archive = false) {
  const data = JSON.stringify(def, null, 2);
  if (window.Fangyu?.saveModule) return window.Fangyu.saveModule(data, archive);
  if (archive) return toast("请在安卓版导出 ZIP");
  const l = document.createElement("a");
  l.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  l.download = "fangyu-" + def.type + ".json";
  l.click();
  setTimeout(() => URL.revokeObjectURL(l.href), 1000);
}
window.receiveModule = (raw) => {
  if (tab !== "make" || mode !== 2) return;
  imported = false;
  try {
    if (typeof raw !== "string" || new TextEncoder().encode(raw).length > 256 * 1024) throw Error("配置不能超过 256 KB");
    draft = validate(JSON.parse(raw));
    imported = true;
    paint();
    toast("已读取，确认后保存");
  } catch {
    paint();
    toast("导入失败，请检查文件结构、大小和字段");
  }
};
$("#file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    window.receiveModule(f.size <= 256 * 1024 ? await f.text() : null);
  } finally {
    e.target.value = "";
  }
};
