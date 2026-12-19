// A small static displacement texture, shared by all drags. The flat centre
// keeps type readable. The raised rim bends the live label strip inwards.
// Bend the backdrop at the entire capsule rim, without distorting button labels.
function prepareGlassBase(nav) {
  if (matchMedia("(prefers-reduced-transparency: reduce)").matches) return;
  if (!document.getElementById("baseOptics")) {
    const texture = document.createElement("canvas");
    texture.width = 360;
    texture.height = 72;
    const ctx = texture.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(360,72);
    for (let y=0;y<72;y++) for (let x=0;x<360;x++) {
      const dx = x-Math.max(36,Math.min(324,x)), dy = y-36;
      const radius = Math.hypot(dx,dy);
      const amount = 118*Math.pow(Math.max(0,(radius-17)/19),2)/(radius||1);
      img.data.set([128-dx*amount,128-dy*amount,128,255],4*(y*360+x));
    }
    ctx.putImageData(img,0,0);
    document.body.insertAdjacentHTML("beforeend",
      '<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs><filter id="baseOptics" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feImage href="'+texture.toDataURL()+'" preserveAspectRatio="none" width="100%" height="100%" result="rim"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="rim" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>');
  }
  nav.classList.add("glassBase");
}
function prepareLens(nav, keys) {
  prepareGlassBase(nav);
  const lens = nav.querySelector(".lens");
  lens.setAttribute("aria-hidden","true");
  if (matchMedia("(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce)").matches) return;
  const texture = document.createElement("canvas");
  texture.width = 192;
  texture.height = 116;
  const ctx = texture.getContext("2d");
  if (!ctx) return;
  const img = ctx.createImageData(192,116);
  for (let y=0; y<116; y++) {
    for (let x=0; x<192; x++) {
      const dx = x - Math.max(58,Math.min(134,x)), dy = y-58;
      const radius = Math.hypot(dx,dy);
      const amount = 115 * Math.pow(Math.max(0,(radius-26)/32),2) / (radius || 1);
      img.data.set([128-dx*amount,128-dy*amount,128,255],4*(y*192+x));
    }
  }
  ctx.putImageData(img,0,0);
  document.body.insertAdjacentHTML("beforeend", `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
    <filter id="dockOptics" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage href="${texture.toDataURL()}" preserveAspectRatio="none" width="100%" height="100%" result="rim"/>
      <feDisplacementMap in="SourceGraphic" in2="rim" scale="18" xChannelSelector="R" yChannelSelector="G"/>
    </filter></defs></svg>`);
  lens.innerHTML = '<span class="optic"><span class="strip">' +
    keys.map(k => "<span>"+I(k,23)+tabs[k]+"</span>").join("") + "</span></span>";
  nav.classList.add("refractive");
}
function syncDock() {
  const nav = $("nav"),
    keys = Object.keys(tabs);
  if (!nav.children.length) {
    nav.innerHTML =
      '<i class="lens"></i>' +
      keys.map((k) => B("tab:" + k, I(k, 23) + tabs[k], "")).join("");
    prepareLens(nav, keys);
    let pointer = null, start, target, pos, velocity, last, frame, hold,
      drag = false, blockClick = false;
    const clamp = (v,min,max) => Math.max(min, Math.min(max,v));
    const slot = x => clamp(4*(x-nav.getBoundingClientRect().left-6)/(nav.clientWidth-12)-.5,0,3);
    const set = (key,value) => nav.style.setProperty("--"+key,value);
    const buttons = nav.querySelectorAll("button");
    const magnified = nav.querySelectorAll(".strip>span");
    const animate = now => {
      frame = 0;
      if (!drag) return;
      const dt = clamp((now-last)/1000,.001,.032);
      last = now;
      // A damped spring follows the finger. Stop scheduling frames at rest.
      const before = pos;
      for(let i=0;i<4;i++){
        velocity += ((target-pos)*900-velocity*48)*dt/4;
        pos = clamp(pos+velocity*dt/4,0,3);
      }
      const moving = Math.abs(target-pos)>.001 || Math.abs(velocity)>.02;
      if (!moving || !nav.classList.contains("refractive")) { pos=target; velocity=0; }
      const v = clamp(velocity/11,-1,1), pull = clamp(target-before,-1,1);
      const width = 1.08+.31*Math.abs(v)+.1*Math.abs(pull);
      set("slot",pos);
      set("shine",(target+.5)*25+"%");
      set("stretch",width);
      set("inverse",1/width);
      set("lift",1.19-.17*Math.abs(v));
      set("tilt",-v*7+"deg");
      set("glint",50+v*31+pull*12+"%");
      buttons.forEach((b,i)=>{
        b.classList.toggle("on",i===Math.round(pos));
        // Keep one complete glyph when the rim travels through a label.
        const cover = clamp((.23-Math.abs(i-pos))*12,0,1);
        if (magnified[i]) magnified[i].style.opacity = cover;
        b.style.setProperty("--uncovered",1-cover);
      });
      if (moving && velocity) frame = requestAnimationFrame(animate);
    };
    const follow = () => {
      if (!frame) {last=performance.now()-12;frame=requestAnimationFrame(animate);}
    };
    function engage(){
      if (drag || pointer===null) return;
      clearTimeout(hold);
      nav.setPointerCapture(pointer);
      drag=true;
      nav.classList.add("drag");
      page.classList.add("dockPreview");
      follow();
    }
    nav.addEventListener("pointerdown",e=>{
      if (!e.isPrimary || e.button!==0 || pointer!==null) return;
      pointer=e.pointerId;
      blockClick=false;
      start=e.clientX;
      target=slot(start);
      pos=keys.indexOf(tab);
      velocity=0;
      set("shine",(target+.5)*25+"%");
      nav.classList.add("pressed");
      hold=setTimeout(engage,190);
    });
    nav.addEventListener("pointermove",e=>{
      if(e.pointerId!==pointer) return;
      target=slot(e.clientX);
      if(Math.abs(e.clientX-start)>7) engage();
      if(drag) follow();
    });
    const finish = e=>{
      // A touch starts with implicit capture on a button. Its loss bubbles
      // when capture moves to the dock, while the gesture is still active.
      if(e.type==="lostpointercapture" && e.target!==nav) return;
      if(e.pointerId!==pointer && e.type!=="blur") return;
      clearTimeout(hold);
      pointer=null;
      nav.classList.remove("pressed");
      if(!drag) return;
      drag=false;
      blockClick=true;
      cancelAnimationFrame(frame);
      frame=0;
      nav.classList.remove("drag");
      page.classList.remove("dockPreview");
      for(const key of ["stretch","inverse","tilt","lift","glint"]) nav.style.removeProperty("--"+key);
      const dest=keys[Math.round(slot(e.clientX))];
      if(e.type==="pointerup" && dest!==tab) go(dest);
      else syncDock();
    };
    for(const name of ["pointerup","pointercancel","lostpointercapture"]) nav.addEventListener(name,finish);
    window.addEventListener("blur",finish);
    nav.addEventListener("pointerleave",e=>{if(!drag) finish(e);});
    nav.addEventListener(
      "click",
      (e) => {
        if (blockClick && e.detail) {
          e.stopPropagation();
          blockClick = false;
        }
      },
      true,
    );
  }
  if(nav.classList.contains("drag")) return;
  nav.style.setProperty("--slot", keys.indexOf(tab));
  nav.style.setProperty("--shine", (keys.indexOf(tab) + 0.5) * 25 + "%");
  nav.querySelectorAll("button").forEach((b, i) => {
    b.classList.toggle("on", keys[i] === tab);
    if (keys[i] === tab) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
}
function toolBanner() {
  return B(
    "filter:工具",
    `<span class="tag">新增 · 离线可用</span><h2>离线小工具</h2><p>AA 分账、配速、算电费</p><div class="row">试用 ${Object.keys(toolCatalog).length} 个工具 ${I("arrow", 14)}</div><div class="handset"><i></i><b>${I("convert", 28)}</b><em>${I("percent", 25)}</em></div>`,
    "hero device toolbox",
  );
}
function settingsPage() {
  const row = (key, icon, title, hint = "") =>
    B(key, I(icon,20) + "<span>"+title+"</span><small>"+hint+"</small>"+I("arrow",15),"prefRow");
  return `<section class="aboutApp">
    <span class="brandMark">${brand()}</span><h2>方屿</h2>
    <div class="aboutBadges"><span>${formatVersion(appVersion)}</span><span>MIT 许可证</span></div>
    <p>把常用工具，放在自己设计的桌面上。</p>
    ${B("update",I("update",18)+"检查更新","aboutUpdate")}
    </section>
    <h3 class="prefLabel">偏好设置</h3><div class="prefGroup">
    ${row("appearance","palette","外观与桌面")}
    ${row("updateSettings","update","更新设置",updatePrefs.enabled ? (updatePrefs.beta ? "正式版与测试版" : "正式版提醒") : "手动检查")}
    ${row("privacy","storage","存储与隐私")}</div>
    <h3 class="prefLabel">帮助与关于</h3><div class="prefGroup">
    ${row("guide","book","使用说明")}${row("notice","bell","公告")}
    ${row("disclaimer","book","免责声明")}
    ${row("project","code","GitHub 项目","给方屿点星 ↗")}</div>
    <p class="prefCredit">© 2026 lan0980</p>`;
}
function settings() {
  sheet("存储与隐私", "<h3>本机存储</h3><p>确认保存后，导入的配置与卡片记录会保存在应用内部。可以移走源文件，系统清除缓存不会删除这些数据。</p><p>隐藏卡片可保留记录，在「工具箱 → 管理」中恢复。选择永久删除才会清除该卡片的记录。要删除整个模块，请在「工具箱 → 管理」选择卸载。清除应用数据或卸载方屿会删除全部本机内容。</p><h3>联网与隐私</h3><p>本机设备信息不会上传。显示 Wi-Fi 名称可选授权前台精确位置。仅在点击测速时从 Cloudflare 接收最多 8 GB 测试数据。天气可选前台大致定位，约每半小时自动刷新。地名搜索、气象查询由 Open-Meteo 提供。服务、余额按需联网。自动更新检查默认开启，使用时约每半小时向 GitHub 查询，可在「检查更新」关闭。密钥仅单次使用，余额和接口地址保存在本机。</p>",
  );
}
function guide() {
  sheet(
    "使用说明",
    [
      [
        "home",
        "布置桌面",
        "从工具箱安装功能，或在桌面点 ＋ 添加卡片。同一个模块可以添加多次。长按卡片约半秒，拖到虚线空格，松手保存。可以留空，沿两侧滑动浏览桌面。拖动时靠近上下边缘可自动滚动。编辑时直接拖动换位，横向拉动卡片边缘的弧线调整宽度，左上角减号可隐藏卡片或永久删除。点调色盘可预览并保存桌面标题、配色、间距和圆角。调整后点完成。专注卡片可直接暂停、重置。",
      ],
      [
        "make",
        "创建模块",
        "在「创作」选择模板，填写名称和参数，预览后点保存。切换到代码编辑可以修改 JSON。这里仅接受配置，不运行脚本。",
      ],
      [
        "import",
        "导入和分享",
        "选择 JSON 或 ZIP 文件，核对预览，点保存。ZIP 根目录只放 module.json。「工具箱 → 管理」可以编辑副本、导出初始配置，导出不包含之后的使用记录。",
      ],
      [
        "habit",
        "一张卡片管理多项记录",
        "点开习惯打卡，选择「添加习惯」。每项独立设置七天目标。习惯打卡、数码账本和多主机卡片可在桌面上下滑动切换。",
      ],
      [
        "network",
        "估算下载时间",
        "在工具箱打开「下载耗时」，输入文件大小，选择 MB 或 GB。点「开始测速」查看实时速度与预计用时。标准 60 秒，快速 30 秒。峰值按约一秒采样，稳定均速不计开头约三秒。测试数据上限可选 500 MB、2 GB 或 8 GB，网络实际流量还包含协议开销，实际耗时还受下载源限速影响。",
      ],
      [
        "storage",
        "保留数据",
        "清理缓存、移走导入原件均不影响已保存的模块。不要清除应用数据或卸载方屿。升级时直接覆盖安装。",
      ],
      [
        "cloud",
        "真实数据",
        "天气由 Open-Meteo 提供，允许大致定位即可跟随位置，也可点卡片手选城市。天气横卡展示从当地当前小时起的 6 小时预报，点开可横滑看 24 小时。应用桌面在前台约每半小时及跨整点刷新，失败时显示上次的数据。监控分类支持手动查询服务状态、接口余量与 DeepSeek 余额。服务器默认显示示例，需自行绑定只读 HTTPS 指标接口。计时结束提示仅在应用内显示。",
      ],
      [
        "update",
        "选择更新通道",
        "打开「设置 → 检查更新」。正式版和测试版分开查看。开启自动检查后，使用方屿时约每半小时联网检查一次，有新版才会提示。可单独关闭测试版提醒。测试版可能导致数据丢失，更新前请备份重要信息。更新后默认选中已安装版本的通道。找到新版本后点「下载更新」。下载期间可关闭窗口，再次进入查看进度。校验通过后点安装，首次可能需要在系统设置中允许方屿安装应用。最后在系统安装界面确认，无需卸载。",
      ],
      [
        "palette",
        "外观与工具",
        "在「设置 → 外观」选择跟随系统、浅色或深色。在「工具箱 → 工具」点名称即可试用，点安装可添加卡片。计算结果实时预览，点保存才会写入卡片。文字统计不会保存原文。",
      ],
      [
        "gear",
        "数码账本",
        "在「工具箱 → 生活」安装数码账本。每本可以记录多台设备，点设备可编辑或选为桌面展示。日均成本按净花费除以使用天数计算。购买当天计 1 天，使用中的设备算到今天，已停用的设备算到停用当天。记录仅保存在本机，隐藏卡片可保留这本账，永久删除卡片会清除这本账。",
      ],
      [
        "health",
        "服务状态",
        "在「工具箱 → 监控」安装「服务状态」。填写域名可检测本机是否能打开网站，填写健康接口可读取 ok、UP 或 JSON。无法直连时可只填 Better Stack 或 Statuspage 公开状态页，先确认它涵盖目标服务。整页正常不代表每个应用都正常。每张卡片保留最近 48 次结果，新卡片默认每分钟自动检测，后台可能因系统省电而延迟，进程结束后暂停。可在卡片设置关闭。",
      ],
    ]
      .map(
        ([symbol, title, copy], i) =>
          `<details class="panel guideItem" ${i === 0 ? "open" : ""}><summary>${I(symbol, 20)}${title}${I("down", 17)}</summary><p>${copy}</p></details>`,
      )
      .join(""),
  );
}
function notice() {
  sheet(
    "方屿公告",
    `<div class="panel"><span class="tag">版本公告 · ${formatVersion(appVersion)}</span><h2 class="gap">随手切换</h2><p>长按底栏拖动，松手切换页面。工具箱根据桌面卡片推荐常用搭配。</p><h2 class="gap">自动检测</h2><p>服务状态和服务器指标支持后台检测，系统可能推迟执行。已有的手动设置会保留。</p><h2 class="gap">版本提醒</h2><p>新版公告可直接取消或更新。这台设备确认过测试版风险后，不再反复询问。</p><h2 class="gap">看清网速变化</h2><p>标准测速 60 秒，快速测速 30 秒。曲线记录升速和波动，稳定均速排除开头约 3 秒。测速消耗流量，请先确认数据上限。</p><h2 class="gap">整理桌面与账本</h2><p>桌面两侧留白可滑动，隐藏卡片后可在「工具箱 → 管理」恢复。数码账本可滚动选择年月日、分笔记录维修费。</p><h2 class="gap">工具箱与设置</h2><p>常用模块在推荐页优先显示，点右上角管理已安装模块。下载耗时支持实时测速。外观、版本更新与帮助已移到设置。</p><h2 class="gap">更从容地布置桌面</h2><p>长按卡片进入编辑，沿左右两侧滑动。夜间换用低亮度灰色背景，更新提醒可在「检查更新」中调整。</p><h2 class="gap">网站和云端，分别查看</h2><p>服务状态卡片新增网站检测和云端状态页。点开卡片可查看错误原因、证书到期时间和最近的检测记录。点「全部服务」可批量刷新。</p><h2 class="gap">一台设备，每天花多少？</h2><p>打开「工具箱 → 生活 → 数码账本」，填入设备名称、实付价和购买日期，日均成本就会出现在桌面上。</p><p>换机时选「已停用」，填入停用日期和转卖回款。旧设备的账会保留，随时能和新设备对比。</p><small>本公告随安装包更新</small></div>` +
      B("update", "检查更新", "btn full blue"),
  );
}
