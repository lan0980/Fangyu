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
const gearNet = cost => (cost < 0 ? "净收益 " : "净花费 ") + gearMoney(Math.abs(cost));
function gearVisible(c) {
  const list = c.devices || [];
  const count = cardSpan(c) === 2 ? c.gearCount || 4 : 1;
  return Array.from({length: Math.min(list.length, count, 4)},
    (_, i) => ((c.featured || 0) + i) % list.length);
}
function gearPages(c) {
  return (c.devices?.length || 0) + Number(gearVisible(c).length > 1);
}
function gearInfo(c, i) {
  const d = c.devices?.[i];
  if (!d) return gearBook(c);
  let stats;
  try { stats = gearStats(d); } catch { return gearEditor(c,i); }
  const {daily,days,cost} = stats;
  sheet("设备详情", `<div class="gearSummary"><b>${esc(d.name)}${d.tag ? " · "+esc(d.tag) : ""}</b>
    <strong>${cost < 0 ? "赚 " : ""}${gearMoney(Math.abs(daily))} / 天</strong>
    <span>${days} 天 · ${gearNet(cost)}</span></div>
    <p>${esc(d.bought)} 至 ${esc(d.ended || "今天")}</p>
    <div class="gearList">${[["购入",d.price],["维修",d.repair],["转卖回款",d.resale]].map(([k,v])=>`<div class="gearStats"><span>${k}</span><b>${gearMoney(v || 0)}</b></div>`).join("")}</div>
    <button class="btn full blue" id="gearEdit">编辑设备</button>` + B("detail:"+c.id,"全部设备与桌面展示","btn full"));
  $("#gearEdit").onclick = () => gearEditor(c,i);
}
function gearTile(c,i) {
  const d = c.devices[i];
  let value;
  try {
    const {days, daily, cost} = gearStats(d);
    const money = (cost < 0 ? "赚 " : "") + gearMoney(Math.abs(daily));
    value = `<div><strong class="${money.length > 8 ? "tight" : ""}">${money}<em>/天</em></strong><small>${days} 天</small></div>`;
  } catch { value = "<small>请检查设备日期</small>"; }
  return `<button class="gearTile" data-act="gearInfo:${c.id}:${i}"><div><b>${esc(d.name)}</b><small>${esc(d.ended ? "已停用" : d.tag || "")}</small></div>${value}</button>`;
}
function gearCard(c) {
  const overview = gearVisible(c);
  const pages = gearPages(c);
  const pos = (c.gearPage || 0) % (pages || 1);
  const shown = pos ? [((c.featured || 0) + pos - Number(overview.length > 1)) % c.devices.length] : overview;
  const d = c.devices?.[shown[0]];
  const next = shown.length > 1
    ? B("nextEntry:" + c.id, "›", "gearNext", "查看单台设备")
    : c.devices?.length > 1 ? entryButton(c, pos - Number(overview.length > 1), c.devices.length) : "";
  const header = `<div class="gearHead">${I("gear", 20)}数码账本${next}<span>${shown.length > 1 ? "日均成本" : d ? (d.ended ? "已停用" : "使用中") : "未记录"}</span></div>`;
  const cls = "compact gear" + (c.devices?.length > 1 ? " deck" : "");
  if (shown.length > 1) return {
    cls: cls + " overview",
    body: header + '<div class="gearTiles">' + shown.map(i => gearTile(c,i)).join("") + '</div>',
  };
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
        `<div class="gearFocus"><b>${esc(d.name)}${d.tag ? " · "+esc(d.tag) : ""}</b><strong class="${Math.abs(daily) >= 100000 ? "longPrice" : ""}">${cost < 0 ? "赚 " : ""}${gearMoney(Math.abs(daily))}<em> / 天</em></strong></div>
 <div class="gearFoot"><span>共 ${days} 天</span><span>${gearNet(cost)}</span></div>`,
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
      summary = `<span>${days} 天 · ${gearNet(cost)}</span><strong>${cost < 0 ? "赚 " : ""}${gearMoney(Math.abs(daily))}<em> / 天</em></strong>`;
    } catch {
      summary = "<span>请检查设备日期</span>";
    }
    return `<button class="gearRow" data-index="${i}"><span class="gearName"><b>${esc(d.name)}</b>${d.tag ? "<small>"+esc(d.tag)+"</small>" : ""}${gearVisible(c).includes(i) ? "<small>桌面</small>" : ""}</span>
 <span class="gearPeriod">${esc(d.bought)} 至 ${d.ended ? esc(d.ended) : "今天"}</span>
 <span class="gearStats">${summary}</span>${I("arrow", 16)}</button>`;
  }
  sheet(
    "数码账本",
    `<div class="gearSummary"><span>累计${total < 0 ? "净收益" : "净花费"} · ${devices.length} 台设备</span>
 <strong>${gearMoney(Math.abs(total))}</strong><span>使用中 ${active} 台　已停用 ${devices.length - active} 台</span></div>
 <button class="btn full blue" id="addGear">${I("plus", 18)} 添加设备</button>
 ${devices.length > 1 ? '<button class="btn full" id="gearArrange">桌面展示与排序</button>' : ""}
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
  if ($("#gearArrange")) $("#gearArrange").onclick = () => gearArrange(c);
  $("#addGear").onclick = () => gearEditor(c);
  document
    .querySelectorAll(".gearRow")
    .forEach((btn) => (btn.onclick = () => gearEditor(c, +btn.dataset.index)));
}
function gearArrange(c) {
  const chosen = gearVisible(c);
  sheet("桌面展示", `<p>选 1 台以大卡开场，选 2 至 4 台以总览开场。按点选顺序排列，再点一次取消。上下滑动可逐台看大卡，方卡仅显示大卡。</p>
    <div id="gearChoices">${c.devices.map(d => `<button class="gearChoice"><span></span>${esc(d.name)}${d.tag ? " · "+esc(d.tag) : ""}</button>`).join("")}</div>
    <div class="grid2"><button class="btn" id="gearBack">取消</button><button class="btn blue" id="gearApply">保存顺序</button></div>`);
  const rows = document.querySelectorAll(".gearChoice");
  function refresh() {
    rows.forEach((row, i) => {
      row.firstChild.textContent = chosen.includes(i) ? chosen.indexOf(i)+1 : "";
      row.setAttribute("aria-pressed", chosen.includes(i));
    });
    $("#gearApply").disabled = !chosen.length;
  }
  rows.forEach((row, i) => row.onclick = () => {
    if (chosen.includes(i)) chosen.splice(chosen.indexOf(i), 1);
    else if (chosen.length < 4) chosen.push(i);
    else return toast("最多展示四台，请先取消一台");
    refresh();
  });
  refresh();
  $("#gearBack").onclick = () => gearBook(c);
  $("#gearApply").onclick = () => {
    const rest = c.devices.filter((_, i) => !chosen.includes(i));
    saveGear(c, chosen.map(i => c.devices[i]).concat(rest), 0, chosen.length);
  };
}
function saveGear(c, devices, featured, gearCount = c.gearCount) {
  const old = { gearPage: c.gearPage, devices: c.devices, featured: c.featured, gearCount: c.gearCount };
  Object.assign(c, { devices, featured, gearCount, gearPage:0 });
  persist();
  if (storageError) {
    Object.assign(c, old);
    toast("保存失败，请检查存储空间后重试");
    return;
  }
  paint();
  if (devices.length) gearBook(c);
  return true;
}
function gearEditor(c, index = c.devices?.length || 0) {
  const records = c.devices || [],
    old = records[index];
  const now = isoDay(today());
  const amount = (id, name, value, placeholder = "0.00") =>
    `<label>${name}<input class="field" id="${id}" inputmode="decimal" placeholder="${placeholder}" value="${value == null ? "" : gearYuan(value)}"></label>`;
  const calendar = (id, name, value) =>
    `<label>${name}<input class="field" id="${id}" type="date" min="1900-01-01" max="${now}" value="${esc(value || now)}"></label>`;
  const repairs = old?.repairs?.length ? old.repairs : [old?.repair || null];
  const repairField = (v,i) => amount(i ? "gearRepair"+i : "gearRepair", "维修费 " + (i+1) + "（选填）", v);
  sheet(
    old ? "编辑设备" : "添加设备",
    `<div id="gearForm">
 <label>设备名称<input class="field" id="gearName" maxlength="32" placeholder="例如 工作电脑" value="${esc(old?.name || "")}"></label>
 <label>标签（选填）<input class="field" id="gearTag" maxlength="10" placeholder="选择下方标签或自己填写" value="${esc(old?.tag || "")}"></label>
 <div class="gearTags">${["手机","平板","笔记本","组装电脑","耳机","手表"].map(t => '<button type="button">'+t+'</button>').join("")}</div>
 <div class="gearPair">${amount("gearPrice", "实付价（元）", old?.price, "请输入金额")}${calendar("gearBought", "购买日期", old?.bought)}</div>
 <div class="switch channels" role="group" aria-label="设备状态"><button id="gearActive">使用中</button><button id="gearStopped">已停用</button></div>
 <div class="gearPair">
 <div id="gearEndDate">${calendar("gearEnd", "停用日期", old?.ended)}</div>
 <div id="gearSale">${amount("gearResale", "转卖回款（选填）", old?.resale || null)}</div>
 </div>
 <div class="gearPair" id="repairs">${repairs.map(repairField).join("")}</div>
 <button class="link" id="addRepair">＋ 添加维修费</button>
 <div class="gearEstimate" role="status"></div>
 <small>实付价加维修费，减去转卖回款，再除以使用天数。购买日和停用日都计入天数。</small>
 ${records.length && c.featured !== index ? '<label class="gearPin"><input type="checkbox" id="gearPin">将这台设备排在桌面首位</label>' : ""}
 <div class="grid2"><button id="cancelGear" class="btn">取消</button><button id="saveGear" class="btn blue">保存设备</button></div>
 ${old ? '<button class="tiny" id="deleteGear">删除这台设备的记录</button><div id="gearConfirm" hidden><p>确定删除这条记录吗？离开账本后将无法撤销。</p><div class="grid2"><button class="btn" id="keepGear">保留</button><button class="btn red" id="eraseGear">确认删除</button></div></div>' : ""}
 <div id="gearDiscard" hidden><p>有尚未保存的修改，确定放弃吗？</p><div class="grid2"><button id="keepEditing" class="btn">继续编辑</button><button id="discardGear" class="btn red">放弃修改</button></div></div>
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
        tag: $("#gearTag").value.trim().slice(0,10),
        price: gearCents($("#gearPrice").value),
        bought: $("#gearBought").value,
        repairs: [...document.querySelectorAll("#repairs input")].map(el => gearCents(el.value.trim() || "0")).filter(Boolean),
        ended: ended ? $("#gearEnd").value : "",
        resale: ended ? gearCents($("#gearResale").value.trim() || "0") : 0,
      };
      d.repair = d.repairs.reduce((sum, cents) => sum + cents, 0);
      if (ended && !d.ended) throw Error("请填写停用日期");
      const { days, cost, daily } = gearStats(d);
      status.innerHTML = `<div>${days} 天 · ${gearNet(cost)}</div><strong>${cost < 0 ? "赚 " : ""}${gearMoney(Math.abs(daily))}<em> / 天</em></strong>`;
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
  const form = $("#gearForm");
  const tag = $("#gearTag");
  const presets = form.querySelectorAll(".gearTags button");
  tag.oninput = () => presets.forEach(btn => btn.setAttribute("aria-pressed", btn.textContent === tag.value));
  presets.forEach(btn => btn.onclick = () => {
    tag.value = tag.value === btn.textContent ? "" : btn.textContent;
    tag.dispatchEvent(new Event("input", {bubbles:true}));
  });
  tag.oninput();
  const snapshotForm = () => JSON.stringify([ended, ...[...form.querySelectorAll("input")].map(el => el.type === "checkbox" ? el.checked : el.value)]);
  const initial = snapshotForm();
  form.oninput = () => {
    $("#gearEnd").min = $("#gearBought").value || "1900-01-01";
    preview();
  };
  form.oninput();
  $("#addRepair").onclick = () => {
    const fields = $("#repairs");
    fields.insertAdjacentHTML("beforeend",repairField(null,fields.childElementCount));
    fields.lastElementChild.querySelector("input").focus();
  };
  const leave = () => records.length ? gearBook(c) : closeSheet();
  $("#discardGear").onclick = leave;
  $("#keepEditing").onclick = () => $("#gearDiscard").hidden = true;
  $("#cancelGear").onclick = form.requestClose = () => {
    if (snapshotForm() === initial) return leave();
    const box = $("#gearDiscard");
    box.hidden = false;
    box.scrollIntoView({block:"nearest"});
    $("#keepEditing").focus();
  };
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
      const previous = c.featured;
      if (!saveGear(c, next, featured)) return;
      const undo = '<button class="btn full" id="undoGear">已删除设备 · 撤销</button>';
      if (next.length) $(".gearSummary").insertAdjacentHTML("afterend", undo);
      else sheet("数码账本", undo + B("close","完成","btn full blue"));
      $("#undoGear").onclick = () => saveGear(c, records, previous);
    };
  }
  setEnded(ended);
}
