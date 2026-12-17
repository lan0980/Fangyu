// Positions are zero-based cells. Keep independent two- and four-column layouts.
const tablet = matchMedia("(min-width: 600px)");
const columns = () => (tablet.matches ? 4 : 2);
const defaultWide = new Set([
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
    if (off.has(c.k) && c.grid && !fits(used, c.grid[cols], cardSpan(c), cols))
      delete c.grid[cols];
  }
  // Preserve reading order for keyboard users and exports to older app versions.
  const sorted = entries.slice().sort((a, b) => a.cell - b.cell);
  let i = 0;
  cards = cards.map((c) => (off.has(c.k) ? c : sorted[i++].c));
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
    )}${edit && entries.length ? emptyCells(entries, cols, rowCount(entries, cols) + 1) : ""}</div>`;
}
function moveStep(c, action) {
  const cols = columns(),
    entries = layout(
      cards.filter((v) => !off.has(v.k)),
      cols,
    );
  const e = entries.find((v) => v.c === c);
  let n = e.cell,
    w = e.span;
  if (action === "size") w = 3 - w;
  else {
    const step = action === "up" ? -1 : 1;
    do {
      n += step;
    } while (n >= 0 && (n % cols) + w > cols);
    if (n < 0) return toast("已在第一个位置");
  }
  saveLayout(moveTo(entries, c.id, n, w, cols), cols);
  paint();
  showTile(c.id);
}
function showTile(id) {
  const item = page.querySelector(`[data-card="${id}"]`);
  if (item) item.scrollIntoView({ block: "nearest" });
}
function editControls(c, span, cell, cols) {
  const id = c.id,
    wide = span === 2,
    left = !wide && cell % cols === cols - 1;
  return (
    `<div class="editbar ${left ? "inset" : ""}">${B("up:" + id, I("up", 18), "", "前移")}${B("down:" + id, I("down", 18), "", "后移")}${B("remove:" + id, I("minus", 18), "red", "移除")}</div>` +
    B(
      "size:" + id,
      I("stretch", 18),
      "sizer" + (left ? " left" : ""),
      wide ? "缩成方块" : "拉成横卡",
    )
  );
}
paths.stretch = "M3 12h18m-5-5 5 5-5 5M8 7l-5 5 5 5";
tablet.addEventListener("change", () => {
  if (tab !== "home" || !$(".desk")) return;
  if (hold) endCard(false);
  if (!$(".sheet")) paint();
  else $(".desk").outerHTML = desktop(cards.filter((c) => !off.has(c.k)));
});
