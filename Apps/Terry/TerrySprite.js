//The Terry window's sprite: TempleOS GR frames, gzipped, each decoded only
//when it is drawn (decoding all of them first held the page for a second).
import {GrLoad} from "../Sprites/Gr.js";
import {createSpritePlayer} from "../Sprites/SpritePlayer.js";

function PlaceHat(hat,image,dx,dy)
{//In both clips the first four rows of opaque pixels are the crown.
  const {width,data}=image;
  let first=3;
  while (first<data.length && !data[first]) first+=4;
  if (first>=data.length) return;
  const top=Math.floor(first/(4*width)),end=Math.min(data.length,(top+4)*width*4);
  let left=width,right=0;
  for (let i=first;i<end;i+=4) {
    if (!data[i]) continue;
    const x=(i-3)/4%width;
    left=Math.min(left,x);
    right=Math.max(right,x);
  }
  //The brim is centered at x=11, with 20 pixels of room above the canvas.
  hat.style.translate=(dx+Math.round((left+right)/2)-11)+"px "+(dy+top)+"px";
}

async function LoadFrames()
{//Let the browser prioritize the guest while streaming the independent sprite.
  const res=await fetch(new URL("./TerrySprites.gr.gz",import.meta.url),{priority:"low"});
  if (!res.ok) throw new Error("Cannot load Terry sprites.");
  return new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

export async function playTerrySprite(canvas)
{//Plays each clip forward, then back, then the next, in a canvas sized
//for the largest frame (as index.html sizes it), so nothing moves.
  const [buffer,{decodeGR,toRGBA}]=await Promise.all([LoadFrames(),GrLoad()]),
    bytes=new Uint8Array(buffer),seq=[],ctx=canvas.getContext("2d");
  let len,clips,clip,frames,i,offset,player,w=0,h=0,last_w=0,last_h=0;
  if (bytes.length<4) throw new Error("Truncated Terry animation.");
  len=new DataView(bytes.buffer).getUint32(0,true);
  if (len>bytes.length-4) throw new Error("Truncated Terry animation index.");
  clips=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+len)));
  offset=4+len;
  for (clip of clips) {
    if (!Number.isInteger(clip.count) || clip.count<1 || clip.count>600 ||
        !Number.isInteger(clip.frameSize) || clip.frameSize<32 ||
        clip.count*clip.frameSize>bytes.length-offset ||
        !Number.isInteger(clip.width) || clip.width<1 || clip.width>640 ||
        !Number.isInteger(clip.height) || clip.height<1 || clip.height>480 ||
        clip.delay!=clips[0].delay)
      throw new Error("Invalid Terry animation index.");
    frames=[];
    for (i=0;i<clip.count;i++) {
      frames.push(bytes.subarray(offset,offset+clip.frameSize));
      offset+=clip.frameSize;
    }
    seq.push(...frames,...frames.slice().reverse());
    w=Math.max(w,clip.width);
    h=Math.max(h,clip.height);
  }
  if (offset!=bytes.length || !seq.length) throw new Error("Invalid Terry animation length.");
  if (canvas.width!=w || canvas.height!=h) {
    canvas.width=w;
    canvas.height=h;
  }
  const win=canvas.closest("#terryWin"),hat=win?.querySelector("#terryHat");
  let image,dx,dy;
  function UpdateHat() {
    if (hat && image && win.dataset.hat) PlaceHat(hat,image,dx,dy);
  }
  //Midnight can come while reduced motion holds the current frame.
  if (hat) new ResizeObserver(UpdateHat).observe(canvas.parentElement,{box:"border-box"});
  player=createSpritePlayer({count:seq.length,delayMs:clips[0].delay,
    hidden:()=>document.hidden || !canvas.getBoundingClientRect().height,
    draw(index) {
      const gr=decodeGR(seq[index]);
      if (gr.width!=last_w || gr.height!=last_h) {
        ctx.clearRect(0,0,w,h);last_w=gr.width;last_h=gr.height;
      }
      image=new ImageData(toRGBA(gr.indices,gr.width,gr.height),gr.width,gr.height);
      dx=(w-gr.width)>>1;
      dy=h-gr.height;
      ctx.putImageData(image,dx,dy);
      UpdateHat();
    }});
  player.play();
  canvas.dataset.format="TempleOS GR";
  return player;
}
