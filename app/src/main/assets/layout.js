// Positions are zero-based cells. Keep independent two- and four-column layouts.
const tablet = matchMedia("(min-width: 600px)");
const columns = () => (tablet.matches ? 4 : 2);
const defaultWide = new Set([
  "gear",
  "clock",
  "cloud",
  "server",
  "day",
  "planet",
  "water",
  "balance",
  "ledger",
  "quota",
  "plugins",
  "health",
]);
function cardSpan(c) {
  return c.span === 1 || c.span === 2
    ? c.span
    : defaultWide.has(kind(c.k))
      ? 2
      : 1;
}
function fits(used, cell, span, cols) {
  return (
    (cell % cols) + span <= cols &&
    !used.has(cell) &&
    (span === 1 || !used.has(cell + 1))
  );
}
function occupy(used, entry, cell) {
  entry.cell = cell;
  used.add(cell);
  if (entry.span === 2) used.add(cell + 1);
}
function nextSlot(used, start, span, cols) {
  let n = start;
  while (!fits(used, n, span, cols)) n++;
  return n;
}
function layout(visible, cols = columns()) {
  const entries = visible.map((c) => ({ c, span: cardSpan(c) }));
  const used = new Set();
  let cursor = 0;
  for (const e of entries) {
    const n = e.c.grid?.[cols];
    if (
      Number.isSafeInteger(n) &&
      n >= 0 &&
      n < 100000 &&
      fits(used, n, e.span, cols)
    ) {
      occupy(used, e, n);
      cursor = Math.max(cursor, n + e.span);
    }
  }
  // Existing workspaces have no coordinates. Reproduce CSS row order on first use.
  for (const e of entries) {
    if (e.cell !== undefined) continue;
    occupy(used, e, nextSlot(used, cursor, e.span, cols));
    cursor = e.cell + e.span;
  }
  return entries;
}
function rowCount(entries, cols) {
  return entries.reduce(
    (max, e) => Math.max(max, Math.floor(e.cell / cols) + 1),
    0,
  );
}
function moveTo(entries, id, target, span, cols) {
  // Recompute from the initial snapshot for every preview, including when reversing direction.
  const next = entries.map((e) => ({ ...e })),
    active = next.find((e) => e.c.id === id);
  const old = active.cell,
    used = new Set(),
    displaced = [];
  target = Math.max(0, target);
  target -= Math.max(0, (target % cols) + span - cols);
  active.span = span;
  occupy(used, active, target);
  for (const e of next) {
    if (e === active) continue;
    if (fits(used, e.cell, e.span, cols)) occupy(used, e, e.cell);
    else displaced.push(e);
  }
  for (const e of displaced) {
    // Exchange compatible slots, otherwise use the next free space without filling earlier holes.
    const start =
      old !== target && fits(used, old, e.span, cols) ? old : target + span;
    occupy(used, e, nextSlot(used, start, e.span, cols));
  }
  return next;
}
function saveLayout(entries, cols) {
  const used = new Set();
  for (const e of entries) {
    const c = e.c;
    if (!c.grid || typeof c.grid !== "object" || Array.isArray(c.grid))
      c.grid = {};
    c.grid[cols] = e.cell;
    if (e.span !== cardSpan(c)) c.span = e.span;
    occupy(used, e, e.cell);
  }
  for (const c of cards) {
    if (!visibleCard(c) && c.grid && !fits(used, c.grid[cols], cardSpan(c), cols))
      delete c.grid[cols];
  }
  // Preserve reading order for keyboard users and exports to older app versions.
  const sorted = entries.slice().sort((a, b) => a.cell - b.cell);
  let i = 0;
  cards = cards.map((c) => (!visibleCard(c) ? c : sorted[i++].c));
}
function gridStyle(cell, span, cols) {
  return `grid-column:${(cell % cols) + 1} / span ${span};grid-row:${Math.floor(cell / cols) + 1}`;
}
function emptyCells(entries, cols, rows) {
  const used = new Set();
  for (const e of entries) occupy(used, e, e.cell);
  let html = "";
  for (let n = 0; n < rows * cols; n++) {
    if (!used.has(n))
      html += `<i aria-hidden="true" class="vacant" style="${gridStyle(n, 1, cols)}"></i>`;
  }
  return html;
}
function desktop(visible) {
  const cols = columns(),
    entries = layout(visible, cols);
  return `<div class="desk ${edit ? "jiggle" : ""}" style="--cols:${cols}">${entries
    .slice()
    .sort((a, b) => a.cell - b.cell)
    .map((e) => draw(e.c, e, cols))
    .join(
      "",
    )}${edit && entries.length ? emptyCells(entries, cols, rowCount(entries, cols)) : ""}</div>`;
}
function showTile(id) {
  const item = page.querySelector(`[data-card="${id}"]`);
  if (item) item.scrollIntoView({ block: "nearest" });
  return item;
}
function editControls(c, span, cell, cols) {
  const left = span === 1 && cell % cols === cols - 1;
  return (
    B(
      "remove:" + c.id,
      '<svg class="removeDisc" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13.4"/><path d="M8.5 14h11" stroke="currentColor" stroke-linecap="round" stroke-width="2.3"/></svg>',
      "removeBadge",
      "移除卡片",
    ) +
    `<div class="edgeGrip ${left ? "left" : ""}" role="slider" aria-label="调整卡片宽度" aria-valuemin="1" aria-valuemax="2" aria-valuenow="${span}" tabindex="0"></div>`
  );
}
page.addEventListener("keydown", (e) => {
  if (
    !e.target.matches(".edgeGrip") ||
    !["ArrowLeft", "ArrowRight"].includes(e.key)
  )
    return;
  e.preventDefault();
  const id = +e.target.closest(".tile").dataset.card,
    cols = columns();
  const entries = layout(
    cards.filter((v) => visibleCard(v)),
    cols,
  );
  const active = entries.find((v) => v.c.id === id);
  const span = e.key === "ArrowRight" ? 2 : 1;
  if (active.span === span) return;
  saveLayout(moveTo(entries, id, active.cell, span, cols), cols);
  paint();
  page.querySelector(`[data-card="${id}"] .edgeGrip`)?.focus();
});
tablet.addEventListener("change", () => {
  if (tab !== "home" || !$(".desk")) return;
  if (hold) endCard(false);
  if (!$(".sheet")) paint();
  else $(".desk").outerHTML = desktop(cards.filter((c) => visibleCard(c)));
});
