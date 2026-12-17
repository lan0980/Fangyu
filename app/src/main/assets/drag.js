// The preview never mutates the workspace. Only a completed gesture saves positions.
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let hold = null,
  silenceClick = false;
function lifting() {
  return !!hold?.active;
}
function armCard(e, p, id) {
  silenceClick = false;
  const handle = e.target.closest(".edgeGrip"),
    item = e.target.closest(".desk .tile");
  if (
    !item ||
    (!handle && !e.target.closest(".card")) ||
    hold ||
    $(".sheet") ||
    tab !== "home"
  )
    return;
  hold = {
    id,
    item,
    card: item.querySelector(".card"),
    resize: !!handle,
    left: handle?.classList.contains("left"),
    x: p.clientX,
    y: p.clientY,
    grid: item.parentElement,
  };
  if (!handle && !edit) hold.timer = setTimeout(liftCard, 490);
}
function liftCard() {
  const h = hold;
  if (!h || !h.card.isConnected || $(".sheet")) return endCard(false);
  // A new gesture can start while the previous card is still settling.
  // Use grid geometry so the next resize never inherits a transient scale.
  page.classList.add("moving");
  $("#app").classList.add("arranging");
  const r = h.item.getBoundingClientRect();
  h.dx = h.x - r.left;
  h.dy = h.y - r.top;
  h.startX = h.x;
  h.startY = h.y;
  h.cols = columns();
  h.entries = layout(
    cards.filter((c) => !off.has(c.k)),
    h.cols,
  );
  h.origin = h.entries.find((v) => v.c.id === +h.item.dataset.card);
  h.rows = rowCount(h.entries, h.cols) + 1;
  h.tiles = [...h.grid.querySelectorAll(".tile")];
  h.active = true;
  h.grid.classList.add("jiggle");
  observeRails();
  if (h.resize) {
    h.item.classList.add("sizing");
    h.item.classList.toggle("anchorRight", !!h.left);
    h.baseWidth = r.width;
  } else {
    h.ghost = h.card.cloneNode(true);
    h.ghost.removeAttribute("data-act");
    refreshMoonOnClone(h.card, h.ghost);
    h.ghost.setAttribute("aria-hidden", "true");
    h.ghost.classList.add("floating");
    Object.assign(h.ghost.style, {
      width: r.width + "px",
      height: r.height + "px",
    });
    $("#app").append(h.ghost);
    h.item.classList.add("slot");
    floatAt(h);
    h.frame = requestAnimationFrame(autoEdge);
  }
  window.Fangyu?.liftFeedback?.();
  silenceClick = true;
  previewLayout(h, h.origin.cell, h.origin.span);
}
function floatAt(h) {
  const r = page.getBoundingClientRect();
  const x = Math.max(
    r.left + 5,
    Math.min(r.right - h.ghost.offsetWidth - 5, h.x - h.dx),
  );
  const y = Math.max(
    r.top,
    Math.min(r.bottom - h.ghost.offsetHeight, h.y - h.dy),
  );
  h.ghost.style.transform = `translate3d(${x}px,${y}px,0) ${reducedMotion.matches ? "" : "scale(1.018) rotate(-.2deg)"}`;
}
function autoEdge() {
  const h = hold;
  if (!h?.ghost) return;
  const r = page.getBoundingClientRect();
  const top = r.top + 32;
  const bottom = r.bottom - 32;
  const amount =
    h.y < top
      ? -Math.min(12, (top - h.y) / 4)
      : h.y > bottom
        ? Math.min(5, (h.y - bottom) / 8)
        : 0;
  if (amount && h.moved) {
    const prev = page.scrollTop;
    page.scrollTop += amount;
    if (page.scrollTop !== prev) place(h);
  }
  h.frame = requestAnimationFrame(autoEdge);
}
function previewLayout(h, target, span) {
  if (h.target === target && h.span === span) return;
  h.target = target;
  h.span = span;
  const next = moveTo(h.entries, h.origin.c.id, target, span, h.cols);
  h.next = next;
  const animate = !reducedMotion.matches;
  const before = animate ? h.tiles.map((n) => n.getBoundingClientRect()) : null;
  const placements = new Map(next.map((v) => [v.c.id, v]));
  for (const tile of h.tiles) {
    const e = placements.get(+tile.dataset.card);
    tile.style.cssText = gridStyle(e.cell, e.span, h.cols);
  }
  if (h.resize) {
    h.item.classList.toggle("wide", span === 2);
    h.card.classList.toggle("square", span === 1);
    h.card.classList.toggle("wide", span === 2);
  }
  h.grid.querySelectorAll(".vacant").forEach((n) => n.remove());
  h.grid.insertAdjacentHTML("beforeend", emptyCells(next, h.cols, h.rows));
  if (!animate) return;
  h.tiles.forEach((n, i) => {
    if (n === h.item || !n.animate) return;
    n.getAnimations().forEach((a) => a.cancel());
    const r = n.getBoundingClientRect(),
      x = before[i].left - r.left,
      y = before[i].top - r.top;
    if (x || y)
      n.animate(
        [{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }],
        { duration: 165, easing: "ease-out" },
      );
  });
}
function place(h) {
  const grid = h.grid.getBoundingClientRect();
  const gap = parseFloat(getComputedStyle(h.grid).columnGap);
  const pitchX = (grid.width + gap) / h.cols,
    pitchY = h.item.offsetHeight + gap;
  const bounds = page.getBoundingClientRect();
  const y = Math.max(bounds.top, Math.min(h.y, bounds.bottom));
  const row = Math.min(
    h.rows - 1,
    Math.max(0, Math.floor((y - grid.top + gap / 2) / pitchY)),
  );
  const col = Math.max(
    0,
    Math.min(
      h.cols - h.origin.span,
      Math.floor((h.x - grid.left + gap / 2) / pitchX) -
        (h.origin.span === 2 && h.dx >= pitchX ? 1 : 0),
    ),
  );
  // Extend the drop area as the finger reaches its last row.
  if (row === h.rows - 1 && h.rows < Math.floor(100000 / h.cols)) h.rows++;
  previewLayout(h, row * h.cols + col, h.origin.span);
}
function moveCard(e, p, id) {
  const h = hold;
  if (!h || id !== h.id) return;
  if (!h.active) {
    if (!h.resize && edit && Math.hypot(p.clientX - h.x, p.clientY - h.y) > 4) {
      liftCard();
      if (!h.active) return;
    } else if (!h.resize) {
      if (Math.hypot(p.clientX - h.x, p.clientY - h.y) > 8) endCard(false);
      return;
    }
    if (h.resize) {
      if (Math.abs(p.clientX - h.x) < 4) return;
      liftCard();
    }
    if (!h.active) return;
  }
  if (e.cancelable) e.preventDefault();
  h.x = p.clientX;
  h.y = p.clientY;
  if (h.resize) {
    const distance = (h.x - h.startX) * (h.left ? -1 : 1);
    const gap = parseFloat(getComputedStyle(h.grid).columnGap);
    const step = (h.grid.clientWidth + gap) / h.cols;
    const width = Math.min(
      2 * step - gap,
      Math.max(step - gap, h.baseWidth + distance),
    );
    const span = width > 1.5 * step - gap ? 2 : 1;
    previewLayout(h, h.origin.cell, span);
    h.item.style.width = width + "px";
  } else {
    if (!h.moved && Math.hypot(h.x - h.startX, h.y - h.startY) < 6) return;
    h.moved = true;
    floatAt(h);
    place(h);
  }
}
function endCard(commit) {
  const h = hold;
  if (!h) return;
  hold = null;
  clearTimeout(h.timer);
  if (!h.active) return;
  cancelAnimationFrame(h.frame);
  const start =
    commit && !reducedMotion.matches
      ? (h.ghost || h.item).getBoundingClientRect()
      : null;
  h.ghost?.remove();
  page.classList.remove("moving");
  if (tab !== "home" || !h.grid.isConnected) return;
  if (commit && h.cols === columns()) {
    if (
      (h.target !== h.origin.cell || h.span !== h.origin.span) &&
      h.entries.length === cards.filter((c) => !off.has(c.k)).length
    )
      saveLayout(h.next, h.cols);
    edit = true;
  }
  paint();
  if (!commit) return;
  const tile = showTile(h.origin.c.id);
  // Animate the surface only. The badge and grip remain stationary hit targets.
  if (!tile || !start) return;
  const end = tile.getBoundingClientRect();
  const x = start.left - end.left + (start.width - end.width) / 2;
  const y = start.top - end.top + (start.height - end.height) / 2;
  if (!end.width || !end.height || Math.abs(y) > end.height) return;
  tile.querySelector(".card").animate?.(
    [
      {
        transform: `translate(${x}px, ${y}px) scale(${start.width / end.width}, ${start.height / end.height})`,
      },
      { transform: "none" },
    ],
    { duration: 205, easing: "cubic-bezier(.2,.8,.25,1)" },
  );
}
// The rails never intercept touch. Scrolling remains native on either margin.
const rails = $(".rails");
function updateRails() {
  const range = page.scrollHeight - page.clientHeight;
  const fade = $(".scrollFade");
  fade.classList.toggle("above", page.scrollTop > 1);
  fade.classList.toggle("below", page.scrollTop < range - 1);
  rails.hidden = range < 1;
  if (rails.hidden) return;
  const travel = Math.max(0, page.clientHeight - 64);
  rails.style.transform = `translateY(${(travel * page.scrollTop) / range}px)`;
}
const railObserver = new ResizeObserver(updateRails);
function observeRails() {
  railObserver.disconnect();
  if (!$("#app").classList.contains("arranging")) return;
  railObserver.observe(page);
  railObserver.observe($(".desk"));
  updateRails();
}
page.addEventListener(
  "scroll",
  () => {
    if ($("#app").classList.contains("arranging")) updateRails();
  },
  { passive: true },
);
page.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".desk")) e.preventDefault();
});
page.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length !== 1) return endCard(false);
    const p = e.touches[0];
    armCard(e, p, p.identifier);
  },
  { passive: true },
);
page.addEventListener(
  "touchmove",
  (e) => {
    const p = e.touches[0];
    if (p) moveCard(e, p, p.identifier);
  },
  { passive: false },
);
page.addEventListener(
  "touchend",
  (e) => {
    if (
      hold &&
      Array.from(e.changedTouches).some((p) => p.identifier === hold.id)
    ) {
      if (lifting() && e.cancelable) e.preventDefault();
      endCard(true);
    }
  },
  { passive: false },
);
page.addEventListener("touchcancel", () => endCard(false));
page.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch" && e.button === 0) armCard(e, e, "mouse");
});
window.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "touch") moveCard(e, e, "mouse");
});
window.addEventListener("pointerup", () => {
  if (hold?.id === "mouse") endCard(true);
});
window.addEventListener("pointercancel", () => {
  if (hold?.id === "mouse") endCard(false);
});
window.addEventListener("blur", () => endCard(false));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) endCard(false);
});
document.addEventListener(
  "click",
  (e) => {
    if (silenceClick && e.detail && page.contains(e.target)) {
      e.stopPropagation();
      e.preventDefault();
      silenceClick = false;
    }
  },
  true,
);
