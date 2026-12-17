const assert = require("node:assert/strict");
module.exports = async ({ p, act, shot, privateState }) => {
  const set = (data) => p.evaluate((d) => (window.latest = d), data);
  const release = (tag) => ({
    tag_name: tag,
    draft: false,
    prerelease: tag.includes("-preview."),
    assets: [{ state: "uploaded", name: "Fangyu-" + tag.slice(1) + ".apk" }],
  });
  const result = p.locator("#versionResult");
  const base = "https://api.github.com/repos/lan0980/Fangyu/releases";
  await act("notice");
  await act("update");
  assert.match(await result.innerText(), /重试/);
  assert.equal(await p.evaluate(() => window.updateURL), base + "?per_page=10");
  await set([release("v3.0-preview.2"), release("v2.0")]);
  await act("update");
  assert.match(await result.innerText(), /已是最新版本/);
  await shot("updates");
  await set([
    release("v3.0-preview.9"),
    { ...release("v3.0-preview.10"), body: "<img src=x>" },
    { ...release("v4.0"), draft: true },
    { ...release("v5.0"), assets: [] },
    { ...release("v6.0"), prerelease: true },
    release("v9.0/abc"),
  ]);
  await act("update");
  assert.match(await result.innerText(), /3.0 预览版 10/);
  assert.equal(await result.locator("img").count(), 0);
  await act("release:v3.0-preview.10");
  assert.equal(await p.evaluate(() => window.tag), "v3.0-preview.10");
  await set(release("v2.0"));
  await act("channel:stable");
  assert.equal(await p.evaluate(() => window.updateURL), base + "/latest");
  assert.match(await result.innerText(), /当前版本较新/);
  assert.match(await result.innerText(), /2.0 正式版/);
  assert.equal(await result.locator('[data-act^="release:"]').count(), 0);
  assert.equal((await privateState()).updateChannel, "stable");
  await p.reload();
  await act("tab:manage");
  await set(release("v3.0-preview.20"));
  await act("update");
  assert.equal(
    await p.locator('[data-act="channel:stable"]').getAttribute("aria-pressed"),
    "true",
  );
  assert.match(await result.innerText(), /重试/);
  await set(release("v3.0"));
  await act("update");
  await act("release:v3.0");
  assert.equal(await p.evaluate(() => window.tag), "v3.0");
  await set([release("v3.0-preview.20"), release("v3.0")]);
  await act("channel:preview");
  assert.match(await result.innerText(), /3.0 正式版/);
  await p.evaluate(() => {
    const read = window.Fangyu.readMetrics;
    window.Fangyu.readMetrics = (id, url) => {
      window.late = id;
      window.Fangyu.readMetrics = read;
    };
  });
  await act("channel:stable");
  await act("channel:preview");
  await p.evaluate(
    (d) => window.onMetrics(window.late, JSON.stringify(d)),
    release("v4.0"),
  );
  assert.match(await result.innerText(), /3.0 正式版/);
  await act("close");
  console.log(
    "channel persistence, sorting, stale responses and release links OK",
  );
};
