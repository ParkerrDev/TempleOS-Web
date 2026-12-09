//The phone keyboard: every key of a PC keyboard in five rows of 13, so nothing
//scrolls sideways. Fn swaps the number row for F1 to F12 and the keys by
//Space for Ins, Del, the phone's own keyboard, Home, PgUp, PgDn and End.
//Each row is 26 half-key columns wide. A key is [code,label,shifted label,
//width,layer]: the width in half keys (2 when left out), the layer "base" or
//"fn" when it shows on one only.
export const KEYS=[
  [["Escape","Esc"],
    ...[..."1234567890"].map((d,i)=>["Digit"+d,d,"!@#$%^&*()"[i],2,"base"]),
    ["Minus","-","_",2,"base"],["Equal","=","+",2,"base"],
    ...Array.from({length:12},(_,i)=>["F"+(i+1),"F"+(i+1),"",2,"fn"])],
  [["Tab","Tab"],...[..."qwertyuiop"].map(Letter),
    ["BracketLeft","[","{"],["BracketRight","]","}"]],
  [...[..."asdfghjkl"].map(Letter),["Semicolon",";",":"],["Quote","'","\""],
    ["Enter","Enter","",4]],
  [["ShiftLeft","Shift","",3],...[..."zxcvbnm"].map(Letter),
    ["Comma",",","<"],["Period",".",">"],["Slash","/","?"],
    ["Backspace","Bksp","",3]],
  [["ControlLeft","Ctrl","",3],["AltLeft","Alt","",3],["Fn","Fn"],
    ["Backquote","`","~",2,"base"],["Insert","Ins","",2,"fn"],
    ["Backslash","\\","|",2,"base"],["Delete","Del","",2,"fn"],
    ["Space","Space","",6,"base"],["Phone","⌨\uFE0E","",2,"fn"],
    ["ArrowLeft","←","",2,"base"],["Home","Home","",3,"fn"],
    ["ArrowUp","↑","",2,"base"],["PageUp","PgUp","",3,"fn"],
    ["ArrowDown","↓","",2,"base"],["PageDown","PgDn","",3,"fn"],
    ["ArrowRight","→","",2,"base"],["End","End","",3,"fn"]],
];
const NAMES={ArrowLeft:"Left arrow",ArrowUp:"Up arrow",ArrowDown:"Down arrow",
  ArrowRight:"Right arrow",Backspace:"Backspace",Phone:"Phone keyboard"};

export function TouchPress(button,fn,when=()=>true)
{//Runs fn, while when() holds, when a touch lifts on button or on a click
//from a mouse or the keyboard. A tap that stops a fling never becomes a
//click, so the deck's buttons cannot wait for one; and the touch's own click
//is cancelled, or it would land on whatever fn just opened under the finger.
  let lifted=-1e9;
  button.addEventListener("touchend",function (e) {
    if (when() && e.cancelable)
      e.preventDefault();
  });
  button.addEventListener("pointerup",function (e) {
    if (!when() || e.pointerType=="mouse" ||
        document.elementFromPoint(e.clientX,e.clientY)?.closest("button")!=button)
      return;
    lifted=e.timeStamp;
    fn(e);
  });
  button.addEventListener("click",function (e) {
    if (when() && e.timeStamp-lifted>800)
      fn(e);
  });
}

function Letter(ch)
{
  return ["Key"+ch.toUpperCase(),ch];
}

export function TouchKeys(el,phone)
{//Builds the keys in el and returns the ones KeyBar drives. phone() opens
//the phone's own keyboard.
  let keys=[],fn=null;
  for (let row of KEYS) {
    let line=document.createElement("div");
    line.className="krow";
    for (let [code,label,shift="",width=2,layer] of row) {
      let b=document.createElement("button"),
        main=document.createElement("span");
      b.type="button";
      main.textContent=label;
      main.className=code.startsWith("Key")?"kl":label.length>1 && code!="Phone"?"kn":"";
      if (shift) {
        let s=document.createElement("span");
        s.className="ks";
        s.textContent=shift;
        b.append(s);
      }
      b.append(main);
      if (width!=2)
        b.style.setProperty("--w",width);
      if (layer)
        b.dataset.layer=layer;
      if (NAMES[code])
        b.setAttribute("aria-label",NAMES[code]);
      if (code=="Fn") {
        fn=b;
        b.setAttribute("aria-pressed","false");
      } else if (code=="Phone")
        b.addEventListener("click",phone);
      else {
        b.dataset.key=code;
        if (shift)
          b.setAttribute("aria-label",label);
        keys.push(b);
      }
      line.append(b);
    }
    el.append(line);
  }
  fn.addEventListener("pointerdown",function (e) {e.preventDefault();});
  TouchPress(fn,function () {
    let on=el.classList.toggle("fn");
    fn.setAttribute("aria-pressed",String(on));
  });
  return keys;
}
