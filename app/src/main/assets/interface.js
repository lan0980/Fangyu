function syncDock() {
  const nav = $("nav"),
    keys = Object.keys(tabs);
  if (!nav.children.length) {
    nav.innerHTML =
      '<i class="lens"></i>' +
      keys.map((k) => B("tab:" + k, I(k, 23) + tabs[k], "")).join("");
    let start = null,
      drag = false,
      blockClick = false;
    const slot = (x) =>
      Math.min(
        3,
        Math.max(
          0,
          (4 * (x - nav.getBoundingClientRect().left - 6)) /
            (nav.clientWidth - 12) -
            0.5,
        ),
      );
    nav.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary) return;
      blockClick = false;
      start = e.clientX;
    });
    nav.addEventListener("pointermove", (e) => {
      if (start === null || !e.isPrimary) return;
      if (!drag && Math.abs(e.clientX - start) > 7) {
        drag = true;
        nav.setPointerCapture(e.pointerId);
        nav.classList.add("drag");
      }
      if (drag) nav.style.setProperty("--slot", slot(e.clientX));
    });
    const finish = (e) => {
      if (start === null || !e.isPrimary) return;
      start = null;
      if (!drag) return;
      drag = false;
      blockClick = true;
      nav.classList.remove("drag");
      if (e.type === "pointerup") go(keys[Math.round(slot(e.clientX))]);
      else syncDock();
    };
    nav.addEventListener("pointerup", finish);
    nav.addEventListener("pointercancel", finish);
    nav.addEventListener("pointerleave", (e) => {
      if (!drag && e.isPrimary) start = null;
    });
    nav.addEventListener(
      "click",
      (e) => {
        if (blockClick && e.detail) {
          e.stopPropagation();
          blockClick = false;
        }
      },
      true,
    );
  }
  nav.style.setProperty("--slot", keys.indexOf(tab));
  nav.querySelectorAll("button").forEach((b, i) => {
    b.classList.toggle("on", keys[i] === tab);
    if (keys[i] === tab) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
}
function deviceBanner() {
  return B(
    "deviceHub",
    `<span class="tag">2.0 新增</span><h2>随身设备面板</h2><p>电量、内存、网络等 6 款卡片</p><div class="row">查看设备 ${I("arrow", 14)}</div><div class="handset"><i></i><b>${I("battery", 29)}</b><em>${I("network", 25)}</em></div>`,
    "hero device",
  );
}
function settingsLinks() {
  return (
    '<div class="quick">' +
    [
      ["update", "uptime", "检查更新"],
      ["guide", "book", "使用说明"],
      ["notice", "bell", "公告"],
    ]
      .map(([k, i, t]) => B(k, I(i, 21) + t, ""))
      .join("") +
    "</div>"
  );
}
function settings() {
  sheet(
    "设置与帮助",
    '<div class="panel manage"><h2>方屿 Fangyu</h2><p>当前版本 2.0　·　正式版</p></div>' +
      settingsLinks() +
      "<h3>本机存储</h3><p>确认保存后，导入的配置与卡片记录会保存在应用内部。可以移走源文件，系统清除缓存不会删除这些数据。</p><p>移除卡片会删除该卡片的记录。要删除整个模块，请在管理页选择卸载。清除应用数据或卸载方屿会删除全部本机内容。</p><h3>联网与隐私</h3><p>本机设备信息不会上传。仅在你主动刷新天气、读取服务器指标或检查更新时联网。</p>",
  );
}
function guide() {
  sheet(
    "使用说明",
    `<div class="panel"><h3>01　布置桌面</h3><p>从模块库安装功能，或在桌面点 ＋ 添加卡片。同一个模块可以添加多次。点卡片改设置，点右上角编辑可排序或移除。</p>
<h3>02　创建模块</h3><p>在「创作」选择模板，填写名称和参数，预览后点保存。切换到代码编辑可以修改 JSON。这里仅接受配置，不运行脚本。</p>
<h3>03　导入和分享</h3><p>选择 JSON 或 ZIP 文件，核对预览，点保存。ZIP 根目录只放 module.json。管理页可以编辑副本、导出初始配置，导出不包含之后的使用记录。</p>
<h3>04　保留数据</h3><p>清理缓存、移走导入原件均不影响已保存的模块。不要清除应用数据或卸载方屿。升级时直接覆盖安装。</p>
<h3>05　真实数据</h3><p>天气由 Open-Meteo 提供，点卡片选择城市并刷新。服务器默认显示示例，需自行绑定只读 HTTPS 指标接口。计时结束提示仅在应用内显示。</p></div>`,
  );
}
function notice() {
  sheet(
    "方屿公告",
    `<div class="panel"><span class="tag">版本公告 · 2.0</span><h2 class="gap">方屿 2.0 正式发布</h2><p>底部玻璃导航支持滑动切页。模块库扩充到 20 个，新增六种设备读数，以及随手记、计数器、习惯打卡、世界时钟、月历和秒表。</p><p>创作页提供 8 种模板，支持手动编辑、JSON 和 ZIP 导入导出。旧版桌面会在首次打开时迁移。</p><small>本公告随安装包更新</small></div>` +
      B("update", "检查更新", "btn full blue"),
  );
}
const currentVersion = "2.0";
function newer(tag) {
  const parts = tag.slice(1).split(".").map(Number),
    local = currentVersion.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (parts[i] || 0) - (local[i] || 0);
    if (d) return d > 0;
  }
  return false;
}
async function checkVersion() {
  sheet(
    "检查更新",
    "<p>当前版本 " +
      currentVersion +
      '　·　GitHub 正式版</p><div id="versionResult">正在检查…</div>',
  );
  const box = $("#versionResult");
  try {
    const r = await readJson(
      "https://api.github.com/repos/lan0980/Fangyu/releases/latest",
    );
    if (
      !r ||
      r.prerelease ||
      r.draft ||
      typeof r.tag_name !== "string" ||
      !/^v[0-9]{1,5}([.][0-9]{1,5}){1,2}$/.test(r.tag_name)
    )
      throw Error();
    box.innerHTML = newer(r.tag_name)
      ? "<h2>发现新版本 " +
        r.tag_name +
        '</h2><p class="releaseNotes">' +
        esc(String(r.body || "").slice(0, 1500)) +
        "</p><p>在 GitHub 下载 APK，按系统提示覆盖安装。无需先卸载。</p>" +
        B("release:" + r.tag_name, "打开官方下载页", "btn full blue")
      : "<h3>已是最新版本</h3>" + B("notice", "查看版本公告", "tiny");
  } catch {
    box.innerHTML =
      "<p>无法确认最新版本，请检查网络或稍后再试。</p>" +
      B("update", "重试", "btn full blue");
  }
}
