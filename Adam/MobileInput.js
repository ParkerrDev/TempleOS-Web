import {KEY} from './Keyboard.js';
import {TouchControls} from './TouchCtrls.js';
import {TouchKeys,TouchPress} from './TouchKeys.js';

const phone=()=>document.documentElement.classList.contains('phone'),
  coarse=matchMedia('(pointer:coarse)');

export function MobileInput({frame,target})
{
  const controls=document.getElementById('touchui'),
    input=document.getElementById('mobInput'),
    keys=document.getElementById('keysbar').closest('.keyswin'),
    home=document.createComment('Keys window'),
    canvas=frame.querySelector('#canvas');
  keys.before(home);
  controls.append(input);
  let current=target(),host=frame,textTarget=null;
  const reset=TouchControls(frame,{
    position:()=>current.mouse.position(),
    move:(x,y)=>current.mouse.move(x,y),
    buttons:mask=>current.mouse.buttons(mask),
  });
  function layout()
  {
    const viewport=window.visualViewport;
    const bottom=viewport?viewport.offsetTop+viewport.height:innerHeight;
    const inset=element=>Math.min(Math.max(0,element.clientHeight-140),
      Math.max(0,element.getBoundingClientRect().bottom-bottom));
    controls.style.setProperty('--kbinset',inset(host)+'px');
    keys.style.setProperty('--keyboard-inset',keys.classList.contains('input-docked')?
      inset(keys.parentElement)+'px':'0px');
  }
  function sync()
  {
    const next=target();
    if(next.canvas!==current.canvas) {
      reset();current=next;textTarget=null;
    }
    const fullscreen=document.fullscreenElement||document.webkitFullscreenElement||
      current.canvas.closest('.fsmode,.view-fullscreen');
    const dock=document.body.classList.contains('touch')&&fullscreen?.contains(current.canvas)?fullscreen:null;
    const parent=current.canvas.parentElement;
    if(host!==parent) {
      reset();host.classList.remove('touch-host');host=parent;
      host.classList.add('touch-host');host.append(controls);
    }
    const dest=dock||home.parentElement;
    if(keys.parentElement!==dest) {
      if(dock)dest.append(keys);
      else home.after(keys);
    }
    keys.classList.toggle('input-docked',!!dock);
    controls.classList.toggle('input-docked',!!dock);
    layout();
  }
  function deviceKeys()
  {
    sync();textTarget=current.keys();input.focus({preventScroll:true});
  }
  //A phone types on its own screen keyboard, every key at once under the
  //screen; elsewhere the button opens the device's keyboard.
  const tkeys=document.getElementById('tkeys'),kb=document.getElementById('tKb'),
    keyButtons=TouchKeys(tkeys,deviceKeys);
  function showKeys(on)
  {
    tkeys.hidden=!on;
    frame.classList.toggle('keys-open',on);
    kb.setAttribute('aria-expanded',String(on));
    kb.title=on?'Close keyboard':'Open keyboard';
    kb.setAttribute('aria-label',kb.title);
    if(!on)dispatchEvent(new Event('touchkeys-hide'));
    canvas.parentElement.dispatchEvent(new Event('winsize'));
  }
  TouchPress(kb,()=>showKeys(tkeys.hidden),phone);
  kb.addEventListener('click',()=>{if(!phone())deviceKeys();});
  TouchPress(document.getElementById('tMenu'),()=>document.getElementById('mobileMenu').click());
  //The page never moves on a phone: it is as tall as what the phone shows, and
  //a keyboard that scrolls it to an input is scrolled back.
  function viewport()
  {
    const vv=window.visualViewport,root=document.documentElement;
    if(!phone()||!vv){root.style.removeProperty('--app-h');return;}
    root.style.setProperty('--app-h',Math.round(vv.height*vv.scale)+'px');
    if(scrollX||scrollY)scrollTo(0,0);
  }
  //A touch selects and calls out nothing but text in an input.
  const editable=t=>(t?.nodeType===3?t.parentElement:t)?.closest?.(
    'input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  for(const name of ['selectstart','contextmenu'])
    document.addEventListener(name,e=>{if(coarse.matches&&!editable(e.target))e.preventDefault();});
  input.addEventListener('beforeinput',event=>{
    if(event.isComposing)return;
    if(event.inputType==='insertText'&&event.data)
      for(const ch of event.data)textTarget?.text(ch);
    else if(event.inputType==='deleteContentBackward')textTarget?.tap(KEY.Backspace);
    else if(event.inputType==='insertLineBreak')textTarget?.tap(KEY.Enter);
    event.preventDefault();
  });
  input.addEventListener('compositionend',event=>{
    for(const ch of event.data)textTarget?.text(ch);
    input.value='';
  });
  input.addEventListener('keydown',event=>{
    if(!event.isComposing&&['Enter','Backspace'].includes(event.key)) {
      textTarget?.tap(KEY[event.key]);event.preventDefault();
    }
  });
  for(const name of ['game-mouse-change','input-view-change'])addEventListener(name,sync);
  for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,sync);
  addEventListener('preview-input-reset',()=>{reset();textTarget=null;});
  document.addEventListener('pointerdown',event=>{
    if(event.target===canvas||event.target===target().canvas)sync();
  },true);
  for(const name of ['resize','scroll'])
    window.visualViewport?.addEventListener(name,()=>{viewport();layout();});
  addEventListener('resize',()=>{viewport();layout();});
  new ResizeObserver(layout).observe(controls);
  viewport();
  sync();
  return keyButtons;
}
