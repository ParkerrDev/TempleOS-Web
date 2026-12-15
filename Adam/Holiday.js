// Background effects stay inside the desktop. A foreground effect spans
// the viewport, including the phone controls and the fullscreen guest.
export function animate(id,signal,paint,{onPause,onResume,foreground=false}={}) {
  if (signal.aborted) return;
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d"),
    bar=document.getElementById("topbar"),footer=document.querySelector("footer"),
    frame=document.getElementById("frame"),pad=document.getElementById("tpad"),
    buttons=document.querySelector("#touchui .tlr"),keys=document.getElementById("tkeys");
  if (!ctx) return;
  canvas.id=id;
  canvas.setAttribute("aria-hidden","true");
  canvas.style.cssText="position:fixed;pointer-events:none;z-index:2147483000";
  if (foreground) {
    canvas.style.zIndex="2147483646"; // Keep the custom cursor visible.
    canvas.style.background="transparent";
    canvas.style.border="0";
  }
  document.body.append(canvas);

  let tick,last,next;
  function draw(now) {
    tick=requestAnimationFrame(draw);
    if (now<next-1) return;
    const dt=Math.min(.1,Math.max(.001,(now-last)/1000)),foot=foreground ? null : footer.getBoundingClientRect(),
      top=foreground ? 0 : Math.max(0,Math.round(bar.getBoundingClientRect().bottom)),
      phone=document.documentElement.classList.contains("phone");
    last=now;
    let left=0,right=innerWidth,bottom=foot?.height ? foot.top : innerHeight;
    if (phone && !foreground) {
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
    const fullscreen=document.fullscreenElement || document.webkitFullscreenElement,
      expanded=frame.classList.contains("fsmode") || document.body.matches(".fakefs,.os-only");
    if (document.hidden || (!foreground && (fullscreen || expanded))) return pause();
    if (foreground) {
      // Fullscreen video and canvas elements cannot display child elements.
      // Put the effect above them in the browser's top layer.
      const popover=fullscreen?.matches("video,canvas,iframe") && canvas.showPopover,
        host=popover ? document.body : fullscreen || (expanded ? frame : document.body);
      if (canvas.parentElement!==host) host.append(canvas);
      if (popover) {
        canvas.popover="manual";
        if (!canvas.matches(":popover-open")) canvas.showPopover();
      } else canvas.removeAttribute("popover");
    }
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
  document.addEventListener("webkitfullscreenchange",resume,{signal});
  addEventListener("pagehide",pause,{signal});
  addEventListener("pageshow",resume,{signal});
  signal.addEventListener("abort",()=>{
    pause();
    observer.disconnect();
    canvas.remove();
  },{once:true});
  resume();
}
