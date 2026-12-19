const assert = require("node:assert/strict");
module.exports = async ({ p, act, shot, privateState }) => {
  const set = (data) => p.evaluate((d) => (window.latest = d), data);
  const release = (tag) => ({
    tag_name: tag,
    draft: false,
    prerelease: tag.includes("-preview."),
    assets: [
      {
        state: "uploaded",
        id: 241,
        size: 131072,
        digest: "sha256:" + "a".repeat(64),
        browser_download_url: "https://invalid.example/payload.apk",
        name: "Fangyu-" + tag.slice(1) + ".apk",
      },
    ],
  });
  const result = p.locator("#versionResult");
  const base = "https://api.github.com/repos/lan0980/Fangyu/releases";
  await act("notice");
  await act("update");
  if (
    await p.locator('[data-act="channel:preview"][aria-pressed="true"]').count()
  )
    await act("channel:stable");
  assert.match(await result.innerText(), /重试/);
  assert.equal(
    await p.evaluate(() => window.updateURL),
    "https://raw.githubusercontent.com/lan0980/Fangyu/main/updates/stable.json",
  );
  await set(release("v3.1"));
  await p.evaluate(() => {
    const read = window.Fangyu.readMetrics;
    window.Fangyu.readMetrics = (id, url) => {
      window.Fangyu.readMetrics = read;
      window.onMetrics(id, JSON.stringify({ githubLimited: true }));
    };
  });
  await act("update");
  assert.match(await result.innerText(), /当前版本较新/);
  assert.match(await p.evaluate(() => window.updateURL), /stable\.json$/);
  await shot("updates");
  await set([
    release("v3.2-preview.9"),
    { ...release("v3.2-preview.12"), body: "<img src=x>" },
    { ...release("v4.0"), draft: true },
    { ...release("v5.0"), assets: [] },
    { ...release("v6.0"), prerelease: true },
    release("v9.0/abc"),
  ]);
  await act("channel:preview");
  assert.equal(await p.evaluate(() => window.updateURL), base + "?per_page=10");
  assert.match(await result.innerText(), /3.2 Beta 12/);
  assert.equal(await result.locator("img").count(), 0);
  const download = p.locator("#downloadUpdate");
  const stage = (data) =>
    p.evaluate((d) => {
      Object.assign(window.transfer, d);
      window.refreshUpdate();
    }, data);
  await download.click();
  assert.match(await result.innerText(), /数据丢失/);
  await p.locator("#confirmBeta").click();
  assert.deepEqual(await p.evaluate(() => window.downloadArgs), [
    "v3.2-preview.12",
    131072,
    "sha256:" + "a".repeat(64),
    "241",
  ]);
  assert.match(await result.innerText(), /25%/);
  await act("close");
  await stage({ bytes: 81920 });
  await act("update");
  assert.match(await result.innerText(), /62%/);
  assert.equal(await p.locator(".channels button:disabled").count(), 2);
  await shot("download");
  await act("cancelUpdate");
  await download.click();
  assert.equal(await p.locator("#confirmBeta, .risk").count(),0);
  await stage({ stage: "checking", bytes: 131072 });
  assert.equal(await result.locator('[data-act="installUpdate"]').count(), 0);
  await stage({ stage: "ready" });
  assert.match(await result.innerText(), /去授权/);
  await act("installUpdate");
  assert.equal(await p.evaluate(() => window.installCalls), 1);
  await stage({ allowed: true });
  assert.match(await result.innerText(), /安装更新/);
  await act("installUpdate");
  await stage({ stage: "installing" });
  assert.match(await result.innerText(), /等待系统安装/);
  await stage({ stage: "ready", message: "已取消安装，安装包已保留。" });
  assert.match(await result.innerText(), /已取消安装/);
  await act("cancelUpdate");
  await download.click();
  assert.equal(await p.locator("#confirmBeta, .risk").count(),0);
  await stage({ stage: "failed", message: "下载中断" });
  assert.match(await result.innerText(), /重新检查/);
  const bad = release("v3.2-preview.13");
  bad.assets[0].digest = "bad";
  await set([bad]);
  await act("cancelUpdate");
  assert.equal(await download.count(), 0);
  assert.match(await result.innerText(), /重试/);
  await set(release("v2.0"));
  await act("channel:stable");
  assert.equal(await p.evaluate(() => window.updateURL), base + "/latest");
  assert.match(await result.innerText(), /当前版本较新/);
  assert.match(await result.innerText(), /最新发布　2.0/);
  assert.equal(await download.count(), 0);
  assert.equal((await privateState()).updateChannel, "stable");
  await p.reload();
  await act("tab:settings");
  await set(release("v3.2-preview.20"));
  await act("update");
  assert.equal(
    await p.locator('[data-act="channel:stable"]').getAttribute("aria-pressed"),
    "true",
  );
  assert.match(await result.innerText(), /重试/);
  await set(release("v3.2"));
  await act("update");
  await download.click();
  assert.equal(await p.evaluate(() => window.downloadArgs[0]), "v3.2");
  await act("cancelUpdate");
  await set([release("v3.2-preview.20"), release("v3.0")]);
  await act("channel:preview");
  assert.match(await result.innerText(), /3.2 Beta 20/);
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
  assert.match(await result.innerText(), /3.2 Beta 20/);
  await act("close");
  const auto = (elapsed) =>
    p.evaluate(async (elapsed) => {
      updatePrefs.last = Date.now() - elapsed;
      await automaticCheck();
    }, elapsed);
  await p.evaluate(
    ({ beta, stable }) => {
      window.betaFixture = beta;
      window.stableFixture = stable;
      window.requests = [];
      window.Fangyu.readMetrics = (id, url) => {
        window.requests.push(url);
        window.onMetrics(
          id,
          JSON.stringify(
            url.includes("latest")
              ? window.stableFixture
              : [window.betaFixture],
          ),
        );
      };
      updatePrefs.seen = "";
      updatePrefs.beta = true;
    },
    { beta: release("v3.3-preview.1"), stable: release("v3.2") },
  );
  await auto(1700000);
  assert.equal(await p.evaluate(() => window.requests.length), 0);
  await auto(1800000);
  assert.match(await result.innerText(), /正式版已发布/);
  assert.equal(await p.evaluate(() => window.requests.length), 1);
  assert.equal(await p.locator("#confirmBeta").count(), 0);
  await act("close");
  await auto(1800000);
  assert.equal(await result.count(), 0);
  await p.evaluate((d) => (window.stableFixture = d), release("v3.1"));
  await act("guide");
  await auto(1800000);
  assert.equal(await p.evaluate(() => window.requests.length), 2);
  await act("close");
  await auto(1800000);
  assert.match(await result.innerText(), /3.3 Beta 1/);
  assert.doesNotMatch(await result.innerText(), /数据丢失/);
  await p.locator("#waitStable").click();
  assert.equal((await privateState()).updatePrefs.beta, false);
  await auto(1800000);
  assert.equal(await p.evaluate(() => window.requests.length), 5);
  await act("update");
  await p.locator("#autoCheck").uncheck();
  assert.equal(await p.locator("#betaCheck").isDisabled(), true);
  await act("close");
  await auto(1800000);
  assert.equal(await result.count(), 0);
  assert.equal((await privateState()).updatePrefs.enabled, false);
  await p.reload();
  assert.equal(
    await p.evaluate(() => updatePrefs.enabled || updatePrefs.beta),
    false,
  );
  await act("tab:settings");
  console.log(
    "Automatic interval, stable priority, beta consent, opt-out and persistence OK",
  );
  console.log(
    "channel persistence, sorting, stale responses and in-app updates OK",
  );
};
