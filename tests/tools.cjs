const assert = require("node:assert/strict");
module.exports = async ({ p, act, shot }) => {
  const raw = () => p.evaluate(() => localStorage.getItem("fangyu.v1")),
    original = await raw();
  const theme = async (colorScheme) => {
    await p.emulateMedia({ colorScheme });
    await p.waitForSelector("html[data-theme=" + colorScheme + "]");
  };
  await theme("dark");
  await shot("dark");
  assert.match(
    await p.locator("nav").evaluate((n) => getComputedStyle(n).backdropFilter),
    /blur/,
  );
  const pos = await p.locator("#page").evaluate((el) => (el.scrollTop = 55));
  await p.mouse.move(56, 790);
  await p.mouse.down();
  await p.mouse.move(80, 790, { steps: 6 });
  await p.mouse.up();
  assert.equal(await p.locator("#page").evaluate((el) => el.scrollTop), pos);
  await act("tab:settings");
  await act("appearance");
  await shot("appearance");
  await act("theme:light");
  await act("close");
  await p.reload();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "light");
  await act("tab:settings");
  await act("appearance");
  await act("theme:system");
  await act("close");
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  assert.deepEqual(
    await p.evaluate(() => {
      window.Fangyu = {
        isNight: () => false,
        setDarkBars: (d) => (window.bars = d),
      };
      syncTheme();
      const observed = [document.documentElement.dataset.theme, window.bars];
      delete window.Fangyu;
      syncTheme();
      return observed;
    }),
    ["light", false],
  );
  await act("tab:store");
  await p.fill("#query", "api");
  assert.match(await p.innerText("#results"), /API/);
  await act("tab:home");
  await act("tab:store");
  assert.equal(await p.inputValue("#query"), "api");
  await act("clearQuery");
  await act("filter:工具");
  assert.equal(await p.locator("#results .item").count(), 13);
  assert.notEqual(
    await p
      .locator(".filters .on")
      .evaluate((b) => getComputedStyle(b).backgroundColor),
    await p
      .locator(".filters button")
      .first()
      .evaluate((b) => getComputedStyle(b).backgroundColor),
  );
  await shot("tools");
  const field = (n) => p.locator('[name="' + n + '"]'),
    fill = (n, v) => field(n).fill(v),
    result = () => p.locator(".readout").textContent(),
    save = p.locator("#saveTool");
  await act("tryTool:convert");
  await field("group").selectOption("温度");
  await fill("a", "100");
  assert.match(await result(), /^212 °F/);
  await p.getByLabel("切换正负号").click();
  assert.match(await result(), /^-148 °F/);
  await p.getByLabel("交换单位").click();
  await fill("a", "32");
  assert.match(await result(), /^0 °C/);
  await save.click();
  await p.reload();
  const card = p.locator(".card.convert");
  assert.match(await card.innerText(), /0 °C/);
  await card.click();
  await fill("a", "212");
  await act("close");
  await card.click();
  assert.equal(await field("a").inputValue(), "32");
  await fill("a", "212");
  await save.click();
  assert.match(await card.innerText(), /100 °C/);
  await theme("light");
  await act("tab:store");
  await act("filter:工具");
  await act("tryTool:discount");
  await fill("a", "199");
  await fill("coupon", "10");
  assert.equal(await result(), "¥ 149.20节省 ¥ 49.80");
  await shot("discount");
  await act("close");
  await act("tryTool:percent");
  await fill("a", "1");
  await fill("b", "0");
  assert.equal(await save.isDisabled(), true);
  await fill("b", "4");
  assert.match(await result(), /^25%/);
  await field("mode").selectOption("增减幅度");
  assert.match(await result(), /^300%/);
  await field("mode").selectOption("求数值");
  assert.match(await result(), /^0\.04/);
  await act("close");
  await p.setViewportSize({ width: 320, height: 640 });
  await act("tryTool:interval");
  await fill("a", "2024-02-28");
  await fill("b", "2024-03-01");
  assert.match(await result(), /^2 天/);
  await field("inclusive").check();
  assert.match(await result(), /^3 天/);
  for (const sel of ["#page", ".sheet > div"])
    assert.ok(
      await p
        .locator(sel)
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      sel,
    );
  await act("close");
  await act("tryTool:textcount");
  await fill("text", "方🌙\na");
  assert.match(await result(), /4 个字符2 行.*9 字节/);
  await save.click();
  assert.doesNotMatch(await raw(), /方🌙/);
  await p.locator(".card.textcount").click();
  assert.equal(await field("text").inputValue(), "");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate((s) => localStorage.setItem("fangyu.v1", s), original);
  await p.reload();
  console.log("theme, dock drag, search, five tools and text privacy OK");
};
