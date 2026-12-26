import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdirSync} from "node:fs";
import {chromium} from "playwright-core";

const root=new URL("../",import.meta.url).pathname,
  server=spawn(process.execPath,["Misc/Server.mjs"],{cwd:root,
    env:{...process.env,PORT:"8181"},stdio:["ignore","pipe","inherit"]});
await once(server.stdout,"data");
mkdirSync(root+"tmp/native-layout",{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM ||
  "/usr/bin/chromium",headless:true,args:["--no-sandbox"]});
let contexts=[];
try {
  //Cross local midnight into and out of each holiday with the guest offline.
  for (const day of [14,15,21,28]) {
    const startsOnHoliday=day===15 || day===28,birthday=day<20,
      selector=birthday ? "#birthdayConfetti" : "#christmasSnow",
      page=await browser.newPage({timezoneId:"America/Los_Angeles",hasTouch:true,
        reducedMotion:startsOnHoliday ? "reduce" : "no-preference"}),effect=page.locator(selector);
    const downloads=[],balloons=page.locator("#birthdayBalloons");
    async function checkOverlay(id="birthdayBalloons") {
      await page.waitForFunction(id=>{
        const c=document.getElementById(id),rect=c?.getBoundingClientRect();
        return rect?.x===0 && rect.y===0 && rect.width===innerWidth && rect.height===innerHeight;
      },id);
      assert(await page.locator("#"+id).evaluate(c=>{
        const style=getComputedStyle(c);
        return style.pointerEvents==="none" && Number(style.zIndex)>1000 &&
          !document.elementsFromPoint(innerWidth/2,innerHeight/2).includes(c);
      }),id+" covers the viewport without taking input");
    }
    page.on("request",r=>{
      if (/\/(Adam\/(Snow\/|Holiday\.js)|Apps\/Terry\/Confetti\.js)/.test(r.url())) downloads.push(r.url());
    });
    // Fanboy Annoyances matches this path case-insensitively in Brave.
    await page.route(/\/snow\/snow\.js/i,route=>route.abort("blockedbyclient"));
    if (day===28) await page.route("**/Flakes.png",route=>route.abort());
    await page.route("**/hemu/*.gz",route=>route.abort());
    let release;
    const pending=new Promise(resolve=>release=resolve);
    await page.route("**/TerrySprites.gr.gz",async route=>{
      await pending;
      await route.continue();
    });
    await page.clock.install({time:new Date(`2030-12-${day}T23:59:00-08:00`)});
    await page.goto("http://localhost:8181/");
    const sprite=page.locator("#terrySprite"),hat=page.locator("#terryHat");
    const poster=await sprite.evaluate(c=>getComputedStyle(c).backgroundImage);
    assert.match(poster,/^url\("data:image\/webp;base64,/);
    assert.equal(await hat.isVisible(),startsOnHoliday);
    const initialHat=await hat.boundingBox();
    release();
    await page.locator("#terrySprite[data-format]").waitFor();
    assert.equal(await sprite.evaluate(c=>getComputedStyle(c).backgroundImage),"none");
    if (startsOnHoliday) {
      //Reduced motion holds frame zero. The poster and hat should match it exactly.
      assert.deepEqual(await hat.boundingBox(),initialHat);
      assert(await sprite.evaluate(async (canvas,url)=>{
        const img=new Image();
        img.src=url.slice(5,-2);
        await img.decode();
        const still=canvas.cloneNode();
        still.getContext("2d").drawImage(img,0,0);
        return still.toDataURL()===canvas.toDataURL();
      },poster));
    }
    async function checkHat(date) {
      const birthday=date===15,icon=birthday?"PartyHat.svg":[22,23,24,25,26,27,28].includes(date)?"SantaHat.svg":null;
      assert.equal(await page.locator("#terryWin #birthday").isVisible(),birthday);
      assert.equal(await page.locator("#terryHat").isVisible(),!!icon);
      const balloons=await page.locator("#terryWin").evaluate(w=>getComputedStyle(w).backgroundImage);
      assert.equal(balloons.includes("Balloons.svg"),birthday);
      if (icon) {
        const background=await page.locator("#terryHat").evaluate(h=>getComputedStyle(h).backgroundImage);
        assert(background.includes(icon));
        await page.waitForFunction(()=>document.getElementById("terryHat").style.translate);
        const sprite=await page.locator("#terrySprite").boundingBox(),
          hat=await page.locator("#terryHat").boundingBox();
        assert(hat.y<sprite.y && hat.y+hat.height>sprite.y,"the brim reaches Terry's head");
        if (birthday) {
          const message=await page.locator("#birthday").boundingBox(),
            button=await page.locator("#terryRandom").boundingBox();
          assert(message.y>=sprite.y+sprite.height && message.y+message.height<=button.y);
        }
      }
    }
    await checkHat(day);
    assert.equal(downloads.length,0,"no effect downloads outside the holiday or with reduced motion");
    async function checkPaint() {
      await page.waitForFunction(selector=>{
        const c=document.querySelector(selector);
        return c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(n=>n>0);
      },selector);
      assert.equal(await effect.evaluate(c=>getComputedStyle(c).pointerEvents),"none");
    }
    if (startsOnHoliday) {
      await page.emulateMedia({reducedMotion:"no-preference"});
      await effect.waitFor();
      if (day===28) {
        assert(downloads.some(u=>u.endsWith("/Flakes.png")));
        await checkPaint();
      }
    }
    await page.clock.fastForward(61000);
    await checkHat(day+1);
    if (!startsOnHoliday) {
      await effect.waitFor();
      await checkPaint();
      if (birthday) {
        assert.equal(await effect.evaluate(c=>getComputedStyle(c).zIndex),"-1");
        await checkOverlay();
        // Track the white highlight of the leftmost balloon and measure its width.
        const rising=await balloons.evaluate(async c=>{
          const ctx=c.getContext("2d"),width=Math.round(c.width*.1);
          let start;
          for (let i=0;i<90;i++) {
            await new Promise(requestAnimationFrame);
            const pixels=new Uint32Array(ctx.getImageData(0,0,width,c.height).data.buffer),
              y=Math.floor(pixels.indexOf(0xffffffff)/width);
            if (y<0) continue;
            start??=y;
            if (y<start-2) return pixels.slice((y+15)*width,(y+16)*width).filter(Boolean).length;
          }
          return 0;
        });
        assert.equal(rising,40,"the rising balloon is 40 pixels wide");
      }
      if (day===21) {
        await page.setViewportSize({width:1440,height:900});
        await checkOverlay("christmasSnow");
        assert(await page.locator("footer p").evaluate(p=>p.getBoundingClientRect().bottom<=innerHeight-16),
          "the snowbank fits below the footer text");
        const snow=await effect.elementHandle();
        await page.clock.fastForward(181000);
        if (await page.evaluate(()=>!!document.createElement("canvas").getContext("webgl2")))
          await checkOverlay("christmasFrost");
        for (let date=23;date<=28;date++) {
          await page.clock.fastForward(86400000);
          await checkHat(date);
          assert(await snow.evaluate(c=>c.isConnected),"snow stays mounted across Christmas week");
        }
      }
      await page.evaluate(()=>document.body.classList.add("fakefs"));
      await effect.waitFor({state:"hidden"});
      if (birthday) await checkOverlay();
      await page.evaluate(()=>document.body.classList.remove("fakefs"));
      await effect.waitFor();
      await page.setViewportSize({width:390,height:844});
      if (!birthday) await checkOverlay("christmasSnow");
      else await page.waitForFunction(selector=>{
        const r=document.querySelector(selector).getBoundingClientRect();
        return r.width===innerWidth && r.bottom===Math.floor(document.getElementById("tpad").getBoundingClientRect().top);
      },selector);
      if (birthday) {
        await checkOverlay();
        await page.locator("#frame #birthday").waitFor();
        assert(await effect.evaluate(c=>{
          const r=document.querySelector("#birthday > div").getBoundingClientRect();
          return !c.getContext("2d").getImageData(r.x,r.y,r.width,r.height).data.some(n=>n>0);
        }),"the confetti leaves the greeting clear");
      }
      await page.setViewportSize({width:844,height:390});
      if (!birthday) await checkOverlay("christmasSnow");
      else await page.waitForFunction(selector=>{
        const r=document.querySelector(selector).getBoundingClientRect();
        return r.left>=document.getElementById("tpad").getBoundingClientRect().right &&
          r.right<=document.querySelector("#touchui .tlr").getBoundingClientRect().left;
      },selector);
      if (birthday) {
        await checkOverlay();
        await page.locator("#menuActions #birthday").waitFor({state:"attached"});
        await page.setViewportSize({width:1024,height:768});
        await page.locator("#terryWin #birthday").waitFor();
      }
      await page.emulateMedia({reducedMotion:"reduce"});
      await effect.waitFor({state:"detached"});
    }
    assert.equal(downloads.some(u=>u.endsWith("/Confetti.js")),birthday);
    assert.equal(downloads.some(u=>u.includes("/Adam/Snow/")),!birthday);
    assert.equal(await page.locator("#birthdayConfetti,#birthdayBalloons,#christmasSnow").count(),0);
    await page.close();
  }
  for (const mobile of [false,true]) {
    const context=await browser.newContext({viewport:mobile ?
      {width:390,height:844}:{width:1280,height:800},
      hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?3:1,
      reducedMotion:mobile?"reduce":"no-preference"});
    contexts.push(context);
    //The shell must work while the independent OS download has not finished.
    await context.route("**/hemu/*.gz",function (route) {route.abort();});
    await context.route("https://templeosweb-*.workers.dev/**",
      function (route) {route.abort();});
    const page=await context.newPage(),errors=[];
    page.on("pageerror",function (e) {errors.push(e.message);});
    await page.goto("http://localhost:8181/",{waitUntil:"load"});
    await page.locator("#frame .wbar").waitFor({state:"attached"});
    await page.waitForFunction(function () {
      return !document.documentElement.classList.contains("fontwait");
    });
    if (!mobile) {
      for (const [width,height] of [[980,700],[1280,600],[1280,800]]) {
        await page.setViewportSize({width,height});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const layout=await page.evaluate(function () {
          const footer=document.querySelector("footer").getBoundingClientRect(),
            windows=["desktopMenu","controlsWin","keysWin","terryWin"].map(id=>{
              const r=document.getElementById(id).getBoundingClientRect();
              return {id,left:r.left,right:r.right,bottom:r.bottom};
            });
          return {windows,footerBottom:footer.bottom,footerTop:footer.top,
            width:document.body.scrollWidth,height:document.body.scrollHeight};
        });
        assert(layout.footerBottom<=height,"footer fits the desktop viewport");
        assert(layout.width<=width && layout.height<=height,"desktop has no hidden page overflow");
        for (const w of layout.windows)
          assert(w.left>=0 && w.right<=width && w.bottom<=layout.footerTop,
            w.id+" remains above the desktop footer at "+width+"x"+height);
      }
      await page.locator("#settingsBtn").scrollIntoViewIfNeeded();
      assert(await page.locator("#settingsBtn").evaluate(e=>{
        const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();
        return r.top>=p.top && r.bottom<=p.bottom;
      }),"lower Menu actions remain reachable within their content");
      assert.equal(await page.locator("#desktopMenu").evaluate(e=>getComputedStyle(e).overflow),"visible",
        "Menu scrolling leaves its frame and title unclipped");
      await page.screenshot({path:root+"tmp/native-layout/Shell-desktop.png"});
    }
    //Display preferences work before the OS loads and survive a page reload.
    async function SettingsOpen() {
      if (await page.locator("#settingsWin").isVisible()) return;
      if (mobile) await page.locator("#tMenu").click();
      await page.locator("#settingsBtn").click();
      await page.locator("#showHeader").waitFor();
    }
    await SettingsOpen();
    const reset=await page.locator("#resetWindows").boundingBox(),
      settings=await page.locator("#settingsBody").boundingBox();
    assert(reset.y-2>=settings.y && reset.x-2>=settings.x,
      "The reset button outline fits inside its scrolling container.");
    await page.locator("#windowPassthrough").check();
    await page.locator("#returnWindows").click();
    assert.equal(await page.locator("#windowPassthrough").isChecked(),true,
      "Returning windows keeps passthrough enabled.");
    await page.locator("#windowPassthrough").uncheck();
    //A phone gives the screen the whole page: no header or footer whatever the settings say.
    assert.equal(await page.locator("header").isVisible(),!mobile);
    assert.equal(await page.locator("footer").isVisible(),!mobile);
    const stageHeight=await page.locator("main.stage").evaluate(e=>e.clientHeight);
    await page.locator("#showHeader").uncheck();
    assert.equal(await page.locator("header").isVisible(),false);
    assert.equal(await page.locator("footer").isVisible(),!mobile);
    if (!mobile)
      assert(await page.locator("main.stage").evaluate(e=>e.clientHeight)>stageHeight);
    await page.locator("#showFooter").uncheck();
    assert.equal(await page.locator("footer").isVisible(),false);
    await page.reload({waitUntil:"load"});
    await page.locator("#frame .wbar").waitFor({state:"attached"});
    assert.equal(await page.locator("header").isVisible(),false);
    assert.equal(await page.locator("footer").isVisible(),false);
    await SettingsOpen();
    assert.equal(await page.locator("#showHeader").isChecked(),false);
    assert.equal(await page.locator("#showFooter").isChecked(),false);
    await page.locator("#showHeader").check();
    await page.locator("#showFooter").check();
    assert.equal(await page.locator("header").isVisible(),!mobile);
    assert.equal(await page.locator("footer").isVisible(),!mobile);
    await page.locator("#settingsClose").click();
    if (mobile) await page.locator("#tMenu").click();
    assert.equal(await page.locator("#desktopMenu #cheatsheetBtn").count(),1);
    assert.equal(await page.locator("#guide,#mobileHelp").count(),0);
    await page.locator("#cheatsheetBtn").click();
    await page.locator("#cheatsheetWin").waitFor({state:"visible"});
    assert((await page.locator("#cheatsheetWin").innerText()).includes('Ed("Hello.HC");'));
    assert.equal(await page.locator(".cheatsheet-body").evaluate(el=>el.scrollWidth<=el.clientWidth),true);
    await page.screenshot({path:root+"tmp/native-layout/cheatsheet-"+(mobile?"mobile":"desktop")+".png"});
    await page.locator("#cheatsheetClose").click();
    assert.equal(await page.locator("#terryWin").isVisible(),!mobile);
    //A phone types on the keyboard under its screen (TouchCtrls.browser.mjs), not the Keys window.
    for(const direction of ["Left","Right","Up","Down"])
      assert.equal(await page.locator('#keysbar [data-key="Arrow'+direction+'"]').isVisible(),false);
    if(!mobile) {
      await page.waitForFunction(()=>document.getElementById("terrySprite").dataset.format==="TempleOS GR");
      const first=await page.locator("#terrySprite").evaluate(canvas=>canvas.toDataURL());
      await page.waitForFunction(first=>document.getElementById("terrySprite").toDataURL()!==first,first);
      assert.equal(Math.round((await page.locator("#terrySprite").boundingBox()).height),176);
    }
    if (mobile) {
      await page.locator("#tMenu").click();
      await page.locator("#controlsBtn").click();
    }
    assert.equal(await page.locator("#controlsWin").isVisible(),true);
    assert.equal(await page.locator("#controlsBtn").isVisible(),false);
    assert.equal(await page.locator("#touchBtn").isVisible(),false,"a phone is always touch");
    await page.locator("#controlsWin .close").click();
    assert.equal(await page.locator("#controlsWin").isVisible(),false);
    if (mobile) await page.locator("#tMenu").click();
    assert.equal(await page.locator("#controlsBtn").isVisible(),true);
    await page.locator("#controlsBtn").click();
    assert.equal(await page.locator("#controlsWin").isVisible(),true);
    assert.equal(await page.locator("#controlsBtn").isVisible(),false);
    if (mobile) await page.locator("#tMenu").click();
    await page.locator("#godBtn").click();
    await page.locator("#godWord").click();
    await page.locator("#godOut .word").waitFor();
    assert((await page.locator("#godOut").innerText()).trim());
    await page.locator("#godPassage").click();
    await page.locator("#godOut article").waitFor();
    assert((await page.locator("#godOut article h3").innerText()).length>3);
    assert.equal(await page.locator("#godStatus").innerText(),"");
    await page.screenshot({path:root+"tmp/native-layout/god-"+(mobile?"mobile":"desktop")+".png"});
    await page.locator("#godClear").click();
    assert.equal(await page.locator("#godOut").innerText(),"");
    const bounds=await page.locator("#godWin").boundingBox();
    assert(bounds.x>=0 && bounds.x+bounds.width<=await page.evaluate(()=>innerWidth));
    //Phone titles pan normally; desktop borders own their drag gestures.
    assert.equal(await page.locator("#godWin .wbar").evaluate(
      e=>getComputedStyle(e).touchAction),mobile?"pan-y":"none");
    assert.equal(await page.locator("#godOut").evaluate(
      e=>getComputedStyle(e).touchAction),"auto");
    if (mobile) {
      const cdp=await context.newCDPSession(page),title=await page.locator(
        "#godWin .wtitle").boundingBox(),x=title.x+title.width/2,y=title.y+6;
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",
        touchPoints:[{x,y}]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",
        touchPoints:[{x:x+24,y:y-48}]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      const moved=await page.locator("#godWin").boundingBox();
      assert(Math.abs(moved.y-bounds.y)<2,"touch does not drag the tool title");
      //Make a long document, then swipe its content through browser touch input.
      await page.locator("#godOut").evaluate(e=>{e.textContent="line\n".repeat(500);e.style.whiteSpace="pre";});
      const r=await page.locator("#godOut").boundingBox();
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",
        touchPoints:[{x:r.x+r.width/2,y:r.y+r.height-20}]});
      for (let n=1;n<=8;n++)
        await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",
          touchPoints:[{x:r.x+r.width/2,y:r.y+r.height-20-n*15}]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      await page.waitForFunction(()=>document.getElementById("godOut").scrollTop>0);
      assert(Math.abs((await page.locator("#godWin").boundingBox()).y-moved.y)<2,
        "swiping content does not move the window");
    } else {
      const corner=await page.locator("#godWin .wszcorner").boundingBox();
      await page.mouse.move(corner.x+6,corner.y+6);
      assert.equal(await page.locator("#godWin .wszcorner").evaluate(
        e=>getComputedStyle(e).cursor),"nwse-resize");
      await page.mouse.down();
      await page.mouse.move(corner.x+54,corner.y+30);
      await page.mouse.up();
      const changed=await page.locator("#godWin").boundingBox();
      const cell=await page.locator("#godWin").evaluate(w=>w.clientLeft);
      assert.equal(Math.round(changed.width-bounds.width),Math.round(48/cell)*cell);
      assert.equal(Math.round(changed.height-bounds.height),Math.round(24/cell)*cell);
    }
    await page.locator("#godClose").focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("#godWin").isVisible(),false);
    if(!mobile) {
      assert.equal(await page.locator("#settingsBtn use").getAttribute("href"),"#i-settings");
      const icons=await page.locator("#menuActions > button use").evaluateAll(u=>u.map(e=>e.getAttribute("href")));
      assert(icons.length>0,"Menu actions are included in the icon check");
      assert.equal(icons.includes("#i-window"),false,"every Menu entry has its own icon");
      assert.equal(new Set(icons).size,icons.length,"no two Menu entries share an icon");
      await page.evaluate(async function () {
        const play=HTMLMediaElement.prototype.play,egg=await import("/Apps/Terry/TerryEggs.js");
        egg.CHANCE.theme=1;
        egg.CHANCE.late=1;
        window.eggSays=[];
        window.eggAudio=[];
        HTMLMediaElement.prototype.play=function () {
          if (this.src.endsWith(".mp3")) {
            window.eggSays.push(this.src.split("/").pop());
            window.eggAudio.push(this);
            if (this.src.endsWith("risen.mp3"))
              window.eggTheme=this;
          }
          return play.call(this);
        };
      });
      const says=()=>page.evaluate(()=>window.eggSays.join()),
        theme=()=>page.evaluate(function () {
          const a=window.eggTheme;
          return a && {paused:a.paused,volume:a.volume,loop:a.loop};
        }),
        shown=()=>page.evaluate(function () {
          const g=document.querySelector("#terryEgg .egg-glowie");
          if (!g)
            return "";
          return g.querySelector("video")?"clip":
            g.querySelector("img")?.src.split("/").pop().replace(".webp","") || "";
        });
      for(let n=0;n<5;n++)await page.locator("#terrySprite").click();
      const egg=page.locator("#terryEgg"),parrots=egg.locator(".egg-parrot");
      await egg.waitFor();
      assert.deepEqual(await egg.evaluate(function (e) {
        const r=e.getBoundingClientRect();
        return [e.parentElement==document.body,getComputedStyle(e).position,
          r.left,r.top,r.width==innerWidth,r.height==innerHeight];
      }),[true,"fixed",0,0,true,true],"the egg covers the whole page");
      assert.equal(await egg.locator(".egg-sound").count(),0,"the voice has no switch");
      assert.equal(await says(),"bird.mp3","the voice plays from the start");
      const flock=await parrots.count();
      assert(4<=flock && flock<=8,"a flock of 4 to 8 parrots, not "+flock);
      const flight=()=>parrots.first().evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).e);
      const x0=await flight();
      await page.waitForTimeout(250);
      assert.notEqual(await flight(),x0,"the parrots fly across the page");
      await parrots.first().evaluate(e=>e.click());
      const caught=Date.now(),glowie=egg.locator(".egg-glowie");
      assert.equal(await says(),"bird.mp3,shut-up-bird.mp3,risen.mp3",
        "shut-up-bird cuts the bird off, and this time the theme waits for the glowies");
      await glowie.waitFor();
      await page.waitForFunction(()=>!document.querySelector("#terryEgg .egg-parrot"),null,{timeout:10000});
      await page.waitForTimeout(Math.max(0,3200-(Date.now()-caught)));
      const theme_on=await theme();
      assert(theme_on && !theme_on.paused && !theme_on.loop,"the theme plays once through");
      assert(0<theme_on.volume && theme_on.volume<=0.25,"the theme stays under the voice");
      const seen=[];
      for (let n=1;n<=4;n++) {
        seen.push(await shown());
        if (seen.at(-1)=="clip") {
          assert.equal(await glowie.locator("video source").first().getAttribute("src"),
            "./Apps/Terry/Glowies/cia.webm");
          assert.equal(await glowie.locator("video").evaluate(v=>v.muted),true);
        }
        await glowie.evaluate(e=>e.click());
        if (n<4)
          await page.waitForFunction(function (seen) {
            const g=document.querySelector("#terryEgg .egg-glowie"),
              k=g && (g.querySelector("video")?"clip":
                g.querySelector("img")?.src.split("/").pop().replace(".webp",""));
            return k && !seen.includes(k);
          },seen);
      }
      assert.deepEqual(seen.slice().sort(),["clip","glowie","sniper","trio-seal"],
        "each glowie comes once: "+seen);
      await egg.locator(".egg-finale").waitFor();
      assert.match(await egg.locator(".egg-label").innerText(),/complete/);
      assert.equal(await says(),"bird.mp3,shut-up-bird.mp3,risen.mp3,glowie.mp3",
        "one glowie line: the quick catches after it wait while it plays");
      await egg.locator(".egg-close").click();
      assert.equal(await egg.count(),0,"Close takes the egg off the page");
      assert.equal((await theme()).paused,false,"the theme fades out, not cut off");
      await page.waitForFunction(()=>window.eggTheme.paused,null,{timeout:4000});
      assert.equal(await page.evaluate(()=>window.eggAudio.every(a=>a.paused)),true,
        "nothing plays on after the egg");
      await page.evaluate(async function () {
        (await import("/Apps/Terry/TerryEggs.js")).CHANCE.theme=0;
        window.eggSays=[];
      });
      await page.emulateMedia({reducedMotion:"reduce"});
      for(let n=0;n<5;n++)await page.locator("#terrySprite").click();
      const actor=page.locator("#terryEgg .egg-actor");
      await actor.waitFor();
      assert.equal(await actor.innerText(),"PARROT");
      assert.equal(await actor.locator("img").count(),0);
      await actor.focus();await page.keyboard.press("Enter");
      const still=page.locator("#terryEgg .egg-glowie");
      assert.equal(await still.getAttribute("aria-label"),"Catch the glowie");
      assert.equal(await still.evaluate(e=>e==document.activeElement),true,
        "the keyboard stays in the game");
      const stills=[];
      for(let n=0;n<4;n++) {
        assert.equal(await still.locator("video").count(),0,"no clip without motion");
        stills.push(await shown());
        await page.keyboard.press("Enter");
      }
      assert.deepEqual(stills.slice().sort(),["cia","glowie","sniper","trio-seal"]);
      assert.match(await page.locator("#terryEgg .egg-label").innerText(),/complete/);
      assert.equal((await says()).includes("risen"),false,"the theme only plays sometimes");
      await page.locator("#terryWin .close").click();
      assert.equal(await page.locator("#terryEgg").count(),0);
      await page.locator("#desktopMenu").getByRole("button",{name:"Terry",exact:true}).click();
      assert.equal(await page.locator("#terryWin").isVisible(),true);
      await page.emulateMedia({reducedMotion:"no-preference"});
    }
    await page.evaluate(async function () {
      const {KeyInput,KeyBar}=await import("/Adam/Keyboard.js");
      const bar=document.createElement("div");
      bar.id="input-check";
      bar.style.cssText="position:fixed;left:10px;top:60px;z-index:99999;background:white";
      bar.innerHTML="<button>Ctrl</button><button>F2</button>";
      document.body.append(bar);
      window.inputBytes=[];
      const input=KeyInput(part=>window.inputBytes.push(...part));
      window.inputHeld=input.held;
      window.inputReset=KeyBar(bar,input);
    });
    const ctrl=page.locator("#input-check button").nth(0),
      f2=page.locator("#input-check button").nth(1);
    await ctrl.click();
    const keyBox=await f2.boundingBox();
    await page.mouse.move(keyBox.x+keyBox.width/2,keyBox.y+keyBox.height/2);
    await page.mouse.down();
    await page.waitForTimeout(140);
    assert.deepEqual(await page.evaluate(()=>window.inputHeld()),[0x1D,0x3C],
      "screen keys stay down for the entire press");
    await page.mouse.up();
    assert.deepEqual(await page.evaluate(()=>window.inputBytes),[0x1D,0x3C,0xBC,0x9D]);
    await page.evaluate(()=>window.inputBytes=[]);
    await f2.focus();
    await page.keyboard.press("Space");
    assert.deepEqual(await page.evaluate(()=>window.inputBytes),[0x3C,0xBC],
      "keyboard activation sends a single press");
    await ctrl.click();
    await page.evaluate(()=>window.inputReset());
    assert.deepEqual(await page.evaluate(()=>window.inputHeld()),[]);
    assert.equal(await ctrl.getAttribute("aria-pressed"),"false");
    await page.locator("#input-check").evaluate(e=>e.remove());
    if (mobile) {
      assert(await page.locator("#tKb").isVisible());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
      await page.setViewportSize({width:844,height:390});
      await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);
      assert(await page.locator("#tMenu").isVisible());
      const cdp=await context.newCDPSession(page),left=page.locator("#tL");
      await page.locator("#fsBtn").evaluate(e=>e.click());
      await page.waitForFunction(()=>document.getElementById("frame").classList.contains("fsmode"));
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(
        ()=>requestAnimationFrame(resolve))));
      await left.waitFor({state:"visible"});
      assert.equal(await page.locator('#keysbar').evaluate(e=>document.getElementById('frame').contains(e)),true,
        'OS fullscreen keeps the Keys window inside its fullscreen element.');
      assert.equal(await page.locator('#mobInput').evaluate(e=>document.getElementById('frame').contains(e)),true,
        'The phone keyboard input remains focusable inside fullscreen.');
      const box=await left.boundingBox();
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",
        touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      assert(await left.evaluate(e=>e.classList.contains("on")));
      await cdp.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
      assert.equal(await left.evaluate(e=>e.classList.contains("on")),false,
        "cancelled touch releases the mouse button");
    } else {
      await page.locator("#editorBtn").click();
      await page.waitForFunction(()=>window.__holycEditor);
      await page.evaluate(()=>window.__holycEditor.stop());
      for (const source of ['"FORBIDDEN_EXECUTION\\n";\nI64 broken=;',
          '"FORBIDDEN_EXECUTION\\n";\nNoSuchFunction();']) {
        await page.locator("#editor").fill(source);
        await page.locator("#runBtn").click();
        await page.waitForFunction(()=>document.getElementById("status").textContent=="error");
        assert(!(await page.locator("#console").innerText()).includes("FORBIDDEN_EXECUTION"),
          "A malformed or unsupported program must not execute its valid prefix.");
      }
      await page.locator("#editor").fill('"VALID\\n"; CDC *dc=DCAlias; '+
        'dc->color=RED; GrRect(dc,17,19,3,4); Refresh; DCDel(dc);');
      await page.locator("#runBtn").click();
      await page.waitForFunction(()=>document.getElementById("status").textContent=="done");
      assert.match(await page.locator("#console").innerText(),/VALID/);
      const pixel=await page.locator("#screen").evaluate(c=>{
        const scale=c.width/640;
        return [...c.getContext("2d").getImageData(17*scale,19*scale,1,1).data];
      });
      assert.deepEqual(pixel,[170,0,0,255],"Native CDC pixels reach the browser without palette loss.");
      await page.locator("#editor").fill('"INPUT_READY\\n"; I64 i; '+
        'for(i=0;i<3;i++) "%d\\n",GetChar(,FALSE);');
      await page.locator("#runBtn").click();
      await page.waitForFunction(()=>document.getElementById("console").textContent.includes("INPUT_READY"));
      await page.locator("#screen").focus();
      await page.keyboard.press("Shift+Escape");
      await page.keyboard.press("Shift+Space");
      await page.keyboard.press("a");
      await page.waitForFunction(()=>document.getElementById("status").textContent=="done");
      assert.match(await page.locator("#console").innerText(),/28\n31\n97/,
        "Shift+Escape and Shift+Space reach native GetChar with TempleOS character values.");
      let releaseFormatter;
      const formatterGate=new Promise(resolve=>{releaseFormatter=resolve;});
      await page.route("**/build/HolyCFmt.wasm",async route=>{
        await formatterGate;
        await route.continue();
      });
      const formatterRequest=page.waitForRequest("**/build/HolyCFmt.wasm");
      await page.locator("#editor").fill('U0 Before()\n{\n}\n');
      await page.locator("#edFmt").click();
      await formatterRequest;
      await page.locator("#editor").fill('U0 After()\n{\n}\n');
      releaseFormatter();
      await page.waitForFunction(()=>document.getElementById("status").textContent.startsWith("Source changed."));
      assert.equal(await page.locator("#editor").inputValue(),'U0 After()\n{\n}\n',
        "Formatting cannot overwrite edits made while its program is loading.");
      await page.unroute("**/build/HolyCFmt.wasm");
      await page.locator("#editor").fill('U0 Example()\n{\n"é Ç ╬ 🚀";\n}\n');
      await page.locator("#edFmt").click();
      await page.waitForFunction(()=>document.getElementById("status").textContent=="formatted ✓");
      assert.equal(await page.locator("#editor").inputValue(),
        'U0 Example()\n{\n  "é Ç ╬ 🚀";\n}\n');
      await page.locator("#editorClose").click();
      await page.locator("#fsBtn").click();
      await page.waitForFunction(()=>document.fullscreenElement?.id=="frame");
      const fullscreen=await page.locator("#frame").evaluate(el=>({
        border:getComputedStyle(el).borderImageSource,background:getComputedStyle(el).backgroundColor}));
      assert.deepEqual(fullscreen,{border:"none",background:"rgb(0, 0, 0)"});
      assert.equal(await page.locator("#fsExit").isVisible(),false);
      await page.waitForFunction(()=>document.getElementById("frame").classList.contains("fsmode"));
      const point=await page.evaluate(()=>{
        const frame=document.getElementById("frame"),r=document.getElementById("canvas").getBoundingClientRect(),
          x=Math.max(4,r.x/2),y=r.y+r.height/2;
        return {x,y,target:document.elementFromPoint(x,y).id,floating:frame.dataset.floating || ""};
      });
      assert.equal(point.target,"frame","The input check clicks the fullscreen margin.");
      await page.evaluate(()=>dispatchEvent(new Event("blur")));
      await page.mouse.click(point.x,point.y);
      assert.match(await page.locator("#tb-key").innerText(),/KEYS → OS/,
        "Fullscreen letterbox clicks retain OS keyboard focus.");
      assert.equal(await page.locator("#canvas").evaluate(el=>document.activeElement==el),true);
      assert.equal(await page.locator("#frame").evaluate(el=>el.dataset.floating || ""),point.floating,
        "Fullscreen margins cannot start a window drag.");
    }
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log("Browser shell: desktop/mobile buttons, chunked passages, touch "+
    "title panning, content scrolling, resize, held keys, touch cancellation, contextual tips, landscape, "+
    "strict editor rejection and native CDC display passed.");
} finally {
  await browser.close();
  server.kill();
}
