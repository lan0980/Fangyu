const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  let browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
  });
  try {
    const url = "https://appassets.androidplatform.net/index.html";
    let p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(2500);
    await p.route("**/*", (r) => {
      const file = new URL(r.request().url()).pathname;
      return /^\/[a-z]+\.(html|css|js)$/.test(file)
        ? r.fulfill({ path: "app/src/main/assets" + file })
        : r.abort();
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text());
    });
    const shot = async (name) => {
      if (process.env.SCREENSHOTS)
        await p.screenshot({ path: "docs/" + name + ".png" });
    };
    let errors = [];
    p.on("pageerror", (e) => (console.log(e.stack), errors.push(e.message)));
    await p.goto(url);
    const act = (s) =>
        p
          .locator('[data-act="' + s + '"]')
          .last()
          .click(),
      num = () => p.locator(".desk .card").count(),
      text = () => p.locator("#page").innerText();
    console.log((await p.locator("body").ariaSnapshot()).slice(0, 500));
    await shot("home");
    await act("tab:store");
    await shot("store");
    await act("tab:make");
    await shot("create");
    await act("tab:manage");
    await shot("manage");
    await act("tab:home");
    assert.equal(await num(), 4);
    await p.locator('[data-act="detail:7"] h3').click();
    await act("add:server");
    await act("host:1");
    assert.equal(await num(), 5);
    await act("edit");
    await act("down:10");
    await act("remove:10");
    await act("removeYes:10");
    await act("edit");
    assert.equal(await num(), 4);
    assert((await text()).includes("上海"));
    console.log("server OK");
    await act("tab:manage");
    await act("about:server");
    await act("switch:server");
    await act("tab:home");
    assert.equal(await num(), 3);
    await act("tab:manage");
    await act("about:server");
    await act("switch:server");
    await act("tab:home");
    assert.equal(await num(), 4);
    console.log("disable/recover OK");
    await act("tab:store");
    await act("filter:生活");
    await act("install:water");
    await act("confirm:water");
    await act("cup:11");
    assert((await text()).includes("250"));
    await act("tab:manage");
    await act("about:water");
    await act("uninstall:water");
    await act("erase:water");
    await act("tab:home");
    assert.equal(await num(), 4);
    console.log("install/uninstall OK");
    await act("play:8");
    await p.waitForTimeout(1400);
    await act("play:8");
    assert((await text()).includes("24:"));
    await act("task:9:1");
    assert.equal(await p.locator(".task.done").count(), 2);
    console.log("clock and todo OK");
    await act("tab:make");
    await act("preview");
    await act("save");
    assert((await text()).includes("项目上线"));
    await act("tab:make");
    await act("mode:1");
    await p.locator("#draft").fill('{"type":"day","days":7,"title":"去西藏"}');
    await act("preview");
    let [dl] = await Promise.all([p.waitForEvent("download"), act("download")]);
    await act("mode:2");
    await p
      .locator("#file")
      .setInputFiles({
        name: "day.json",
        mimeType: "application/json",
        buffer: require("fs").readFileSync(await dl.path()),
      });
    await p.waitForTimeout(200);
    await act("save");
    assert((await text()).includes("去西藏"));
    console.log("authoring, export, import OK");
    await p.reload();
    assert.equal(await num(), 6);
    assert((await text()).includes("去西藏"));
    assert.equal(await p.locator(".task.done").count(), 2);
    assert((await text()).includes("24:"));
    console.log("persistence OK");

    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("fangyu.v1")));
    const card = async (id) => (await state()).cards.find((c) => c.id === id);
    const open = async (id) =>
      p
        .locator('[data-act="detail:' + id + '"]')
        .click({ position: { x: 25, y: 20 } });
    await act("tab:make");
    await act("mode:0");
    await p.locator("#type").selectOption("todo");
    await p.locator("#value").fill("橙子\n汽水");
    await act("preview");
    await act("save");
    let st = await state(),
      a = st.cards[0];
    await act("pick");
    await act("add:" + a.k);
    let b = (await state()).cards[0];
    assert.notEqual(a.id, b.id);
    await open(b.id);
    await p.locator("#newtask").fill("红茶");
    await act("taskadd:" + b.id);
    await act("task:" + b.id + ":0");
    await act("close");
    await p.reload();
    assert.deepEqual((await card(a.id)).tasks, ["橙子", "汽水"]);
    assert.deepEqual((await card(b.id)).tasks, ["红茶", "橙子", "汽水"]);
    assert.deepEqual((await card(a.id)).done, []);
    assert.deepEqual((await card(b.id)).done, [0]);
    await act("tab:make");
    await act("mode:1");
    await p
      .locator("#draft")
      .fill('{"type":"timer","minutes":0,"title":"无效"}');
    await act("save");
    assert.equal((await state()).cards.length, 8);
    await act("mode:2");
    for (const bad of [
      '{"type":"timer","minutes":15,"title":"异常","code":"x"}',
      " ".repeat(16385),
      '{"type":"unknown"}',
      "{",
    ]) {
      await p
        .locator("#file")
        .setInputFiles({
          name: "bad.json",
          mimeType: "application/json",
          buffer: Buffer.from(bad),
        });
      await p.waitForFunction(() => !document.querySelector("#file").value);
      assert.equal(await p.locator("[data-act=save]").count(), 0);
    }
    await p.locator("#file").setInputFiles("examples/timer.json");
    await act("save");
    let t = (await state()).cards[0];
    assert.equal(t.sec, 900);
    await act("play:" + t.id);
    await p.reload();
    assert((await card(t.id)).until > 0);
    await act("tab:manage");
    await act("about:" + t.k);
    await act("switch:" + t.k);
    assert.equal((await card(t.id)).until, 0);
    console.log("independent cards, validation, timer restore OK");
    await act("tab:home");
    await p.evaluate(() => {
      window.Fangyu = {
        readMetrics(id, url) {
          window.lastUrl = url;
          const val = url.includes("open-meteo")
            ? {
                current: {
                  temperature_2m: 21.8,
                  relative_humidity_2m: 60,
                  weather_code: 3,
                },
              }
            : { cpu: 3.2, memory: 8, upload: 2.2 };
          setTimeout(
            () =>
              window.onMetrics(id, window.fail ? null : JSON.stringify(val)),
            20,
          );
        },
      };
    });
    await open(6);
    await p.locator("#city").selectOption({ label: "深圳" });
    await act("fetch:6");
    await p.waitForFunction(() =>
      document.querySelector(".clock").innerText.includes("22°"),
    );
    assert.equal((await card(6)).city, "深圳");
    assert((await p.evaluate(() => window.lastUrl)).includes("22.54"));
    await open(7);
    await p.locator("#url").fill("http://example.org/system");
    await act("fetch:7");
    assert.equal((await card(7)).url, undefined);
    await p.locator("#url").fill("https://example.org/system");
    await act("fetch:7");
    await p.waitForFunction(() =>
      document.querySelector(".server").innerText.includes("3.2"),
    );
    assert.deepEqual((await card(7)).data, [3.2, 8, 2.2]);
    await p.evaluate(() => (window.fail = true));
    await open(7);
    await act("fetch:7");
    await p.waitForFunction(() =>
      document.querySelector(".server").innerText.includes("刷新失败"),
    );
    assert.deepEqual((await card(7)).data, [3.2, 8, 2.2]);
    console.log(
      "mock Android responses, URL validation, failed refresh keeps snapshot OK",
    );
    await act("tab:store");
    await act("filter:全部");
    await act("install:planet");
    await act("confirm:planet");
    assert((await text()).includes("照明度"));
    await act("tab:store");
    await act("install:cloud");
    await act("confirm:cloud");
    assert((await text()).includes("成都"));
    await act("tab:store");
    await act("install:day");
    await act("confirm:day");
    let d = (await state()).cards[0];
    await open(d.id);
    await p.locator("#label").fill("见面");
    await p.locator("#target").fill("2030-02-03");
    await act("days:" + d.id);
    assert.equal((await card(d.id)).target, Date.UTC(2030, 1, 3) / 86400000);
    await act("tab:store");
    await act("install:water");
    await act("confirm:water");
    let water = (await state()).cards[0];
    await act("cup:" + water.id);
    assert.equal((await card(water.id)).cups, 1);
    await p.evaluate(() => {
      const s = JSON.parse(localStorage.getItem("fangyu.v1"));
      s.cards[0].date--;
      localStorage.setItem("fangyu.v1", JSON.stringify(s));
    });
    await p.reload();
    assert.equal((await card(water.id)).cups, 0);
    console.log("calendar, water rollover and remaining modules OK");
    for (let w of [320, 360, 390, 412, 1250]) {
      await p.setViewportSize({ width: w, height: 800 });
      for (let t of ["home", "store", "make", "manage"]) {
        await act("tab:" + t);
        let extra = await p
          .locator("main")
          .evaluate((e) => e.scrollWidth - e.clientWidth);
        assert.equal(extra, 0);
      }
    }
    console.log("no overflow");
    assert.deepEqual(errors, []);
    console.log("PASS");
  } finally {
    await browser.close();
  }
})();
