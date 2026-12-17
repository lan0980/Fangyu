catalog.gear = [
  "数码账本",
  "记录手机、电脑等设备的使用天数和日均成本",
  "生活",
  "#197364",
  "设备名称、使用日期和金额仅保存在本机，移除账本会删除其中的记录",
];
paths.gear =
  "M12 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2M6 21h6m-3-4v4M16 10h5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1M18 18h1";

// Calendar days, including both endpoints. Local midnight can be 23 or 25 hours apart.
function gearDay(value) {
  const day = Date.parse(value) / 86400000;
  if (!Number.isInteger(day) || isoDay(day) !== value || value < "1900-01-01")
    throw Error("请填写有效的日期");
  return day;
}
function gearCents(value) {
  const match = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) throw Error("金额须为非负数，整数最多 8 位，小数最多 2 位");
  return Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
}
function gearStats(d, now = today()) {
  const first = gearDay(d.bought);
  const last = d.ended ? gearDay(d.ended) : now;
  if (first > now) throw Error("购买日期不能晚于今天");
  if (last > now) throw Error("停用日期不能晚于今天");
  if (last < first) throw Error("停用日期不能早于购买日期");
  const days = last - first + 1;
  const cost = d.price + d.repair - d.resale;
  return {
    days,
    cost,
    daily: Math.sign(cost) * Math.round(Math.abs(cost) / days) || 0,
  };
}
const gearYuan = (cents) => (cents / 100).toFixed(2);
const gearMoney = (cents) =>
  (cents < 0 ? "−" : "") + "¥" + gearYuan(Math.abs(cents));
function gearCard(c) {
  const d = c.devices?.[c.featured];
  const header = `<div class="gearHead">${I("gear", 20)}数码账本${c.devices?.length > 1 ? entryButton(c, c.featured, c.devices.length) : ""}<span>${d ? (d.ended ? "已停用" : "使用中") : "未记录"}</span></div>`;
  const cls = "compact gear" + (c.devices?.length > 1 ? " deck" : "");
  if (!d)
    return {
      cls,
      body:
        header +
        `<b>记下第一台设备</b><div class="gearFoot">${I("plus", 17)} 添加设备</div>`,
    };
  try {
    const { days, cost, daily } = gearStats(d);
    return {
      cls,
      body:
        header +
        `<div class="gearFocus"><b>${esc(d.name)}</b><strong class="${Math.abs(daily) >= 100000 ? "longPrice" : ""}">${gearMoney(daily)}<em> / 天</em></strong></div>
 <div class="gearFoot"><span>共 ${days} 天</span><span>净花费 ${gearMoney(cost)}</span></div>`,
    };
  } catch {
    return { cls, body: header + "<b>请检查设备日期</b>" };
  }
}
function gearBook(c) {
  const devices = c.devices || [];
  if (!devices.length) return gearEditor(c);
  const total = devices.reduce(
    (sum, d) => sum + d.price + d.repair - d.resale,
    0,
  );
  const active = devices.filter((d) => !d.ended).length;
  function row(d, i) {
    let summary;
    try {
      const { days, daily, cost } = gearStats(d);
      summary = `<span>${days} 天 · 净花费 ${gearMoney(cost)}</span><strong>${gearMoney(daily)}<em> / 天</em></strong>`;
    } catch {
      summary = "<span>请检查设备日期</span>";
    }
    return `<button class="gearRow" data-index="${i}"><span class="gearName"><b>${esc(d.name)}</b>${i === c.featured ? "<small>桌面</small>" : ""}</span>
 <span class="gearPeriod">${esc(d.bought)} 至 ${d.ended ? esc(d.ended) : "今天"}</span>
 <span class="gearStats">${summary}</span>${I("arrow", 16)}</button>`;
  }
  sheet(
    "数码账本",
    `<div class="gearSummary"><span>累计净花费 · ${devices.length} 台设备</span>
 <strong>${gearMoney(total)}</strong><span>使用中 ${active} 台　已停用 ${devices.length - active} 台</span></div>
 <button class="btn full blue" id="addGear">${I("plus", 18)} 添加设备</button>
 ${[false, true]
   .map((ended) => {
     const html = devices
       .map((d, i) => (!!d.ended === ended ? row(d, i) : ""))
       .join("");
     return html
       ? `<h3 class="gap">${ended ? "已停用" : "使用中"}</h3><div class="gearList">${html}</div>`
       : "";
   })
   .join("")}
 <p>点设备可改价格、登记停用或选为桌面展示。净花费包含维修费，已扣除转卖回款。</p>` +
      B("about:gear", "管理此模块", "btn full"),
  );
  $("#addGear").onclick = () => gearEditor(c);
  document
    .querySelectorAll(".gearRow")
    .forEach((btn) => (btn.onclick = () => gearEditor(c, +btn.dataset.index)));
}
function saveGear(c, devices, featured) {
  const old = { devices: c.devices, featured: c.featured };
  Object.assign(c, { devices, featured });
  persist();
  if (storageError) {
    Object.assign(c, old);
    toast("保存失败，请检查存储空间后重试");
    return;
  }
  paint();
  if (devices.length) gearBook(c);
}
function gearEditor(c, index = c.devices?.length || 0) {
  const records = c.devices || [],
    old = records[index];
  const now = isoDay(today());
  const amount = (id, name, value, placeholder = "0.00") =>
    `<label>${name}<input class="field" id="${id}" inputmode="decimal" placeholder="${placeholder}" value="${value == null ? "" : gearYuan(value)}"></label>`;
  const calendar = (id, name, value) =>
    `<label>${name}<input class="field" id="${id}" type="date" min="1900-01-01" max="${now}" value="${esc(value || now)}"></label>`;
  sheet(
    old ? "编辑设备" : "添加设备",
    `<div id="gearForm">
 <label>设备名称<input class="field" id="gearName" maxlength="32" placeholder="例如 工作电脑" value="${esc(old?.name || "")}"></label>
 <div class="gearPair">${amount("gearPrice", "实付价（元）", old?.price, "请输入金额")}${calendar("gearBought", "购买日期", old?.bought)}</div>
 <div class="switch channels" role="group" aria-label="设备状态"><button id="gearActive">使用中</button><button id="gearStopped">已停用</button></div>
 <div class="gearPair">
 ${amount("gearRepair", "维修费（选填）", old?.repair || null)}
 <div id="gearEndDate">${calendar("gearEnd", "停用日期", old?.ended)}</div>
 <div id="gearSale">${amount("gearResale", "转卖回款（选填）", old?.resale || null)}</div>
 </div>
 <div class="gearEstimate" role="status"></div>
 <small>实付价加维修费，减去转卖回款，再除以使用天数。购买日和停用日都计入天数。</small>
 ${records.length && c.featured !== index ? '<label class="gearPin"><input type="checkbox" id="gearPin">在桌面显示这台设备</label>' : ""}
 <div class="grid2"><button id="cancelGear" class="btn">取消</button><button id="saveGear" class="btn blue">保存设备</button></div>
 ${old ? '<button class="tiny" id="deleteGear">删除这台设备的记录</button><div id="gearConfirm" hidden><p>删除后无法恢复，确定删除这条记录吗？</p><div class="grid2"><button class="btn" id="keepGear">保留</button><button class="btn red" id="eraseGear">确认删除</button></div></div>' : ""}
 </div>`,
  );
  let ended = !!old?.ended;
  function preview(saving = false) {
    const status = $(".gearEstimate");
    try {
      const name = $("#gearName").value.trim();
      if (saving && !name) throw Error("请填写设备名称");
      if (!$("#gearPrice").value.trim())
        throw Error("填写实付价后即可查看日均成本");
      const d = {
        name,
        price: gearCents($("#gearPrice").value),
        bought: $("#gearBought").value,
        repair: gearCents($("#gearRepair").value.trim() || "0"),
        ended: ended ? $("#gearEnd").value : "",
        resale: ended ? gearCents($("#gearResale").value.trim() || "0") : 0,
      };
      if (ended && !d.ended) throw Error("请填写停用日期");
      const { days, cost, daily } = gearStats(d);
      status.innerHTML = `<div>${days} 天 · 净花费 ${gearMoney(cost)}</div><strong>${gearMoney(daily)}<em> / 天</em></strong>`;
      return d;
    } catch (error) {
      status.textContent = error.message;
    }
  }
  function setEnded(value) {
    ended = value;
    for (const [id, on] of [
      ["#gearStopped", ended],
      ["#gearActive", !ended],
    ]) {
      $(id).classList.toggle("on", on);
      $(id).setAttribute("aria-pressed", String(on));
    }
    $("#gearEndDate").hidden = $("#gearSale").hidden = !ended;
    preview();
  }
  $("#gearActive").onclick = () => setEnded(false);
  $("#gearStopped").onclick = () => setEnded(true);
  $("#gearForm").oninput = () => preview();
  $("#cancelGear").onclick = () =>
    records.length ? gearBook(c) : closeSheet();
  $("#saveGear").onclick = () => {
    const d = preview(true);
    if (!d) return;
    const next = records.slice();
    next[index] = d;
    saveGear(c, next, $("#gearPin")?.checked ? index : (c.featured ?? 0));
  };
  if (old) {
    const confirm = $("#gearConfirm");
    $("#deleteGear").onclick = () => {
      confirm.hidden = false;
      $("#deleteGear").hidden = true;
      confirm.scrollIntoView({ block: "nearest" });
    };
    $("#keepGear").onclick = () => {
      confirm.hidden = true;
      $("#deleteGear").hidden = false;
    };
    $("#eraseGear").onclick = () => {
      const next = records.filter((d, i) => i !== index);
      const featured =
        c.featured === index
          ? Math.max(
              0,
              next.findIndex((d) => !d.ended),
            )
          : c.featured - Number(c.featured > index);
      saveGear(c, next, featured);
    };
  }
  setEnded(ended);
}
