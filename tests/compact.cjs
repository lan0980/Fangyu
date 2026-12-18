const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    const p = await browser.newPage({
      viewport:{width:360,height:780}, hasTouch:true, isMobile:true, colorScheme:"dark"
    });
    p.setDefaultTimeout(3000);
    const errors = [];
    p.on("pageerror", e => {console.error(e);errors.push(e.message)});
    await p.route("**/*", r => {
      const path = new URL(r.request().url()).pathname;
      return /^\/[a-z]+\.(html|css|js|jpg)$/.test(path)
        ? r.fulfill({path:"app/src/main/assets"+path}) : r.abort();
    });
    await p.goto("https://appassets.androidplatform.net/index.html");
    const act = s => p.locator('[data-act="'+s+'"]').last().tap();
    const shot = async name => {
      if (!process.env.COMPACT_SHOTS) return;
      await p.waitForTimeout(400);
      await p.waitForFunction(() => !document.getElementById("toast")?.textContent);
      await p.screenshot({path:process.env.COMPACT_SHOTS+"/"+name+".png"});
    };
    await p.evaluate(() => {
      document.documentElement.style.setProperty("--safe-top","38px");
      document.documentElement.style.setProperty("--safe-bottom","22px");
      installed = Object.keys(catalog).slice(0,25);
      cards.forEach(c=>{if(!installed.includes(c.k))installed.push(c.k)});
      go("store");
    });
    await act("management");
    await shot("manage");
    assert.equal(await p.locator("#spare").evaluate(el=>el.open), false);
    await p.locator("#spare summary").tap();
    await p.evaluate(()=>page.scrollTop=page.scrollHeight);
    assert.ok(await p.evaluate(()=>page.getBoundingClientRect().bottom <= $("nav").getBoundingClientRect().top));
    await act("tab:make");
    await act("preset:water");
    await p.locator(".preview").evaluate(el=>el.scrollIntoView({block:"center"}));
    await shot("preview");
    assert.notEqual(await p.locator(".preview .card").evaluate(el=>getComputedStyle(el).backgroundImage),"none");
    await p.evaluate(()=>gearEditor(instance("gear",0)));
    await p.locator("#gearBought").tap();
    await shot("calendar");
    const year = p.locator('#calendar [aria-label="年"]');
    const month = p.locator('#calendar [aria-label="月"]');
    const day = p.locator('#calendar [aria-label="日"]');
    const setWheel = async (wheel,n) => {
      await wheel.evaluate((el,n)=>el.scrollTop=(n-Number(el.getAttribute("aria-valuemin")))*40,n);
      await p.waitForFunction(([unit,n])=>document.querySelector('#calendar [aria-label="'+unit+'"]').getAttribute("aria-valuenow")==n,[await wheel.getAttribute("aria-label"),n]);
    };
    await setWheel(year,2024);
    await setWheel(month,2);
    await setWheel(day,29);
    await year.press("ArrowDown");
    assert.equal(await day.getAttribute("aria-valuenow"),"28");
    const date = "2025-02-28";
    await p.locator('#calendar .blue').tap();
    assert.equal(await p.inputValue("#gearBought"),date);
    await p.locator("#gearBought").tap();
    await p.evaluate(()=>goBack());
    assert.equal(await p.inputValue("#gearBought"),date);
    const id = await p.evaluate(()=>{
      closeSheet();go("home");
      const c=add("habit","阅读");
      paint();details(c);return c.id;
    });
    await act("mark:"+id);
    await act("newHabit:"+id);
    await p.fill("#label","每天晨跑");
    await act("saveHabit:"+id+":new");
    await shot("habits");
    await act("close");
    await shot("desk");
    const deck = p.locator('[data-card="'+id+'"] .deck');
    const b = await deck.boundingBox();
    const center = async selector => {
      const r = await deck.locator(selector).boundingBox();
      return [Math.round(r.x+r.width/2), Math.round(r.y+r.height/2)];
    };
    const next = await center(".entryNext"), mark = await center(".pill");
    const client = await p.context().newCDPSession(p);
    // 分帧模拟手指滑动，避免浏览器把瞬时滑动识别为惯性滚动并拦截下一次点击。
    for (const [type,dy] of [["touchStart",25],["touchMove",0],["touchMove",-30],["touchEnd",0]]) {
      if (type !== "touchStart") await p.waitForTimeout(65);
      await client.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:
        [{x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2+dy)}]});
    }
    await deck.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
    assert.match(await deck.innerText(),/阅读/);
    await deck.locator(".entryNext").tap();
    assert.match(await deck.innerText(),/每天晨跑/);
    // 连续切换并立即打卡，再重载检查每项记录。
    for(let i=0;i<5;i++) {
      await p.touchscreen.tap(...next);
      assert.match(await deck.innerText(),i%2 ? /每天晨跑/ : /阅读/);
    }
    await p.touchscreen.tap(...mark);
    await p.reload();
    assert.deepEqual(await p.evaluate(id=>{
      const h=cards.find(c=>c.id===id);return [h.history.length,h.habits[0].history.length,h.habitIndex];
    },id),[0,0,0]);
    await deck.locator(".pill").tap();
    await deck.locator(".entryNext").tap();
    await deck.locator(".pill").tap();
    await p.reload();
    assert.deepEqual(await p.evaluate(id=>{
      const h=cards.find(c=>c.id===id);return [h.history.length,h.habits[0].history.length,h.habitIndex];
    },id),[1,1,1]);
    await act("tab:store");
    await p.evaluate(()=>{
      window.Fangyu = {
        readDevice(id){receiveDevice(id,JSON.stringify({network:{kind:"Wi-Fi",standard:"6",validated:true}}))},
        requestWifiName(){ window.asked = true; },
        testSpeed(id,seconds,limit,allow){ window.requestId = id; window.args = [seconds,limit,allow]; },
        cancelSpeed(id){window.lastCancelled = id;}
      };
      openTool("downloadtime");
    });
    assert.equal(await p.evaluate(()=>window.asked||window.requestId),undefined);
    const [box, units] = await Promise.all(["#fileSize", ".sizeRow .units"].map(sel=>p.locator(sel).boundingBox()));
    assert.ok(Math.abs(box.y-units.y)<2);
    assert.equal(await p.isVisible("#trace"),false);
    if(process.env.SCREENSHOTS==="speed") await p.screenshot({path:"docs/beta9-speed.png"});
    await act("wifiName");
    assert.equal(await p.evaluate(()=>window.asked),true);
    await p.fill("#params [name=a]","100");
    await p.tap(".units button:last-child");
    await p.tap("#testSpeed");
    assert.equal(await p.locator("#params input").count(),1);
    const closed = await p.evaluate(()=>window.requestId);
    await p.evaluate(()=>speedProgress(window.requestId,12,1000));
    await act("close");
    assert.equal(await p.evaluate(()=>window.lastCancelled),closed);
    await p.evaluate(()=>openTool("downloadtime"));
    await p.fill("#params [name=a]","100");
    await p.tap(".units button:last-child");
    await p.tap("#testSpeed");
    await p.evaluate(id=>{
      speedProgress(id,999,2000);
      speedResult(id,999);
    },closed);
    assert.equal(await p.innerText("#rate"),"连接中…");
    await p.evaluate(()=>speedProgress(window.requestId,40,500));
    assert.match(await p.innerText("#rate"),/40 Mbps/);
    assert.match(await p.innerText(".readout"),/20秒/);
    assert.ok(await p.isDisabled("#saveTool"));
    assert.deepEqual(await p.evaluate(()=>window.args),[60,8000,false]);
    assert.equal(await p.locator("#speedModes button").count(),2);
    await p.evaluate(()=>{
      for(let i=2;i<=60;i++) speedProgress(window.requestId,i===15?120:80+Math.sin(i)*12,i*1000,80,i*10000000);
      speedResult(window.requestId,80);
    });
    assert.match(await p.innerText("#peak"),/120 Mbps/);
    assert.match(await p.innerText("#steady"),/80 Mbps/);
    assert.match(await p.innerText("#elapsed"),/60 \/ 60/);
    assert.equal(await p.locator("#trace circle").getAttribute("cx"),"300.00");
    assert.match(await p.innerText("#rate"),/80 Mbps/);
    assert.match(await p.innerText(".readout"),/10秒/);
    assert.ok(await p.locator("#rate").evaluate(el => {
      const line = el.parentElement.getBoundingClientRect(), value = el.getBoundingClientRect();
      return value.top >= line.top && value.bottom <= line.bottom && line.height >= 36;
    }), "Speed readout must fit the meter");
    await shot("speed");
    await p.tap("#testSpeed");
    await p.evaluate(()=>speedResult(window.requestId,0));
    assert.ok(await p.isDisabled("#saveTool"));
    assert.match(await p.innerText("#speedMessage"),/未完成/);
    await p.tap("[data-sec=\"30\"]");
    await p.tap("#testSpeed");
    assert.deepEqual(await p.evaluate(()=>window.args),[30,8000,false]);
    await p.tap("#testSpeed");
    assert.ok(await p.evaluate(()=>window.lastCancelled===window.requestId));
    // 网络读数先于原生停止通知到达，重试应采用计费网络的默认值。
    await p.tap("#testSpeed");
    await p.evaluate(()=>{
      window.wifiReader = Fangyu.readDevice;
      Fangyu.readDevice = id=>receiveDevice(id,JSON.stringify({network:{kind:"移动网络",metered:true,validated:true}}));
      speedProgress(window.requestId,40,1200,40,6000000);
      pollDevice(true);
      speedResult(window.requestId,-3);
      speedResult(window.requestId,99);
    });
    assert.match(await p.innerText("#speedMessage"),/网络已切换/);
    assert.ok(await p.isDisabled("#saveTool"));
    assert.equal(await p.getAttribute('[data-mb="500"]',"aria-pressed"),"true");
    await shot("interrupted");
    assert.equal(await p.locator("#trace svg").count(),0);
    assert.equal(await p.innerText("#steady"),"稳定均速 —");
    await p.tap("#testSpeed");
    assert.match(await p.innerText("#testSpeed"),/确认使用流量/);
    await p.tap("#testSpeed");
    assert.deepEqual(await p.evaluate(()=>window.args),[30,500,true]);
    // 停止通知先到时应立即重新读取网络。
    await p.evaluate(()=>{
      Fangyu.readDevice = window.wifiReader;
      speedResult(window.requestId,-3);
    });
    assert.equal(await p.getAttribute('[data-mb="8000"]',"aria-pressed"),"true");
    assert.match(await p.innerText("#speedMessage"),/网络已切换/);
    for(const [code,reason] of [[-2,"流量上限"],[-3,"网络已切换"]]) {
      await p.tap("#testSpeed");
      await p.evaluate(code=>speedResult(window.requestId,code),code);
      assert.ok((await p.innerText("#speedMessage")).includes(reason));
      assert.ok(await p.isDisabled("#saveTool"));
    }
    await p.tap("#testSpeed");
    await p.evaluate(()=>{
      for(let i=1;i<=30;i++) speedProgress(window.requestId,i<5?i*17:80+Math.sin(i)*12,i*1000,80,i*10000000);
      speedResult(window.requestId,80);
    });
    await p.tap("#saveTool");
    assert.equal(await p.evaluate(()=>cards[0].params.unit),"MB");
    const saved=await p.evaluate(()=>{cards[0].span=1;paint(true);return cards[0].id});
    await shot("spark");
    assert.equal(await p.locator(".downloadtime .speedLine").count(),1);
    await p.tap(".downloadtime");
    assert.match(await p.innerText("#elapsed"),/上次 · 30/);
    await act("remove:"+saved);
    await act("hide:"+saved);
    assert.equal(await p.locator(".downloadtime").count(),0);
    await p.reload();
    await act("tab:store");
    await act("management");
    await act("restore:"+saved);
    await act("tab:home");
    assert.equal(await p.locator(".downloadtime .speedLine").count(),1);
    await p.evaluate(()=>{window.Fangyu={testSpeed(id,...args){window.args=args;window.requestId=id}}});
    await p.evaluate(()=>{
      window.Fangyu.readDevice = id=>receiveDevice(id,JSON.stringify({network:{kind:"移动网络",name:"测试运营商",metered:true,validated:true}}));
      openTool("downloadtime");
    });
    assert.match(await p.innerText(".speedPanel"),/测试运营商/);
    assert.equal(await p.isVisible("#wifiControl"),false);
    await p.tap("#testSpeed");
    assert.match(await p.innerText("#testSpeed"),/确认使用流量/);
    await p.tap("#testSpeed");
    assert.deepEqual(await p.evaluate(()=>window.args),[60,500,true]);
    await p.evaluate(()=>{
      closeSheet();
      openTool("downloadtime");
      speedResult(window.requestId,50);
    });
    assert.equal(await p.innerText("#rate"),"— Mbps");
    await p.evaluate(()=>go("settings"));
    await shot("settings");
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes("测试运营商")),false);
    assert.deepEqual(errors,[]);
    console.log("Compact management, dark calendar and preview, habit swipe and speed estimates PASS");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
