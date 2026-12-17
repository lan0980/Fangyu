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
    assert.ok(await p.locator('#calendar [aria-label="下个月"]').isDisabled());
    await p.locator('#calendar [aria-label="上个月"]').tap();
    const first = p.locator('#calendar [data-day]').first();
    const date = await first.getAttribute("data-day");
    await first.tap();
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
    const client = await p.context().newCDPSession(p);
    for (const [type,dy] of [["touchStart",25],["touchMove",0],["touchMove",-30],["touchEnd",0]]) {
      await client.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:
        [{x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2+dy)}]});
    }
    await p.waitForTimeout(210);
    assert.match(await deck.innerText(),/阅读/);
    await deck.locator(".entryNext").tap();
    assert.match(await deck.innerText(),/每天晨跑/);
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
        testSpeed(id){ window.requestId = id; }
      };
      openTool("downloadtime");
    });
    assert.equal(await p.evaluate(()=>window.asked||window.requestId),undefined);
    await act("wifiName");
    assert.equal(await p.evaluate(()=>window.asked),true);
    await p.fill("#params [name=a]","100");
    await p.tap(".units button:last-child");
    await p.tap("#testSpeed");
    assert.equal(await p.locator("#params input").count(),1);
    await p.evaluate(()=>speedProgress(window.requestId,40,500));
    assert.match(await p.innerText("#rate"),/40 Mbps/);
    assert.match(await p.innerText(".readout"),/20秒/);
    assert.ok(await p.isDisabled("#saveTool"));
    await p.evaluate(()=>speedResult(window.requestId,80));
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
    await p.tap("#testSpeed");
    await p.evaluate(()=>speedResult(window.requestId,80));
    await p.tap("#saveTool");
    assert.equal(await p.evaluate(()=>cards[0].params.unit),"MB");
    await p.evaluate(()=>{
      window.Fangyu.readDevice = id=>receiveDevice(id,JSON.stringify({network:{kind:"移动网络",name:"测试运营商",metered:true,validated:true}}));
      openTool("downloadtime");
    });
    assert.match(await p.innerText(".speedPanel"),/测试运营商/);
    assert.equal(await p.isVisible("#wifiControl"),false);
    await p.tap("#testSpeed");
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
