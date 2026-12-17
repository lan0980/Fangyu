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
    if (release.prerelease !== isPreview || (isPreview && !preview)) continue;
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

async function checkVersion() {
  const preview = updateChannel === "preview";
  sheet(
    "检查更新",
    `<div class="buildInfo row"><span>${I("manage", 25)}</span><div><small>当前安装</small><h3>方屿 ${esc(formatVersion(appVersion))}</h3></div></div>
    <div class="switch channels" role="group" aria-label="更新通道">${updateChannelButton("stable", "正式版")}${updateChannelButton("preview", "预览版")}</div>
    <p>${preview ? "提前体验新功能，可能遇到问题。也会检查更新的正式版。" : "只检查正式版，适合日常使用。切换通道不会更改已安装的版本。"}</p>
    <div id="versionResult" role="status" aria-live="polite"><p>正在查询 GitHub…</p></div>`,
  );
  const box = $("#versionResult");
  try {
    const data = await readJson(
      releasesUrl + (preview ? "?per_page=10" : "/latest"),
    );
    if (!box.isConnected) return;
    const candidate = selectRelease(data, preview);
    if (!candidate) throw Error();
    const { release, parts } = candidate;
    const diff = compareVersions(parts, versionParts("v" + appVersion));
    const label = esc(formatVersion(release.tag_name.slice(1)));
    const title =
      diff > 0 ? "发现新版本" : diff === 0 ? "已是最新版本" : "当前版本较新";
    const detail =
      diff < 0
        ? "保留当前版本，等有更高版本再更新。"
        : diff > 0
          ? "在发布页下载 APK，按系统提示覆盖安装。请保留原应用。"
          : "";
    const notes =
      diff > 0 && release.body
        ? `<p class="releaseNotes">${esc(String(release.body).slice(0, 1500))}</p>`
        : "";
    box.innerHTML =
      `<div class="panel"><h3 class="row">${I(diff > 0 ? "import" : diff < 0 ? "info" : "check", 19)}${title}</h3><p>最新发布　${label}</p>${detail ? "<p>" + detail + "</p>" : ""}</div>` +
      (diff > 0
        ? B(
            "release:" + release.tag_name,
            "打开 GitHub 下载页",
            "btn full blue",
          ) + notes
        : B("update", "重新检查", "btn full blue"));
  } catch {
    if (!box.isConnected) return;
    box.innerHTML =
      '<div class="panel"><h3>暂时无法确认版本</h3><p>未获取到有效的安装包信息。请检查网络，或稍后再试。</p></div>' +
      B("update", "重试", "btn full blue");
  }
}
