// LROC color mosaic, NASA/GSFC/Arizona State University (SVS 4720).
const lunarMap = new Image();
let moonTexture, moonFrame;
lunarMap.onload = () => {
  const surface = document.createElement("canvas");
  surface.width = lunarMap.naturalWidth;
  surface.height = lunarMap.naturalHeight;
  const ctx = surface.getContext("2d");
  ctx.drawImage(lunarMap, 0, 0);
  moonTexture = ctx.getImageData(0, 0, surface.width, surface.height);
  moonFrame = null;
  refreshMoon();
};

function moonPhase(now) {
  return (
    ((((now - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.53059) % 1) + 1) % 1
  );
}
function lunarDisc(phase, size) {
  const theta = 2 * Math.PI * phase,
    sx = Math.sin(theta),
    sz = -Math.cos(theta);
  const frame = new ImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) * 2) / size - 1,
      y = ((Math.floor(i / size) + 0.5) * 2) / size - 1;
    const zz = 1 - x * x - y * y;
    if (zz <= 0) continue;
    const z = Math.sqrt(zz);
    // Orthographic projection onto the near hemisphere, north up.
    let tone = 190;
    if (moonTexture) {
      const { width, height, data } = moonTexture;
      const u = Math.floor(width * (0.5 + Math.atan2(x, z) / (2 * Math.PI)));
      const v = Math.floor(height * (0.5 + Math.asin(y) / Math.PI));
      tone = Math.min(250, data[4 * (u + v * width)] * 1.23 + 10);
    }
    const light = Math.max(0, x * sx + z * sz);
    const value = tone * (0.088 + 0.94 * Math.pow(light, 0.26));
    frame.data.set([value, value * 1.01 + 3, value * 1.035 + 10, 255], 4 * i);
  }
  return frame;
}
function refreshMoon() {
  const now = Date.now(),
    hour = Math.floor(now / 3600000);
  document.querySelectorAll(".luna").forEach((canvas) => {
    if (moonFrame?.hour !== hour) {
      const phase = moonPhase(now);
      moonFrame = {
        hour,
        disc: lunarDisc(phase, canvas.width),
        name: [
          "新月",
          "蛾眉月",
          "上弦月",
          "盈凸月",
          "满月",
          "亏凸月",
          "下弦月",
          "残月",
        ][Math.round(phase * 8) % 8],
        lit: Math.round(50 * (1 - Math.cos(2 * Math.PI * phase))),
      };
    }
    if (canvas.frame === moonFrame) return;
    canvas.getContext("2d").putImageData(moonFrame.disc, 0, 0);
    canvas.frame = moonFrame;
    const label = canvas.nextElementSibling;
    label.firstElementChild.textContent = moonFrame.name;
    label.lastElementChild.textContent = "照明度约 " + moonFrame.lit + "%";
  });
}
function moon() {
  if (!lunarMap.getAttribute("src")) lunarMap.src = "lunar.jpg";
  requestAnimationFrame(refreshMoon);
  return '<canvas class="luna" width="260" height="260" aria-hidden="true"></canvas><div class="phase"><h2></h2><p></p></div>';
}
function refreshMoonOnClone(src, dst) {
  const canvas = src.querySelector(".luna");
  if (canvas)
    dst.querySelector(".luna").getContext("2d").drawImage(canvas, 0, 0);
}
