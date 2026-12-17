// Run after uploading the APK. Input is the public release JSON from gh api.
const fs = require("node:fs");
const path = require("node:path");
const { tag_name, prerelease, draft, assets, body } = JSON.parse(
  fs.readFileSync(0, "utf8").replace(/^\uFEFF/, ""),
);
if (
  draft !== false ||
  !/^v\d{1,5}\.\d{1,5}(?:\.\d{1,5})?(?:-preview\.[1-9]\d{0,5})?$/.test(
    tag_name,
  ) ||
  prerelease !== tag_name.includes("-preview.")
)
  throw Error("Unexpected release channel");
const asset = assets.find(
  (a) =>
    a.name === "Fangyu-" + tag_name.slice(1) + ".apk" && a.state === "uploaded",
);
if (
  !asset ||
  !Number.isSafeInteger(asset.id) ||
  asset.id <= 0 ||
  !Number.isSafeInteger(asset.size) ||
  asset.size <= 0 ||
  asset.size > 64 * 1024 * 1024 ||
  !/^sha256:[a-f0-9]{64}$/.test(asset.digest)
)
  throw Error("Invalid APK");
const { id, name, state, size, digest } = asset;
const release = {
  tag_name,
  prerelease,
  draft,
  body: (body || "").slice(0, 1500),
  assets: [{ id, name, state, size, digest }],
};
fs.writeFileSync(
  path.join(__dirname, prerelease ? "preview.json" : "stable.json"),
  JSON.stringify(prerelease ? [release] : release, null, 2) + "\n",
);
