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
  await require("./badges.cjs")({ p, shot });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(265);
  const resize = async (id, dx, cancel = false) => {
    const r = await p
      .locator('[data-card="' + id + '"] .edgeGrip')
      .boundingBox();
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2;
    await touch("touchStart", x, y);
    const prior = await box(id);
    await touch("touchMove", x + dx / 2, y);
    await p.waitForTimeout(40);
    const mid = await box(id);
    assert.ok(
      Math.abs(Math.abs(mid.width - prior.width) - Math.abs(dx / 2)) < 5,
      JSON.stringify({ prior, mid }),
    );
    await touch("touchMove", x + dx, y);
    await touch(cancel ? "touchCancel" : "touchEnd");
  };
  const inset = await box(9);
  assert.ok(inset.width < todo.width && inset.x >= 32);
  await resize(9, 130, true);
  assert.equal((await box(9)).width, inset.width);
  await resize(9, 130);
  assert.ok((await box(9)).width > 300);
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
  await resize(9, -130);
  await touch("touchStart", 90, 510);
  await touch("touchMove", 270, 510);
  await touch("touchEnd");
  assert.equal((await card(9)).grid[2], 5);
  await resize(9, -130);
  assert.equal((await card(9)).grid[2], 4);
  await resize(9, -130);
  await resize(8, 130);
  assert.equal((await card(8)).span, 2);
  assert.equal((await card(9)).grid[2], 4);
  await resize(8, -130);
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
  const ghost = await p.locator(".floating").boundingBox();
  const nav = await p.locator("nav").boundingBox();
  assert.ok(ghost.y + ghost.height < nav.y);
  await touch("touchEnd");
  assert.ok((await card(8)).grid[2] >= 13);
  await p.evaluate(() => (page.scrollTop = 0));
  for (const x of [14, 376]) {
    await touch("touchStart", x, 575);
    for (let y = 560; y >= 360; y -= 20) await touch("touchMove", x, y);
    await p.waitForFunction(() => page.scrollTop > 35);
    await touch("touchEnd");
    assert.equal(await p.locator(".floating, .slot").count(), 0);
    await p.evaluate(() => (page.scrollTop = 0));
  }
  await p.evaluate(() => {
    edit = false;
    cards = [];
    seq = 10;
    installed.push("planet");
    add("world", null, false).span = 2;
    add("server", "上海 · 云主机 01", false);
    add("planet", null, false);
    paint(true);
  });
  await act("detail:12");
  await act("newHost:12");
  await p.fill("#label", "香港 · 云主机 02");
  await p.fill("#url", "https://example.com/status");
  await act("appendHost:12");
  assert.equal((await card(12)).hostIndex, 1);
  await p.reload();
  assert.match(await p.locator(".deck").innerText(), /香港/);
  await touch("touchStart", 140, 405);
  await touch("touchMove", 140, 322);
  await touch("touchEnd");
  assert.equal((await card(12)).hostIndex, 0);
  assert.equal(await p.locator(".sheet").count(), 0);
  assert.equal(await p.locator("[data-zone]:visible").count(), 3);
  await p.waitForFunction(
    () => moonTexture && document.querySelector(".luna")?.frame?.disc,
  );
  await shot("collection");
  const discs = await p.evaluate(() =>
    [0, 0.25, 0.5, 0.75, 0.92].map((phase) => {
      const pixels = lunarDisc(phase, 64).data;
      return [pixels[(32 * 64 + 10) * 4], pixels[(32 * 64 + 54) * 4]];
    }),
  );
  const [dark, first, full, last, crescent] = discs;
  assert.ok(dark.every((v) => v < 35) && full.every((v) => v > 55));
  assert.ok(
    first[0] < 35 &&
      first[1] > 55 &&
      last[0] > 55 &&
      last[1] < 35 &&
      crescent[1] < 35,
  );

  await act("edit");
  await resize(11, -130);
  assert.equal(await p.locator("[data-zone]:visible").count(), 1);
  await act("edit");
  await act("detail:12");
  await act("removeHost:12");
  await act("confirmHost:12");
  assert.equal((await card(12)).name, "香港 · 云主机 02");
  await cd.detach();
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  console.log(
    "Touch placement, gaps, resize, cancel, collision and reload passed",
  );
};
