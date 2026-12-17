const deskColors = {
  mist: "晨雾",
  mint: "松风",
  lilac: "藤花",
  sand: "杏霞",
  stone: "岩灰",
};
function deskPrefs(raw) {
  const bounded = (v, min, max, base) =>
    Number.isInteger(v) && v >= min && v <= max ? v : base;
  return {
    title:
      (typeof raw?.title === "string" &&
        Array.from(raw.title.trim()).slice(0, 10).join("")) ||
      "我的桌面",
    tint: Object.keys(deskColors).includes(raw?.tint) ? raw.tint : "mist",
    radius: bounded(raw?.radius, 14, 32, 24),
    gap: bounded(raw?.gap, 13, 22, 13),
  };
}
let deskStyle = deskPrefs();
function applyDesk(node, prefs) {
  node.dataset.tint = prefs.tint;
  node.style.setProperty("--desk-gap", prefs.gap + "px");
  node.style.setProperty("--desk-radius", prefs.radius + "px");
}
function syncPersonal() {
  applyDesk($("#app"), deskStyle);
}
function designSheet() {
  let tint = deskStyle.tint;
  const slider = (key, label, min, max) =>
    `<label class="designRange"><span class="between">${label}<output id="show-${key}"></output></span><input type="range" id="design-${key}" min="${min}" max="${max}"/></label>`;
  sheet(
    "自定义桌面",
    `<div id="sampleDesk"><strong></strong><div><i>${I("clock", 19)} ${hm()}</i><i>${I("timer", 19)} 专注</i><i>${I("todo", 19)} 清单</i></div></div>
 <div id="designForm"><label>桌面标题<input id="deskTitle" class="field" maxlength="10" placeholder="我的桌面"></label>
 <div class="tints" role="group" aria-label="背景配色">${Object.entries(
   deskColors,
 )
   .map(
     ([k, name]) =>
       `<button data-tint="${k}" aria-pressed="false"><i>${I("check", 16)}</i>${name}</button>`,
   )
   .join("")}</div>
 ${slider("radius", "卡片圆角", 14, 32)}${slider("gap", "卡片间距", 13, 22)}
 <div class="grid2"><button class="btn" id="resetDesign">恢复默认外观</button><button class="btn blue" id="saveDesign">保存外观</button></div></div>`,
  );
  const sample = $("#sampleDesk"),
    form = $("#designForm"),
    title = $("#deskTitle"),
    radius = $("#design-radius"),
    gap = $("#design-gap");
  function preview() {
    const next = deskPrefs({
      tint,
      title: title.value,
      radius: +radius.value,
      gap: +gap.value,
    });
    applyDesk(sample, next);
    sample.querySelector("strong").textContent = next.title;
    form
      .querySelectorAll("[data-tint]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.tint === tint));
    $("#show-radius").textContent = next.radius + " px";
    $("#show-gap").textContent = next.gap + " px";
    return next;
  }
  function populate(prefs) {
    tint = prefs.tint;
    title.value = prefs.title;
    radius.value = prefs.radius;
    gap.value = prefs.gap;
    preview();
  }
  form.oninput = preview;
  form.querySelectorAll("[data-tint]").forEach(
    (b) =>
      (b.onclick = () => {
        tint = b.dataset.tint;
        preview();
      }),
  );
  $("#resetDesign").onclick = () => populate(deskPrefs());
  $("#saveDesign").onclick = () => {
    deskStyle = preview();
    paint();
    toast(storageError ? "无法保存，请检查存储空间" : "已保存桌面外观");
  };
  populate(deskStyle);
}

catalog.goal = [
  "目标进度",
  "为阅读、练习或项目设置里程碑",
  "效率",
  "#247664",
  "在本机保存目标名称和进度",
];
paths.goal = "M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l8-8m0 0h-4m4 0v4";
function goalCard(c) {
  const value = c.done ?? 0,
    total = c.total ?? 100;
  const progress = Math.floor((100 * value) / total);
  return {
    cls: "compact utility goal",
    body: `<h3 class="row">${I("goal", 18)}<span>${esc(c.name)}</span></h3><strong>${progress}%</strong><div class="goalTrack"><i style="width:${progress}%"></i></div><small>${esc(value)} / ${esc(total)} ${esc(c.unit || "")}${value === total ? " · 已达成" : ""}</small>`,
  };
}
function goalSheet(c) {
  sheet(
    "目标进度",
    `<div id="goalForm" class="panel"><label>目标名称<input id="goalName" class="field" maxlength="16" value="${esc(c.name)}"></label>
 <div class="grid2"><label>已完成<input class="field" id="goalDone" inputmode="numeric" maxlength="8" value="${esc(c.done ?? 0)}"></label><label>目标总量<input id="goalTotal" class="field" inputmode="numeric" maxlength="8" value="${esc(c.total ?? 100)}"></label></div>
 <label>单位（可选）<input class="field" id="goalUnit" maxlength="5" placeholder="页、次、公里…" value="${esc(c.unit || "")}"></label><small role="status" id="goalStatus"></small></div>
 <button class="btn full blue" id="saveGoal">保存进度</button>` +
      B("about:goal", "管理此模块", "btn full") +
      B("remove:" + c.id, "从桌面移除此卡片", "tiny"),
  );
  function validate() {
    const done = $("#goalDone").value,
      total = $("#goalTotal").value;
    const ok =
      [done, total].every((v) => /^\d{1,8}$/.test(v)) &&
      +total > 0 &&
      +done <= +total;
    $("#saveGoal").disabled = !ok;
    $("#goalStatus").textContent = ok
      ? "已完成 " + Math.floor((100 * done) / total) + "%"
      : "请填写整数，目标至少为 1，已完成不能超过目标。";
    return ok;
  }
  $("#goalForm").oninput = validate;
  $("#saveGoal").onclick = () => {
    if (!validate()) return;
    c.name = $("#goalName").value.trim() || "目标进度";
    c.done = +$("#goalDone").value;
    c.total = +$("#goalTotal").value;
    c.unit = $("#goalUnit").value.trim();
    paint();
    if (storageError) toast("无法保存，请检查存储空间");
  };
  validate();
}
