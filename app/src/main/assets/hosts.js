// The original server stays on the card for compatibility with single-host workspaces.
function currentHost(c) {
  return c.hosts?.[(c.hostIndex || 0) - 1] || c;
}
function serverDeck(c) {
  const count = 1 + (c.hosts?.length || 0);
  return (
    server(currentHost(c)) +
    (count > 1
      ? B(
          "flip:" + c.id,
          `上滑切换　${1 + (c.hostIndex || 0)} / ${count}`,
          "hostPage",
          "下一台主机",
        )
      : "")
  );
}
function hostEditor(c, append = false) {
  const h = append
    ? { name: "主机 " + ((c.hosts?.length || 0) + 2) }
    : currentHost(c);
  return (
    (append
      ? ""
      : `<div class="card server">${server(h)}</div><p>${h.url ? "最近成功读取　" + stamp(h) : "当前是示例数据。填写自己的地址后可读取真实指标。"}</p>`) +
    `<label>主机名称<input class="field" id="label" maxlength="20" value="${esc(h.name)}"></label>
 <label>HTTPS 指标地址<input class="field" type="url" id="url" placeholder="https://example.com/metrics.json" value="${esc(h.url || "")}"></label>
 <p>仅手动读取当前主机，请勿填写密钥。CPU、内存为百分比，上行为 MB/s。</p><code>{"cpu":28,"memory":64,"upload":3.8}</code>` +
    B(
      (append ? "appendHost:" : "fetch:") + c.id,
      append ? "添加并刷新" : "保存并刷新",
      "btn full blue",
    ) +
    (append
      ? ""
      : B("newHost:" + c.id, "在这张卡片添加主机", "btn full") +
        B("add:server", "添加独立卡片", "btn full") +
        B("monitorNew", "没有指标接口？添加服务状态", "btn full") +
        (c.hosts?.length
          ? B("removeHost:" + c.id, "移除当前主机", "tiny")
          : ""))
  );
}
function saveHost(c, append) {
  if (refreshing.has(c.id)) return toast("正在刷新中，请稍后再试");
  const url = endpoint($("#url").value.trim()),
    name = $("#label").value.trim();
  if (!name) return toast("请填写名称");
  const h = append ? {} : currentHost(c);
  if (h.url !== url) {
    delete h.at;
    delete h.data;
    delete h.failed;
  }
  Object.assign(h, { url, name });
  if (append) {
    c.hosts = c.hosts || [];
    c.hostIndex = c.hosts.push(h);
  }
  paint();
  return refresh(c);
}
function removeHost(c) {
  if (refreshing.has(c.id)) return toast("刷新完成后再移除");
  if (!c.hosts?.length) return;
  if (c.hostIndex) c.hosts.splice(c.hostIndex - 1, 1);
  else {
    for (const k of ["url", "data", "at", "failed"]) delete c[k];
    Object.assign(c, c.hosts.shift());
  }
  c.hostIndex = 0;
  paint();
}
function flipHost(c, dir) {
  if (!c?.hosts?.length || edit) return;
  const count = c.hosts.length + 1;
  c.hostIndex = ((c.hostIndex || 0) + dir + count) % count;
  persist();
  const card = page.querySelector(`[data-card="${c.id}"] .deck`);
  if (!card) return;
  card.innerHTML = serverDeck(c);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    for (const child of card.querySelectorAll(".between,.metrics"))
      child.animate?.(
        [
          { transform: `translateY(${dir * 24}px)`, opacity: 0.18 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 220, easing: "ease-out" },
      );
}
let swipe;
page.addEventListener("pointerdown", (e) => {
  const tile = e.target.closest(".deck")?.closest(".desk .tile");
  swipe =
    !edit && tile && e.isPrimary
      ? { tile, x: e.clientX, y: e.clientY, id: e.pointerId }
      : null;
});
page.addEventListener("pointercancel", () => (swipe = null));
page.addEventListener("pointerup", (e) => {
  const s = swipe;
  swipe = null;
  if (!s || edit || lifting() || s.id !== e.pointerId || !s.tile.isConnected)
    return;
  const dy = e.clientY - s.y;
  if (Math.abs(dy) < 32 || Math.abs(dy) < Math.abs(e.clientX - s.x)) return;
  silenceClick = true;
  endCard(false);
  flipEntry(
    cards.find((c) => c.id === +s.tile.dataset.card),
    dy < 0 ? 1 : -1,
  );
});
