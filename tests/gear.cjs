const assert = require("node:assert/strict");
module.exports = async ({ p, act, shot }) => {
  const key = "fangyu.v1";
  const before = await p.evaluate((k) => localStorage.getItem(k), key);
  const viewport = p.viewportSize();
  const read = () =>
    p.evaluate(
      (k) =>
        JSON.parse(localStorage.getItem(k)).cards.find((c) => c.k === "gear"),
      key,
    );
  const estimate = () => p.innerText(".gearEstimate");
  const fit = async (selector) =>
    assert(
      await p
        .locator(selector)
        .evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1,
        ),
      selector,
    );
  const [todayStr, yesterday, tomorrow] = await p.evaluate(() =>
    [0, -1, 1].map((v) => isoDay(today() + v)),
  );
  await act("tab:store");
  await act("filter:生活");
  await p.fill("#query", "数码");
  await act("install:gear");
  await act("confirm:gear");
  await p.fill("#gearName", "随身手机");
  await p.fill("#gearPrice", "4299");
  await p.fill("#gearBought", todayStr);
  assert.match(await estimate(), /1 天 · 净花费 ¥4299.00/);
  await p.fill("#gearBought", tomorrow);
  assert.match(await estimate(), /晚于今天/);
  await p.fill("#gearBought", "2024-02-28");
  await p.click("#gearStopped");
  await p.fill("#gearEnd", "2024-02-27");
  await p.click("#saveGear");
  assert.match(await estimate(), /早于购买/);
  assert(!(await read()).devices);
  await p.fill("#gearEnd", "2024-03-01");
  await p.fill("#gearRepair", "100.01");
  await p.fill("#gearResale", "2000");
  assert.match(await estimate(), /3 天 · 净花费 ¥2399.01/);
  assert.match(await estimate(), /¥799.67/);
  for (const bad of ["-1", "NaN", "1.555", "1e2", "100000000"]) {
    await p.fill("#gearPrice", bad);
    await p.click("#saveGear");
    assert.match(await estimate(), /金额/);
  }
  await p.fill("#gearPrice", "4599");
  await p.fill("#gearBought", "2025-01-01");
  await p.fill("#gearEnd", "2025-12-31");
  await p.fill("#gearRepair", "201");
  await p.click("#addRepair");
  await p.fill("#gearRepair1", "50");
  await p.fill("#gearResale", "1200");
  assert.match(await estimate(), /365 天 · 净花费 ¥3650.00/);
  assert.match(await estimate(), /¥10.00/);
  await shot("gearStopped");
  await p.click("#saveGear");
  await p.click("#addGear");
  await p.fill("#gearName", "工作笔记本");
  await p.fill("#gearPrice", "7299.99");
  await p.fill("#gearBought", yesterday);
  assert.match(await estimate(), /¥3650.00/);
  await p.fill("#gearPrice", "7299");
  await p.fill("#gearBought", await p.evaluate(() => isoDay(today() - 729)));
  await p.check("#gearPin");
  await p.click("#saveGear");
  assert.equal((await read()).featured, 1);
  assert.match(await p.innerText(".gearSummary"), /¥10949.00/);
  await shot("gearBook");
  await act("close");
  await p.reload();
  assert.match(await p.innerText(".gear"), /工作笔记本/);
  assert.match(await p.innerText(".gear"), /¥10.00/);
  await shot("gearHome");
  const times = await p.evaluate(() => {
    const [old, live] = cards.find((c) => c.k === "gear").devices;
    return [
      gearStats(old).days,
      gearStats(old, today() + 1).days,
      gearStats(live, today() + 1).days,
    ];
  });
  assert.deepEqual(times, [365, 365, 731]);
  await p.setViewportSize({ width: 320, height: 680 });
  await p.emulateMedia({ colorScheme: "dark" });
  await p.evaluate(() => {
    cards.find((c) => c.k === "gear").span = 1;
    paint();
  });
  await fit(".gear");
  await p.click(".gear");
  await p.click('.gearRow[data-index="0"]');
  await p.click("#gearActive");
  await p.click("#saveGear");
  assert.equal((await read()).devices[0].resale, 0);
  await p.click('.gearRow[data-index="0"]');
  await p.click("#deleteGear");
  await p.click("#keepGear");
  assert.equal((await read()).devices.length, 2);
  await p.click("#deleteGear");
  await p.click("#eraseGear");
  assert.equal((await read()).featured, 0);
  assert.equal((await read()).devices[0].name, "工作笔记本");
  await p.click(".gearRow");
  await p.fill("#gearName", "<img src=x>");
  await p.click("#saveGear");
  assert.equal(await p.locator(".gearRow img").count(), 0);
  await p.click(".gearRow");
  await p.fill("#gearName", "未提交");
  await p.click("#cancelGear");
  await p.click("#keepEditing");
  await p.click("#cancelGear");
  await p.click("#discardGear");
  assert.equal((await read()).devices[0].name, "<img src=x>");
  await p.click(".gearRow");
  await p.click("#deleteGear");
  await p.click("#eraseGear");
  assert.match(await p.innerText(".gear"), /添加设备/);
  await p.click("#undoGear");
  assert.equal((await read()).devices.length, 1);
  await p.setViewportSize(viewport);
  await p.emulateMedia({ colorScheme: "light" });
  await p.evaluate(([k, v]) => localStorage.setItem(k, v), [key, before]);
  await p.reload();
  console.log(
    "Device ledger, inclusive dates, cost, history, storage and pinning OK",
  );
};
