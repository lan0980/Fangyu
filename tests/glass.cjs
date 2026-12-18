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
    await p.evaluate(() => {
      const devices = ["工作手机","轻薄本","客厅电脑","阅读平板","超长的蓝牙耳机设备名称"].map((name,i) => ({
        name, bought:isoDay(today()-200+i*30), price:320000+i*15000,
        repair:0, resale:0, tag:["手机","笔记本","组装电脑","平板","耳机"][i]
      }));
      if (!installed.includes("gear")) installed.push("gear");
      cards.splice(0,cards.length,{...cards[0],k:"gear",span:2,featured:0,devices},cards[2],cards[3]);
      paint();
    });
    assert.equal(await p.locator(".gearTile").count(),4);
    await shot("beta8-gear");
    await p.click(".gearTile");
    await p.click('.gearRow[data-index="0"]');
    await p.fill("#gearTag","备用机");
    await p.click("#saveGear");
    if (!(await p.locator("#gearArrange").isVisible())) await p.click(".gearTile");
    await p.click("#gearArrange");
    const options = p.locator(".gearChoice");
    await options.nth(1).click();
    await options.nth(4).click();
    await p.click("#gearApply");
    await p.reload();
    assert.deepEqual(await p.locator(".gearTile b").allTextContents(),["工作手机","客厅电脑","阅读平板","超长的蓝牙耳机设备名称"]);
    assert.match(await p.innerText(".gearTiles"),/备用机/);
    await p.mouse.move(70,790);
    await p.mouse.down();
    await p.mouse.move(195,790,{steps:6});
    await shot("beta8-drag");
    assert.equal(await p.locator("nav.drag .optic").count(),1);
    await p.mouse.up();
    await p.locator("nav button").last().click();
    await shot("beta8-settings");
    assert(await p.locator(".aboutApp").isVisible());
    await p.evaluate(() => document.documentElement.dataset.theme="dark");
    await shot("beta8-dark");
    assert.deepEqual(errors,[]);
    console.log("Ledger ordering, tags, lens and settings OK");
  } finally { await browser.close(); }
})();
