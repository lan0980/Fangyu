const assert = require("node:assert/strict");
module.exports = async ({ p, act, shot }) => {
  const viewport = p.viewportSize();
  const before = await p.evaluate(() => localStorage.getItem("fangyu.v1"));
  const read = () =>
    p.evaluate(() =>
      JSON.parse(localStorage.getItem("fangyu.v1")).cards.filter(
        (c) => c.k === "health",
      ),
    );
  const parsed = await p.evaluate(() => {
    const parse = (body, mode = "health", code = 200, resource = "") =>
      decodeProbe({ body, code }, mode, resource).state;
    const sample = {
      schema: "fangyu.instance.v1",
      provider: "aws",
      state: "passed",
      checkedAt: Date.now(),
    };
    const cloud = {
      data: { attributes: { aggregate_state: "operational" } },
      included: [
        {
          type: "status_page_resource",
          attributes: { public_name: "Web", status: "downtime" },
        },
      ],
    };
    return [
      parse("ok\n"),
      parse("UP"),
      parse('{"status":"healthy"}'),
      parse('{"ok":false}'),
      parse("<html>login</html>"),
      parse("<html>site</html>", "auto"),
      parse("", "website", 204),
      parse("", "health", 301),
      ...[401, 403, 404, 429, 503].map((code) => parse("ok", "health", code)),
      parse(JSON.stringify(cloud), "better"),
      parse(JSON.stringify(cloud), "better", 200, "Web"),
      parse(JSON.stringify(cloud), "better", 200, "missing"),
      parse('{"status":{"indicator":"minor"}}', "statuspage"),
      parse(JSON.stringify(sample), "instance"),
      parse(
        JSON.stringify({ ...sample, checkedAt: Date.now() - 910000 }),
        "instance",
      ),
      parse('{"status":"UNKNOWN"}', "auto"),
      parse("ok", "better"),
    ];
  });
  assert.deepEqual(parsed, [
    "up",
    "up",
    "up",
    "down",
    "format",
    "web",
    "web",
    "redirect",
    "login",
    "denied",
    "missing",
    "rate",
    "http",
    "up",
    "down",
    "resource",
    "degraded",
    "passed",
    "stale",
    "format",
    "format",
  ]);
  await act("tab:store");
  await p.fill("#query", "health");
  await act("install:health");
  await act("confirm:health");
  const [{ id }] = await read();
  await act("detail:" + id);
  await p.evaluate(() => {
    window.probes = [];
    window.failLocal = false;
    window.Fangyu = {
      probeService(i, url, cloud) {
        window.probes.push(url);
        if (!cloud && window.failLocal)
          return window.onProbe(i, 0, 0, 0, "timeout", "");
        window.onProbe(
          i,
          200,
          127,
          Date.now() + 864000000,
          "",
          cloud
            ? JSON.stringify({
                data: { attributes: { aggregate_state: "operational" } },
                comment: "private body",
              })
            : "ok\n",
        );
      },
    };
  });
  for (const bad of [
    "http://example.org",
    "https://user:pass@example.org",
    "https://example.org/?key=123",
    "https://example.org/#private",
  ]) {
    await p.fill("#url", bad);
    await act("service:" + id);
    assert.equal(await p.evaluate(() => window.probes.length), 0);
  }
  await p.fill("#label", "海外应用 · 示例");
  await p.fill("#url", "example.org/health");
  await p.click(".monitor details:last-of-type summary");
  await p.fill("#statusUrl", "status.example.org");
  await act("service:" + id);
  let [c] = await read();
  assert(c.latest.local.ok && c.latest.cloud.ok);
  assert.equal(c.autoProbe, true);
  assert.equal(c.statusUrl, "https://status.example.org/index.json");
  assert(!JSON.stringify(c).includes("private body"));
  await act("detail:" + id);
  await p.evaluate(() => (window.failLocal = true));
  await act("monitorOne:" + id);
  [c] = await read();
  assert.equal(c.history.length, 2);
  assert(c.latest.cloud.ok);
  assert.equal(c.latest.local.state, "timeout");
  assert.match(await p.innerText("#monitorLive"), /云端报告正常/);
  await shot("monitor");
  await act("close");
  await p.reload();
  assert.match(await p.innerText(".health"), /连接超时/);
  await p.evaluate(() => {
    window.Fangyu = {
      probeService(i, url, cloud) {
        window.onProbe(
          i,
          200,
          20,
          0,
          "",
          cloud
            ? '{"status":{"indicator":"none"}}'
            : '{"ok":true,"version":"<img>"}',
        );
      },
    };
  });
  await act("detail:" + id);
  await p.fill("#url", "");
  await p.selectOption("#provider", "statuspage");
  await p.fill("#statusUrl", "status.example.org");
  await p.check("#autoProbe");
  await act("service:" + id);
  [c] = await read();
  assert.equal(c.latest.local, null);
  assert(c.latest.cloud.ok);
  assert.equal(c.history.length, 1);
  assert.equal(c.statusUrl, "https://status.example.org/api/v2/status.json");
  await p.evaluate(async () => {
    const c = activeMonitors()[0];
    c.latest.at -= 61000;
    await monitorTick();
  });
  assert.equal((await read())[0].history.length, 2);
  await act("detail:" + id);
  await act("monitorAll");
  await act("monitorNew");
  await p.fill("#url", "example.net/healthz");
  await p.click(".monitor .blue");
  assert.equal((await read()).length, 2);
  await p.evaluate(async () => await refreshMonitors());
  assert.deepEqual(
    (await read()).map((c) => c.history.length),
    [2, 3],
  );
  assert.equal(await p.locator(".health img").count(), 0);
  await p.evaluate(async () => {
    const c = activeMonitors()[0];
    for (let i = 0; i < 52; i++) await checkMonitor(c);
    c.span = 1;
    paint();
  });
  assert.equal((await read())[0].history.length, 48);
  await p.setViewportSize({ width: 320, height: 720 });
  await p.emulateMedia({ colorScheme: "dark" });
  assert(
    await p
      .locator(".health.square")
      .evaluate(
        (el) =>
          el.scrollHeight <= el.clientHeight + 1 &&
          el.scrollWidth <= el.clientWidth + 1,
      ),
  );
  await p.evaluate(async () => {
    const c = activeMonitors()[0];
    window.Fangyu.probeService = (i) => {
      window.delayed = i;
    };
    c.autoProbe=true;
    let plan, batch=[];
    window.Fangyu.planMonitors = v => plan=JSON.parse(v);
    window.Fangyu.takeReadings = () => JSON.stringify(batch.splice(0));
    syncBackground();
    const key = monitorKey(c), at=c.latest.at+1000;
    if(!plan.some(r=>r.key===key)) throw Error("no background plan");
    const row={key,at,local:{code:200,ms:50,body:"ok",error:"",expires:0}};
    batch.push(row,{...row,key:"removed",at:at+1});
    syncBackground();
    if(c.latest.at!==at) throw Error("missing result");
    c.autoProbe=false;
    syncBackground();
    if(plan.some(r=>r.key===key)) throw Error("opt out");
    delete window.Fangyu.planMonitors;
    const previous = c.latest;
    const done = checkMonitor(c);
    off.add("health");
    window.onProbe(window.delayed, 0, 0, 0, "network", "");
    await done;
    if (c.latest !== previous) throw Error("late result after disabling");
  });
  await p.setViewportSize(viewport);
  await p.emulateMedia({ colorScheme: "light" });
  await p.evaluate((v) => {
    localStorage.setItem("fangyu.v1", v);
    restore();
  }, before);
  await p.reload();
  console.log("Service status, cloud, history and late callbacks OK");
};
