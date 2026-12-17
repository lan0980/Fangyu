const releasesUrl = "https://api.github.com/repos/lan0980/Fangyu/releases";

function formatVersion(version) {
  return version.includes("-preview.")
    ? version.replace("-preview.", " 预览版 ")
    : version + " 正式版";
}

function versionParts(tag) {
  if (typeof tag !== "string") return null;
  const parts =
    /^v([0-9]{1,5})[.]([0-9]{1,5})(?:[.]([0-9]{1,5}))?(?:-preview[.]([1-9][0-9]{0,5}))?$/.exec(
      tag,
    );
  if (!parts) return null;
  // The stable build follows every preview with the same major/minor/patch.
  return [
    +parts[1],
    +parts[2],
    +(parts[3] || 0),
    parts[4] ? +parts[4] : Infinity,
  ];
}

function compareVersions(a, b) {
  for (let i = 0; i < a.length; i++)
    if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  return 0;
}

function selectRelease(data, preview) {
  const releases = preview ? data : [data];
  if (!Array.isArray(releases)) return null;
  let best = null;
  for (const release of releases) {
    const parts = versionParts(release?.tag_name);
    if (!parts || release.draft !== false) continue;
    const isPreview = Number.isFinite(parts[3]);
    if (release.prerelease !== isPreview || isPreview !== preview) continue;
    if (
      !Array.isArray(release.assets) ||
      !release.assets.some(
        (asset) =>
          asset?.state === "uploaded" &&
          asset.name === "Fangyu-" + release.tag_name.slice(1) + ".apk",
      )
    )
      continue;
    if (!best || compareVersions(parts, best.parts) > 0)
      best = { parts, release };
  }
  return best;
}

function updateChannelButton(id, label) {
  const active = updateChannel === id;
  return `<button data-act="channel:${id}" class="${active ? "on" : ""}" aria-pressed="${active}">${label}</button>`;
}

function apkSize(n) {
  return n >= 1048576
    ? (n / 1048576).toFixed(1) + " MB"
    : Math.ceil(n / 1024) + " KB";
}

function updateState() {
  return JSON.parse(window.Fangyu?.updateState?.() || "null");
}

// The native transfer survives closing this sheet. Read its current snapshot on each callback.
function refreshUpdate() {
  const box = $("#versionResult");
  if (!box) return;
  const state = updateState();
  if (!state) {
    if (box.dataset.stage) checkVersion();
    return;
  }
  const { stage, tag, size, bytes, message, allowed } = state;
  const downloading = stage === "downloading",
    ready = stage === "ready",
    failed = stage === "failed";
  const titles = {
    downloading: "正在下载",
    checking: "正在校验安装包",
    ready: "安装包已验证",
    installing: "等待系统安装",
    failed: "更新未完成",
  };
  const hint =
    message ||
    (ready
      ? allowed
        ? "点击安装后，请在安卓系统界面确认更新。"
        : "首次更新需要允许方屿安装应用。授权返回后，请在系统安装界面确认。"
      : downloading
        ? "可以关闭此窗口，在「检查更新」中查看进度。"
        : stage === "checking"
          ? "正在核对文件、版本与应用签名。"
          : "请在系统安装界面确认，安装完成后重新打开方屿。");
  if (!downloading || box.dataset.stage !== stage) {
    box.dataset.stage = stage;
    document
      .querySelectorAll(".channels button")
      .forEach((b) => (b.disabled = true));
    $("#channelHint").textContent =
      "方屿 " + formatVersion(tag.slice(1)) + "　·　" + apkSize(size);
    box.innerHTML =
      `<div class="panel"><div class="between"><h3 class="row">${I(ready ? "check" : failed ? "info" : "import", 19)}${titles[stage]}</h3><b id="percent"></b></div>
    ${downloading ? '<progress max="100" aria-label="安装包下载进度"></progress><small id="downloadBytes"></small>' : ""}
    <p>${esc(hint)}</p></div>` +
      (ready
        ? B(
            "installUpdate",
            allowed ? "安装更新" : "去授权并继续安装",
            "btn full blue",
          ) + B("cancelUpdate", "删除安装包", "tiny")
        : downloading || stage === "checking"
          ? B("cancelUpdate", "取消下载", "btn full")
          : failed
            ? B("cancelUpdate", "重新检查", "btn full blue")
            : "");
  }
  if (downloading) {
    const percent = Math.floor((bytes * 100) / size);
    $("#percent").textContent = percent + "%";
    box.querySelector("progress").value = percent;
    $("#downloadBytes").textContent = apkSize(bytes) + " / " + apkSize(size);
  }
}

// Both endpoints use the current Android network, including any configured VPN.
const channelIndex =
  "https://raw.githubusercontent.com/lan0980/Fangyu/main/updates/";
function usableRelease(data, preview) {
  const choice = selectRelease(data, preview);
  if (!choice) return null;
  const asset = choice.release.assets.find(
    (a) =>
      a?.state === "uploaded" &&
      a.name === "Fangyu-" + choice.release.tag_name.slice(1) + ".apk",
  );
  if (
    compareVersions(choice.parts, versionParts("v" + appVersion)) > 0 &&
    (!Number.isSafeInteger(asset.size) ||
      asset.size <= 0 ||
      asset.size > 64 * 1024 * 1024 ||
      typeof asset.digest !== "string" ||
      !/^sha256:[a-f0-9]{64}$/.test(asset.digest))
  )
    return null;
  return { ...choice, asset };
}
async function checkVersion() {
  const preview = updateChannel === "preview";
  sheet(
    "检查更新",
    `<div class="buildInfo row"><span>${I("manage", 25)}</span><div><small>当前安装</small><h3>方屿 ${esc(formatVersion(appVersion))}</h3></div></div>
    <div class="switch channels" role="group" aria-label="更新通道">${updateChannelButton("stable", "正式版")}${updateChannelButton("preview", "预览版")}</div>
    <p id="channelHint">${preview ? "仅检查预览版。切回正式版可查看稳定更新，不会覆盖安装低版本。" : "只检查正式版，适合日常使用。切换通道不会更改已安装的版本。"}</p>
    <div id="versionResult" role="status" aria-live="polite"><p>正在查询 GitHub…</p></div>`,
  );
  const box = $("#versionResult");
  if (updateState()) return refreshUpdate();
  let limited = false;
  try {
    let data = await readJson(
      releasesUrl + (preview ? "?per_page=10" : "/latest"),
    ).catch(() => null);
    if (!box.isConnected || box.dataset.stage) return;
    limited = data?.githubLimited;
    let candidate = usableRelease(data, preview);
    if (!candidate) {
      box.innerHTML = "<p>正在通过 GitHub 备用清单查询…</p>";
      data = await readJson(
        channelIndex + (preview ? "preview" : "stable") + ".json",
      );
      if (!box.isConnected || box.dataset.stage) return;
      candidate = usableRelease(data, preview);
      if (!candidate) throw Error();
    }
    const { release, parts, asset } = candidate;
    const diff = compareVersions(parts, versionParts("v" + appVersion));
    const label = esc(formatVersion(release.tag_name.slice(1)));
    const title =
      diff > 0 ? "发现新版本" : diff === 0 ? "已是最新版本" : "当前版本较新";
    const detail =
      diff < 0
        ? "保留当前版本，等有更高版本再更新。"
        : diff > 0
          ? "在应用内下载并校验安装包，安装前由你确认。"
          : "";
    const notes =
      diff > 0 && release.body
        ? `<details class="updateNotes"><summary>查看更新内容</summary><p class="releaseNotes">${esc(String(release.body).slice(0, 1500))}</p></details>`
        : "";
    box.innerHTML =
      `<div class="panel"><h3 class="row">${I(diff > 0 ? "import" : diff < 0 ? "info" : "check", 19)}${title}</h3><p>最新发布　${label}</p>${detail ? "<p>" + detail + "</p>" : ""}${notes}</div>` +
      (diff > 0
        ? `<button class="btn full blue" id="downloadUpdate">下载更新　${apkSize(asset.size)}</button>`
        : B("update", "重新检查", "btn full blue"));
    if (diff > 0) {
      box.querySelector("button").onclick = () => {
        if (!window.Fangyu?.downloadUpdate)
          return toast("请在安卓应用中下载更新");
        window.Fangyu.downloadUpdate(
          release.tag_name,
          asset.size,
          asset.digest,
          Number.isSafeInteger(asset.id) && asset.id > 0
            ? String(asset.id)
            : "",
        );
      };
    }
  } catch {
    if (!box.isConnected) return;
    box.innerHTML =
      `<div class="panel"><h3>暂时无法确认版本</h3><p>${limited ? "GitHub 接口受限，共享网络或 VPN 出口可能触发访问限制。" : "未能获取有效的版本信息。"}备用清单也不可用，请检查网络或 VPN 分流设置后重试。</p></div>` +
      B("update", "重试", "btn full blue");
  }
}
