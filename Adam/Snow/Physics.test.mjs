import assert from "node:assert/strict";
import {SnowField,cap,pitch} from "./Physics.js";

const snow=new SnowField(42),win={id:"Terry",x:200,y:120,width:500,height:260},
  step=(windows=[win])=>snow.step(1/30,1200,800,windows),
  mass=bank=>bank.mass.reduce((a,b)=>a+b,0),
  layers=()=>[0,1,2,3].map(l=>snow.flakes.filter(g=>(g.tile>>3)===l).length);
step();
const counts=layers();
assert(counts.every(n=>n>0));
assert.equal(snow.flakes.length,321);
for (let i=0;i<1200;i++) step();
assert.deepEqual(layers(),counts);
const bank=snow.ledges[0];
assert(mass(bank)>0 && mass(snow.ground)>0);
for (const b of [bank,snow.ground]) assert(b.mass.every(n=>n>=0 && n<=cap*pitch));

// Resizing from the left should preserve the same patch of snow on screen.
const before=bank.mass.slice();
step([{...win,x:win.x-30,width:win.width+30}]);
assert.equal(snow.ledges[0],bank);
assert(Math.abs(before[60]-bank.mass[70])<.01);
assert.equal(bank.mass[0],0);
step([{...win,y:win.y+40,width:win.width+30}]);
assert(snow.debris.length>0,"a falling window sheds snow");
snow.debris.length=0;
step([]);
assert(snow.debris.length>0 && snow.debris.length<=320,"closed windows release clumps");

// Only a top edge visible to the falling grain catches it.
const front={...win,id:"Menu",y:40};
step([front,win]);
const grain={x:300,y:122,r:2,mass:2,catches:true};
assert(!snow.hit(grain,300,110));
assert(snow.hit({...grain,y:42},300,34));
assert(mass(snow.ledges[0])>0);
assert.equal(mass(snow.ledges[1]),0);

// The pointer disturbs the foreground. Far flakes stay behind the windows.
const a=new SnowField(7),b=new SnowField(7);
for (const f of [a,b]) f.step(1/30,800,600,[]);
const near=a.flakes.findIndex(g=>g.tile>=8 && g.y>10 && g.y<500),g=a.flakes[near];
a.step(1/30,800,600,[],{x:g.x,y:g.y,vx:500,vy:0});
b.step(1/30,800,600,[]);
assert(a.flakes[near].vx>b.flakes[near].vx);
assert.deepEqual(a.flakes.filter(g=>g.tile<8),b.flakes.filter(g=>g.tile<8));
console.log("Christmas snow passes accumulation, drag, resize, coverage and pointer checks.");
