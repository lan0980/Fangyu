const assert = require("node:assert/strict");
module.exports = async ({ p, act, shot }) => {
  const fill = (s, v) => p.locator(s).fill(String(v));
  const click = (s) => p.locator(s).click();
  const before = await p.evaluate(() => localStorage.getItem("fangyu.v1"));
  await p.evaluate(async () => {
    window.requests = [];
    window.Fangyu = {
      readMetrics(id, url) {
        window.requests.push(url);
        const time = Array.from({ length: 72 }, (_, i) =>
          new Date(Date.UTC(2026, 11, 17, i)).toISOString().slice(0, 16),
        );
        const series = (a) => time.map((_, i) => a[(i + 2) % a.length]);
        window.onMetrics(
          id,
          window.offline
            ? "{}"
            : JSON.stringify({
                current: {
                  temperature_2m: 16,
                  relative_humidity_2m: 68,
                  weather_code: 2,
                  time: "2026-12-17T22:15",
                },
                hourly: {
                  time,
                  temperature_2m: series([
                    16, 15, 13, 11, 11, 12, 13, 14, 17, 18, 19, 20,
                  ]),
                  weather_code: series([2, 3, 61, 80, 3, 2, 0, 0]),
                  precipitation_probability: series([
                    12,
                    28,
                    70,
                    56,
                    20,
                    6,
                    null,
                    0,
                  ]),
                },
                daily: {
                  time: ["2026-12-17", "2026-12-18", "2026-12-19"],
                  temperature_2m_min: [13, 11, 12],
                  temperature_2m_max: [20, 20, 21],
                  weather_code: [2, 61, 0],
                },
              }),
        );
      },
    };
    await chooseCity(cards[0], { name: "成都", point: [30.67, 104.06] });
  });
  assert.equal(await p.locator(".miniForecast>div").count(), 6);
  assert.match(
    await p.evaluate(() => requests[0]),
    /hourly=temperature_2m,weather_code,precipitation_probability/,
  );
  assert.equal(await p.evaluate(() => requests.length), 1);
  await shot("trend");
  await act("detail:6");
  const hours = p.locator(".hoursScroll .hourLine>div");
  assert.equal(await hours.count(), 24);
  assert.match(await hours.first().innerText(), /22时/);
  assert.match(
    await hours.nth(2).innerText(),
    /12\/18 00时[\s\S]*雨[\s\S]*70%/,
  );
  assert.match(await hours.nth(6).innerText(), /—/);
  assert.ok(
    await p
      .locator(".hoursScroll")
      .evaluate((n) => n.scrollWidth > n.clientWidth),
  );
  await shot("hourly");
  await act("close");
  assert.deepEqual(
    await p.evaluate(async () => {
      const c = cards[0];
      c.data.nextHour = Date.now() - 1;
      c.at = Date.now() - 60000;
      window.offline = true;
      weatherSetup();
      await new Promise((r) => setTimeout(r, 25));
      weatherSetup();
      return [requests.length, c.failed, c.data.hours.length];
    }),
    [2, true, 24],
  );
  await act("edit");
  await act("design");
  await fill("#deskTitle", "晚风手记");
  await click('.tints [data-tint="lilac"]');
  await fill("#design-radius", 30);
  await fill("#design-gap", 19);
  await shot("design");
  await click("#saveDesign");
  await act("edit");
  await p.reload();
  assert.equal(await p.locator("header h1").innerText(), "晚风手记");
  assert.equal(
    await p.locator(".desk").evaluate((n) => getComputedStyle(n).gap),
    "19px",
  );
  assert.equal(
    await p
      .locator(".desk .card")
      .first()
      .evaluate((n) => getComputedStyle(n).borderRadius),
    "30px",
  );
  await act("tab:manage");
  await act("appearance");
  await act("design");
  await click("#resetDesign");
  await act("close");
  await act("tab:home");
  assert.equal(await p.locator("header h1").innerText(), "晚风手记");
  await act("tab:store");
  await act("install:goal");
  await act("confirm:goal");
  await click(".desk .goal");
  await fill("#goalName", "阅读计划");
  await fill("#goalTotal", 80);
  await fill("#goalDone", 81);
  assert.ok(await p.locator("#saveGoal").isDisabled());
  await fill("#goalDone", 32);
  await fill("#goalUnit", "页");
  await click("#saveGoal");
  await p.reload();
  assert.match(await p.locator(".desk .goal").innerText(), /40%/);
  await act("tab:store");
  await act("filter:工具");
  const samples = {
    downloadtime: [[1, 100], "1分20秒"],
    scaleimage: [[1920, 1080, 640], "640 × 360 px"],
    pace: [[5, 25], "5分0秒/公里"],
    energy: [[1000, 2, 0.6], "2 度"],
    mileage: [[500, 32], "6.40 升/百公里"],
    video: [[8, 2], "120 MB"],
    compareprice: [[18, 3, 20, 4], "B 更划算"],
    split: [[100, 3], "33.33 元"],
  };
  for (const [k, [values, answer]] of Object.entries(samples)) {
    await act("tryTool:" + k);
    assert.ok(await p.locator("#saveTool").isDisabled());
    for (const [i, n] of values.entries())
      await fill("#params [name=" + "abcd"[i] + "]", n);
    assert.equal(await p.locator(".readout strong").innerText(), answer);
    if (k === "split") {
      assert.match(
        await p.locator(".readout span").innerText(),
        /1 人付 33.34 元/,
      );
      await fill("#params [name=b]", 0);
      assert.ok(await p.locator("#saveTool").isDisabled());
      await fill("#params [name=b]", 3);
      await click("#saveTool");
      await p.reload();
      assert.match(await p.locator(".desk .split").innerText(), /33.33 元/);
    } else await act("close");
  }
  await p.evaluate((s) => localStorage.setItem("fangyu.v1", s), before);
  await p.reload();
  console.log(
    "3.1 hourly forecast, offline cache, DIY, goal and 8 calculators OK",
  );
};
