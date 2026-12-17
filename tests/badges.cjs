const assert = require("node:assert/strict");

module.exports = async ({ p, shot }) => {
  const viewport = p.viewportSize();
  const badge = p.locator(".removeBadge").first();
  const theme = await p.evaluate(() => document.documentElement.dataset.theme);
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await p.waitForFunction(
      (t) => document.documentElement.dataset.theme === t,
      colorScheme,
    );
    for (const width of [320, 360, 390, 430, 600, 800]) {
      await p.setViewportSize({ width, height: 914 });
      await p.waitForFunction(
        // Crossing the tablet breakpoint repaints the grid on a media query event.
        (target) =>
          innerWidth === target &&
          Number(document.querySelector(".desk").style.getPropertyValue("--cols")) === (target >= 600 ? 4 : 2) &&
          matchMedia("(prefers-reduced-motion: reduce)").matches &&
          getComputedStyle(document.querySelector(".tile .card"))
            .animationName === "none",
        width,
      );
      const errors = await p.locator(".removeBadge").evaluateAll((buttons) => {
        const errors = [];
        const center = (r) => [r.x + r.width / 2, r.y + r.height / 2];
        for (const b of buttons) {
          const bounds = b.getBoundingClientRect();
          const svg = b.querySelector("svg").getBoundingClientRect();
          const circle = b.querySelector("circle").getBoundingClientRect();
          const line = b.querySelector("path").getBoundingClientRect();
          if (
            bounds.width !== 44 ||
            bounds.height !== 44 ||
            svg.width !== 28 ||
            svg.height !== 28 ||
            Math.abs(circle.width - circle.height) > 0.01 ||
            circle.width < 26
          )
            errors.push("size");
          if (
            center(circle).some((v, i) => Math.abs(v - center(line)[i]) > 0.01)
          )
            errors.push("center");
          if (
            circle.left < 0 ||
            circle.top < 0 ||
            circle.right > innerWidth ||
            document.elementFromPoint(...center(circle))?.closest("button") !==
              b
          )
            errors.push("clipped");
        }
        if (buttons.length !== 3) errors.push("missing");
        return errors;
      });
      assert.deepEqual(errors, [], colorScheme + " " + width + " " + errors);
      if (width === 390 && colorScheme === "dark") await shot("editDark");
    }
  }
  await p.setViewportSize(viewport);
  // Tap inside the extra hit area, outside the painted disc. Cancel must preserve the layout.
  await badge.tap({ position: { x: 34, y: 15 } });
  await p.locator(".removeActions").waitFor();
  assert.equal(
    await p
      .locator(".sheet > div")
      .evaluate((e) => getComputedStyle(e).animationName),
    "none",
  );
  await p.locator('.removeActions [data-act="close"]').tap();
  assert.equal(await p.locator(".removeBadge").count(), 3);
  await p.emulateMedia({ colorScheme: theme, reducedMotion: "no-preference" });
  await p.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".tile .card")).animationName ===
      "rock",
  );
  console.log(
    "Round badges, touch area, cancellation and reduced motion passed",
  );
};
