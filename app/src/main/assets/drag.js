// Keep the original grid nodes alive while the finger is down. Only commit on release.
let hold = null,
  silenceClick = false;
function lifting() {
  return !!hold?.ghost;
}
function armCard(e, p, id) {
  silenceClick = false;
  const card = e.target.closest(".desk .card");
  if (
    !card ||
    e.target.closest("button") ||
    hold ||
    $(".sheet") ||
    tab !== "home"
  )
    return;
  const item = card.parentElement;
  hold = {
    id,
    item,
    card,
    x: p.clientX,
    y: p.clientY,
    grid: item.parentElement,
  };
  hold.timer = setTimeout(liftCard, edit ? 170 : 490);
}
function liftCard() {
  const h = hold;
  if (!h || !h.card.isConnected || $(".sheet")) return endCard(false);
  const r = h.card.getBoundingClientRect();
  h.dx = h.x - r.left;
  h.dy = h.y - r.top;
  h.ghost = h.card.cloneNode(true);
  h.ghost.removeAttribute("data-act");
  h.ghost.setAttribute("aria-hidden", "true");
  h.ghost.classList.add("floating");
  Object.assign(h.ghost.style, {
    width: r.width + "px",
    height: r.height + "px",
  });
  $("#app").append(h.ghost);
  h.item.classList.add("slot");
  h.grid.classList.add("jiggle");
  h.grid.closest("main").classList.add("moving");
  window.Fangyu?.liftFeedback?.();
  silenceClick = true;
  h.lastX = h.x;
  h.lastY = h.y;
  floatAt(h);
  h.frame = requestAnimationFrame(autoEdge);
}
function floatAt(h) {
  h.ghost.style.transform = `translate3d(${h.x - h.dx}px,${h.y - h.dy}px,0) scale(1.045) rotate(-1.8deg)`;
}
function autoEdge() {
  const h = hold;
  if (!h?.ghost) return;
  const r = page.getBoundingClientRect(),
    bottom = $("nav").getBoundingClientRect().top;
  const amount =
    h.y < r.top + 65
      ? -Math.min(14, (r.top + 65 - h.y) / 4)
      : h.y > bottom - 38
        ? Math.min(14, (h.y - bottom + 38) / 4)
        : 0;
  if (amount && h.moved) {
    const prev = page.scrollTop;
    page.scrollTop += amount;
    if (page.scrollTop !== prev) place(h);
  }
  h.frame = requestAnimationFrame(autoEdge);
}
function place(h) {
  const children = Array.from(h.grid.children);
  // Hit test against grid slots, independent of the previous movement animation.
  const grid = h.grid.getBoundingClientRect();
  const boxes = children.map((n) => {
    const left = grid.left + n.offsetLeft,
      top = grid.top + n.offsetTop;
    return {
      left,
      top,
      right: left + n.offsetWidth,
      bottom: top + n.offsetHeight,
    };
  });
  const from = children.indexOf(h.item);
  const to = boxes.findIndex(
    (r) =>
      h.x >= r.left - 5 &&
      h.x <= r.right + 5 &&
      h.y >= r.top - 5 &&
      h.y <= r.bottom + 5,
  );
  if (to < 0 || from < 0 || to === from) return;
  if (
    Math.hypot(h.lastX - h.x, h.lastY - h.y) < 12 &&
    Math.abs((h.lastScroll || 0) - page.scrollTop) < 16
  )
    return;
  h.lastX = h.x;
  h.lastY = h.y;
  h.lastScroll = page.scrollTop;
  const previous = children.map((n) => n.getBoundingClientRect());
  if (to > from) children[to].after(h.item);
  else children[to].before(h.item);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    children.forEach((n, i) => {
      if (n === h.item || !n.animate) return;
      n.getAnimations().forEach((a) => a.cancel());
      const r = n.getBoundingClientRect(),
        x = previous[i].left - r.left,
        y = previous[i].top - r.top;
      if (x || y)
        n.animate(
          [{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }],
          { duration: 165, easing: "ease-out" },
        );
    });
  }
}
function moveCard(e, p, id) {
  const h = hold;
  if (!h || id !== h.id) return;
  if (!h.ghost) {
    if (Math.hypot(p.clientX - h.x, p.clientY - h.y) > 8) endCard(false);
    return;
  }
  if (e.cancelable) e.preventDefault();
  h.x = p.clientX;
  h.y = p.clientY;
  h.moved = true;
  floatAt(h);
  place(h);
}
function endCard(commit) {
  const h = hold;
  if (!h) return;
  hold = null;
  clearTimeout(h.timer);
  if (!h.ghost) return;
  cancelAnimationFrame(h.frame);
  h.ghost.remove();
  page.classList.remove("moving");
  if (tab !== "home" || !h.grid.isConnected) return;
  if (commit) {
    const ordered = [...h.grid.children].map((n) =>
      cards.find((c) => "detail:" + c.id === n.firstElementChild.dataset.act),
    );
    const visible = cards.filter((c) => !off.has(c.k));
    if (
      ordered.length === visible.length &&
      ordered.every((c) => visible.includes(c))
    ) {
      let i = 0;
      cards = cards.map((c) => (off.has(c.k) ? c : ordered[i++]));
    }
    edit = true;
  }
  paint();
}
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
