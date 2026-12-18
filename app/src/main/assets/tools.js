const toolCatalog = {
  convert: [
    "单位换算",
    "长度、重量、面积、温度和存储",
    "#137a92",
    "转换 公里 英里 千克 斤 华氏 摄氏 GB MB",
  ],
  discount: ["折扣计算", "计算折后价与优惠金额", "#b25a24", "打折 优惠券 价格"],
  percent: [
    "百分比",
    "计算占比、增减幅度和百分数",
    "#6754ac",
    "比例 涨幅 增长率 %",
  ],
  interval: ["日期间隔", "算两个日期相差几天", "#ad4e65", "天数 日期差 倒数日"],
  textcount: [
    "文字统计",
    "字符、行数与 UTF-8 字节",
    "#177963",
    "字数 文本 汉字",
  ],
};
// Each calculator declares its own fields, search terms and offline computation.
function durationText(seconds) {
  if (seconds < 1) return "不到 1 秒";
  const n = Math.round(seconds);
  return (
    (n >= 3600 ? Math.floor(n / 3600) + "时" : "") +
    (n >= 60 ? Math.floor((n % 3600) / 60) + "分" : "") +
    (n % 60) +
    "秒"
  );
}
const calculators = {
  split: {
    info: ["AA 分账", "按分均摊，自动分配余数", "#14806e", "聚餐 平摊 分摊"],
    icon: "M3 6h18v12H3zM12 6v12M6 10h3m6 4h3",
    fields: ["总金额（元）", "人数"],
    run(total, count) {
      if (!Number.isInteger(count)) throw Error("人数应为整数");

      const cents = Math.round(total * 100),
        base = Math.floor(cents / count),
        rem = cents % count;
      const amount = (base / 100).toFixed(2) + " 元";
      return [
        amount,
        rem
          ? `${count - rem} 人付此金额，${rem} 人付 ${((base + 1) / 100).toFixed(2)} 元`
          : `${count} 人均摊 · 每人同额`,
      ];
    },
  },
  downloadtime: {
    info: [
      "下载耗时",
      "输入大小，实时测速估算用时",
      "#386acc",
      "测速 网速 宽带 Mbps GB MB",
    ],
    icon: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    fields: ["文件大小（GB）", "带宽（Mbps）"],
    run(gb, mbps) {
      return [
        durationText((gb * 8000) / mbps),
        `参考速度 ${brief(mbps / 8)} MB/s`,
      ];
    },
  },
  scaleimage: {
    info: [
      "图片尺寸",
      "按比例计算缩放后的高度",
      "#814ac0",
      "等比 缩放 分辨率 像素 宽高",
    ],
    icon: "M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M16 8h.2",
    fields: ["原宽度（px）", "原高度（px）", "新宽度（px）"],
    run(w, h, target) {
      if (![w, h, target].every(Number.isInteger))
        throw Error("像素数应为整数");
      const height = Math.round((h * target) / w);
      if (height < 1) throw Error("新宽度过小");
      return [
        target + " × " + height + " px",
        "缩放至 " + brief((100 * target) / w) + "%",
      ];
    },
  },
  pace: {
    info: [
      "跑步配速",
      "计算每公里用时和平均速度",
      "#167d89",
      "跑步 公里 时速 运动",
    ],
    icon: "M3 12a9 9 0 0 1 18 0v5H3zM12 14l4-6M7 20h10",
    fields: ["距离（公里）", "用时（分钟）"],
    run(km, min) {
      return [
        durationText((min * 60) / km) + "/公里",
        brief((60 * km) / min) + " 公里/小时",
      ];
    },
  },
  energy: {
    info: ["用电量", "估算设备耗电与电费", "#ad6426", "度数 电价 功率 千瓦时"],
    icon: "M14 2 4 14h7l-1 8 10-13h-7z",
    fields: ["功率（W）", "用时（小时）", "每度电价（元）"],
    run(w, h, price) {
      const units = (w * h) / 1000;
      return [
        brief(units) + " 度",
        "按恒定功率估算约 " + (units * price).toFixed(2) + " 元",
      ];
    },
  },
  mileage: {
    info: [
      "百公里油耗",
      "按行驶距离与用油量计算",
      "#3266b7",
      "汽车 加油 里程 油耗",
    ],
    icon: "M3 21V4h11v17M3 10h11m0 3h2q2 0 2 2v2a1.5 1.5 0 0 0 3 0V9l-4-4M2 21h13",
    fields: ["行驶距离（公里）", "耗油量（升）"],
    run(km, liters) {
      return [
        ((liters * 100) / km).toFixed(2) + " 升/百公里",
        brief(km / liters) + " 公里/升",
      ];
    },
  },
  video: {
    info: ["视频体积", "按总码率估算文件大小", "#8052aa", "录屏 录像 Mbps MB"],
    icon: "M3 6h12v12H3zM15 10l6-3v10l-6-3",
    fields: ["音视频总码率（Mbps）", "时长（分钟）"],
    run(rate, min) {
      const mb = (rate * 60 * min) / 8;
      return [brief(mb) + " MB", brief(mb / 1000) + " GB · 不含封装开销"];
    },
  },
  compareprice: {
    info: [
      "单价对比",
      "对比两种规格谁更划算",
      "#af4961",
      "购物 比价 价格 性价比",
    ],
    icon: "M3 5h18m-9-2v18m-5 0h10M6 5l-4 9h8zm12 0-4 9h8z",
    fields: [
      "A 总价（元）",
      "A 数量（同一单位）",
      "B 总价（元）",
      "B 数量（同一单位）",
    ],
    run(a, b, c, d) {
      const x = a / b,
        y = c / d;
      return [
        Math.abs(x - y) <= Number.EPSILON * Math.max(x, y)
          ? "单价相同"
          : (x < y ? "A" : "B") + " 更划算",
        `单价 A ${brief(x)} 元 · B ${brief(y)} 元`,
      ];
    },
  },
};
for (const [k, tool] of Object.entries(calculators)) {
  toolCatalog[k] = tool.info;
  paths[k] = tool.icon;
}
for (const [key, [label, summary, color]] of Object.entries(toolCatalog)) {
  catalog[key] = [
    label,
    summary,
    "工具",
    color,
    key === "textcount"
      ? "本机统计，关闭后不保存原文或结果"
      : key === "downloadtime"
        ? "点击测速从 Cloudflare 接收最多 8 GB 测试数据。保存时记录文件大小和测速结果"
        : "本机计算，保存卡片时记录输入参数",
  ];
}
Object.assign(paths, {
  convert: "M3 7h18l-5-5M21 17H3l5 5",
  discount: "M3 3h9l10 10-9 9L3 12zM8 7a1 1 0 1 0 0 2 1 1 0 1 0 0-2",
  percent:
    "M5 19 19 5M4 7a3 3 0 1 1 6 0 3 3 0 1 1-6 0M14 17a3 3 0 1 1 6 0 3 3 0 1 1-6 0",
  interval:
    "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M8 3v4m8-4v4M3 10h18M8 15h8l-2-2",
  textcount: "M3 7V4h14v3m-7-3v16m-4 0h8m1-9h7m-7 4h7m-4 4h4",
});
const scales = {
  长度: {
    米: 1,
    厘米: 0.01,
    毫米: 0.001,
    千米: 1000,
    英寸: 0.0254,
    英尺: 0.3048,
    英里: 1609.344,
  },
  重量: { 千克: 1, 克: 0.001, 市斤: 0.5, 磅: 0.45359237, 吨: 1000 },
  面积: {
    平方米: 1,
    公顷: 10000,
    亩: 10000 / 15,
    平方千米: 1e6,
    平方英尺: 0.09290304,
  },
  温度: { "°C": 1, "°F": 1, K: 1 },
  存储: {
    B: 1,
    KB: 1e3,
    MB: 1e6,
    GB: 1e9,
    TB: 1e12,
    KiB: 1024,
    MiB: 1024 ** 2,
    GiB: 1024 ** 3,
    TiB: 1024 ** 4,
  },
};
const isoDay = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
function initialValues(k) {
  if (calculators[k]) return { a: "", b: "", c: "", d: "" };
  return {
    convert: { group: "长度", a: "1", from: "米", to: "厘米" },
    discount: { a: "", b: "8", coupon: "0" },
    percent: { mode: "占比", a: "", b: "" },
    interval: { a: isoDay(today()), b: isoDay(today() + 7), inclusive: false },
    textcount: {},
  }[k];
}
function toolNumber(s) {
  if (!/^[+-]?(?:[0-9]+[.]?[0-9]*|[.][0-9]+)$/.test(s.trim()))
    throw Error("请输入有效数字");
  const n = Number(s);
  if (Math.abs(n) > 1e12) throw Error("数值过大");
  return n;
}
function brief(n) {
  return String(Number(n.toPrecision(10)));
}
function calculate(k, v) {
  if (k === "textcount") {
    const t = v.text || "";
    return [
      Array.from(t).length + " 个字符",
      (t ? t.split("\n").length : 0) +
        " 行　·　" +
        new TextEncoder().encode(t).length +
        " 字节",
    ];
  }
  if (!v.a || (k !== "convert" && !v.b)) throw Error("填写完整后查看结果");
  if (k === "interval") {
    const a = Date.parse(v.a),
      b = Date.parse(v.b);
    if (!Number.isFinite(a + b)) throw Error("请填写有效日期");
    return [
      Math.abs(b - a) / 86400000 + (v.inclusive ? 1 : 0) + " 天",
      v.a + " 至 " + v.b + (v.inclusive ? " · 含首尾" : ""),
    ];
  }
  const spec = calculators[k];
  if (spec) {
    const inputs = spec.fields.map((_, i) => v["abcd"[i]]);
    if (inputs.some((s) => !s.trim())) throw Error("填写下方数值即可试算");
    const values = inputs.map(toolNumber);
    if (k === "downloadtime" && v.unit === "MB") values[0] /= 1000;
    if (values.some((n) => n <= 0)) throw Error("请输入大于零的数值");
    if (k === "split" && (inputs[0].trim().split(".")[1]?.length || 0) > 2)
      throw Error("金额最多两位小数");
    const result = spec.run(...values);
    if (/Infinity|NaN/.test(result.join(""))) throw Error("结果超出可计算范围");
    return result;
  }
  const a = toolNumber(v.a);
  if (k === "convert") {
    let n;
    if (v.group === "温度") {
      const c =
        v.from === "K" ? a - 273.15 : v.from === "°F" ? (a - 32) / 1.8 : a;
      if (c < -273.1500000001) throw Error("温度低于绝对零度");
      n = v.to === "K" ? c + 273.15 : v.to === "°F" ? c * 1.8 + 32 : c;
      if (Math.abs(n) < 1e-12) n = 0;
    } else n = (a * scales[v.group][v.from]) / scales[v.group][v.to];
    return [brief(n) + " " + v.to, brief(a) + " " + v.from];
  }
  const b = toolNumber(v.b);
  if (k === "discount") {
    const coupon = toolNumber(v.coupon || "0");
    if (a < 0 || coupon < 0 || b < 0 || b > 10)
      throw Error("金额不能为负，折数为 0 到 10");
    const cents = (s) => {
      if (!/^[+]?(?:[0-9]+[.]?[0-9]{0,2}|[.][0-9]{1,2})$/.test(s.trim()))
        throw Error("金额和折数最多两位小数");
      return Math.round(Number(s) * 100);
    };
    if (a > 1e9) throw Error("原价过大");
    const price = cents(v.a),
      amount = Math.max(
        0,
        Math.round((price * cents(v.b)) / 1000) - cents(v.coupon || "0"),
      );
    return [
      "¥ " + (amount / 100).toFixed(2),
      "节省 ¥ " + ((price - amount) / 100).toFixed(2),
    ];
  }
  if (v.mode === "求数值")
    return [brief((a * b) / 100), brief(a) + " 的 " + brief(b) + "%"];
  const base = v.mode === "占比" ? b : a;
  if (!base) throw Error("基数不能为零");
  if (v.mode === "占比")
    return [brief((a / b) * 100) + "%", brief(a) + " ÷ " + brief(b)];
  return [
    brief(((b - a) / Math.abs(a)) * 100) + "%",
    brief(a) + " → " + brief(b),
  ];
}
function toolCard(c) {
  if (!toolCatalog[c.k]) return null;
  const [value, detail] = c.params
    ? calculate(c.k, c.params)
    : ["轻点使用", toolCatalog[c.k][1]];
  return {
    cls: "compact utility " + c.k,
    body: `<h3 class="row">${I(c.k, 18)}${esc(c.name)}</h3><strong>${esc(value)}</strong>${c.k === "downloadtime" && c.params?.samples?.length ? speedLine(c.params.samples,c.params.seconds) : ""}<small>${esc(detail)}</small>`,
  };
}
function openTool(k, card) {
  const text = k === "textcount",
    v = { ...(card?.params || initialValues(k)) };
  sheet(
    catalog[k][0],
    `<div class="panel calculator"><div class="readout" role="status"></div><div id="params"></div><small>${text ? "本机统计 Unicode 码点，包含空格和换行。关闭后不保留文本。" : card ? "点保存后更新这张卡片，关闭则放弃修改。" : "可直接试算。添加到桌面后，输入参数保存在本机。"}</small></div>` +
      (text && card
        ? B("close", "完成", "btn full blue")
        : `<button class="btn full blue" id="saveTool">${card ? "保存到卡片" : off.has(k) ? "启用并添加到桌面" : "添加到桌面"}</button>`) +
      (card
        ? B("about:" + k, "管理此模块", "btn full") +
          B("remove:" + card.id, "从桌面移除此卡片", "tiny")
        : ""),
    k,
  );
  const controls = $("#params"),
    save = $("#saveTool"),
    out = $(".readout");
  const field = (key, label, type = "text") =>
    `<label>${label}<input class="field" name="${key}" type="${type}" ${type === "text" ? 'inputmode="decimal" maxlength="22"' : ""} value="${esc(v[key])}" autocomplete="off"/></label>`;
  const pick = (key, label, options) =>
    `<label>${label}<select class="field" name="${key}">${options.map((s) => `<option ${s === v[key] ? "selected" : ""}>${s}</option>`).join("")}</select></label>`;
  const drawInputs = () => {
    if (k === "downloadtime") {
      controls.closest(".calculator").classList.add("downloadPanel");
      v.unit = v.unit === "MB" ? "MB" : "GB";
      if (!v.samples?.length) v.b = "";
      controls.innerHTML = '<label for="fileSize">文件大小</label><div class="sizeRow"><input id="fileSize" class="field" name="a" inputmode="decimal" maxlength="22" value="'+esc(v.a || "")+'" autocomplete="off">' +
        '<div class="units" role="group" aria-label="文件单位">' +
        ["GB","MB"].map(u => '<button type="button" aria-pressed="'+(u === v.unit)+'">'+u+'</button>').join("") + '</div></div>';
      for (const button of controls.querySelectorAll(".units button")) {
        button.onclick = () => {
          v.unit = button.textContent;
          for (const item of button.parentElement.children)
            item.setAttribute("aria-pressed", item === button);
          refresh();
        };
      }
      return;
    }
    if (calculators[k]) {
      controls.innerHTML = calculators[k].fields
        .map((label, i) => field("abcd"[i], label))
        .join("");
      return;
    }
    switch (k) {
      case "convert": {
        const units = Object.keys(scales[v.group]);
        controls.innerHTML =
          pick("group", "换算类别", Object.keys(scales)) +
          (v.group === "温度"
            ? '<div class="swapSign">' +
              field("a", "数值") +
              '<button type="button" class="round" aria-label="切换正负号">±</button></div>'
            : field("a", "数值")) +
          `<div class="swap">${pick("from", "从", units)}<button class="round" aria-label="交换单位">${I("convert", 18)}</button>${pick("to", "换算到", units)}</div>`;
        const sign = controls.querySelector(".swapSign button");
        if (sign)
          sign.onclick = () => {
            const input = controls.querySelector('input[name="a"]');
            input.value = input.value.startsWith("-")
              ? input.value.slice(1)
              : "-" + input.value.replace(/^[+]/, "");
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.focus();
          };
        controls.querySelector(".swap button").onclick = () => {
          [v.from, v.to] = [v.to, v.from];
          drawInputs();
          refresh();
        };
        break;
      }
      case "interval":
        controls.innerHTML =
          field("a", "开始日期", "date") +
          field("b", "结束日期", "date") +
          `<label class="row inclusive"><input type="checkbox" name="inclusive" ${v.inclusive ? "checked" : ""}/>包含首尾两天</label>`;
        break;
      case "percent": {
        const labels = {
          占比: ["部分", "总量"],
          增减幅度: ["原值", "新值"],
          求数值: ["基数", "百分数 (%)"],
        }[v.mode];
        controls.innerHTML =
          pick("mode", "计算方式", ["占比", "增减幅度", "求数值"]) +
          field("a", labels[0]) +
          field("b", labels[1]);
        break;
      }
      case "discount":
        controls.innerHTML =
          field("a", "原价（元）") +
          field("b", "折数（8 表示八折）") +
          field("coupon", "折后再减（元）");
        break;
      case "textcount":
        controls.innerHTML =
          '<label>待统计文字<textarea class="field" name="text" rows="5" maxlength="20000" placeholder="输入或粘贴文本" autocomplete="off" spellcheck="false"></textarea></label>';
    }
  };
  function refresh() {
    const estimate = $("#liveEstimate");
    if (estimate) estimate.textContent = "";
    try {
      if (k === "downloadtime") {
        if (!v.a) throw Error("输入文件大小即可估算下载耗时");
        if (!v.b) throw Error(pendingSpeed ? "正在测量当前网络…" : "点「开始测速」获取预计用时");
      }
      const [value, detail] = calculate(k, v);
      if (estimate) estimate.textContent = "预计 " + value;
      out.innerHTML = `<strong>${esc(value)}</strong><span>${esc(detail)}</span>`;
      if (save) save.disabled = k === "downloadtime" && !!pendingSpeed;
    } catch (err) {
      out.textContent = err.message;
      if (save) save.disabled = true;
    }
  }
  controls.oninput = (e) => {
    const el = e.target;
    v[el.name] = el.type === "checkbox" ? el.checked : el.value;
    if (el.name === "group") [v.from, v.to] = Object.keys(scales[v.group]);
    if (["mode", "group"].includes(el.name)) drawInputs();
    refresh();
  };
  if (save)
    save.onclick = () => {
      if (!installed.includes(k)) installed.push(k);
      off.delete(k);
      const target = card || add(k);
      if (!text) target.params = v;
      if (card) paint();
      else go("home");
      toast(
        storageError
          ? "无法保存，请检查存储空间"
          : card
            ? "卡片已更新"
            : "已添加到桌面",
      );
    };
  drawInputs();
  if (k === "downloadtime") setupSpeed(controls, v, refresh);
  refresh();
}
