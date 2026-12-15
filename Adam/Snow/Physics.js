// Christmas Mode's snow/native/physics.h and snowfall.cpp in CSS pixels.
// See LICENSE.txt. Mass is cross-sectional area, in square pixels.
export const pitch=3,cap=14;
const gravity=980,wind=.3,clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));

function hash(n) {
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>8)/16777216;
}

export function noise(x,seed) {
  const i=Math.floor(x),t=x-i,a=hash(i+seed);
  return a+(hash(i+seed+1)-a)*t*t*(3-2*t);
}

class Bank {
  vx=0; vy=0; speed=0; resting=true;
  constructor(rect,seed) {
    Object.assign(this,rect);
    this.prevX=this.x;
    this.prevY=this.y;
    this.seed=seed;
    this.mass=new Float32Array(Math.ceil(this.width/pitch));
  }
  depth(x) {
    const n=this.mass.length-1,p=clamp(x/pitch-.5,0,n),i=Math.floor(p);
    return (this.mass[i]*(1-p+i)+this.mass[Math.min(i+1,n)]*(p-i))/pitch;
  }
  deposit(x,amount) {
    const c=clamp(Math.floor(x/pitch),0,this.mass.length-1);
    let left=amount;
    for (let i=c-1;i<=c+1;i++) {
      const j=clamp(i,0,this.mass.length-1),shelter=noise(j*.031,this.seed),
        limit=cap*pitch*(.08+.61*shelter*shelter+.21*noise(j*.106,this.seed+3967)+.10*noise(j*.38,this.seed+2431)),
        accepted=Math.min(amount*(i===c ? .6 : .2),Math.max(0,limit-this.mass[j]));
      this.mass[j]+=accepted;
      left-=accepted;
    }
    if (left<amount) this.resting=false;
    return Math.max(0,left);
  }
  resize(width,dx,spill) {
    // Transfer by overlap so snow keeps its position as either edge moves.
    const shift=clamp(-dx,Math.min(0,width-this.width),Math.max(0,width-this.width)),
      next=new Float32Array(Math.ceil(width/pitch));
    this.mass.forEach((m,i)=>{
      if (!m) return;
      const start=i*pitch,end=Math.min(start+pitch,this.width),
        left=Math.max(0,start+shift),right=Math.min(width,end+shift);
      let rest=m;
      for (let j=Math.floor(left/pitch);j*pitch<right && left<right;j++) {
        const length=Math.min(right,(j+1)*pitch)-Math.max(left,j*pitch);
        next[j]+=m*length/(end-start);
        rest-=m*length/(end-start);
      }
      if (rest>.001) spill(this,i,rest);
    });
    this.mass=next;
    this.resting=false;
  }
  move(rect,dt,spill) {
    const resize=rect.width!==this.width;
    if (resize) this.resize(rect.width,rect.x-this.x,spill);
    const dx=resize ? 0 : rect.x-this.x,dy=rect.height!==this.height ? 0 : rect.y-this.y,
      reset=Math.abs(dx)+Math.abs(dy)>480;
    this.prevX=reset ? rect.x : this.x;
    this.prevY=reset ? rect.y : this.y;
    Object.assign(this,rect);
    if (reset) this.vx=this.vy=this.speed=0;
    const k=1-Math.exp(-dt*18),dvx=((reset ? 0 : dx/dt)-this.vx)*k,dvy=((reset ? 0 : dy/dt)-this.vy)*k;
    this.vx+=dvx;
    this.vy+=dvy;
    this.evolve(dt,clamp(dvx/dt,-5000,5000),clamp(dvy/dt,-5000,5000),spill);
  }
  evolve(dt,ax,ay,spill) {
    const normal=Math.max(0,gravity-ay),m=this.mass;
    if (!this.speed && Math.abs(ax)<.7*normal) ax=0;
    if (this.resting && !ax && ay<=gravity) return;
    const speed=clamp(this.speed-ax*dt,-420,420);
    this.speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-normal*dt*.42)*Math.exp(-dt*3);
    const distance=Math.abs(this.speed)*dt/pitch,whole=Math.floor(distance),frac=distance-whole,
      dir=this.speed>0 ? 1 : -1,shed=clamp((ay-gravity)*dt*.0012,0,.18);
    this.resting=!this.speed && !shed;
    // Traverse against the slide so a cell's contents move only once per step.
    if (!this.resting) for (let k=0;k<m.length;k++) {
      const i=dir>0 ? m.length-1-k : k,j=i+whole*dir;
      if (!m[i]) continue;
      const slide=m[i]*(1-shed);
      let loose=m[i]*shed;
      m[i]=0;
      if (j>=0 && j<m.length) m[j]+=slide*(1-frac);
      else loose+=slide*(1-frac);
      if (j+dir>=0 && j+dir<m.length) m[j+dir]+=slide*frac;
      else loose+=slide*frac;
      if (loose>.001) spill(this,i,loose);
    }
    for (let i=1;i<m.length;i++) {
      const d=m[i]-m[i-1],flow=Math.sign(d)*Math.max(0,Math.abs(d)-pitch*pitch*.54)*Math.min(.48,dt*9);
      if (Math.abs(flow)>.002) this.resting=false;
      m[i]-=flow;
      m[i-1]+=flow;
    }
    for (let i=0;i<m.length;i++) if (m[i]>cap*pitch) {
      spill(this,i,m[i]-cap*pitch);
      m[i]=cap*pitch;
    }
  }
}

function advance(g,dt,t,breeze,pointer) {
  const shear=Math.sin(g.y*.007+t*.74)+Math.sin(g.x*.005-t*.42);
  let air=(breeze+shear*(wind*38+7))*(g.tile<8 ? .45 : g.tile<24 ? 1 : 1.4),lift=shear*8;
  if (pointer && g.tile>=8) {
    const dx=g.x-pointer.x,dy=g.y-pointer.y,d2=dx*dx+dy*dy;
    if (d2<14400) {
      const impulse=.6*(1-d2/14400)**2,radial=100/Math.sqrt(d2+36);
      air+=impulse*(dx*radial+.22*pointer.vx);
      lift+=impulse*(dy*radial+.22*pointer.vy);
    }
  }
  let u=g.vx-air,v=g.vy-lift;
  if (g.tile>=8 && g.tile<28) {
    const tilt=Math.sin(g.phase),flow=clamp(u/g.terminal,-1.5,1.5);
    g.torque=(g.torque+dt*(g.spin*3.2-4*flow-3*tilt))/(1+dt*2.1);
    g.phase+=dt*g.torque;
    g.angle+=dt*(g.spin*.58+g.torque*.43);
    g.area=1-(g.tile>=16 ? .67 : .42)*tilt*tilt;
    u+=dt*gravity*.24*tilt*g.area;
  }
  // Solve quadratic drag relative to the air, even during a fast pointer flick.
  v+=gravity*dt;
  const drag=dt*gravity*g.area*Math.sqrt(u*u+v*v)/(g.terminal*g.terminal),
    k=2/(1+Math.sqrt(1+4*drag)),vx=air+u*k,vy=lift+v*k;
  g.x+=(g.vx+vx)*dt*.5;
  g.y+=(g.vy+vy)*dt*.5;
  g.vx=vx;
  g.vy=vy;
}

export class SnowField {
  flakes=[]; debris=[]; ledges=[]; time=0;
  constructor(seed=Math.random()*2**32) {
    this.seed=(seed>>>0) || 1;
    this.ground=new Bank({x:0,y:0,width:1,height:0},this.seed);
  }
  random() {
    this.seed^=this.seed<<13;
    this.seed^=this.seed>>>17;
    this.seed^=this.seed<<5;
    return (this.seed>>>8)/16777216;
  }
  spawn(layer) {
    const fill=layer===undefined;
    if (fill) {
      const choice=this.random()*2.37;
      layer=choice<1 ? 1 : choice<2.24 ? 0 : choice<2.306 ? 2 : 3;
    }
    const u=this.random(),r=[1.55,2.2,7,9][layer]+u*u*[1.6,4.6,8.8,14][layer],
      terminal=[33,57,49,103][layer]*(.84+.57*u+.27*this.random()),
      tile=layer*8+Math.floor(this.random()*(layer===3 ? 4 : 8)),mass=layer===0 || layer===3 ? 0 : 4+u*u*16;
    return {tile,r,mass,terminal,x:this.random()*this.ground.width,y:fill ? this.random()*(this.ground.y+20)-20 : -r-2,
      vx:wind*36,vy:terminal,angle:this.random()*6.28,spin:this.random()*4.5-2.25,phase:this.random()*6.28-3.14,
      catches:mass>0 && this.random()<.35,torque:this.random()*2.8-1.4,area:1};
  }
  spill=(s,i,mass)=>{
    const chance=Math.min(1,72/s.mass.length);
    if (s===this.ground || mass<.05 || this.debris.length>=320 || this.random()>chance) return;
    mass/=chance;
    this.debris.push({x:s.x+(i+.5)*pitch,y:s.y,vx:clamp(s.vx,-320,320)+this.random()*48-24,spin:0,
      vy:clamp(s.vy,-220,220)-8-this.random()*38,r:clamp(Math.sqrt(mass)*.68,1.3,10),
      angle:0,area:1,terminal:220+this.random()*200,mass,tile:28+Math.floor(this.random()*4),catches:true});
  };
  covered(x,y,end=this.ledges.length) {
    for (let i=0;i<end;i++) {
      const s=this.ledges[i];
      if (x>=s.x && x<s.x+s.width && y>=s.y && y<s.y+s.height) return true;
    }
    return false;
  }
  hit(g,x,y) {
    const start=y+g.r*.55,bottom=g.y+g.r*.55;
    let bed=this.ground,contact=g.x,stop=bed.y-bed.depth(contact);
    if (g.catches) for (let i=0;i<this.ledges.length;i++) {
      const s=this.ledges[i],dy=bottom-start-(s.y-s.prevY);
      if (dy<=0 || bottom<s.y-cap || start>s.prevY) continue;
      const t=clamp((s.prevY-start)/dy,0,1),u=(x-s.prevX)*(1-t)+(g.x-s.x)*t;
      if (u<0 || u>=s.width) continue;
      const depth=s.depth(u),top=s.y-depth;
      if (start>s.prevY-depth || top>bottom || top>=stop || this.covered(s.x+u,top,i)) continue;
      bed=s;
      contact=u;
      stop=top;
    }
    if (bottom<stop) return false;
    const rest=bed.deposit(contact,g.mass);
    if (bed===this.ground || rest<.05) return true;
    g.r*=Math.sqrt(rest/g.mass);
    g.mass=rest;
    g.vx*=.55;
    g.vy*=.32;
    g.spin=-g.spin;
    return false;
  }
  step(dt,width,height,windows,pointer) {
    const floor=this.ground;
    if (width!==floor.width || height!==floor.y) {
      for (const g of this.flakes) {
        g.x*=width/floor.width;
        g.y*=height/floor.y;
      }
    }
    if (width!==floor.width) floor.resize(width,0,this.spill);
    floor.width=width;
    floor.y=height;
    floor.evolve(dt,0,0,this.spill);
    const old=new Map(this.ledges.map(s=>[s.id,s]));
    this.ledges=windows.map(rect=>{
      const bank=old.get(rect.id);
      if (!bank) return new Bank(rect,this.random()*2**32);
      old.delete(rect.id);
      bank.move(rect,dt,this.spill);
      return bank;
    });
    for (const s of old.values()) s.mass.forEach((m,i)=>this.spill(s,i,m));

    const t=this.time+=dt,breeze=wind*(34+48*Math.sin(t*.21)+18*Math.sin(t*.064+1.3)+12*Math.sin(t*.53)),
      count=Math.min(5000,Math.floor(width*height*.5*.00067));
    this.flakes.length=Math.min(count,this.flakes.length);
    while (this.flakes.length<count) this.flakes.push(this.spawn());
    const fly=(g,loose)=>{
      let x=g.x;
      const y=g.y;
      advance(g,dt,t,breeze,pointer);
      if (loose) {
        if (g.x<0 || g.x>width) return true;
      } else {
        const margin=Math.max(20,g.r);
        if (g.x< -margin) x=g.x+=width+2*margin;
        else if (g.x>width+margin) x=g.x-=width+2*margin;
      }
      return g.y>height+24 || (g.mass>0 && this.hit(g,x,y));
    };
    // Keep each layer's count fixed so slow flakes cannot crowd out fast ones.
    this.flakes.forEach((g,i)=>{
      if (fly(g,false)) this.flakes[i]=this.spawn(g.tile>>3);
    });
    this.debris=this.debris.filter(g=>!fly(g,true));
  }
}
