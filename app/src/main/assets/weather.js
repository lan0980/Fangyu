paths.locate =
  "M12 2v3m0 14v3M2 12h3m14 0h3M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0";
Object.assign(cities, {
  苏州: [31.3, 120.6],
  天津: [39.13, 117.2],
  厦门: [24.48, 118.09],
  青岛: [36.07, 120.38],
  福州: [26.07, 119.3],
  哈尔滨: [45.8, 126.53],
  沈阳: [41.8, 123.43],
  郑州: [34.75, 113.62],
  济南: [36.65, 117.12],
  合肥: [31.82, 117.23],
  贵阳: [26.65, 106.63],
  南宁: [22.82, 108.37],
  海口: [20.04, 110.2],
  乌鲁木齐: [43.82, 87.62],
  拉萨: [29.65, 91.14],
  兰州: [36.06, 103.83],
  太原: [37.87, 112.55],
  石家庄: [38.04, 114.51],
  长春: [43.82, 125.32],
  南昌: [28.68, 115.86],
  呼和浩特: [40.84, 111.75],
  西宁: [36.62, 101.78],
  银川: [38.49, 106.23],
  香港: [22.32, 114.17],
  澳门: [22.2, 113.54],
  台北: [25.04, 121.56],
});
const weatherCard = (c) => c.k === "clock" || c.k === "cloud";
let finding = null,
  locationSeq = 0,
  cityOptions = [],
  lastAuto = 0;
const attemptedWeather = new WeakMap();
function needsWeather(c) {
  const now = Date.now();
  return (
    !refreshing.has(c.id) &&
    (!c.at ||
      !c.data?.hours?.length ||
      now >= c.data.nextHour ||
      now - c.at >= 1800000) &&
    (!attemptedWeather.has(c) ||
      now - attemptedWeather.get(c) >= 300000 ||
      (!c.failed && c.data?.nextHour > c.at && now >= c.data.nextHour))
  );
}

// Compare the provider's local timestamps directly, even for a city in another time zone.
function hourlyData(r) {
  const h = r.hourly,
    current = r.current.time;
  if (typeof current !== "string" || !Array.isArray(h?.time)) return {};
  const first = h.time.indexOf(current.slice(0, 13) + ":00");
  if (first < 0) return {};
  const hours = [];
  for (let i = first; i < Math.min(first + 24, h.time.length); i++) {
    const time = h.time[i],
      temp = h.temperature_2m?.[i],
      code = h.weather_code?.[i],
      rain = h.precipitation_probability?.[i];
    if (
      typeof time !== "string" ||
      !/^\d{4}-\d\d-\d\dT\d\d:00$/.test(time) ||
      !Number.isFinite(temp) ||
      !percent(code)
    )
      break;
    hours.push({
      time,
      temp: Math.round(temp),
      sky: weatherName(code),
      rain: percent(rain) ? Math.round(rain) : null,
    });
  }
  const now = Date.now(),
    offset = (r.utc_offset_seconds || 0) * 1000;
  return {
    hours,
    nextHour: (Math.floor((now + offset) / 3600000) + 1) * 3600000 - offset,
  };
}
function hourlyChart(c, compact = false) {
  const hours = c.data?.hours?.slice(0, compact ? 6 : 24);
  if (!hours?.length) return "";
  const temps = hours.map((h) => h.temp),
    min = Math.min(...temps),
    range = Math.max(...temps) - min;
  const points = temps.map((t, i) => [
    30 + i * 60,
    range ? 26 - (21 * (t - min)) / range : 16,
  ]);
  const graph = `<svg viewBox="0 0 ${hours.length * 60} 32" preserveAspectRatio="none" aria-hidden="true"><polyline points="${points.join(" ")}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5"/>`).join("")}</svg>`;
  const columns = hours
    .map((h, i) => {
      const label = h.time.slice(11, 13);
      return `<div><span>${label === "00" && i && !compact ? esc(h.time.slice(5, 10).replace("-", "/")) + " " : ""}${esc(label)}时</span><b>${esc(h.temp)}°</b>${esc(h.sky)}${compact ? "" : `<em>${h.rain == null ? "—" : esc(h.rain) + "%"}</em>`}</div>`;
    })
    .join("");
  const strip = `<div class="hourLine ${compact ? "miniForecast" : ""}" style="grid-template-columns:repeat(${hours.length},1fr);width:${compact ? "100%" : hours.length * 68 + "px"}">${graph}${columns}</div>`;
  return compact
    ? strip
    : `<div class="hourTitle between"><strong>逐小时预报</strong><span>当地时间 · 降水概率 · 横滑</span></div><div class="hoursScroll" tabindex="0" aria-label="横滑查看逐小时预报">${strip}</div>`;
}
function weatherSetup() {
  if (
    !window.Fangyu ||
    tab !== "home" ||
    document.hidden ||
    $(".sheet") ||
    edit ||
    lifting() ||
    finding
  )
    return;
  const live = cards.filter((c) => weatherCard(c) && visibleCard(c));
  const added = live.find((c) => c.auto === "ask");
  if (added && window.Fangyu.locate) {
    added.auto = false;
    persist();
    if (window.Fangyu.canLocate?.()) {
      useLocation(added, false);
      return;
    }
    sheet(
      "自动获取本地天气",
      `<div class="skyLead">${I("locate", 28)}<h2>跟随你所在的位置</h2><p>仅在前台使用大致位置，向 Open-Meteo 发送约两位小数的经纬度。设备坐标不写入本机记录。</p></div>${B("locate:" + added.id, "使用大致位置", "btn full blue")}${B("detail:" + added.id, "手动选择城市", "tiny")}`,
    );
    return;
  }
  if (!window.Fangyu.readMetrics) return;
  const groups = new Map();
  for (const c of live) {
    if (c.auto !== false || !c.manualPoint || !needsWeather(c)) continue;
    const key = String(c.manualPoint);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  for (const group of groups.values())
    fetchWeather(group, group[0].manualPoint, true);
  const due = live.filter((c) => c.auto === true && needsWeather(c));
  if (
    due.length &&
    (Date.now() - lastAuto >= 300000 ||
      due.some((c) => c.at > lastAuto && !c.failed)) &&
    window.Fangyu.canLocate?.()
  )
    useLocation(due[0], false, due);
}
function useLocation(c, prompt = true, targets = [c]) {
  if (!window.Fangyu?.locate) return toast("请在安卓版使用定位");
  if (finding || targets.some((v) => refreshing.has(v.id)))
    return toast("正在读取天气，请稍候");
  if (prompt) closeSheet();
  const id = ++locationSeq;
  finding = {
    id,
    targets,
    timeout: setTimeout(
      () => window.receiveLocation(id, null, "unavailable"),
      60000,
    ),
  };
  lastAuto = Date.now();
  toast("正在获取大致位置…");
  window.Fangyu.locate(id, prompt);
}
window.receiveLocation = (id, point, reason) => {
  if (!finding || id !== finding.id) return;
  clearTimeout(finding.timeout);
  const targets = finding.targets.filter(
    (c) => cards.includes(c) && visibleCard(c),
  );
  finding = null;
  if (!targets.length) return;
  if (!point || !point.every(Number.isFinite)) {
    if (reason === "cancelled") return;
    if (reason === "denied") for (const c of targets) c.auto = false;
    persist();
    const hint =
      reason === "denied"
        ? "定位未获授权，可在系统设置中允许或手选城市"
        : "暂时无法定位，请开启系统定位或手选城市";
    if (
      !targets[0].auto &&
      tab === "home" &&
      !$(".sheet") &&
      !lifting() &&
      !edit
    )
      details(targets[0]);
    return toast(hint);
  }
  if (tab !== "home" || document.hidden) return;
  for (const c of targets) {
    if (c.auto !== true) {
      delete c.at;
      delete c.data;
      delete c.failed;
    }
    c.city = "当前位置";
    c.auto = true;
    delete c.manualPoint;
  }
  persist();
  return fetchWeather(targets, point);
};
function weatherEditor(c) {
  const w = c.data;
  cityOptions = Object.entries(cities).map(([name, point]) => ({
    name,
    point,
  }));
  return `<div class="weatherNow"><div class="between"><div><h2>${esc(c.city)}</h2><small>${w ? esc(w.sky) + " · 湿度 " + w.humidity + "%" : "选择地点查看天气"}</small></div><div class="n">${w ? w.temp : "–"}°</div></div>
 <small>${c.failed ? "刷新失败 · " : ""}${stamp(c)} · Open-Meteo</small>
 ${hourlyChart(c)}${w?.days?.length ? '<div class="forecast">' + w.days.map((d) => "<div>" + esc(d.label) + "<b>" + d.min + "° / " + d.max + "°</b>" + esc(d.sky) + "</div>").join("") + "</div>" : ""}</div>
 ${B("locate:" + c.id, I("locate", 19) + (c.auto === true ? "重新定位并刷新" : "使用当前位置"), "btn full blue")}
 <p>仅在前台读取大致位置，向 Open-Meteo 发送四舍五入到两位小数的坐标。选择城市即可停止跟随。</p>
 <div class="between"><h3>手动选择城市</h3>${c.auto === true ? B("manual:" + c.id, "关闭自动定位", "link") : !c.manualPoint && !cities[c.city] ? "<small>请选择城市</small>" : B("fetch:" + c.id, "刷新当前城市", "link")}</div>
 <div class="search row gap">${I("search", 18)}<input id="cityQuery" maxlength="40" placeholder="城市名或拼音" aria-label="搜索城市">${B("findCity:" + c.id, "联网查找", "link")}</div>
 <div id="places" data-card="${c.id}">${cityList(c, "")}</div><small>部分地名请尝试拼音。联网查找会将地名发送至 Open-Meteo。</small>`;
}
function cityList(c, q) {
  return (
    '<div class="places">' +
    cityOptions
      .map(({ name, region }, i) =>
        name.includes(q) || region
          ? B(
              "city:" + c.id + ":" + i,
              esc(name) + (region ? "<small>" + esc(region) + "</small>" : ""),
              c.city === name ? "picked" : "",
            )
          : "",
      )
      .join("") +
    "</div>"
  );
}
document.addEventListener("input", (e) => {
  if (e.target.id !== "cityQuery") return;
  const box = $("#places"),
    c = cards.find((v) => v.id == box.dataset.card);
  cityOptions = Object.entries(cities).map(([name, point]) => ({
    name,
    point,
  }));
  box.innerHTML = cityList(c, e.target.value.trim());
  if (!box.querySelector("button"))
    box.innerHTML = "<p>本地列表没有匹配项，可点「联网查找」。</p>";
});
document.addEventListener("keydown", (e) => {
  if (e.target.id === "cityQuery" && e.key === "Enter")
    $("#places").parentElement.querySelector('[data-act^="findCity:"]').click();
});
async function findCity(c) {
  const box = $("#places"),
    q = $("#cityQuery").value.trim();
  if (q.length < 2) return toast("请至少输入两个字");
  box.innerHTML = "<p>正在查找…</p>";
  try {
    const res = await readJson(
      "https://geocoding-api.open-meteo.com/v1/search?language=zh&count=10&name=" +
        encodeURIComponent(q),
    );
    if (!box.isConnected || $("#cityQuery").value.trim() !== q) return;
    if (!res) throw Error();
    cityOptions = (res.results || [])
      .filter(
        (d) =>
          d &&
          typeof d.name === "string" &&
          Number.isFinite(d.latitude) &&
          Number.isFinite(d.longitude),
      )
      .slice(0, 10)
      .map((d) => ({
        name: d.name.slice(0, 18),
        region: [d.admin1, d.country].filter(Boolean).join(" · "),
        point: [d.latitude, d.longitude],
      }));
    box.innerHTML = cityOptions.length
      ? cityList(c, "")
      : "<p>没有结果，试试附近城市或拼音。</p>";
  } catch {
    if (box.isConnected && $("#cityQuery").value.trim() === q)
      box.innerHTML = "<p>查找失败。清空搜索可回到常用城市。</p>";
  }
}
function chooseCity(c, choice) {
  if (refreshing.has(c.id)) return toast("正在刷新，请稍候");
  if (finding) finding.targets = finding.targets.filter((v) => v !== c);
  const point = choice?.point || c.manualPoint || cities[c.city];
  if (!point) return toast("请先选择城市");
  if (choice) {
    if (
      c.auto ||
      choice.name !== c.city ||
      String(point) !== String(c.manualPoint || cities[c.city])
    ) {
      delete c.at;
      delete c.data;
      delete c.failed;
    }
    c.auto = false;
    c.city = choice.name;
    c.manualPoint = point;
  }
  const request = fetchWeather([c], point);
  paint();
  return request;
}
async function fetchWeather(targets, [lat, lon], quiet = false) {
  targets.forEach((c) => attemptedWeather.set(c, Date.now()));
  targets.forEach((v) => refreshing.add(v.id));
  const live = () => targets.filter((v) => cards.includes(v) && visibleCard(v));
  if (!quiet) toast("正在刷新天气…");
  try {
    const r = await readJson(
      "https://api.open-meteo.com/v1/forecast?latitude=" +
        lat +
        "&longitude=" +
        lon +
        "&current=temperature_2m,relative_humidity_2m,weather_code&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=3&timezone=auto",
    );
    const w = r?.current,
      d = r?.daily;
    if (
      !w ||
      !Number.isFinite(w.temperature_2m) ||
      !percent(w.relative_humidity_2m) ||
      !percent(w.weather_code)
    )
      throw Error();
    const days = [];
    for (let i = 0; i < 3; i++) {
      const lo = d?.temperature_2m_min?.[i],
        hi = d?.temperature_2m_max?.[i],
        code = d?.weather_code?.[i],
        dt = d?.time?.[i];
      if (
        Number.isFinite(lo) &&
        Number.isFinite(hi) &&
        percent(code) &&
        typeof dt === "string"
      )
        days.push({
          label: dt.slice(5).replace("-", "/"),
          min: Math.round(lo),
          max: Math.round(hi),
          sky: weatherName(code),
        });
    }
    for (const c of live()) {
      c.data = {
        temp: Math.round(w.temperature_2m),
        humidity: w.relative_humidity_2m,
        sky: weatherName(w.weather_code),
        ...hourlyData(r),
        days,
      };
      c.at = Date.now();
      c.failed = false;
    }
    if (!quiet && live().length) toast("天气已更新");
  } catch {
    for (const c of live()) c.failed = true;
    if (!quiet && live().length) toast("天气暂不可用，请稍后再试");
  } finally {
    targets.forEach((v) => refreshing.delete(v.id));
    persist();
    if (live().length) {
      needsPaint = true;
      if (tab === "home" && !$(".sheet") && !edit && !lifting()) tick();
    }
  }
}
