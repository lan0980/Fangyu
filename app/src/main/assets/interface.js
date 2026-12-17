function syncDock() {
  const nav = $("nav"),
    keys = Object.keys(tabs);
  if (!nav.children.length) {
    nav.innerHTML =
      '<i class="lens"></i>' +
      keys.map((k) => B("tab:" + k, I(k, 23) + tabs[k], "")).join("");
    let prev = 0,
      when = 0,
      settle;
    const relax = () => {
      nav.style.setProperty("--stretch", 1);
      nav.style.setProperty("--tilt", "0deg");
      nav.style.setProperty("--glint", "50%");
    };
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
      start = prev = e.clientX;
      when = e.timeStamp;
      nav.classList.add("pressed");
    });
    nav.addEventListener("pointermove", (e) => {
      if (start === null || !e.isPrimary) return;
      if (!drag && Math.abs(e.clientX - start) > 7) {
        drag = true;
        nav.setPointerCapture(e.pointerId);
        nav.classList.add("drag");
      }
      if (drag) {
        const pos = slot(e.clientX),
          v = Math.max(
            -1,
            Math.min(1, (e.clientX - prev) / Math.max(8, e.timeStamp - when)),
          );
        prev = e.clientX;
        when = e.timeStamp;
        nav.style.setProperty("--slot", pos);
        nav.style.setProperty("--stretch", 1 + Math.abs(v) * 0.19);
        nav.style.setProperty("--tilt", -v * 6 + "deg");
        nav.style.setProperty("--glint", 50 + v * 38 + "%");
        nav
          .querySelectorAll("button")
          .forEach((b, i) => b.classList.toggle("on", i === Math.round(pos)));
        clearTimeout(settle);
        settle = setTimeout(relax, 100);
      }
    });
    const finish = (e) => {
      if (start === null || !e.isPrimary) return;
      nav.classList.remove("pressed");
      clearTimeout(settle);
      relax();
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
      if (!drag && e.isPrimary) finish(e);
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
function monitorBanner() {
  return B(
    "monitorHub",
    `<span class="tag">3.0 新增</span><h2>服务与用量</h2><p>查余额、看余量和服务状态</p><div class="row">查看 5 个模块 ${I("arrow", 14)}</div><div class="handset"><i></i><b>${I("health", 29)}</b><em>${I("balance", 25)}</em></div>`,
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
    '<div class="panel manage"><h2>方屿 Fangyu</h2><p>当前版本 3.0　·　预览版 1</p></div>' +
      settingsLinks() +
      "<h3>本机存储</h3><p>确认保存后，导入的配置与卡片记录会保存在应用内部。可以移走源文件，系统清除缓存不会删除这些数据。</p><p>移除卡片会删除该卡片的记录。要删除整个模块，请在管理页选择卸载。清除应用数据或卸载方屿会删除全部本机内容。</p><h3>联网与隐私</h3><p>本机设备信息不会上传。天气可选前台大致定位，约每半小时自动刷新。地名搜索、气象查询由 Open-Meteo 提供。服务、余额和版本检查按需联网。密钥仅单次使用，余额和接口地址保存在本机。</p>",
  );
}
function guide() {
  sheet(
    "使用说明",
    `<div class="panel"><h3>01　布置桌面</h3><p>从模块库安装功能，或在桌面点 ＋ 添加卡片。同一个模块可以添加多次。长按卡片空白处约半秒，轻晃时拖到新位置，松手后点完成。也可点右上角编辑，再用箭头排序或移除。专注卡片可直接暂停、重置。</p>
<h3>02　创建模块</h3><p>在「创作」选择模板，填写名称和参数，预览后点保存。切换到代码编辑可以修改 JSON。这里仅接受配置，不运行脚本。</p>
<h3>03　导入和分享</h3><p>选择 JSON 或 ZIP 文件，核对预览，点保存。ZIP 根目录只放 module.json。管理页可以编辑副本、导出初始配置，导出不包含之后的使用记录。</p>
<h3>04　保留数据</h3><p>清理缓存、移走导入原件均不影响已保存的模块。不要清除应用数据或卸载方屿。升级时直接覆盖安装。</p>
<h3>05　真实数据</h3><p>天气由 Open-Meteo 提供，允许大致定位即可跟随位置，也可点卡片手选城市。监控分类支持手动查询服务状态、接口余量与 DeepSeek 余额。服务器默认显示示例，需自行绑定只读 HTTPS 指标接口。计时结束提示仅在应用内显示。</p></div>`,
  );
}
function notice() {
  sheet(
    "方屿公告",
    `<div class="panel"><span class="tag">版本公告 · 3.0 预览版 1</span><h2 class="gap">长按卡片，重新布置桌面</h2><p>卡片可拖动排序，专注计时增加重置键。底部玻璃导航随手指滑动，顶部背景延伸到状态栏。</p><p>天气新增可选定位、城市搜索与三日预报。监控分类新增 5 个模块，内置模块共 25 个。</p><small>本公告随安装包更新</small></div>` +
      B("update", "检查更新", "btn full blue"),
  );
}
const currentVersion = "3.0";
function newer(tag) {
  const parts = tag.slice(1).split(".").map(Number),
    local = currentVersion.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (parts[i] || 0) - (local[i] || 0);
    if (d) return d > 0;
  }
  // A stable release with the same version supersedes this preview.
  return true;
}
async function checkVersion() {
  sheet(
    "检查更新",
    "<p>当前版本 " +
      currentVersion +
      ' 预览版 1　·　仅检查正式版</p><div id="versionResult">正在检查…</div>',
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
      : "<h3>暂无更高正式版</h3>" + B("notice", "查看版本公告", "tiny");
  } catch {
    box.innerHTML =
      "<p>无法确认最新版本，请检查网络或稍后再试。</p>" +
      B("update", "重试", "btn full blue");
  }
}
