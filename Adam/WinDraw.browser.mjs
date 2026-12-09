import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdirSync} from "node:fs";
import {chromium} from "playwright-core";

const root=new URL("../",import.meta.url).pathname,
  server=spawn(process.execPath,["Misc/Server.mjs"],{cwd:root,
    env:{...process.env,PORT:"8199"},stdio:["ignore","pipe","inherit"]});
await once(server.stdout,"data");
mkdirSync(root+"tmp/native-layout",{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM ||
  "/usr/bin/chromium",headless:true,args:["--no-sandbox"]});
try {
  const page=await browser.newPage({viewport:{width:1280,height:900}}),
    errors=[],loads=[];
  await page.addInitScript(()=>localStorage.setItem("tos-persistence",JSON.stringify({syncTabs:false,saveSession:false,saveWindows:true})));
  await page.context().route("**/hemu/*.gz",function (route) {route.abort();});
  await page.context().route("**/Apps/Terry/TerrySprites.gr.gz",route=>route.fulfill({
    path:root+"Apps/Terry/TerrySprites.gr.gz",contentType:"application/gzip"}));
  page.on("pageerror",function (e) {errors.push(e.message);});
  page.on("request",function (r) {
    if (r.url().includes("WinDraw.wasm")) loads.push(r.url());
  });
  await page.goto("http://localhost:8199/",{waitUntil:"load"});
  await page.locator("#frame .wbar").waitFor();
  assert.equal(loads.length,0,"default CSS mode must not load drawing WASM");
  assert.equal(await page.locator("#frame").evaluate(w=>getComputedStyle(w).borderLeftWidth),"10px","new visitors use 125% decoration scale");
  await page.evaluate(async function () {
    const {WinDrawCfg}=await import("/Adam/WinDraw.js");
    WinDrawCfg({native:true,scale:1});
  });
  await page.waitForFunction(function () {
    return document.body.classList.contains("native-chrome") &&
      document.querySelector("#frame .wdraw")?.width>0;
  });
  assert.equal(loads.length,1);
  assert.equal(await page.locator("#frame").evaluate(function (w) {
    return getComputedStyle(w).borderLeftWidth;
  }),"8px");
  assert.equal(await page.locator("#frame .wmenu").getAttribute("role"),"button");
  assert.equal(await page.locator("#frame .wdraw").getAttribute("aria-hidden"),"true");
  assert.equal(await page.locator("#frame .wdraw").evaluate(function (c) {
    return c.getContext("2d").getImageData(c.width/2,c.height/2,1,1).data[3];
  }),0,"chrome does not obscure guest or browser content");
  await page.evaluate(()=>import("/Apps/Terry/TerryWin.js"));
  await page.waitForFunction(()=>document.getElementById("terrySprite").dataset.format);
  const terry=page.locator("#terryWin");
  assert.equal(await terry.locator(":scope > .wdraw").count(),1);
  await page.evaluate(async()=>{
    (await import("/Adam/WinDraw.js")).WinDrawCfg({native:false});
  });
  assert.equal(await terry.locator(".wdraw").isVisible(),false,
    "CSS mode hides the Terry frame bitmap as well as the OS frame bitmap");
  assert.equal(await terry.locator("#terrySprite").isVisible(),true);
  await page.evaluate(async()=>{
    (await import("/Adam/WinDraw.js")).WinDrawCfg({native:true});
  });
  await page.waitForFunction(()=>document.body.classList.contains("native-chrome"));
  const corner=await terry.locator(".wszcorner").boundingBox();
  await page.mouse.move(corner.x+corner.width/2,corner.y+corner.height/2);
  await page.mouse.down();
  await page.mouse.move(corner.x+corner.width/2+24,corner.y+corner.height/2+16);
  await page.mouse.up();
  await page.waitForFunction(()=>{
    const w=document.getElementById("terryWin"),c=w.querySelector(".wdraw"),
      r=w.getBoundingClientRect(),b=c.getBoundingClientRect();
    return c.width==Math.round(r.width) && c.height==Math.round(r.height) &&
      Math.abs(r.x-b.x)<1 && Math.abs(r.y-b.y)<1;
  });
  assert.equal(await terry.locator(":scope > .wdraw").count(),1,
    "switching modes and resizing reuse one native frame");
  await terry.screenshot({path:root+"tmp/native-layout/WinDraw-Terry-native.png"});
  await page.locator("#settingsBtn").click();
  await page.locator("#settingsWin .wdraw").waitFor();
  await page.locator("#settingsClose").focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#settingsWin").isVisible(),false);
  await page.locator("#godBtn").click();
  await page.locator("#godWin .wdraw").waitFor();
  await page.evaluate(function () {
    window.moves=[];
    document.addEventListener("winmoved",function (e) {window.moves.push(e.detail);});
    document.addEventListener("pointerdown",function (e) {window.pointer=e.pointerId;});
  });
  const before=await page.locator("#godWin").boundingBox(),
    bar=await page.locator("#godWin .wtitle").boundingBox();
  await page.mouse.move(bar.x+60,bar.y+4);
  await page.mouse.down();
  await page.mouse.move(bar.x+84,bar.y+20);
  await page.mouse.up();
  const after=await page.locator("#godWin").boundingBox();
  assert.equal(after.x-before.x,24);
  assert.equal(after.y-before.y,16);
  assert.deepEqual(await page.evaluate(function () {return window.moves;}),
    [{clientX:bar.x+84,clientY:bar.y+20}]);
  await page.locator("#godWin .wtitle").click({position:{x:60,y:4}});
  assert.equal(await page.evaluate(function () {return window.moves.length;}),1,
    "a title click is not a window drop");
  const moved_bar=await page.locator("#godWin .wtitle").boundingBox();
  await page.mouse.move(moved_bar.x+60,moved_bar.y+4);
  await page.mouse.down();
  await page.mouse.move(moved_bar.x+76,moved_bar.y+12);
  await page.evaluate(function () {
    document.getElementById("godWin").dispatchEvent(new PointerEvent(
      "pointercancel",{pointerId:window.pointer,bubbles:true}));
  });
  await page.mouse.up();
  assert.equal(await page.evaluate(function () {return window.moves.length;}),1,
    "a canceled drag is not a window drop");
  const popupWait=page.waitForEvent("popup"),
    popupBar=await page.locator("#godWin .wtitle").boundingBox();
  await page.mouse.move(popupBar.x+60,popupBar.y+4);
  await page.mouse.down();
  await page.mouse.move(1295,160,{steps:8});
  await page.mouse.up();
  const popup=await popupWait;
  await popup.waitForFunction(function () {
    const w=document.getElementById("godWin");
    return document.body.classList.contains("native-chrome") &&
      w.querySelector(".wdraw").width==Math.round(w.getBoundingClientRect().width);
  });
  assert.equal(await popup.locator("#godWin .wdraw").isVisible(),true,
    "optional HolyC drawing follows the live window into its popup");
  await page.evaluate(async()=>{
    (await import("/Adam/WinDraw.js")).WinDrawCfg({scale:1.5});
  });
  await popup.waitForFunction(()=>{
    const w=document.getElementById("godWin");
    return getComputedStyle(w).borderLeftWidth=="12px" &&
      w.querySelector(".wdraw").width==Math.round(w.getBoundingClientRect().width);
  });
  await page.evaluate(async()=>{
    (await import("/Adam/WinDraw.js")).WinDrawCfg({native:false});
  });
  await popup.evaluate(()=>document.fonts.ready);
  assert.equal(await popup.evaluate(()=>[...document.fonts].every(font=>opener.document.fonts.has(font))),true,
    "popup fonts share the opener's decoded font objects");
  assert.equal(await popup.evaluate(()=>document.fonts.check("16px WinChrome150")),true);
  assert.equal(await popup.locator("#godWin .wdraw").isVisible(),false);
  await page.evaluate(async()=>{
    (await import("/Adam/WinDraw.js")).WinDrawCfg({native:true,scale:1});
  });
  await popup.waitForFunction(()=>document.body.classList.contains("native-chrome"));
  await popup.screenshot({path:root+"tmp/native-layout/WinDraw-popup.png"});
  await popup.locator("#popupReturn").click().catch(function (error) {
    if (!popup.isClosed()) throw error;
  });
  await page.screenshot({path:root+"tmp/native-layout/WinDraw-native.png"});
  const image=await page.locator("#godWin .wdraw").evaluate(function (c) {
    return c.toDataURL();
  });
  await page.evaluate(function () {
    dispatchEvent(new CustomEvent("osstate",{detail:{ready:false,paused:true,
      error:"Guest fault"}}));
  });
  await page.waitForFunction(function (image) {
    return document.querySelector("#godWin .wdraw").toDataURL()!=image;
  },image);
  await page.reload({waitUntil:"load"});
  await page.waitForFunction(function () {
    return document.body.classList.contains("native-chrome");
  });
  assert.equal(loads.length,2,"preference survives reload without the guest");
  await page.evaluate(async function () {
    const {WinDrawCfg}=await import("/Adam/WinDraw.js");
    WinDrawCfg({native:false});
  });
  assert.equal(await page.locator("#frame").evaluate(function (w) {
    return getComputedStyle(w).borderLeftWidth;
  }),"8px");
  assert.equal(await page.locator("#frame .wdraw").isVisible(),false);
  const textSize=await page.locator("#terryRandom").evaluate(el=>getComputedStyle(el).fontSize);
  await page.locator("#godClose").click();
  await page.locator("#settingsBtn").click();
  await page.locator("#windowScale").selectOption("1.5");
  assert.equal(await page.locator("#nativeDrawing").isChecked(),false);
  assert.equal(await page.locator("#frame").evaluate(w=>getComputedStyle(w).borderLeftWidth),"12px");
  await page.locator("#nativeDrawing").check();
  await page.locator("#windowScale").selectOption("2");
  await page.waitForFunction(()=>{
    const w=document.getElementById("terryWin");
    return getComputedStyle(w).borderLeftWidth=="16px" &&
      w.querySelector(".wdraw").width==Math.round(w.getBoundingClientRect().width);
  });
  assert.equal(await page.locator("#nativeDrawing").isChecked(),true,
    "changing scale preserves the selected drawing mode");
  assert.equal(await page.locator("#settingsClose").evaluate(el=>getComputedStyle(el).fontSize),"16px");
  assert.equal(await page.locator("#terryRandom").evaluate(el=>getComputedStyle(el).fontSize),textSize,
    "decoration scale does not enlarge the content");
  await page.locator("#settingsClose").click();
  await page.locator("#settingsOverlay").waitFor({state:"hidden"});
  await page.screenshot({path:root+"tmp/native-layout/WinDraw-200.png"});
  await page.reload({waitUntil:"load"});
  await page.locator("#settingsBtn").click();
  assert.equal(await page.locator("#windowScale").inputValue(),"2");
  assert.equal(await page.locator("#nativeDrawing").isChecked(),true);
  await page.locator("#nativeDrawing").uncheck();
  assert.equal(await page.locator("#frame").evaluate(w=>getComputedStyle(w).borderLeftWidth),"16px");
  assert.deepEqual(errors,[]);
  const mobile=await browser.newPage({viewport:{width:390,height:844},
    reducedMotion:"reduce",hasTouch:true,isMobile:true});
  await mobile.route("**/hemu/*.gz",function (route) {route.abort();});
  await mobile.addInitScript(function () {
    localStorage.setItem("templeos.windraw",'{"native":true,"scale":2}');
  });
  await mobile.goto("http://localhost:8199/",{waitUntil:"load"});
  //A phone's screen has no window chrome; the tool windows keep theirs.
  await mobile.locator("#frame .wdraw").waitFor({state:"attached"});
  assert.equal(await mobile.locator("#frame .wdraw").isVisible(),false);
  await mobile.locator("#tMenu").click();
  await mobile.locator("#settingsBtn").click();
  await mobile.locator("#settingsWin .wdraw").waitFor();
  const still=await mobile.locator("#settingsWin .wdraw").evaluate(function (c) {
    return c.toDataURL();
  });
  await mobile.waitForTimeout(250);
  assert.equal(await mobile.locator("#settingsWin .wdraw").evaluate(function (c) {
    return c.toDataURL();
  }),still,"reduced motion freezes native blinking and title scrolling");
  assert.equal(await mobile.locator("#windowScale").inputValue(),"2");
  assert.equal(await mobile.locator("#settingsWin").evaluate(w=>getComputedStyle(w).borderLeftWidth),"16px");
  await mobile.screenshot({path:root+"tmp/native-layout/WinDraw-mobile-200.png"});
  await mobile.locator("#settingsClose").click();
  const failed=await browser.newPage();
  let failures=0;
  await failed.route("**/hemu/*.gz",function (route) {route.abort();});
  await failed.route("**/build/WinDraw.wasm",function (route) {
    if (!failures++) route.fulfill({status:503,body:"Unavailable"});
    else route.continue();
  });
  await failed.addInitScript(function () {
    localStorage.setItem("templeos.windraw",'{"native":true,"scale":1}');
    addEventListener("windrawerror",function (e) {window.draw_error=e.detail;});
  });
  await failed.goto("http://localhost:8199/",{waitUntil:"load"});
  await failed.waitForFunction(function () {return !!window.draw_error;});
  assert.equal(await failed.locator("#frame").evaluate(function (w) {
    return getComputedStyle(w).borderLeftWidth;
  }),"8px","a failed drawing download leaves working CSS controls");
  assert.match(await failed.evaluate(function () {return window.draw_error;}),/503/);
  await failed.evaluate(async function () {
    const {WinDrawCfg}=await import("/Adam/WinDraw.js");
    WinDrawCfg({native:true});
  });
  await failed.locator("#frame .wdraw").waitFor();
  assert.equal(failures,2,"a failed optional download can be retried");
  await failed.evaluate(function () {
    window.draw_error="";
    document.getElementById("frame").style.width="4100px";
  });
  await failed.waitForFunction(function () {return /4096/.test(window.draw_error);});
  assert.equal(await failed.locator("#frame").evaluate(function (w) {
    return getComputedStyle(w).borderLeftWidth;
  }),"8px","unsupported bitmap dimensions recover working CSS controls");
  console.log("WinDraw browser: lazy WASM, independent unloaded guest, native cells/transparency, accessible close, drag, persistence, CSS restoration, reduced motion and failed-download retry.");
} finally {
  await browser.close();
  server.kill();
}
