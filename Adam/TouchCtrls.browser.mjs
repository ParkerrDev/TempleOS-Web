//The phone layout and its touch deck, portrait and landscape: the screen gets
//the page at 4:3 and the page never moves; a touch selects nothing; the
//keyboard shows every key at once; the pad's arrows land the pointer where
//they should and speed up while held.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdirSync} from "node:fs";
import {chromium} from "playwright-core";

const root=new URL("../",import.meta.url).pathname,
  server=spawn(process.execPath,["Misc/Server.mjs"],{cwd:root,
    env:{...process.env,PORT:"8187"},stdio:["ignore","pipe","inherit"]});
await once(server.stdout,"data");
mkdirSync(root+"tmp/native-layout",{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM ||
  "/usr/bin/chromium",headless:true,args:["--no-sandbox"]});

function Box(page,selector)
{
  return page.locator(selector).evaluate(e=>e.getBoundingClientRect().toJSON());
}

async function Still(page)
{//Nothing scrolls: not the page, not its root, not the screen's frame.
  assert.deepEqual(await page.evaluate(()=>[scrollX,scrollY,
    document.scrollingElement.scrollTop,document.getElementById("frame").getBoundingClientRect().top,
    document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollHeight<=innerHeight]),
  [0,0,0,0,true,true],"the page does not move");
}

async function Touch(cdp,type,x,y)
{
  await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type=="touchEnd"?[]:[{x,y}]});
}

try {
  const context=await browser.newContext({viewport:{width:390,height:844},
    hasTouch:true,isMobile:true,deviceScaleFactor:3});
  await context.route("**/hemu/*.gz",function (route) {route.abort();});
  await context.route("https://templeosweb-*.workers.dev/**",function (route) {route.abort();});
  await context.routeWebSocket(/workers\.dev/,function (ws) {ws.close();});
  const page=await context.newPage(),errors=[],cdp=await context.newCDPSession(page);
  page.on("pageerror",function (e) {errors.push(e.message);});
  await page.goto("http://localhost:8187/",{waitUntil:"load"});
  await page.waitForFunction(()=>!document.documentElement.classList.contains("fontwait") &&
    document.body.classList.contains("touch"));
  assert.equal(await page.evaluate(()=>document.documentElement.classList.contains("phone")),true);

  //Portrait: the screen spans the width at the top, the site's chrome is gone.
  for (const selector of ["#topbar","header","footer","#mobileBar","#keysWin","#frame .wbar"])
    assert.equal(await page.locator(selector).isVisible(),false,selector+" makes way for the screen");
  let screen=await Box(page,"#canvas");
  assert(screen.top==0 && screen.width>=386 && Math.abs(screen.width*3/4-screen.height)<2,
    "portrait screen fills the width at 4:3: "+JSON.stringify(screen));
  const kb=await Box(page,"#tKb");
  assert(kb.width>=44 && kb.height>=44,"the keyboard button is a full touch target");
  for (const selector of ["#joy","#tpad","#tL","#tR","#tMenu"]) {
    const r=await Box(page,selector);
    assert(r.top>=screen.bottom && r.bottom<=844 && r.left>=0 && r.right<=390,selector+" sits under the screen");
  }
  await Still(page);

  //A swipe on the deck or the screen moves nothing, and a drag selects nothing.
  const pad=await Box(page,"#tpad");
  await Touch(cdp,"touchStart",pad.left+4,pad.bottom-4);
  for (let n=1;n<=10;n++)
    await Touch(cdp,"touchMove",pad.left+4,pad.bottom-4-n*40);
  await Touch(cdp,"touchEnd");
  await Touch(cdp,"touchStart",200,100);
  for (let n=1;n<=10;n++)
    await Touch(cdp,"touchMove",200,100+n*50);
  await Touch(cdp,"touchEnd");
  await Still(page);
  await page.mouse.move(2,2);
  await page.mouse.down();
  await page.mouse.move(388,840,{steps:8});
  await page.mouse.up();
  assert.equal(await page.evaluate(()=>getSelection().toString()),"","a drag selects nothing");
  assert.deepEqual(await page.evaluate(function () {
    const menu=new MouseEvent("contextmenu",{bubbles:true,cancelable:true}),
      text=new MouseEvent("contextmenu",{bubbles:true,cancelable:true});
    document.getElementById("tpad").dispatchEvent(menu);
    document.getElementById("mobInput").dispatchEvent(text);
    return [getComputedStyle(document.body).userSelect,getComputedStyle(document.getElementById("mobInput")).userSelect,
      menu.defaultPrevented,text.defaultPrevented];
  }),["none","text",true,false],"only a text input selects or calls out");

  //The keyboard: five rows, every key on the page at once, under the deck.
  //The first tap after a flick stops Chrome's fling and makes no click: the deck acts on the touch itself.
  await page.locator("#tKb").tap();
  assert.equal(await page.locator("#tKb").getAttribute("aria-expanded"),"true");
  const keys=page.locator("#tkeys");
  await keys.waitFor();
  async function KeysFit(width,height)
  {
    const fit=await keys.evaluate(function (e) {
      const shown=[...e.querySelectorAll("button")].filter(b=>b.getClientRects().length);
      return {rows:e.querySelectorAll(".krow").length,shown:shown.length,
        inside:shown.every(function (b) {
          const r=b.getBoundingClientRect();
          return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && r.width>=20 && r.height>=26;
        }),scrolls:e.scrollWidth>e.clientWidth};
    });
    assert.deepEqual(fit,{rows:5,shown:fit.shown,inside:true,scrolls:false},"every key shows at "+width+"x"+height);
    const top=(await Box(page,"#tkeys")).top,canvas=await Box(page,"#canvas");
    assert(canvas.bottom<=top && canvas.height>=150,"the screen stays above the keys");
    for (const selector of ["#joy","#tpad","#tL","#tR","#tKb"])
      assert((await Box(page,selector)).bottom<=top,selector+" stays above the keys");
    await Still(page);
    return fit.shown;
  }
  assert.equal(await KeysFit(390,844),60,"13+13+12+12+10 keys");
  for (const name of ["Esc","Tab","Ctrl","Alt","Shift","Enter","Backspace","Left arrow","Up arrow","Down arrow","Right arrow"])
    assert(await keys.getByRole("button",{name,exact:true}).isVisible(),name+" is on the keyboard");
  await keys.getByRole("button",{name:"Fn",exact:true}).tap();
  for (const name of ["F1","F12","Ins","Del","Home","PgUp","PgDn","End","Phone keyboard"])
    assert(await keys.getByRole("button",{name,exact:true}).isVisible(),name+" is on the Fn layer");
  assert.equal(await keys.getByRole("button",{name:"1",exact:true}).isVisible(),false);
  await KeysFit(390,844);
  await page.screenshot({path:root+"tmp/native-layout/phone-portrait-keys.png"});
  await keys.getByRole("button",{name:"Fn",exact:true}).tap();

  //The real pad steps while held and lets go.
  const right=page.locator('#tpad [data-dx="1"]'),step=await Box(page,'#tpad [data-dx="1"]');
  await Touch(cdp,"touchStart",step.left+step.width/2,step.top+step.height/2);
  assert.equal(await right.evaluate(e=>e.classList.contains("on")),true);
  await Touch(cdp,"touchEnd");
  assert.equal(await right.evaluate(e=>e.classList.contains("on")),false);

  //Landscape: the screen takes the height between the two halves of the deck.
  await page.locator("#tKb").tap();
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>Math.round(document.getElementById("canvas").getBoundingClientRect().height)>=386);
  screen=await Box(page,"#canvas");
  assert(Math.abs(screen.width*3/4-screen.height)<2,"landscape screen is 4:3");
  for (const selector of ["#joy","#tpad","#tMenu"])
    assert((await Box(page,selector)).right<=screen.left,selector+" sits left of the screen");
  for (const selector of ["#tL","#tR","#tKb"])
    assert((await Box(page,selector)).left>=screen.right,selector+" sits right of the screen");
  await Still(page);
  await page.screenshot({path:root+"tmp/native-layout/phone-landscape.png"});
  await page.locator("#tKb").tap();
  await KeysFit(844,390);
  await page.screenshot({path:root+"tmp/native-layout/phone-landscape-keys.png"});

  //The pointer steps, against a recording mouse: a tap is one guest pixel, a
  //hold repeats faster and faster, the edge stops it, the centre clicks.
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(async function () {
    const {TouchControls}=await import("/Adam/TouchCtrls.js"),box=document.createElement("div");
    box.id="stepcheck";
    box.style.cssText="position:fixed;left:0;top:0;width:390px;height:300px;z-index:2147483647;background:#fff";
    box.innerHTML='<canvas id="canvas" width="640" height="480" style="width:160px;height:120px"></canvas>'+
      '<div id="joy" style="position:absolute;left:200px;top:0;width:120px;height:120px"><div id="joyk"></div></div>'+
      '<button id="sR" data-dx="1" data-dy="0" style="position:absolute;left:0;top:150px;width:60px;height:60px">R</button>'+
      '<button id="sD" data-dx="0" data-dy="1" style="position:absolute;left:80px;top:150px;width:60px;height:60px">D</button>'+
      '<button id="sC" data-bit="1" style="position:absolute;left:160px;top:150px;width:60px;height:60px">C</button>';
    document.body.append(box);
    let pos=[100,100];
    window.moves=[];window.masks=[];
    window.setPos=function (p) {pos=p;moves=[];};
    TouchControls(box,{position:()=>pos,move(x,y) {pos=[x,y];moves.push(pos);},buttons(m) {masks.push(m);}});
  });
  const at=async (id)=>{const r=await Box(page,id);return [r.left+r.width/2,r.top+r.height/2];};
  const tap=async (id)=>{const [x,y]=await at(id);await Touch(cdp,"touchStart",x,y);await Touch(cdp,"touchEnd");};
  await tap("#sR");await tap("#sR");await tap("#sD");
  assert.deepEqual(await page.evaluate(()=>moves),[[101,100],[102,100],[102,101]],"each tap steps one guest pixel");
  await page.evaluate(()=>setPos([100,100]));
  let [x,y]=await at("#sR");
  await Touch(cdp,"touchStart",x,y);
  await page.waitForTimeout(1600);
  await Touch(cdp,"touchEnd");
  const held=await page.evaluate(()=>moves.map(m=>m[0]));
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(()=>moves.length),held.length,"letting go stops the steps");
  const steps=held.map((m,i)=>m-(i?held[i-1]:100));
  assert.deepEqual(steps.slice(0,9),[1,1,1,1,1,1,1,1,2],"a hold starts with eight single pixels");
  assert(steps.includes(2) && steps.includes(4) && steps.at(-1)==8,"then speeds up: "+steps);
  assert(steps.every((s,i)=>!i || s>=steps[i-1]),"and never slows down");
  await page.evaluate(()=>setPos([639,479]));
  await tap("#sR");await tap("#sD");
  assert.deepEqual(await page.evaluate(()=>moves),[[639,479],[639,479]],"the edge stops the pointer");
  await tap("#sC");
  await page.waitForTimeout(150);
  assert.deepEqual(await page.evaluate(()=>masks.filter((m,i,a)=>!i || m!=a[i-1])),[1,0],"the centre clicks");
  //The joystick is slow near its centre: 12 px of a 120 px pad crawls.
  await page.evaluate(()=>setPos([100,100]));
  [x,y]=await at("#stepcheck #joy");
  await Touch(cdp,"touchStart",x+12,y);
  await page.waitForTimeout(1000);
  await Touch(cdp,"touchEnd");
  const crawl=await page.evaluate(()=>moves.at(-1)?.[0] ?? 100);
  assert(crawl<=102,"a small push moves under 3 pixels a second, not "+(crawl-100));

  //The phone keys type scan codes, Shift and Fn included.
  await page.evaluate(async function () {
    const {TouchKeys}=await import("/Adam/TouchKeys.js"),{KeyBar,KeyInput}=await import("/Adam/Keyboard.js"),
      el=document.createElement("div");
    el.id="kcheck";
    el.style.cssText="position:fixed;left:0;bottom:0;right:0;z-index:2147483647;background:#fff";
    document.body.append(el);
    window.typed=[];
    KeyBar(el,KeyInput(part=>typed.push(...part)),TouchKeys(el,()=>{}));
    for (const row of el.children)
      row.style.cssText="display:flex;flex-wrap:wrap";
    for (const key of el.querySelectorAll("button"))
      key.style.cssText="width:28px;height:20px;min-height:0;padding:0;overflow:hidden";
  });
  for (const code of ["KeyQ","ShiftLeft","Digit1","F1"])
    await page.locator('#kcheck [data-key="'+code+'"]').tap();
  const typed=await page.evaluate(()=>typed);
  assert.deepEqual(typed,[0x10,0x90,0x2A,0x02,0x82,0xAA,0x3B,0xBB]);
  assert.deepEqual(errors,[]);
  console.log("Phone layout: screen-first in portrait and landscape, still page, no selection, every key at once, stepped pointer and gentle joystick.");
} finally {
  await browser.close();
  server.kill();
}
