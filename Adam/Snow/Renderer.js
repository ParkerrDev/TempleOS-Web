// The Omarchy Christmas Mode desktop effect. Loaded December 22 through 28.
import {animate} from "../Holiday.js";
import {SnowField,cap,noise,pitch} from "./Physics.js";
import {createFrost} from "./Frost.js";

function windows(left,top) {
  const visible=[];
  for (const id of document.querySelectorAll("#frame,.win,.win-pass")) {
    if (id.closest(".win-pass-owned")) continue;
    const {x,y,width,height}=id.getBoundingClientRect();
    if (!width || !height || getComputedStyle(id).visibility==="hidden") continue;
    const z=parseInt(getComputedStyle(id.closest(".overlay") || id).zIndex) || 0;
    visible.push({id,x:x-left,y:y-top,width,height,z});
  }
  return visible.reverse().sort((a,b)=>b.z-a.z);
}

function bank(ctx,field,s,index) {
  // Stationary tufts and a small overhang in local window coordinates.
  const floor=s===field.ground;
  if (s.y<0 || s.y>field.ground.y+cap) return;
  ctx.save();
  ctx.translate(s.x,s.y);
  ctx.beginPath();
  for (let i=0;i<s.mass.length;i++) {
    if (s.mass[i]<.1) continue;
    const x=i*pitch,width=Math.min(pitch,s.width-x),mid=x+width*.5;
    let d=s.mass[i]/pitch;
    if (!floor) {
      if (field.covered(s.x+mid,s.y-d*.5,index)) continue;
      for (const other of field.ledges) {
        const bottom=other.y+other.height;
        if (s.x+mid>=other.x && s.x+mid<other.x+other.width && bottom<=s.y) d=Math.min(d,s.y-bottom);
      }
    }
    const a=noise(mid*.13,s.seed+71),b=noise(mid*.43,s.seed+183),
      tuft=(a-.43)*1.45+(b-.45)*.94,lip=floor ? 0 : Math.min(d*.34,2.4)*a*a*(.65+b),
      height=Math.max(0,d+tuft*Math.min(1,d*.94));
    ctx.rect(x,-height,width,height+lip);
  }
  const shade=ctx.createLinearGradient(0,-5,0,2);
  shade.addColorStop(0,"#fbfeff");
  shade.addColorStop(.6,"#edf6ff");
  shade.addColorStop(1,"#aec8ed");
  ctx.fillStyle=shade;
  ctx.fill();
  ctx.restore();
}

function sprite(ctx,img,field,g) {
  const {tile,r,x,y,angle,area}=g;
  if (y< -r || (tile<8 && field.covered(x,y))) return;
  const c=tile<8 ? 1 : Math.cos(angle),s=tile<8 ? 0 : Math.sin(angle);
  ctx.setTransform(c,s,-s*area,c*area,x,y);
  if (img) {
    ctx.drawImage(img,tile%8*64,(tile>>3)*64,64,64,-r,-r,2*r,2*r);
    return;
  }
  // Keep the same trajectories while the sprite sheet loads or if it fails.
  ctx.fillStyle=tile<8 ? "#edf6ff99" : "#fbfeffdb";
  ctx.beginPath();
  ctx.arc(0,0,Math.min(r*.55,3),0,2*Math.PI);
  ctx.fill();
}

export function start(signal) {
  if (signal.aborted) return;
  const sheet=new Image();
  let img;
  sheet.addEventListener("load",()=>{img=sheet;},{once:true,signal});
  sheet.src=new URL("./Flakes.png",import.meta.url);

  const field=new SnowField();
  let pointer,top=0,left=0,active=performance.now(),frost,amount=0,painted=0;
  const listen={passive:true,capture:true,signal};
  function activity() { active=performance.now(); }
  function leave() { pointer=null; }
  function move(e) {
    activity();
    const dt=pointer ? Math.max(.016,(active-pointer.at)/1000) : 0,
      velocity=(d,v)=>.5*v+.5*Math.max(-2000,Math.min(2000,d/dt)),
      x=e.clientX-left,y=e.clientY-top;
    pointer={x,y,at:active,vx:dt ? velocity(x-pointer.x,pointer.vx) : 0,
      vy:dt ? velocity(y-pointer.y,pointer.vy) : 0};
  }
  for (const type of ["keydown","pointerdown","wheel","scroll","playing"]) addEventListener(type,activity,listen);
  addEventListener("pointermove",move,listen);
  addEventListener("pointerup",e=>{if (e.pointerType!=="mouse") leave();},listen);
  document.addEventListener("pointerleave",leave,{signal});
  addEventListener("blur",leave,{signal});

  function frostStep(canvas,idle,dt,w,h) {
    if (!idle && !amount) return;
    const target=idle ? .6 : 0;
    amount+=(target-amount)*(1-Math.exp(-dt/(idle ? 28 : 1.6)));
    if (amount<.004 && !idle) amount=0;
    if (amount>.004 && frost===undefined) frost=createFrost(canvas,signal);
    if (!frost) return;
    frost.canvas.hidden=amount<=.004;
    if (amount>.004 && field.time-painted>=(idle ? .5 : .1)) {
      frost.paint(w,h,amount,field.time);
      painted=field.time;
    }
  }
  function draw(ctx,view) {
    const {now,dt,w,h}=view;
    top=view.top;
    left=view.left;
    if (now-active>180000 && [...document.querySelectorAll("video")].some(v=>!v.paused)) activity();
    const idle=now-active>180000,steps=Math.min(3,Math.ceil(dt*30-.05));
    const rects=windows(left,top);
    for (let i=0;i<steps;i++) field.step(dt/steps,w,h,rects,pointer);
    if (pointer) {
      pointer.vx*=Math.exp(-3*dt);
      pointer.vy*=Math.exp(-3*dt);
    }
    bank(ctx,field,field.ground,0);
    for (let i=field.ledges.length-1;i>=0;i--) bank(ctx,field,field.ledges[i],i);
    for (const g of field.flakes) sprite(ctx,img,field,g);
    for (const g of field.debris) sprite(ctx,img,field,g);
    frostStep(ctx.canvas,idle,dt,w,h);
    return idle ? 20 : 30;
  }
  animate("christmasSnow",signal,draw,{onResume:activity,onPause(){
    if (frost) frost.canvas.hidden=true;
    leave();
  }});
}
