const nightQuery = matchMedia("(prefers-color-scheme: dark)");
const themeNames = { system: "跟随系统", light: "浅色", dark: "深色" };
Object.assign(paths, {
  palette:
    "M12 3a9 9 0 1 0 0 18c3 0 3-2 2-4s0-3 2-3h2a3 3 0 0 0 3-3c0-4-4-8-9-8ZM7 11h.3M10 7h.3M15 8h.3M8 15h.3",
  dark: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  light:
    "M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  system: "M4 4h16v13H4zM9 21h6m-3-4v4M12 4v13",
});
function syncTheme() {
  const dark =
    appearance === "system"
      ? (window.Fangyu?.isNight?.() ?? nightQuery.matches)
      : appearance === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  window.Fangyu?.setDarkBars?.(dark);
  const hint = $("#themeHint");
  if (hint)
    hint.textContent =
      appearance === "system"
        ? "当前随系统显示" + (dark ? "深色" : "浅色") + "。"
        : "已固定为" + themeNames[appearance] + "，系统切换时保持不变。";
}
nightQuery.addEventListener("change", syncTheme);
function appearanceSheet() {
  sheet(
    "外观",
    `<p>选择桌面、卡片和底部玻璃导航的配色。</p>
    <div class="themes" role="group" aria-label="主题模式">${Object.entries(
      themeNames,
    )
      .map(
        ([k, title]) =>
          `<button data-act="theme:${k}" aria-pressed="${appearance === k}"><span class="sample ${k}"><i></i><i></i><b></b></span>${I(k, 16)} ${title}</button>`,
      )
      .join("")}</div>
    <p id="themeHint" role="status"></p>` +
      B("design", "自定义桌面", "btn full") +
      B("close", "完成", "btn full blue"),
  );
  syncTheme();
}
function changeTheme(k) {
  if (!Object.prototype.hasOwnProperty.call(themeNames, k)) return;
  appearance = k;
  syncTheme();
  document
    .querySelectorAll(".themes button")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.act === "theme:" + k),
    );
  persist();
  if (storageError) toast("主题已切换，但未能保存。请检查存储空间");
}
