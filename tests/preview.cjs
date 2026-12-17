const assert = require("node:assert/strict");
module.exports = async ({ p, act, open, card, state, installCard, shot }) => {
  await p.addInitScript(() => {
    if (sessionStorage.getItem("fresh"))
      window.Fangyu = { canLocate: () => false, locate() {} };
  });
  await p.evaluate(() => sessionStorage.setItem("fresh", "1"));
  await p.reload();
  await p.waitForSelector('[data-act="locate:6"]');
  await act("close");
  await p.evaluate(() => {
    sessionStorage.removeItem("fresh");
    localStorage.clear();
  });
  await p.reload();
  const cd = await p.context().newCDPSession(p);
  const touch = (type, y) =>
    cd.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: y ? [{ x: 150, y }] : [],
    });
  const center = async (id) => {
    let box = await p.locator('[data-act="detail:' + id + '"]').boundingBox();
    return box.y + box.height / 2;
  };
  let start = await center(6),
    end = await center(7);
  await touch("touchStart", start);
  await p.waitForTimeout(560);
  await p.waitForSelector(".floating");
  for (let y = start + 20; y < end; y += 20) await touch("touchMove", y);
  await touch("touchMove", end);
  await touch("touchEnd");
  await p.waitForSelector(".jiggle");
  assert.equal((await state()).cards[0].id, 7);
  await act("edit");
  await p.reload();
  assert.deepEqual(
    (await state()).cards.slice(0, 2).map((c) => c.id),
    [7, 6],
  );
  await touch("touchStart", await center(7));
  await p.waitForSelector(".floating");
  await touch("touchMove", await center(6));
  await touch("touchCancel");
  assert.deepEqual(
    (await state()).cards.slice(0, 2).map((c) => c.id),
    [7, 6],
  );
  assert.equal(await p.locator(".jiggle").count(), 0);
  await act("play:8");
  await act("reset:8");
  assert.equal((await card(8)).until, 0);
  assert.equal((await card(8)).sec, 1500);
  console.log("touch drag, persistence and desktop reset OK");
  await p.evaluate(() => {
    window.Fangyu = {
      canLocate() {
        return !!window.permitted;
      },
      locate(id) {
        setTimeout(
          () =>
            window.receiveLocation(
              id,
              window.permitted ? [31.47, 102.32] : null,
              "denied",
            ),
          5,
        );
      },
      probeService(id) {
        window.onProbe(
          id,
          200,
          35,
          0,
          "",
          JSON.stringify({ ok: true, version: "<img>" }),
        );
      },
      readMetrics(id, url) {
        let data = url.includes("forecast")
          ? {
              current: {
                temperature_2m: 23,
                weather_code: 2,
                relative_humidity_2m: 68,
              },
              daily: {
                weather_code: [2, 3, 0],
                temperature_2m_min: [13, 14, 15],
                temperature_2m_max: [25, 26, 27],
                time: [0, 1, 2].map((i) =>
                  new Date(Date.now() + i * 86400000)
                    .toISOString()
                    .slice(0, 10),
                ),
              },
            }
          : url.includes("geocoding")
            ? { results: [{ name: "湖州", latitude: 30.86, longitude: 120.1 }] }
            : url.endsWith("quota")
              ? { remaining: 75, total: 100, unit: "次" }
              : { ok: true, version: "<img>" };
        window.onMetrics(id, window.invalid ? "{}" : JSON.stringify(data));
      },
      readBalance(id, key) {
        window.onMetrics(
          id,
          JSON.stringify({
            is_available: true,
            balance_infos: [{ currency: "CNY", total_balance: "36.52" }],
          }),
        );
      },
    };
  });
  await act("tab:store");
  await act("tab:home");
  await act("locate:6");
  await p.waitForSelector("#cityQuery");
  assert.equal((await card(6)).auto, false);
  await p.locator("#cityQuery").fill("湖州");
  await act("findCity:6");
  await act("city:6:0");
  assert.equal((await card(6)).city, "湖州");
  await p.evaluate(() => (window.permitted = true));
  let id = await installCard("cloud");
  await p.waitForFunction(
    (id) =>
      document
        .querySelector('[data-act="detail:' + id + '"]')
        .innerText.includes("当前位置"),
    id,
  );
  assert.equal((await card(id)).auto, true);
  assert(!JSON.stringify(await state()).includes("31.47"));
  await open(id);
  assert.equal(await p.locator(".forecast b").count(), 3);
  await shot("weather");
  await p.getByRole("button", { name: "成都", exact: true }).click();
  assert.equal((await card(id)).auto, false);
  console.log(
    "denied, search, automatic location, forecast, manual override OK",
  );
  for (let k of ["quota", "health", "balance", "ledger", "plugins"]) {
    let id = await installCard(k);
    await open(id);
    if (k === "plugins") {
      assert(await p.locator('.sheet [data-act="about:balance"]').count());
      await act("close");
      continue;
    }
    if (k === "balance") await p.fill("#secret", "discard-this-value");
    else if (k === "ledger") {
      await p.fill("#total", "15");
      await p.fill("#used", "4.8");
    } else await p.fill("#url", "https://example.org/" + k);
    await act("service:" + id);
    const d = (await card(id)).data;
    if (k === "quota") {
      assert.equal(d.remaining, 75);
      await p.evaluate(() => (window.invalid = true));
      await open(id);
      await act("service:" + id);
      assert.equal((await card(id)).failed, true);
      assert.deepEqual((await card(id)).data, d);
      await p.evaluate(() => (window.invalid = false));
    }
    if (k === "health") {
      assert(d.ok);
      assert.equal(await p.locator(".health img").count(), 0);
    }
    if (k === "balance") {
      assert.equal(d.sums[0].total, "36.52");
      assert(!JSON.stringify(await state()).includes("discard-this-value"));
    }
    if (k === "ledger") assert.equal(d.remaining, 10.2);
  }
  console.log("service cards and key non-persistence OK");
};
