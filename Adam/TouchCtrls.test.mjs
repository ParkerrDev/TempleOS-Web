//The phone's pointer and keyboard numbers: the joystick's curve, the held
//arrow's steps and the keyboard's rows.
import assert from "node:assert/strict";
import {JoySpeed,StepSize,STEP} from "./TouchCtrls.js";
import {KEYS} from "./TouchKeys.js";
import {KEY} from "./Keyboard.js";

assert.equal(JoySpeed(0),0);
assert.equal(JoySpeed(0.12),0,"a dead zone round the centre");
assert.equal(JoySpeed(1),400);
assert(JoySpeed(0.3)<10,"slow enough near the centre to stop on a character");
assert(JoySpeed(0.5)<50,"the first half of the throw stays fine");
for (let r=0.13;r<=1;r+=0.01)
  assert(JoySpeed(r)>JoySpeed(r-0.01),"faster the further out");

assert.equal(StepSize(0),1);
assert.deepEqual([1,7,8,15,16,23,24,99].map(StepSize),[1,1,2,2,4,4,8,8],
  "a held arrow steps 1, then 2, 4 and 8 pixels");
assert(STEP.delay>STEP.every);

for (const layer of ["base","fn"]) {
  const rows=KEYS.map(row=>row.filter(k=>!k[4] || k[4]==layer));
  rows.forEach((row,i)=>assert.equal(row.reduce((n,k)=>n+(k[3] ?? 2),0),26,
    layer+" row "+(i+1)+" fills 13 keys"));
  for (const [code] of rows.flat())
    assert(code=="Fn" || code=="Phone" || KEY[code]!==undefined,code+" is a key");
}
const codes=KEYS.flat().map(k=>k[0]);
for (const code of ["Escape","Tab","ControlLeft","AltLeft","ShiftLeft","Enter","Backspace",
    "ArrowLeft","ArrowUp","ArrowDown","ArrowRight","F1","F12","Delete","Home","End"])
  assert(codes.includes(code),code+" is on the phone keyboard");
console.log("Joystick curve, held arrow steps and the phone keyboard's rows check.");
