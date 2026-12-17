const assert = require("node:assert/strict");
module.exports = async ({ p, act, state, shot }) => {
  await p.evaluate(() => {
    cards = cards.filter((c) => [6, 8, 9].includes(c.id));
    paint();
  });
  const cd = await p.context().newCDPSession(p);
  const touch = (type, x, y) =>
    cd.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x != null ? [{ x, y }] : [],
    });
  const card = async (id) => (await state()).cards.find((c) => c.id === id);
  const box = (id) => p.locator('[data-card="' + id + '"]').boundingBox();
  await touch("touchStart", 260, 305);
  await p.locator(".floating").waitFor();
  await touch("touchMove", 103, 510);
  await touch("touchEnd");
  assert.equal((await card(8)).grid[2], 2);
  assert.equal((await card(9)).grid[2], 4);
  await act("edit");
  await p.reload();
  const timer = await box(8),
    todo = await box(9);
  assert.equal(timer.x, todo.x);
  assert.ok(timer.y + timer.height < todo.y);
  await act("edit");
  await p.setViewportSize({ width: 390, height: 914 });
  await shot("desktop");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(265);
  const resize = async (id, dx, cancel = false) => {
    const r = await p.locator('[data-act="size:' + id + '"]').boundingBox();
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2;
    await touch("touchStart", x, y);
    await touch("touchMove", x + dx, y);
    await touch(cancel ? "touchCancel" : "touchEnd");
  };
  await resize(9, 95, true);
  assert.equal((await box(9)).width, todo.width);
  await resize(9, 95);
  assert.ok((await box(9)).width > 330);
  assert.equal((await card(9)).span, 2);
  assert.equal(
    await p.evaluate(
      () =>
        getComputedStyle(document.querySelector("header"), "::before")
          .backgroundColor ===
        getComputedStyle(document.querySelector("nav")).backgroundColor,
    ),
    true,
  );
  await act("edit");
  await p.reload();
  assert.ok((await box(9)).width > 330);
  await shot("spaced");
  await act("edit");
  await act("size:9");
  await act("down:9");
  assert.equal((await card(9)).grid[2], 5);
  await act("down:9");
  assert.equal((await card(9)).grid[2], 6);
  await act("up:9");
  await act("up:9");
  await act("up:9");
  await act("size:8");
  assert.equal((await card(8)).span, 2);
  assert.equal((await card(9)).grid[2], 4);
  await act("size:8");
  await p.evaluate(() => {
    add("timer");
    add("todo");
    paint();
  });
  await p.reload();
  assert.deepEqual(
    (await state()).cards.map((c) => c.grid[2]).sort((a, b) => a - b),
    [0, 2, 4, 5, 6],
  );
  await touch("touchStart", 85, 308);
  await p.locator(".floating").waitFor();
  await touch("touchMove", 290, 785);
  await p.waitForFunction(() => hold?.target >= 13);
  await touch("touchEnd");
  assert.ok((await card(8)).grid[2] >= 13);
  await cd.detach();
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  console.log(
    "Touch placement, gaps, resize, cancel, collision and reload passed",
  );
};
