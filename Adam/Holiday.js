// One decorative canvas between the status bar and footer. Phone controls
// sit below it in portrait and on either side in landscape.
export function animate(id,signal,paint,{onPause,onResume}={}) {
  if (signal.aborted) return;
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d"),
    bar=document.getElementById("topbar"),footer=document.querySelector("footer"),
    frame=document.getElementById("frame"),pad=document.getElementById("tpad"),
    buttons=document.querySelector("#touchui .tlr"),keys=document.getElementById("tkeys");
  if (!ctx) return;
  canvas.id=id;
  canvas.setAttribute("aria-hidden","true");
  canvas.style.cssText="position:fixed;pointer-events:none;z-index:2147483000";
  document.body.append(canvas);

  let tick,last,next;
  function draw(now) {
    tick=requestAnimationFrame(draw);
    if (now<next-1) return;
    const dt=Math.min(.1,Math.max(.001,(now-last)/1000)),foot=footer.getBoundingClientRect(),
      top=Math.max(0,Math.round(bar.getBoundingClientRect().bottom)),
      phone=document.documentElement.classList.contains("phone");
    last=now;
    let left=0,right=innerWidth,bottom=foot.height ? foot.top : innerHeight;
    if (phone) {
      const deck=pad.getBoundingClientRect();
      if (innerWidth>innerHeight) {
        left=Math.ceil(deck.right);
        right=Math.floor(buttons.getBoundingClientRect().left);
        if (!keys.hidden) bottom=keys.getBoundingClientRect().top;
      } else bottom=deck.top;
    }
    const w=right-left,h=Math.floor(Math.min(innerHeight,bottom)-top);
    if (w<2 || h<2) {
      canvas.hidden=true;
      onPause?.();
      next=now+100;
      return;
    }
    canvas.hidden=false;
    if (canvas.width!==w) canvas.width=w;
    if (canvas.height!==h) canvas.height=h;
    if (canvas.style.left!==left+"px") canvas.style.left=left+"px";
    if (canvas.style.top!==top+"px") canvas.style.top=top+"px";
    ctx.resetTransform();
    ctx.clearRect(0,0,w,h);
    const fps=paint(ctx,{now,dt,w,h,left,top,phone}) ?? 30,interval=1000/fps;
    next=now-next>=interval ? now+interval : next+interval;
  }

  function pause() {
    cancelAnimationFrame(tick);
    tick=null;
    canvas.hidden=true;
    onPause?.();
  }
  function resume() {
    if (document.hidden || document.fullscreenElement || frame.classList.contains("fsmode") ||
        document.body.matches(".fakefs,.os-only")) return pause();
    if (tick!=null) return;
    next=performance.now();
    last=next-1000/30;
    onResume?.();
    tick=requestAnimationFrame(draw);
  }
  const observer=new MutationObserver(resume);
  for (const el of [frame,document.body]) observer.observe(el,{attributeFilter:["class"]});
  document.addEventListener("visibilitychange",resume,{signal});
  document.addEventListener("fullscreenchange",resume,{signal});
  addEventListener("pagehide",pause,{signal});
  addEventListener("pageshow",resume,{signal});
  signal.addEventListener("abort",()=>{
    pause();
    observer.disconnect();
    canvas.remove();
  },{once:true});
  resume();
}
