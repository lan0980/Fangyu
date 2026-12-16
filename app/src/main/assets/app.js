function item(k, manage = false) {
  let a = catalog[k],
    has = installed.includes(k);
  return `<div class="item">${B("about:" + k, icon(k) + `<div style="min-width:0"><strong>${esc(a[0])}</strong><small>${manage ? (off.has(k) ? "已停用" : cards.filter((c) => c.k === k).length + " 张卡片 · " + (a[5] ? "自行创建" : "模块库")) : a[1]}</small></div>`, "row")}${B((manage ? "about:" : has ? "add:" : "install:") + k, manage ? I("arrow", 17) : has ? "添加" : "安装", manage ? "round muted" : "pill", "" + (manage ? "管理" : has ? "添加" : "安装") + a[0])}</div>`;
}
function search() {
  let s = $("#query").value;
  $("#results").innerHTML =
    Object.keys(catalog)
      .filter(
        (k) =>
          !catalog[k][5] &&
          (filter === "全部" || filter === catalog[k][2]) &&
          catalog[k].slice(0, 2).join("").includes(s),
      )
      .map((k) => item(k))
      .join("") ||
    '<p style="padding:22px 0" class="muted">暂时没有匹配的模块</p>';
}

const presets = {
  day: { title: "项目上线", type: "day", days: 18 },
  timer: { title: "午间阅读", type: "timer", minutes: 15 },
  todo: {
    title: "出门前",
    type: "todo",
    tasks: ["带上钥匙", "检查窗户", "带上雨伞"],
  },
};
let imported = false;
function create() {
  let type = draft.type;
  let form =
    mode === 2
      ? `<h3>导入本地模块</h3><p class="sub">选择方屿 JSON 配置，支持纪念日、专注计时、清单。只加载数据，文件上限 16 KB。</p>${B("file", I("import") + "选择文件", "btn full blue")}${B("download", imported ? "再次导出" : "下载示例文件", "tiny")}`
      : mode === 1
        ? `<div class="between"><h3 class="row">${I("code", 18)}编辑模块定义</h3><span class="tag">JSON</span></div><textarea id="draft" aria-label="模块配置" style="margin-top:14px;height:150px;font:14px/1.6 Consolas,monospace">${esc(JSON.stringify(draft, null, 2))}</textarea>`
        : `<label>模块类型<select id="type" class="field">${Object.keys(
            templates,
          )
            .map(
              (k) =>
                `<option value="${k}" ${k === type ? "selected" : ""}>${catalog[k][0]}</option>`,
            )
            .join(
              "",
            )}</select></label><label>模块名称<input class="field" maxlength="16" id="title" value="${esc(draft.title)}"></label>
 ${type === "todo" ? `<label>任务（每行一项）<textarea class="field" id="value" rows="3">${esc(draft.tasks.join("\n"))}</textarea></label>` : `<label>${type === "timer" ? "计时分钟数" : "距离目标的天数"}<input type="number" class="field" inputmode="numeric" id="value" value="${draft[templates[type]]}"></label>`}`;
  const preview = draw(instance(type, 0, null, draft));
  return (
    `<div class="switch">${["模板创建", "手写配置", "本地导入"].map((s, i) => B("mode:" + i, s, i === mode ? "on" : "")).join("")}</div><div class="panel">${form}${mode === 2 ? "" : `<div class="between">${B("example", "换个示例", "link")}${B("preview", I("check", 17) + "检查并预览", "btn blue")}</div>`}</div>` +
    (mode === 2 && !imported
      ? ""
      : `<div class="between group"><h2>卡片预览</h2><small>${catalog[type][0]}</small></div><div class="preview" inert>${preview}</div><p class="row sub">${I("check", 16)}仅本地运行，无需联网</p>${B("save", I("plus", 18) + "保存模块并添加到桌面", "btn full blue")}${mode === 2 ? "" : B("download", "导出模块文件", "tiny")}`)
  );
}
function parse() {
  if (mode === 2) return draft;
  if (mode === 1) return validate(JSON.parse($("#draft").value));
  let type = $("#type").value,
    val = $("#value").value.trim();
  return validate({
    title: $("#title").value,
    type,
    [templates[type]]:
      type === "todo" ? val.split("\n") : val ? Number(val) : null,
  });
}
function download(def) {
  const data = JSON.stringify(def, null, 2);
  if (window.Fangyu) return window.Fangyu.saveModule(data);
  const l = document.createElement("a");
  l.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  l.download = "fangyu-" + def.type + ".json";
  l.click();
  setTimeout(() => URL.revokeObjectURL(l.href), 1000);
}
const tabs = { home: "桌面", store: "模块库", make: "创作", manage: "管理" };
function paint(reset = false) {
  let pos = reset ? 0 : page.scrollTop;
  closeSheet();
  resetWater();
  persist();
  $("nav").innerHTML = Object.keys(tabs)
    .map((k) => B("tab:" + k, I(k, 23) + tabs[k], k === tab ? "on" : ""))
    .join("");
  let visible = cards.filter((c) => !off.has(c.k)),
    title = {
      home: "我的桌面",
      store: "模块库",
      make: "创建模块",
      manage: "模块管理",
    }[tab];
  let actions =
    tab === "home"
      ? edit
        ? B("edit", "完成", "pill blue")
        : R("edit", "edit", "编辑桌面") + R("pick", "plus", "添加卡片", true)
      : tab === "store"
        ? B("mode:2", I("import", 16) + " 导入", "pill")
        : R("info", "info", "关于方屿");
  page.innerHTML =
    `<header><h1>${title}</h1><div class="row">${actions}</div></header>` +
    (tab === "home"
      ? `<div class="desk">${visible.map(draw).join("")}</div>${visible.length ? "" : B("pick", "添加第一张卡片", "btn full blue")}<div class="middle dim" style="margin:17px 0 0">${visible.length} 张卡片　·　方屿</div>`
      : tab === "store"
        ? `<div class="search row">${I("search", 20)}<input placeholder="搜索模块" id="query"></div>${B("about:planet", space + `<span class="tag">精选模块</span><h2>星轨</h2><p>把今晚的星空带到桌面</p><div class="row" style="margin-top:15px;font-size:12px">查看模块 ${I("arrow", 14)}</div>`, "hero")}<div class="filters">${["全部", "效率", "生活", "设备"].map((x) => B("filter:" + x, x, filter === x ? "on" : "")).join("")}</div><div class="list" id="results"></div>`
        : tab === "make"
          ? create()
          : `<div class="panel"><div class="between"><h3>已安装 ${installed.length} 个模块</h3><span class="tag">已启用 ${installed.length - off.size}</span></div><p class="sub">同一个模块可以有多张卡片。停用会暂时隐藏它的所有卡片，重新启用即可恢复。</p>${B("pick", I("plus", 17) + "添加卡片", "btn full")}</div><div class="group between"><h2>我的模块</h2>${B("tab:store", "浏览模块库", "link")}</div><div class="list">${installed.map((k) => item(k, true)).join("")}</div>`);
  if (tab === "store") {
    $("#query").oninput = search;
    search();
  }
  if (storageError)
    page.insertAdjacentHTML(
      "afterbegin",
      '<p class="error">本机存储空间不足，修改未保存</p>',
    );
  page.scrollTop = pos;
}
function about(k, install = false) {
  let a = catalog[k],
    has = installed.includes(k),
    n = cards.filter((c) => c.k === k).length;
  sheet(
    install ? "安装确认" : "模块详情",
    `<div class="panel"><div class="row">${icon(k)}<div><h2>${esc(a[0])}</h2><small>${a[5] ? "个人创作" : "内置模块"} · v1.0 · ${has ? (off.has(k) ? "已停用" : "已启用") : "未安装"}</small></div></div><p>${a[1]}</p><h3>数据使用</h3><p>${a[4]}。</p></div>` +
      (has
        ? `<p>桌面实例共 ${n} 张。停用会保留这些卡片及其配置。</p>${a[5] ? B("export:" + k, "导出模块定义", "btn full") : ""}${off.has(k) ? "" : B("add:" + k, "添加一张新卡片", "btn full blue")}<div class="grid2 gap">${B("switch:" + k, off.has(k) ? "启用模块" : "停用模块")}${B("uninstall:" + k, "卸载模块", "btn red")}</div>`
        : install
          ? B("confirm:" + k, "安装并添加到桌面", "btn full blue") +
            B("only:" + k, "仅安装模块", "tiny")
          : B("install:" + k, "安装模块", "btn full blue")),
  );
}
function addForm(k) {
  if (off.has(k)) return about(k);
  if (kind(k) === "server")
    return sheet(
      "添加服务器卡片",
      `<p>只读监控 · 示例设备</p><div class="panel"><h3>选择服务器</h3>${["上海 · 云主机 01", "成都 · 家庭 NAS 02"].map((x, i) => B("host:" + i, x, "btn full")).join("")}</div><p>每张卡片独立保存设备配置，不会覆盖已有卡片。</p>`,
    );
  let c = add(k);
  if (kind(k) === "cloud") c.city = "成都";
  go("home");
  toast("已添加到桌面");
}

function go(k) {
  tab = k;
  edit = false;
  paint(true);
}
let lastDay = today(),
  needsPaint = false;
function tick() {
  if (lastDay !== today()) {
    lastDay = today();
    resetWater();
    needsPaint = true;
    persist();
  }
  for (let c of cards)
    if (c.until && !remain(c)) {
      c.until = 0;
      c.sec = 0;
      const play = $('.sheet [data-act="play:' + c.id + '"]');
      if (play) play.textContent = "重新开始";
      persist();
      needsPaint = true;
      toast(c.name + " · 计时结束");
    }
  if (needsPaint && tab === "home" && !$(".sheet")) {
    needsPaint = false;
    paint();
  }
  document
    .querySelectorAll("[data-clock]")
    .forEach((e) => (e.textContent = hm()));
  document.querySelectorAll("[data-time]").forEach((e) => {
    let c = cards.find((c) => c.id == e.dataset.time);
    if (c) e.textContent = timer(c);
  });
}
document.addEventListener("change", (e) => {
  if (e.target.id === "type") {
    draft = presets[e.target.value];
    paint();
  }
});
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-act]");
  if (e.target.closest(".preview")) return;
  if (!b) {
    if (e.target.classList.contains("sheet")) closeSheet();
    return;
  }
  const [a, x, y] = b.dataset.act.split(":"),
    idx = cards.findIndex((c) => c.id == x),
    c = cards[idx],
    dialog = !!$(".sheet");
  try {
    switch (a) {
      case "close":
        return closeSheet();
      case "tab":
        return go(x);
      case "filter":
        filter = x;
        let q = $("#query").value;
        paint();
        $("#query").value = q;
        return search();
      case "mode":
        if (+x === 2) imported = false;
        mode = +x;
        return go("make");
      case "edit":
        edit = !edit;
        return paint();
      case "pick":
        return sheet(
          "添加卡片",
          '<p>从已安装的模块添加，每张卡片可以单独配置。</p><div class="list">' +
            installed.map((k) => item(k)).join("") +
            "</div>" +
            B("tab:store", "浏览模块库", "btn full blue") +
            B("tab:make", "自己创建模块", "tiny"),
        );
      case "about":
      case "install":
        return about(x, a === "install");
      case "confirm":
      case "only":
        if (!installed.includes(x)) installed.push(x);
        persist();
        if (a === "confirm") return addForm(x);
        paint();
        return toast("已安装，可在管理页找到");
      case "switch":
        if (off.has(x)) off.delete(x);
        else {
          off.add(x);
          for (let v of cards)
            if (v.k === x && v.until) {
              v.sec = remain(v);
              v.until = 0;
            }
        }
        paint();
        return toast(
          off.has(x) ? "已停用，卡片已暂时隐藏" : "已启用，原卡片已恢复",
        );
      case "uninstall":
        return sheet(
          "确认卸载模块？",
          "<p>卸载「" +
            esc(catalog[x][0]) +
            "」会移除关联的 " +
            cards.filter((c) => c.k === x).length +
            " 张卡片及其配置。自建模块请先导出定义。</p>" +
            B("erase:" + x, "确认卸载", "btn full red") +
            B("close", "取消", "tiny"),
        );
      case "erase":
        if (catalog[x][5]) delete catalog[x];
        installed = installed.filter((k) => k !== x);
        off.delete(x);
        cards = cards.filter((c) => c.k !== x);
        paint();
        return toast("已卸载模块");
      case "add":
        return addForm(x);
      case "host":
        add("server", +x ? "成都 · 家庭 NAS 02" : "上海 · 云主机 01");
        go("home");
        return toast("已添加独立的服务器卡片");
      case "remove":
        return sheet(
          "移除卡片？",
          "<p>将删除「" +
            esc(c.name) +
            "」的内容和设置，保留模块和其他卡片。</p>" +
            B("removeYes:" + x, "确认移除", "btn full red") +
            B("close", "取消", "tiny"),
        );
      case "removeYes":
        cards.splice(idx, 1);
        paint();
        return toast("仅移除这张卡片，模块仍保留");
      case "up":
      case "down": {
        let j = idx + (a === "up" ? -1 : 1);
        while (cards[j] && off.has(cards[j].k)) j += a === "up" ? -1 : 1;
        if (!cards[j]) return toast("已经到边界了");
        [cards[j], cards[idx]] = [cards[idx], cards[j]];
        return paint();
      }
      case "detail":
        return details(c);

      case "fetch": {
        if (refreshing.has(c.id)) return toast("正在刷新中，请稍后再试");
        if (c.k === "server") {
          const url = endpoint($("#url").value.trim()),
            name = $("#label").value.trim();
          if (!name) return toast("请填写名称");
          if (c.url !== url) {
            delete c.at;
            delete c.data;
            delete c.failed;
          }
          c.url = url;
          c.name = name;
        } else {
          let city = $("#city").value;
          if (c.city !== city) {
            c.city = city;
            delete c.at;
            delete c.data;
            delete c.failed;
          }
        }
        paint();
        return refresh(c);
      }
      case "days": {
        const target = $("#target").valueAsNumber / 86400000,
          label = $("#label").value.trim();
        if (!label || !Number.isInteger(target) || target > 2932896)
          return toast("请填写名称和有效日期");
        c.target = target;
        c.name = label;
        return paint();
      }
      case "duration": {
        const minutes = Number($("#minutes").value);
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 99)
          return toast("计时应为 1～99 的整数分钟");
        c.until = 0;
        c.duration = c.sec = minutes * 60;
        break;
      }
      case "drop":
        c.tasks.splice(+y, 1);
        c.done = c.done
          .filter((i) => i !== +y)
          .map((i) => (i > +y ? i - 1 : i));
        break;
      case "taskadd": {
        let s = $("#newtask").value.trim();
        if (!s) return toast("先填写任务");
        if (c.tasks.length >= 100) return toast("每张清单最多 100 项");
        c.tasks.unshift(s);
        c.done = c.done.map((i) => i + 1);
        break;
      }
      case "task":
        c.done = c.done.includes(+y)
          ? c.done.filter((i) => i !== +y)
          : [...c.done, +y];
        break;
      case "reset":
        c.until = 0;
        c.sec = c.duration;
        break;
      case "play":
        if (c.until) {
          c.sec = remain(c);
          c.until = 0;
        } else c.until = Date.now() + (c.sec || c.duration) * 1000;
        break;
      case "cup":
        resetWater();
        c.cups++;
        break;

      case "undo":
        resetWater();
        c.cups = Math.max(0, c.cups - 1);
        break;
      case "example":
        draft =
          presets[{ day: "timer", timer: "todo", todo: "day" }[draft.type]];
        return paint();
      case "preview":
        draft = parse();
        paint();
        return toast("预览已更新");
      case "file":
        return $("#file").click();
      case "download":
        return download(mode === 2 && !imported ? presets.day : parse());
      case "export":
        return download(catalog[x][5]);
      case "save": {
        draft = parse();
        let k = "user" + ++seq;
        register(k, draft);
        installed.unshift(k);
        add(k);
        imported = false;
        go("home");
        return toast("已创建独立模块并添加到桌面");
      }
      case "info":
        return sheet(
          "方屿 Fangyu · 0.1.0",
          "<p>桌面上的每张卡片都有独立配置。模板和手写配置支持纪念日、专注计时和清单。</p><p>数据保存在本机。导出仅包含自建模块的初始定义，不包含使用记录。清除应用数据或卸载应用会丢失本机内容。</p><p>天气由 Open-Meteo 提供。服务器默认使用示例数据，需自行绑定只读地址。</p>" +
            B("close", "知道了", "btn full blue"),
        );
    }
    paint();
    if (dialog && c) details(c);
  } catch (err) {
    toast(
      err instanceof SyntaxError
        ? "JSON 格式有误，请检查引号和逗号"
        : err.message,
    );
  }
});
$("#file").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  imported = false;
  try {
    if (f.size > 16384) throw Error("文件不能超过 16 KB");
    const def = validate(JSON.parse(await f.text()));
    if (tab !== "make" || mode !== 2) return;
    draft = def;
    imported = true;
    paint();
    toast("文件已读取，请确认预览");
  } catch {
    paint();
    toast("导入失败，请检查文件大小和模块格式");
  } finally {
    e.target.value = "";
  }
};
window.goBack = () => {
  if ($(".sheet")) closeSheet();
  else if (edit || tab !== "home") go("home");
  else return false;
  return true;
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") window.goBack();
  if (e.key === "Enter" && e.target.matches("[role=button]")) e.target.click();
});
try {
  restore();
  tick();
  paint();
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", tick);
} catch (e) {
  page.innerHTML =
    '<p class="panel">未能读取桌面，已保留本机数据。请重新打开方屿。</p>';
  console.error(e);
}
