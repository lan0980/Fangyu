const releasesUrl = "https://api.github.com/repos/lan0980/Fangyu/releases";

function formatVersion(version) {
  return version.replace("-preview.", " Beta ");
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
    <p>${esc(hint)}</p>${ready && !updatePrefs.accepted && tag.includes("-preview.") ? betaWarning : ""}</div>` +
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
const betaWarning =
  '<p class="risk">测试版可能出现异常或导致数据丢失。请先备份重要记录，安装后无法直接降级。</p>';
function updateOptions() {
  return `<div class="updateOptions">
    <label><span>自动检查更新<small>使用方屿时，每 30 分钟向 GitHub 查询</small></span><input type="checkbox" role="switch" id="autoCheck" ${updatePrefs.enabled ? "checked" : ""}></label>
    <label><span>接收测试版提醒<small>关闭后只提醒正式版，仍可手动查询</small></span><input type="checkbox" role="switch" id="betaCheck" ${updatePrefs.beta ? "checked" : ""} ${updatePrefs.enabled ? "" : "disabled"}></label>
  </div>`;
}
function bindOptions() {
  $("#autoCheck").onchange = () => {
    updatePrefs.enabled = $("#autoCheck").checked;
    $("#betaCheck").disabled = !updatePrefs.enabled;
    persist();
  };
  $("#betaCheck").onchange = () => {
    updatePrefs.beta = $("#betaCheck").checked;
    persist();
  };
}

async function findUpdate(preview, box) {
  const data = await readJson(
    releasesUrl + (preview ? "?per_page=10" : "/latest"),
  ).catch(() => null);
  const choice = usableRelease(data, preview);
  if (choice) return choice;
  if (box) {
    if (!box.isConnected || box.dataset.stage) throw Error();
    box.innerHTML = "<p>正在通过 GitHub 备用清单查询…</p>";
    if (data?.githubLimited) box.dataset.limited = "true";
  }
  const index = await readJson(
    channelIndex + (preview ? "preview" : "stable") + ".json",
  );
  const fallback = usableRelease(index, preview);
  if (!fallback) throw Error();
  return fallback;
}

function offerUpdate(box, { release, asset }, automatic) {
  const beta = release.prerelease;
  const modal = box.closest(".sheet");
  modal.classList.add("announcement");
  modal.querySelector('[role="dialog"]').setAttribute("aria-modal","true");
  const label = esc(formatVersion(release.tag_name.slice(1)));
  const notes = esc(String(release.body || "").slice(0, 1500));
  box.innerHTML = `<div class="panel">
    <h3 class="row">${I("update", 19)}${beta ? "测试版" : "正式版"}已发布</h3>
    <h2 class="gap">方屿 ${label}</h2>
    ${notes ? `<details class="updateNotes" open><summary>查看更新内容</summary><p class="releaseNotes">${notes}</p></details>` : ""}
    ${beta && !updatePrefs.accepted ? betaWarning : "<p>在应用内下载并校验安装包，安装前由你确认。</p>"}
  </div><button class="btn full blue" id="downloadUpdate">下载更新　${apkSize(asset.size)}</button>
  ${B("close", "取消", "btn full")}
  ${beta ? '<button class="btn full" id="waitStable">等正式版，关闭测试版提醒</button>' : ""}`;
  if (beta)
    $("#waitStable").onclick = () => {
      updatePrefs.beta = false;
      persist();
      closeSheet();
      toast("已关闭测试版提醒");
    };
  const download = () => {
    if (!window.Fangyu?.downloadUpdate) return toast("请在安卓应用中下载更新");
    if (updateState()) return refreshUpdate();
    window.Fangyu.downloadUpdate(
      release.tag_name,
      asset.size,
      asset.digest,
      Number.isSafeInteger(asset.id) && asset.id > 0 ? String(asset.id) : "",
    );
  };
  $("#downloadUpdate").onclick = () => {
    if (!beta || updatePrefs.accepted) return download();
    const button = $("#downloadUpdate");
    button.outerHTML = `<div class="confirmRisk">${betaWarning}<button class="btn full blue" id="confirmBeta">了解风险，下载测试版</button></div>`;
    box.querySelector(".panel .risk").remove();
    $("#confirmBeta").onclick = () => {
      if (window.Fangyu?.downloadUpdate && !updateState()) {
        updatePrefs.accepted = true;
        persist();
      }
      download();
    };
    $("#confirmBeta").focus();
  };
}

async function checkVersion() {
  const preview = updateChannel === "preview";
  sheet(
    "检查更新",
    `<div class="buildInfo row"><span>${brand()}</span><div><small>当前安装</small><h3>方屿 ${esc(formatVersion(appVersion))}</h3></div></div>
    <div class="switch channels" role="group" aria-label="更新通道">${updateChannelButton("stable", "正式版")}${updateChannelButton("preview", "测试版")}</div>
    <p id="channelHint">${preview ? "仅检查测试版。切回正式版可查看稳定更新，不会覆盖安装低版本。" : "只检查正式版，适合日常使用。切换通道不会更改已安装的版本。"}</p>
    <div id="versionResult" role="status" aria-live="polite"><p>正在查询 GitHub…</p></div>${updateOptions()}`,
  );
  bindOptions();
  const box = $("#versionResult");
  if (updateState()) return refreshUpdate();
  try {
    const candidate = await findUpdate(preview, box);
    if (!box.isConnected || box.dataset.stage) return;
    const diff = compareVersions(
      candidate.parts,
      versionParts("v" + appVersion),
    );
    if (diff > 0) return offerUpdate(box, candidate, false);
    const label = esc(formatVersion(candidate.release.tag_name.slice(1)));
    box.innerHTML =
      `<div class="panel"><h3 class="row">${I(diff < 0 ? "info" : "check", 19)}${diff < 0 ? "当前版本较新" : "已是最新版本"}</h3><p>最新发布　${label}</p>${diff < 0 ? "<p>保留当前版本，等有更高版本再更新。</p>" : ""}</div>` +
      B("update", "重新检查", "btn full blue");
  } catch {
    if (!box.isConnected || box.dataset.stage) return;
    box.innerHTML =
      `<div class="panel"><h3>暂时无法确认版本</h3><p>${box.dataset.limited ? "GitHub 接口受限，共享网络或 VPN 出口可能触发访问限制。" : "未能获取有效的版本信息。"}备用清单也不可用，请检查网络或 VPN 分流设置后重试。</p></div>` +
      B("update", "重试", "btn full blue");
  }
}

let checkingUpdates = false;
function canNotify() {
  return (
    updatePrefs.enabled &&
    !document.hidden &&
    !edit &&
    !hold &&
    tab !== "make" &&
    !$(".sheet") &&
    !$("nav.pressed") &&
    !$("input:focus, textarea:focus, select:focus") &&
    !updateState()
  );
}
async function automaticCheck() {
  const now = Date.now(),
    age = now - updatePrefs.last;
  if (
    !window.Fangyu?.readMetrics ||
    checkingUpdates ||
    (age >= 0 && age < 1800000) ||
    !canNotify()
  )
    return;
  checkingUpdates = true;
  try {
    updatePrefs.last = now;
    persist();
    for (const preview of [false, true]) {
      if (!canNotify() || (preview && !updatePrefs.beta)) return;
      const candidate = await findUpdate(preview).catch(() => null);
      if (
        !candidate ||
        compareVersions(candidate.parts, versionParts("v" + appVersion)) <= 0
      )
        continue;
      if (
        !canNotify() ||
        (preview && !updatePrefs.beta) ||
        candidate.release.tag_name === updatePrefs.seen
      )
        return;
      sheet(
        "发现新版本",
        `<p id="channelHint">当前安装　方屿 ${esc(formatVersion(appVersion))}</p><div id="versionResult" role="status"></div>`,
      );
      offerUpdate($("#versionResult"), candidate, true);
      updatePrefs.seen = candidate.release.tag_name;
      persist();
      return;
    }
  } finally {
    checkingUpdates = false;
  }
}
function startUpdateChecks() {
  if (!window.Fangyu?.readMetrics) return;
  setTimeout(automaticCheck, 4000);
  setInterval(automaticCheck, 30000);
  document.addEventListener("visibilitychange", automaticCheck);
}
