function item(k, manage = false) {
  let a = catalog[k],
    has = installed.includes(k);
  return `<div class="item">${B((!manage && tab === "store" && toolCatalog[k] ? "tryTool:" : "about:") + k, icon(k) + `<div style="min-width:0"><strong>${esc(a[0])}</strong><small>${manage ? (off.has(k) ? "已停用" : cards.filter((c) => c.k === k).length + " 张卡片 · " + (a[5] ? "自行创建" : "工具箱")) : a[1]}</small></div>`, "row")}${B((manage ? "about:" : has ? "add:" : "install:") + k, manage ? I("arrow", 17) : has ? "添加" : "安装", manage ? "round muted" : "pill", "" + (manage ? "管理" : has ? "添加" : "安装") + a[0])}</div>`;
}
let query = "", managing = false;
function fadePage() {
  page.style.setProperty("--fade", Math.min(Math.max(page.scrollTop,0),44)+"px");
}
page.addEventListener("scroll",fadePage,{passive:true});
function search() {
  query = $("#query").value;
  let s = query.trim().toLowerCase();
  $("#clearQuery").hidden = !query;
  const daily = ["cloud","todo","calendar","timer","habit","water","downloadtime","day"];
  // Rank each module once, even when several copies are on the desktop.
  const installed = new Set(cards.filter(c => visibleCard(c)).map(c => c.k));
  const pairs = [["todo","timer"],["calendar","day"],["habit","water"],["network","downloadtime"],["world","clock"]];
  const related = new Set(pairs.filter(pair => pair.some(k => installed.has(k))).flat());
  const rank = k => (installed.has(k) ? 20 : related.has(k) ? 10 : 0)
    + (daily.includes(k) ? daily.length - daily.indexOf(k) : 0);
  const keys = Object.keys(catalog).filter(k => !catalog[k][5]);
  $("#results").innerHTML =
    (!s && filter === "推荐" ? keys.sort((x,y)=>rank(y)-rank(x)).slice(0,8) : keys)
      .filter(
        (k) =>
          !catalog[k][5] &&
          (filter === "推荐" || filter === catalog[k][2]) &&
          [...catalog[k].slice(0, 2), toolCatalog[k]?.[3] || "", k]
            .join(" ")
            .toLowerCase()
            .includes(s),
      )
      .map((k) => item(k))
      .join("") ||
    '<div class="noMatch">当前分类没有匹配的模块' +
      B("clearSearch", "返回推荐", "btn full") +
      "</div>";
}

const tabs = { home: "桌面", store: "工具箱", make: "创作", settings: "设置" };
function paint(reset = false) {
  if (lifting() && tab === "home") return persist();
  let pos = reset ? 0 : page.scrollTop;
  closeSheet();
  resetWater();
  persist();
  syncDock();
  syncPersonal();
  const entering =
    edit && tab === "home" && !page.querySelector("header.editing");
  const wasMoving = $("#app").classList.contains("arranging");
  $("#app").classList.toggle("arranging", edit && tab === "home");
  let visible = cards.filter((c) => visibleCard(c)),
    title = {
      home: esc(deskStyle.title),
      store: managing ? "模块管理" : "工具箱",
      make: "创建模块",
      settings: "设置",
    }[tab];
  let actions =
    tab === "home"
      ? edit
        ? R("design", "palette", "自定义桌面") + B("edit", "完成", "pill blue")
        : R("edit", "edit", "编辑桌面") + R("pick", "plus", "添加卡片", true)
      : tab === "store"
        ? B("management", managing ? "返回工具箱" : I("manage",17)+" 管理","pill")
        : tab === "settings" ? "" : R("info","settings","设置");
  page.classList.toggle("managing", tab === "store" && managing);
  page.innerHTML =
    `<header class="${edit ? "editing" : ""}"><div><h1>${title}</h1><small>${{ home: edit ? "两侧滑动 · 拉边调宽" : md(), store: managing ? "启用、停用与卸载" : Object.values(catalog).filter((a) => !a[5]).length + " 个内置模块 · 5 个分类", make: "用已有功能定制你的卡片", settings: "方屿 · 偏好与帮助" }[tab]}</small></div><div class="row">${actions}</div></header>` +
    (tab === "home"
      ? `${desktop(visible)}${visible.length ? "" : B("pick", "添加第一张卡片", "btn full blue")}<div class="middle dim" style="margin:17px 0 0">${visible.length} 张卡片　·　方屿</div>`
      : tab === "store"
        ? managing ? managementPage() : `<div class="search row">${I("search", 20)}<input placeholder="搜索模块、用途或单位" aria-label="搜索模块" id="query"><button id="clearQuery" data-act="clearQuery" aria-label="清空搜索">${I("close", 18)}</button></div><div class="filters">${["推荐", "工具", "效率", "生活", "设备", "监控"].map((x) => B("filter:" + x, x, filter === x ? "on" : "")).join("")}</div>${filter === "工具" ? '<p class="toolHint">点名称直接使用，点安装添加卡片。</p>' : ""}<div class="list" id="results"></div>`
        : tab === "make"
          ? create()
          : settingsPage());
  if (entering) {
    page.querySelector(".desk").classList.add("entering");
    if (!wasMoving) page.querySelector("header").classList.add("entering");
  }
  if (tab === "store" && !managing) {
    $("#query").value = query;
    $("#query").oninput = search;
    search();
  }
  if (storageError)
    page.insertAdjacentHTML(
      "afterbegin",
      '<p class="error">本次修改未保存，请检查本机存储空间</p>',
    );
  page.scrollTop = pos;
  fadePage();
  observeFades();
  if (tab === "home" && addedId != null) {
    showTile(addedId);
    addedId = null;
  }
  pollDevice();
  weatherSetup();
}
function about(k, install = false) {
  let a = catalog[k],
    has = installed.includes(k),
    n = cards.filter((c) => c.k === k).length;
  sheet(
    install ? "安装确认" : "模块详情",
    `<div class="panel"><div class="row">${icon(k)}<div><h2>${esc(a[0])}</h2><small>${a[5] ? "个人创作" : "内置模块"} · v1.0 · ${has ? (off.has(k) ? "已停用" : "已启用") : "未安装"}</small></div></div><p>${a[1]}</p><h3>数据使用</h3><p>${a[4]}。</p></div>` +
      (has
        ? `<p>桌面实例共 ${n} 张。停用会保留这些卡片及其配置。</p>${a[5] ? B("copy:" + k, "以此为模板编辑副本", "btn full") + `<div class="grid2 gap">${B("export:" + k, "导出 JSON")}${B("zip:" + k, "导出 ZIP")}</div>` : ""}${off.has(k) ? "" : B("add:" + k, "添加一张新卡片", "btn full blue")}<div class="grid2 gap">${B("switch:" + k, off.has(k) ? "启用模块" : "停用模块")}${B("uninstall:" + k, "卸载模块", "btn red")}</div>`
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
  if (k === "gear") return gearEditor(c);
  toast("已添加到桌面");
}

function go(k) {
  managing=false;
  endCard(false);
  const changed = tab !== k;
  tab = k;
  edit = false;
  paint(true);
  if (changed && !reducedMotion.matches)
    page.animate?.(
      [
        { opacity: 0.62, filter: "blur(3px)" },
        { opacity: 1, filter: "blur(0)" },
      ],
      { duration: 300, easing: "cubic-bezier(.22,.72,.28,1)" },
    );
}
let lastWeatherCheck = Date.now(),
  lastDay = today(),
  needsPaint = false;
function tick() {
  liveExtra();
  monitorTick();
  if (Date.now() - lastWeatherCheck > 60000) {
    lastWeatherCheck = Date.now();
    weatherSetup();
  }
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
  if (needsPaint && !edit && !lifting() && tab === "home" && !$(".sheet")) {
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
function dismissSheet() {
  const form = $("#gearForm");
  if (form?.requestClose) return form.requestClose();
  closeSheet();
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-act]");
  if (e.target.closest(".preview")) return;
  if (!b) {
    if (e.target.classList.contains("sheet")) dismissSheet();
    return;
  }
  const [a, x, y] = b.dataset.act.split(":"),
    idx = cards.findIndex((c) => c.id == x),
    c = cards[idx],
    dialog = !!$(".sheet");
  try {
    if (edit && !dialog && b.closest(".desk") && a !== "remove") return;
    switch (a) {
      case "close":
        return dismissSheet();
      case "management": managing = !managing; return paint(true);
      case "tab":
        if (x === tab && !dialog && !managing) {
          page.scrollTop = 0;
          return;
        }
        return go(x);
      case "filter":
        filter = x;
        return paint(true);
      case "clearSearch":
        query = "";
        filter = "推荐";
        return paint(true);
      case "clearQuery":
        $("#query").value = "";
        search();
        return $("#query").focus();
      case "mode":
        if (tab === "make" && mode !== 2 && +x !== 2) draft = parse();
        if (+x === 2) imported = false;
        mode = +x;
        return go("make");
      case "design":
        return designSheet();
      case "edit":
        edit = !edit;
        return paint();
      case "pick":
        return sheet(
          "添加卡片",
          '<p>从已安装的模块添加，每张卡片可以单独配置。</p><div class="list">' +
            installed.map((k) => item(k)).join("") +
            "</div>" +
            B("tab:store", "浏览工具箱", "btn full blue") +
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
            if (v.k === x) {
              if (v.until) {
                v.sec = remain(v);
                v.until = 0;
              }
              if (v.start) toggleWatch(v);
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
            (x === "gear"
              ? " 张卡片及全部设备记录。</p>"
              : " 张卡片及其配置。自建模块请先导出定义。</p>") +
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
      case "hide":
      case "restore": {
        if (!c) return;
        if (a === "restore" && off.has(c.k)) return about(c.k);
        const before = {...c};
        c.hidden = a === "hide";
        if (c.hidden && c.until) { c.sec = remain(c); c.until = 0; }
        if (c.hidden && c.start) toggleWatch(c);
        persist();
        if (storageError) { Object.assign(c, before, {hidden:before.hidden}); return toast("保存失败，请检查存储空间"); }
        paint();
        return toast(c.hidden ? "已隐藏，可在工具箱的模块管理中恢复" : "已恢复到桌面");
      }
      case "remove":
        return sheet(
          "整理卡片",
          "<p>隐藏会保留记录，可在工具箱的模块管理中恢复。</p>" +
            B("hide:" + x, "隐藏并保留记录", "btn full blue") +
            "<p>删除将清除「" +
            esc(c.name) +
            (c.k === "gear"
              ? "」中全部 " +
                (c.devices?.length || 0) +
                " 条设备记录。此操作无法撤销。</p>"
              : "」的内容和设置。<br>模块和其他卡片会保留。</p>") +
            '<div class="grid2 removeActions">' +
            B("close", "取消", "btn") +
            B("removeYes:" + x, "永久删除", "btn red") +
            "</div>",
        );
      case "removeYes":
        cards.splice(idx, 1);
        paint();
        return toast("仅移除这张卡片，模块仍保留");

      case "gearInfo": return gearInfo(c,+y);
      case "detail":
        if (c.k === "gear") return gearBook(c);
        if (c.k === "goal") return goalSheet(c);
        if (toolCatalog[c.k]) return openTool(c.k, c);
        return details(c);

      case "monitorOne":
        if (refreshing.has(c.id)) return toast("正在检测中");
        toast("正在检测已保存的地址…");
        return checkMonitor(c, true);
      case "monitorAll":
        return monitorOverview();
      case "monitorRefresh":
        return refreshMonitors();
      case "monitorNew": {
        if (!installed.includes("health")) return about("health", true);
        if (off.has("health")) return about("health");
        const target = add("health");
        go("home");
        return monitorSheet(target);
      }
      case "service":
        return requestService(c);
      case "city":
        return chooseCity(c, cityOptions[+y]);
      case "locate":
        return useLocation(c);
      case "findCity":
        return findCity(c);
      case "manual":
        if (finding) finding.targets = finding.targets.filter((v) => v !== c);
        c.auto = false;
        persist();
        return details(c);
      case "fetch":
        if (kind(c.k) !== "server") return chooseCity(c);
        return saveHost(c, false);
      case "newHost":
        return sheet("添加主机", hostEditor(c, true));
      case "appendHost":
        return saveHost(c, true);
      case "flip":
        return flipHost(c, 1);
      case "removeHost":
        return sheet(
          "移除这台主机？",
          "<p>" +
            esc(currentHost(c).name) +
            " 的地址和指标将从这张卡片删除。</p>" +
            B("confirmHost:" + x, "确认移除", "btn full red"),
        );
      case "confirmHost":
        return removeHost(c);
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
      case "wifiName":
        return window.Fangyu?.requestWifiName();
      case "refreshDevice":
        pollDevice(true);
        return toast("正在读取设备状态");
      case "month":
        return details(c, +y);
      case "event": {
        let s = $("#event").value.trim();
        if (s) c.entries[y] = s;
        else delete c.entries[y];
        return paint();
      }
      case "watch":
        toggleWatch(c);
        break;
      case "lap":
        if (!c.start || c.laps.length >= 100)
          return toast("请先开始计时，最多记录 100 圈");
        c.laps.push(elapsed(c));
        break;
      case "clearWatch":
        c.start = c.elapsed = 0;
        c.laps = [];
        break;
      case "mark": {
        const h = activeHabit(c);
        const day = today();
        h.history = h.history.includes(day)
          ? h.history.filter(d => d !== day)
          : [...h.history, day];
        break;
      }
      case "nextEntry":
        return flipEntry(c, 1);
      case "chooseHabit": {
        const dir = Math.sign(+y - (c.habitIndex || 0));
        if (!dir) return;
        c.habitIndex = +y;
        paint();
        details(c);
        $(".habitTabs .blue")?.scrollIntoView({block:"nearest",inline:"center"});
        return enterEntry($(".habitPanel"), dir);
      }
      case "newHabit":
        return habitEditor(c, true);
      case "editHabit":
        return habitEditor(c, false);
      case "saveHabit":
        return saveHabit(c, y === "new");
      case "deleteHabit":
        return sheet("删除这项习惯？", "<p>" + esc(activeHabit(c).name) +
          " 的打卡记录也会删除，其他习惯不会受影响。</p>" +
          B("detail:" + c.id, "取消", "btn full") +
          B("confirmHabit:" + c.id, "确认删除", "btn full"));
      case "confirmHabit":
        if (!c.habits?.length) return;
        if (c.habitIndex) c.habits.splice(c.habitIndex - 1, 1);
        else Object.assign(c, c.habits.shift());
        c.habitIndex = Math.min(c.habitIndex || 0, c.habits.length);
        break;
      case "plus":
      case "minus": {
        const n = c.count + (a === "plus" ? 1 : -1) * c.step;
        if (Math.abs(n) > 999999) return toast("最多六位整数");
        c.count = n;
        break;
      }
      case "apply":
        applyExtra(c);
        return paint();
      case "preset":
        draft = presets[x];
        return paint();
      case "example":
        draft = presets[draft.type];
        return paint();
      case "revise":
        mode = 0;
        return go("make");
      case "copy":
        draft = catalog[x][5];
        mode = 0;
        return go("make");
      case "preview":
        draft = parse();
        paint();
        $(".preview").scrollIntoView({ block: "center" });
        return toast("预览已更新");
      case "file":
        return window.Fangyu?.openModule
          ? window.Fangyu.openModule()
          : $("#file").click();
      case "archive":
      case "download":
        return download(
          mode === 2 && !imported ? presets.day : parse(),
          a === "archive",
        );
      case "export":
      case "zip":
        return download(catalog[x][5], a === "zip");
      case "save": {
        draft = parse();
        let k = "user" + ++seq;
        register(k, draft);
        installed.unshift(k);
        add(k);
        imported = false;
        go("home");
        return toast(
          storageError
            ? "保存失败，请检查存储空间"
            : "已保存到本机并添加到桌面",
        );
      }
      case "appearance":
        return appearanceSheet();
      case "theme":
        return changeTheme(x);
      case "tryTool":
        return openTool(x);
      case "info": return go("settings");
      case "project":
        if (window.Fangyu?.openProject) return window.Fangyu.openProject();
        return window.open("https://github.com/lan0980/Fangyu","_blank","noopener,noreferrer");
      case "disclaimer": return sheet("免责声明", `
        <div class="terms"><h3>01　数据与估算</h3><p>天气、网络测速、服务监测和设备费用估算仅供参考。实际结果以设备记录、服务商数据和付款凭证为准。</p>
        <h3>02　本地记录</h3><p>卸载应用、清除应用数据或安装测试版可能导致记录丢失。操作前请备份重要内容。</p>
        <h3>03　外部服务</h3><p>请核对导入模块的来源和接口地址。请勿向陌生接口提交密钥或验证码。</p></div>`, "book");
      case "privacy":
        return settings();
      case "notice":
        return notice();
      case "guide":
        return guide();
      case "channel":
        if (!["stable", "preview"].includes(x) || x === updateChannel) return;
        updateChannel = x;
        persist();
        return checkVersion();
      case "updateSettings":
      case "update":
        return checkVersion();
      case "installUpdate":
        return window.Fangyu.installUpdate();
      case "cancelUpdate":
        return window.Fangyu.cancelUpdate();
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
window.goBack = () => {
  if ($("#calendar")) { $("#calendar").close(); return true; }
  if (lifting()) {
    endCard(false);
    return true;
  }
  if ($(".sheet")) dismissSheet();
  else if(managing) go("store");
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
  syncTheme();
  paint();
  tick();
  setInterval(tick, 1000);
  startUpdateChecks();
  document.addEventListener("visibilitychange", () => {
    tick();
    weatherSetup();
  });
} catch (e) {
  page.innerHTML =
    '<p class="panel">未能读取桌面，已保留本机数据。请重新打开方屿。</p>';
  console.error(e);
}
