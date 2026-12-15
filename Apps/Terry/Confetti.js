import {animate} from "../../Adam/Holiday.js";

// Bright faces and darker folds from Terry's hat and balloons.
const colors=[["#ff55ff","#aa00aa"],["#55ffff","#00aaaa"],["#ffff55","#aa5500"],
  ["#55ff55","#00aa00"],["#ff5555","#aa0000"]];
const rand=Math.random,turn=2*Math.PI;

// Rasterize the four balloons in the SVG once at their original pixel size.
function balloonStrip() {
  const strip=document.createElement("canvas"),image=new Image();
  strip.width=0;
  image.onload=()=>{
    strip.width=64;
    strip.height=22;
    strip.getContext("2d").drawImage(image,0,0,64,22);
  };
  // A separate cache key keeps Chromium from applying the strip's aspect
  // ratio to the background in Terry's window when the page resizes.
  image.src=new URL("./Balloons.svg?strip#floating",import.meta.url);
  return strip;
}

// Horizontal position, initial progress, color, scale. The outside pair
// float up the margins beside the windows and the phone's greeting.
const balloons=[
  [0,.20,0,2],[1,.65,1,2],[.15,.44,3,2],[.31,.13,2,3],
  [.47,.78,1,2],[.62,.52,0,3],[.76,.32,2,2],[.88,.09,3,2]
];

function floatBalloons(ctx,state,time,view,guest) {
  const {dt,w,h,phone,top}=view,{strip,progress}=state,
    space=phone ? h+top-guest.getBoundingClientRect().bottom : h;
  if (!strip.width || space<60) return;
  ctx.imageSmoothingEnabled=false;
  for (let i=0;i<(phone ? 2 : balloons.length);i++) {
    const [lane,offset,color,size]=balloons[i],s=w<370 ? 1 : size,span=space+48*s;
    progress[i]+=dt*(i<2 ? 34 : 24+i*3)/span;
    const y=Math.round(h-(progress[i]%1)*span),phase=time*1.4+offset*turn,
      swing=Math.sin(phase)*.7+Math.sin(phase*.52)*.3,
      x=Math.round(26+(w-52)*lane+swing*(i<2 ? 7 : 22)),
      tile=(color+Math.floor(progress[i]))%4;
    // Each point on the trailing string follows the knot with a small delay.
    ctx.fillStyle="#aaa";
    for (let j=0;j<26*s;j++) {
      const lag=j/(26*s),wave=Math.sin(phase-j*.16/s)-Math.sin(phase);
      ctx.fillRect(x+Math.round(s*(2*wave-3*lag*Math.cos(phase))),y+21*s+j,1,1);
    }
    ctx.drawImage(strip,tile*16,0,16,22,x-8*s,y,16*s,22*s);
  }
}

function paper(w,h,side=0,rise=0) {
  return {
    x:side ? (side>0 ? .025 : .975)*w : rand()*w,
    y:side ? h-rise*rand()*.16 : rand()*h,
    vx:side*w*(.15+.95*rand()),vy:side ? -rise*(.9+rand()*2.7)-90 : 0,
    speed:55+rand()*62,phase:rand()*turn,angle:rand()*turn,spin:(rand()-.5)*5,
    flip:rand()*turn,rate:3+rand()*5,size:rand()<.7 ? 2 : 1,
    color:colors[Math.floor(rand()*colors.length)],shape:rand()
  };
}

function flutter(p,t,dt) {
  // A quick launch loses speed to air resistance. The paper then rocks
  // from edge to edge, falling faster when it turns edge-on.
  p.flip+=p.rate*dt;
  p.angle+=p.spin*dt;
  const sway=Math.sin(t*2.6+p.phase),wind=18*Math.sin(t*.8+p.y*.006),
    fall=p.speed*(1.3-.5*Math.abs(Math.cos(p.flip)));
  p.vx+=(wind+36*sway-p.vx)*(1-Math.exp(-2*dt));
  p.vy+=(fall-p.vy)*(1-Math.exp(-2.4*dt));
  p.x+=p.vx*dt;
  p.y+=p.vy*dt;
}

function draw(ctx,p) {
  const x=Math.round(p.x),y=Math.round(p.y),s=p.size,[face,fold]=p.color;
  if (p.shape<.1) {
    // The four-point spark from the party hat.
    const r=Math.abs(Math.sin(p.flip))>.5 ? 2*s : s;
    ctx.fillStyle=face;
    ctx.fillRect(x-r,y,2*r+s,s);
    ctx.fillRect(x,y-r,s,2*r+s);
  } else if (p.shape<.21) {
    for (let i=0;i<12;i++) {
      const a=p.flip+i*.62;
      ctx.fillStyle=Math.cos(a)>0 ? face : fold;
      ctx.fillRect(x+Math.round(2*s*Math.sin(a)),y+i*s,2*s,s);
    }
  } else {
    // Step along the strip in whole pixels to keep the edges crisp as it turns.
    const c=Math.cos(p.angle),d=Math.sin(p.angle),f=Math.cos(p.flip),
      width=1+Math.round(1.5*s*Math.abs(f));
    ctx.fillStyle=f>-.6 ? face : fold;
    for (let i=-2*s;i<=2*s;i++)
      ctx.fillRect(x+Math.round(i*c),y+Math.round(i*d),width,width);
  }
}

export function start(signal) {
  if (signal.aborted) return;
  const pieces=[],burst=[],floating={strip:balloonStrip(),progress:balloons.map(b=>b[1])},
    header=document.querySelector("header"),
    guest=document.getElementById("canvas"),message=document.querySelector("#birthday > div");
  let time=0,width,height;
  animate("birthdayConfetti",signal,(ctx,view)=>{
    const {dt,w,h,phone,left,top}=view;
    if (width!==w || height!==h) {
      if (!width) {
        // Fan out into the open space below the guest, even on short screens.
        const rise=Math.max(120,Math.min(h,h+top-guest.getBoundingClientRect().bottom));
        for (let i=0;i<Math.min(80,w/20);i++) burst.push(paper(w,h,1,rise),paper(w,h,-1,rise));
      } else {
        for (const p of [...pieces,...burst]) {
          p.x*=w/width;
          p.y*=h/height;
        }
      }
      width=w;
      height=h;
      const count=Math.min(420,Math.ceil(w*h/5100));
      pieces.length=Math.min(pieces.length,count);
      while (pieces.length<count) pieces.push(paper(w,h));
    }
    time+=dt;
    floatBalloons(ctx,floating,time,view,guest);
    for (const p of pieces) {
      flutter(p,time,dt);
      if (p.y>h+8) {p.x=rand()*w;p.y=-24;}
      if (p.x< -8) p.x+=w+16;
      if (p.x>w+8) p.x-=w+16;
      draw(ctx,p);
    }
    for (let i=burst.length-1;i>=0;i--) {
      const p=burst[i];
      flutter(p,time,dt);
      if (p.y>h+8 || p.x< -8 || p.x>w+8) burst.splice(i,1);
      else draw(ctx,p);
    }

    // Behind the windows on the desktop. On a phone the black space
    // around the greeting is inside the fullscreen-sized frame.
    const layer=phone ? "0" : "-1";
    if (ctx.canvas.style.zIndex!==layer) ctx.canvas.style.zIndex=layer;
    function clear(el,pad,before=0) {
      const r=el.getBoundingClientRect();
      if (r.width) ctx.clearRect(r.x-left-pad-before,r.y-top-pad,r.width+2*pad+before,r.height+2*pad);
    }
    if (phone) {
      clear(guest,1);
      clear(message,10,48); // The 40px party hat and its 8px gap precede the text.
    } else clear(header,0);
  });
}
