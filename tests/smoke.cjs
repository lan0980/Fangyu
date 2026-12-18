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
      return /^\/[a-z]+\.(html|css|js|jpg)$/.test(file)
        ? r.fulfill({ path: "app/src/main/assets" + file })
        : r.abort();
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text());
    });
    const shot = async (name) => {
      if (
        process.env.SCREENSHOTS === "1" ||
        process.env.SCREENSHOTS?.split(",").includes(name)
      ) {
        await p.waitForTimeout(510);
        await p.evaluate(
          () => (document.querySelector("#toast").textContent = ""),
        );
        await p.screenshot({ path: "docs/" + name + ".png" });
      }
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
    await require("./gear.cjs")({ p, act, shot });
    await require("./monitor.cjs")({ p, act, shot });
    await require("./features.cjs")({ p, act, shot });
    await require("./tools.cjs")({ p, act, shot });
    await act("tab:store");
    await shot("store");
    await act("tab:make");
    await shot("create");
    await act("tab:store");
    await act("management");
    await shot("manage");
    await act("tab:home");
    assert.equal(await num(), 6);
    await p.evaluate(() => {
      let s = JSON.parse(localStorage.getItem("fangyu.v1"));
      s.cards = s.cards.slice(0, 4);
      s.installed = s.installed.slice(0, 4);
      s.seq = 9;
      localStorage.setItem("fangyu.v1", JSON.stringify(s));
    });
    await p.reload();
    assert.equal(await num(), 4);
    await p.locator('[data-act="detail:7"] h3').click();
    await act("add:server");
    await act("host:1");
    const polls = await p.evaluate(async () => {
      const card = cards.find(c => c.id == 10);
      const original = readJson, seen = [];
      const extra = { url: "https://secondary.example.com/metrics" };
      card.url = "https://primary.example.com/metrics";
      card.hosts = [extra];
      readJson = async url => {
        seen.push(String(url));
        return { cpu: 50, memory: 45, upload: 2 };
      };
      try {
        await monitorTick();
        await monitorTick();
        await monitorTick();
        extra.attemptedAt -= 61000;
        extra.autoMetrics = false;
        await monitorTick();
        const disabled = seen.length;
        extra.autoMetrics = true;
        await monitorTick();
        return [disabled, ...seen];
      } finally {
        readJson = original;
      }
    });
    assert.deepEqual(polls, [2, "https://primary.example.com/metrics",
      "https://secondary.example.com/metrics", "https://secondary.example.com/metrics"]);
    assert.equal(await num(), 5);
    await act("edit");

    await act("remove:10");
    await act("removeYes:10");
    await act("edit");
    assert.equal(await num(), 4);
    assert((await text()).includes("上海"));
    console.log("server OK");
    await act("tab:store");
    await act("management");
    await act("about:server");
    await act("switch:server");
    await act("tab:home");
    assert.equal(await num(), 3);
    await act("tab:store");
    await act("management");
    await act("about:server");
    await act("switch:server");
    await act("tab:home");
    assert.equal(await num(), 4);
    console.log("disable/recover OK");
    await act("tab:store");
    await act("filter:生活");
    await p.fill("#query", "water");
    await act("install:water");
    await act("confirm:water");
    await act("cup:11");
    assert((await text()).includes("250"));
    await act("tab:store");
    await act("management");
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
    await p.locator("#file").setInputFiles({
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
    await act("preset:todo");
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
      await p.locator("#file").setInputFiles({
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
    await act("tab:store");
    await act("management");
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
    await p.getByRole("button", { name: "深圳", exact: true }).click();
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
    await act("filter:推荐");
    await p.fill("#query", "planet");
    await act("install:planet");
    await act("confirm:planet");
    await p
      .locator(".lunar .phase")
      .getByText(/照明度/)
      .waitFor();
    await act("tab:store");
    await p.fill("#query", "cloud");
    await act("install:cloud");
    await act("confirm:cloud");
    assert((await text()).includes("成都"));
    await act("tab:store");
    await p.fill("#query", "day");
    await act("install:day");
    await act("confirm:day");
    let d = (await state()).cards[0];
    await open(d.id);
    await p.locator("#label").fill("见面");
    await p.locator("#target").fill("2030-02-03");
    await act("days:" + d.id);
    assert.equal((await card(d.id)).target, Date.UTC(2030, 1, 3) / 86400000);
    await act("tab:store");
    await p.fill("#query", "water");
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
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    const installCard = async (k) => {
      await act("tab:store");
      await p.fill("#query", k);
      await act("install:" + k);
      await act("confirm:" + k);
      return (await state()).cards[0].id;
    };
    await act("tab:store");
    assert.equal(await p.locator("#results .item").count(), 8);
    await act("filter:监控");
    assert.equal(await p.locator("#results .item").count(), 5);
    await act("filter:设备");
    assert.equal(await p.locator("#results .item").count(), 7);
    await act("filter:推荐");
    let battery = await installCard("battery");
    assert((await text()).includes("请在安卓版查看"));
    await p.evaluate(() => {
      window.Fangyu = {
        readDevice(id, keys) {
          window.keys = keys;
          setTimeout(
            () =>
              window.receiveDevice(
                id,
                JSON.stringify({
                  battery: { percent: 65, charging: true, temperature: 30 },
                  storage: {
                    total: 512000000000,
                    available: 150000000000,
                    device: true,
                  },
                  memory: { total: 100, available: 40 },
                  network: { kind: "Wi-Fi", validated: true },
                  uptime: { seconds: 86500 },
                  phone: {
                    brand: "测试",
                    model: "<b>",
                    release: "14",
                    sdk: 34,
                  },
                }),
              ),
            5,
          );
        },
      };
    });
    await open(battery);
    await act("refreshDevice:" + battery);
    await p.waitForFunction(() => document.body.innerText.includes("充电中"));
    await act("close");
    for (const k of ["storage", "memory", "network", "uptime", "phone"])
      await installCard(k);
    await p.waitForFunction(() =>
      document.querySelector(".phone").innerText.includes("<b>"),
    );
    assert.equal(await p.locator(".phone b").count(), 0);
    assert.equal((await p.evaluate(() => window.keys)).split(",").length, 6);
    assert((await text()).includes("512 GB"));
    assert((await text()).includes("Wi-Fi"));
    console.log("device callbacks OK");
    let watch = await installCard("watch");
    await open(watch);
    await act("watch:" + watch);
    await p.waitForTimeout(1080);
    await act("lap:" + watch);
    await act("watch:" + watch);
    assert((await card(watch)).laps[0] >= 1000);
    await act("clearWatch:" + watch);
    assert.equal((await card(watch)).elapsed, 0);
    await act("close");
    let cal = await installCard("calendar");
    await open(cal);
    await p.getByLabel("下个月").click();
    await p.locator("#event").fill("开会");
    await p.getByText("保存日程").click();
    assert.deepEqual(Object.values((await card(cal)).entries), ["开会"]);
    let note = await installCard("note");
    await open(note);
    await p.locator("#note").fill("<b>书单</b>");
    await act("apply:" + note);
    assert((await text()).includes("<b>书单</b>"));
    let counter = await installCard("counter");
    await open(counter);
    await p.locator("#amount").fill("7");
    await act("apply:" + counter);
    await act("plus:" + counter);
    assert.equal((await card(counter)).count, 7);
    await act("minus:" + counter);
    assert.equal((await card(counter)).count, 0);
    await act("mark:10");
    assert.equal((await card(10)).history.length, 1);
    await open(11);
    await p.locator("#zone").selectOption({ label: "纽约" });
    await act("apply:11");
    assert.equal((await card(11)).city, "纽约");
    console.log("daily tools OK");
    await act("tab:make");
    for (const k of [
      "day",
      "timer",
      "todo",
      "note",
      "counter",
      "habit",
      "world",
      "water",
    ]) {
      await act("preset:" + k);
      await p.locator("#title").fill("测试" + k);
      await act("mode:1");
      let def = JSON.parse(await p.locator("#draft").inputValue());
      assert.equal(def.type, k);
      assert.equal(def.title, "测试" + k);
      await act("mode:0");
      assert.equal(await p.locator("#title").inputValue(), "测试" + k);
    }
    await act("save");
    let custom = (await state()).cards[0];
    await act("cup:" + custom.id);

    await act("tab:store");
    await act("management");
    await act("about:" + custom.k);
    await act("copy:" + custom.k);
    assert.equal(await p.locator("#title").inputValue(), "测试water");
    const before = await state();
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await require("./desktop.cjs")({ p, act, state, shot });
    await require("./preview.cjs")({
      p,
      act,
      open,
      card,
      state,
      installCard,
      shot,
    });
    await p.evaluate(
      (previous) => localStorage.setItem("fangyu.v1", JSON.stringify(previous)),
      before,
    );
    await p.addInitScript(() => {
      window.Fangyu = {
        loadWorkspace() {
          return sessionStorage.getItem("private");
        },
        saveWorkspace(s) {
          if (sessionStorage.getItem("full")) return false;
          sessionStorage.setItem("private", s);
          return true;
        },
        openModule() {
          window.receiveModule(
            JSON.stringify({ type: "counter", title: "导入样例", step: 4 }),
          );
        },
        saveModule(s, z) {
          window.output = [JSON.parse(s), z];
        },
        readMetrics(id, url) {
          window.updateURL = url;
          window.onMetrics(id, JSON.stringify(window.latest));
        },
        updateState() {
          return JSON.stringify(window.transfer || null);
        },
        downloadUpdate(tag, size, digest, assetId) {
          window.downloadArgs = [tag, size, digest, assetId];
          window.transfer = {
            tag,
            size,
            bytes: size / 4,
            stage: "downloading",
            allowed: false,
            message: "",
          };
          window.refreshUpdate();
        },
        cancelUpdate() {
          window.transfer = null;
          window.refreshUpdate();
        },
        installUpdate() {
          window.installCalls = (window.installCalls || 0) + 1;
        },
      };
    });
    await p.evaluate(() => sessionStorage.setItem("full", "yes"));
    await p.reload();
    assert.deepEqual(await state(), before);
    assert.equal(await p.locator(".error").count(), 1);
    await p.evaluate(() => sessionStorage.removeItem("full"));
    await p.reload();
    const privateState = () =>
      p.evaluate(() => JSON.parse(sessionStorage.getItem("private")));
    assert.deepEqual(await privateState(), before);
    assert.equal(await state(), null);
    await act("tab:make");
    await act("mode:2");
    await act("file");
    await act("archive");
    assert.deepEqual(await p.evaluate(() => window.output), [
      { title: "导入样例", type: "counter", step: 4 },
      true,
    ]);
    await act("revise");
    await p.locator("#value").fill("12");
    await act("save");
    await p.reload();
    assert.equal((await privateState()).cards[0].step, 12);
    console.log("template editor, migration and native file bridge OK");
    await act("tab:settings");
    await act("guide");
    await act("close");
    await require("./updates.cjs")({ p, act, shot, privateState });
    let nav = await p.locator("nav").boundingBox();
    await p.mouse.move(nav.x + nav.width - 45, nav.y + 35);
    await p.mouse.down();
    await p.mouse.move(nav.x + 45, nav.y + 35, { steps: 10 });
    await p.mouse.up();
    await p.waitForSelector(".desk");
    console.log("updates, notices, drag navigation OK");
    for (let w of [320, 360, 390, 412, 1250]) {
      await p.setViewportSize({ width: w, height: 800 });
      for (let t of ["home", "store", "make", "settings"]) {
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
