//Toom's native checks, one row each. node Chk.mjs [names...] runs the
//named checks (all when none are named) on BACKEND=qemu (original TempleOS
//V5.03 under QEMU, needs HOLYC_WASM) or BACKEND=hemu (needs TEMPLEOS_WEB).
//Each check runs in its own process; JOBS=n runs n at once. CHK_OUT (default
///tmp/toom-chk) keeps each run's NAME-BACKEND.json. A hemu run of a check
//that records a trace compares it with NAME-qemu.json when that exists.
//A row builds the HolyC source, its C:/ORACLE files and what must be true:
//expect, lines the native output must match; check, a HolyC test appended
//to the source that HEMU launches as a file; or vars, globals HEMU reads
//after compiling the source in Adam. A script row runs a standalone driver.
//node Chk.mjs --list prints the rows.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {root,FreedoomRead,asset} from './Assets.mjs';
import {ToomText,ToomFile,ToomIncludes,ToomReader} from './Package.mjs';
import {ActionReference,ActionBindings} from './ActionRef.mjs';
import {execFileSync} from 'node:child_process';
import {MapRead,WadRead,FixedSectorAt,FixedSide as side,FixedSectorAt as sectorAt,SubsectorAt} from './Wad.mjs';
import {AnimReference} from './AnimRef.mjs';
import {CastReference} from './CastRef.mjs';
import {CastDrawReference} from './CastDrawRef.mjs';
import {BossReference} from './BossRef.mjs';
import {AudioReference} from './AudioRef.mjs';
import {ClockReference} from './ClockRef.mjs';
import {ChaseReference} from './ChaseRef.mjs';
import {AwakeReference} from './AwakeRef.mjs';
import {CombatReference} from './CombatRef.mjs';
import {BrainMaps} from './BrainMaps.mjs';
import {CubeReference} from './CubeRef.mjs';
import {EnemyReference} from './EnemyRef.mjs';
import {EffectReference} from './EffectRef.mjs';
import {FatReference} from './FatRef.mjs';
import {EndingReference} from './EndingRef.mjs';
import {FinaleReference} from './FinaleRef.mjs';
import {FireReference} from './FireRef.mjs';
import {InputReference} from './InputRef.mjs';
import {FinaleDrawReference} from './FinaleDrawRef.mjs';
import {IntermissionDrawReference} from './IntermissionDrawRef.mjs';
import {OverlayReference} from './OverlayRef.mjs';
import {PainReference} from './PainRef.mjs';
import {IntermissionReference,RouteReference} from './ProgressRef.mjs';
import {NoiseReference} from './NoiseRef.mjs';
import {PositionReference} from './PositionRef.mjs';
import {ProjectileReference} from './ProjectileRef.mjs';
import {SoundReference} from './SoundRef.mjs';
import {RespawnReference} from './RespawnRef.mjs';
import {SoundBankReference} from './SoundBankRef.mjs';
import {SetupReference} from './SetupRef.mjs';
import {SoundSceneReference} from './SoundSceneRef.mjs';
import {ThinkReference} from './ThinkRef.mjs';
import {SpitReference} from './SpitRef.mjs';
import {SpecialReference} from './SpecialRef.mjs';
import {WalkReference} from './WalkRef.mjs';
import {StoryReference,storyKeys} from './StoryRef.mjs';
import {VileReference} from './VileRef.mjs';
import {SpeakerRenderSource} from './SpeakerRenderSource.mjs';
import {TouchReference} from './TouchRef.mjs';
import {TracerReference} from './TracerRef.mjs';

const backend=process.env.BACKEND||'qemu';
assert(['qemu','hemu'].includes(backend),'BACKEND is qemu or hemu.');
const here=fileURLToPath(new URL('.',import.meta.url)),game=resolve(root,'Demo/Games/Toom');
const out=resolve(process.env.CHK_OUT||'/tmp/toom-chk');
const T=(...names)=>names.map(n=>readFileSync(resolve(here,n),'latin1')).join('\n');
const G=(...names)=>names.map(n=>readFileSync(resolve(game,n),'latin1')).join('\n');
const TMDATA={name:'TMDATA.BIN',bytes:readFileSync(resolve(game,'TMDATA.BIN'))};
const pack=rows=>{
  const values=[rows.length,...rows.flat()],bytes=Buffer.alloc(values.length*8);
  values.forEach((v,i)=>bytes.writeBigInt64LE(BigInt(v),i*8));
  return bytes;
};
const sha=b=>createHash('sha256').update(b).digest('hex');

const Chks=[
{name:'action',timeout:180,build:async()=>{
  const {rows,source:reference}=await ActionReference(),packed=pack(rows);
  const actions=G('TmActions.HC'),split=actions.indexOf('U0 ActorAction(');assert(split>0);
  const source=ToomText(name=>!['TmActions','TmLevel'].includes(name))+'\n'+actions.slice(0,split)+'\n'+
    T('ActionProbe.HC')+'\n'+
    Object.entries(ActionBindings).map(([name,alias])=>`#define ${name} ${alias}`).join('\n')+'\n'+
    actions.slice(split)+'\n'+
    T('Rooms.HC','Action.HC');
  const files=[TMDATA,{name:'ACTION.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`ACTION ${rows.length} ROUTES BAD 0`)],vars:{tm_action_done:1,tm_action_cases:rows.length},info:{reference}};
}},
{name:'action-real',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','ActionReal.HC');
  const files=[TMDATA];
  return {source,files,expect:[/ACTION 50 REAL CASES BAD 0/],check:"\nif (tm_action_real_done!=1 || tm_action_real_cases!=50) throw('Count');\n"};
}},
{name:'alloc',build:async()=>{
  const read=name=>process.env.GAME_REF?execFileSync('git',['show',`${process.env.GAME_REF}:Demo/Games/Toom/${name}`],{cwd:root,encoding:'latin1'}):readFileSync(resolve(game,name),'latin1');
  const source=T('AllocProbe.HC')+'\n#define MAlloc TmAlloc\n#define CAlloc TmCAlloc\n'+ToomText(()=>true,read)+'\n'+
    T('Rooms.HC','Alloc.HC');
  const files=[TMDATA];
  return {source,files,expect:[/ALLOC \d+ CASES \d+ FAULTS BAD 0/],check:"\nif (tm_alloc_done!=1 || tm_alloc_cases!=tm_alloc_faults+23) throw('Count');\n"};
}},
{name:'anim',timeout:180,build:async()=>{
  const {bytes,lumps,names,first,last,cycles,frames}=await AnimReference();
  const ticks=[...Array.from({length:128},(_,i)=>i),255,256,1023,1024,65535,65536,2147483647];
  const records=[names.length,first,last-first,cycles.length,ticks.length,
    ...cycles.flatMap(c=>[c.a,c.b-c.a+1,+c.texture])];
  for(const tic of ticks) {
    const {tex,flat}=frames(tic);
    records.push(tic,...tex,...flat);
  }
  const maps=Array.from({length:36},(_,i)=>`E${1+Math.floor(i/9)}M${1+i%9}`),scroll=[];let scrollLines=0,sides=0;
  const signed=n=>(n<<16)>>16;
  for(const name of maps) {
    const map=MapRead(lumps,lumps.findIndex(l=>l.name===name)),lines=map.lines.flatMap((l,i)=>l[3]===48?[i]:[]),
      refs=map.sides.map(()=>0);
    for(const i of lines)refs[map.lines[i][5]]++;
    scroll.push(map.sides.length,lines.length,...lines,...map.sides.map((s,i)=>signed(s.x+3*refs[i])));
    scrollLines+=lines.length;sides+=map.sides.length;
  }
  function pack(values){const b=Buffer.alloc(values.length*8);values.forEach((n,i)=>b.writeBigInt64LE(BigInt(n),i*8));return b;}
  let source=ToomText();
  source+='\n'+T('Anim.HC');
  const files=[{name:'FRAMES.BIN',bytes:pack(records)},{name:'SCROLL.BIN',bytes:pack(scroll)},
    {name:'FREEDOOM.WAD',bytes}];
  const mappings=ticks.length*(names.length+last-first);
  return {source,files,expect:[new RegExp(`ANIM ${mappings} MAPPINGS ${scrollLines} SCROLL ${sides} SIDES BAD 0`)],vars:{tm_anim_done:1,tm_anim_mappings:mappings,tm_anim_scroll:scrollLines,tm_anim_sides:sides}};
}},
{name:'attack',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmAttack.HC')+'\n'+
    T('Rooms.HC','Attack.HC');
  const files=[{name:'TMDATA.BIN',bytes}];
  return {source,files,expect:[/ATTACK 35 CASES BAD 0/],vars:{tm_attack_done:1,tm_attack_cnt:35}};
}},
{name:'audio',timeout:90,build:async()=>{
  const {expected,reference}=await AudioReference(),game=resolve(root,'Demo/Games/Toom');
  const source=G('TmGlbls.HH','TmWad.HC','TmData.HH','TmState.HC','TmSnd.HC','TmSpeaker.HC','TmSoundBank.HC','TmSoundData.HH','TmAudio.HC')+'\n'+T('Audio.HC');
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),expectedSha256=hash(expected);
  const pattern=new RegExp(`AUDIO ${reference.channelCases} CHANNEL CASES ${reference.distanceCases} DISTANCE CASES BAD 0`);
  return {source,files:[{name:'AUDIO.BIN',bytes:expected}],expect:[pattern],check:`\nif (tm_audio_select_done!=1 || tm_audio_channels!=${reference.channelCases} || tm_audio_distances!=${reference.distanceCases}) throw('Count');\n`,info:{expectedSha256,reference}};
}},
{name:'audio-live',timeout:90,build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=['TmGlbls.HH','TmWad.HC','TmData.HH','TmState.HC','TmSnd.HC'].map(read).join('\n')+'\n'+
    T('SpeakerHook.HC')+'\n'+
    read('TmSpeaker.HC').replace(/\bInU8\(/g,'TmSpeakerIn(').replace(/\bOutU8\(/g,'TmSpeakerOut(')+'\n'+
    T('SoundHook.HC')+'\n'+
    ['TmSoundBank.HC','TmSoundData.HH','TmAudio.HC'].map(n=>read(n).replace(/\bCAlloc\(/g,'TmSoundCAlloc(')).join('\n')+'\n'+
    T('AudioLive.HC');
  return {source,files:[],expect:[/AUDIO LIVE 108 EFFECTS 10 FAULTS OWNERS PAUSE END HEAP BAD 0/],check:"\nif (tm_audio_live_done!=1 || tm_audio_live_cases!=108 || tm_audio_live_faults!=10) throw('Count');\n"};
}},
{name:'awake',timeout:180,build:async()=>{
  const rows=await AwakeReference(),packed=pack(rows);
  const source=ToomText()+'\n'+
    T('Rooms.HC','Awake.HC');
  const files=[TMDATA,{name:'AWAKE.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`AWAKE ${rows.length} DECISIONS BAD 0`)],vars:{tm_awake_done:1,tm_awake_cases:rows.length}};
}},
{name:'awake-real',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','AwakeReal.HC');
  const files=[TMDATA];
  return {source,files,expect:[/AWAKE 13 REAL CASES BAD 0/],check:"\nif (tm_awake_real_done!=1 || tm_awake_real_cases!=13) throw('Count');\n"};
}},
{name:'blast',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const cases=[];
  for(const floor of [-32,0,21,42,48,49,56,64])for(const ceil of [0,21,22,35,42,49,64,128])
   for(const sz of [0,32])for(const tz of [0,64]) {
    const eye=sz+42,lo=Math.max(0,floor),hi=Math.min(128,ceil);
    const bottom=Math.max(tz-eye,(lo-eye)*2),top=Math.min(tz+56-eye,(hi-eye)*2);
    cases.push([floor,ceil,sz,tz,+(lo<hi&&bottom<top)]);
   }
  const records=Buffer.alloc(8+cases.length*40);records.writeBigInt64LE(BigInt(cases.length));
  cases.flat().forEach((n,i)=>records.writeBigInt64LE(BigInt(n),8+i*8));
  let index=0,damage=0;const rng=bytes.subarray(bytes.length-256),rand=()=>rng[index=(index+1)&255];
  for(let i=0;i<40;i++){rand();for(let j=0;j<15;j++)damage+=(rand()&7)+1;rand();}
  const total=cases.length+23;
  const source=`#define TM_BFG_DAMAGE ${damage}\n#define TM_BFG_RANDOM ${index}\n`+
    ToomText()+'\n'+
    T('Rooms.HC','Blast.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'SIGHT.BIN',bytes:records}];
  return {source,files,expect:[new RegExp(`BLAST ${total} CASES BAD 0`)],vars:{tm_blast_done:1,tm_blast_cnt:total}};
}},
{name:'boss',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Boss.HC');
  const files=[TMDATA];
  return {source,files,expect:[/BOSS 32 REAL CASES BAD 0/],check:"\nif (tm_boss_real_done!=1 || tm_boss_real_cases!=32) throw('Count');\n"};
}},
{name:'boss-decisions',timeout:180,build:async()=>{
  const rows=await BossReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && name!=='TmBoss');
  source+='\n'+T('BossProbe.HC')+
    '\n#define DoorTagNum TmBossDoor\n#define FloorTagNum TmBossFloor\n'+
    G('TmBoss.HC')+'\n'+
    T('Rooms.HC','BossDecisions.HC');
  const files=[TMDATA,{name:'BOSS.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`BOSS ${rows.length} DECISIONS BAD 0`)],vars:{tm_boss_done:1,tm_boss_cases:rows.length}};
}},
{name:'cast',iters:8000,build:async()=>{
  const reference=await CastReference(),game=resolve(root,'Demo/Games/Toom'),
    source=G('TmData.HH','TmState.HC','TmCast.HC')+
      '\n'+T('Cast.HC'),
    hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    referenceSha256=hash(reference.bytes),referenceCsha256=reference.referenceCsha256,
    files=[{name:'CAST.BIN',bytes:reference.bytes},{name:'TMDATA.BIN',bytes:reference.data}];
  return {source,files,expect:[/CAST 102 CASES 153000 TICS \d+ SOUNDS BAD 0/],check:"\nif (!tm_cast_done || tm_cast_cases!=102 || tm_cast_ticks!=153000) throw('Count');\n",info:{referenceSha256,referenceCsha256,sounds:reference.sounds}};
}},
{name:'cast-alloc',timeout:180,iters:16000,build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1'),
    source=T('LoadProbe.HC')+
      '\n#define MAlloc TmLoadAlloc\n#define CAlloc TmLoadCAlloc\n#define FOpen TmLoadOpen\n#define FClose TmLoadClose\n#define FileRead TmLoadRead\n#define FBlkRead TmLoadBlocks\n'+
      ToomText(()=>true,read)+'\n'+
      T('CastAlloc.HC'),
    hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    files=[{name:'FREEDOOM.WAD',bytes:readFileSync(resolve(root,'Demo/Games/Toom/Test/.assets/freedoom-0.13.0-phase2.wad'))},
      TMDATA],assetSha256=hash(files[0].bytes);
  assert.equal(assetSha256,'a8772e088847032510d97ba2312406a6998f21cbab44d4ff10696faa9c0ecd4b');
  return {source,files,expect:[/CAST ALLOC \d+ CASES \d+ FAULTS BAD 0/],check:"\nif (!tm_cast_alloc_done || tm_cast_alloc_cases<32 || tm_cast_alloc_faults!=tm_cast_alloc_cases-2) throw('Count');\n",info:{assetSha256}};
}},
{name:'cast-gr',timeout:180,iters:16000,build:async()=>{
  const reference=await CastDrawReference(),header=Buffer.alloc(8);header.writeBigInt64LE(BigInt(reference.scenes.length));
  assert.equal(reference.scenes.length,259);
  const bytes=Buffer.concat([header,...reference.scenes.flatMap(s=>{
    const row=Buffer.alloc(40);[s.phase,s.num,s.state,s.code,s.mirror].forEach((n,i)=>row.writeBigInt64LE(BigInt(n),i*8));
    return [row,s.pixels];
  })]);
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1'),
    source=ToomText(()=>true,read)+'\n'+
      T('CastGr.HC'),
    hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    referenceSha256=hash(bytes),referenceSourceSha256=reference.sourceSha256,assetHashes=reference.wads.map(hash),
    files=[{name:'PHASE1.WAD',bytes:reference.wads[0]},{name:'PHASE2.WAD',bytes:reference.wads[1]},
      {name:'TMDATA.BIN',bytes:reference.data},{name:'CASTGR.BIN',bytes}];
  return {source,files,expect:[/CAST GR 259 CASES 16576000 PIXELS BAD 0/],check:"\nif (!tm_cast_gr_done || tm_cast_gr_cases!=259) throw('Count');\n",info:{referenceSha256,referenceSourceSha256,assetHashes}};
}},
{name:'chase',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Chase.HC');
  const files=[TMDATA];
  return {source,files,expect:[/CHASE 20 REAL CASES BAD 0/],check:"\nif (tm_chase_real_done!=1 || tm_chase_real_cases!=20) throw('Count');\n"};
}},
{name:'chase-decisions',timeout:180,build:async()=>{
  const rows=await ChaseReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && !['TmChase','TmEffect','TmVile','TmBrain'].includes(name));
  const chase=G('TmChase.HC'),split=chase.indexOf('Bool EnemyWalk(');assert(split>0);
  source+='\n'+T('ChaseProbe.HC')+
    '\n#define EnemyMove TmChaseMove\n#define EnemyMelee TmChaseMelee\n#define EnemyMissile TmChaseMissile\n'+
    '#define EnemyPlayer TmChasePlayer\n#define ActorState TmChaseState\n'+chase.slice(split)+'\n'+
    T('Rooms.HC','ChaseDecisions.HC');
  const files=[TMDATA,{name:'CHASE.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`CHASE ${rows.length} DECISIONS BAD 0`)],vars:{tm_chase_done:1,tm_chase_cases:rows.length}};
}},
{name:'clock',timeout:180,build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Clock.HC');
  const files=[TMDATA,
    {name:'FREEDOOM.WAD',bytes:FreedoomRead()}];
  return {source,files,expect:[/CLOCK 20 REAL CASES BAD 0/],check:"\nif (tm_clock_done!=1 || tm_clock_cases!=20) throw('Count');\n"};
}},
{name:'clock-order',build:async()=>{
  const rows=await ClockReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && name!=='TmTick');
  const tick=G('TmTick.HC'),split=tick.indexOf('I64 LevelTick(');assert(split>0);
  source+='\n'+tick.slice(0,split)+`
I64 tm_clock_order_done=0,tm_clock_order_cases=0,tm_clock_order_cnt,
        tm_clock_order_calls[6],tm_clock_order_buttons;
Weapon *tm_clock_order_weapon;
Specials *tm_clock_order_specials;
Surfaces *tm_clock_order_surfaces;
U0 TmClockRecord(I64 n)
{
  World *world=tm_clock_order_weapon->motion->world;
  if (!world->ticking || tm_clock_order_cnt>=6) throw('Phase');
  tm_clock_order_calls[tm_clock_order_cnt++]=n;
  tm_clock_order_calls[tm_clock_order_cnt++]=world->tic;
}
U0 TmClockPlayer(Weapon *weapon,U0 (*use)(Actor *,U8 *),
        U0 (*sector)(Actor *,U8 *),U8 *context)
{
  if (weapon!=tm_clock_order_weapon || context!=tm_clock_order_specials ||
        use!=&TickPlayerUse || sector!=&TickPlayerSector) throw('Args');
  TmClockRecord(1);
}
U0 TmClockThink(Specials *specials)
{
  if (specials!=tm_clock_order_specials) throw('Args');
  TmClockRecord(2);
}
U0 TmClockSurface(Surfaces *surfaces,I64 tic)
{
  if (surfaces!=tm_clock_order_surfaces ||
        tic!=tm_clock_order_weapon->motion->world->tic) throw('Args');
  TmClockRecord(3);
}
U0 TmClockButton(Switches *switches)
{
  if (switches!=tm_clock_order_specials->switches || tm_clock_order_cnt!=6)
    throw('Buttons');
  tm_clock_order_buttons++;
}
#define PlayerTick TmClockPlayer
#define ThinkersTick TmClockThink
#define SurfacesTick TmClockSurface
#define ButtonsTick TmClockButton
`+tick.slice(split)+`
U0 TmClockOrderTest()
{
  I64 *body=FileRead("C:/ORACLE/CLOCK.BIN"),*row,i,j;
  World world;
  Motion motion;
  Weapon weapon;
  Specials specials;
  Sectors sectors;
  Surfaces surfaces;
  Graphics graphics;
  Map map;
  MemSet(&world,0,sizeof(World)); MemSet(&motion,0,sizeof(Motion));
  MemSet(&weapon,0,sizeof(Weapon)); MemSet(&specials,0,sizeof(Specials));
  MemSet(&sectors,0,sizeof(Sectors)); MemSet(&surfaces,0,sizeof(Surfaces));
  if (!body) throw('Files');
  world.map=&map; motion.world=&world; weapon.motion=&motion;
  sectors.motion=&motion; sectors.graphics=&graphics;
  specials.sectors=&sectors; surfaces.map=&map; surfaces.graphics=&graphics;
  tm_clock_order_weapon=&weapon; tm_clock_order_specials=&specials;
  tm_clock_order_surfaces=&surfaces;
  for (i=0,row=body+1;i<body[0];i++,row+=10) {
    if (!(i&3)) world.tic=row[0];
    if (world.tic!=row[0]) throw('Before');
    tm_clock_order_cnt=tm_clock_order_buttons=0;
    MemSet(tm_clock_order_calls,0xFF,sizeof(tm_clock_order_calls));
    if (LevelTick(&weapon,&specials,&surfaces,row[1]) ||
          world.tic!=row[2] || world.ticking ||
          tm_clock_order_cnt!=row[3] || tm_clock_order_buttons!=!row[1])
      throw('Clock');
    for (j=0;j<6;j++)
      if (tm_clock_order_calls[j]!=row[4+j]) throw('Order');
    tm_clock_order_cases++;
  }
  Free(body); tm_clock_order_done=1;
  "CLOCK ORDER %d CASES BAD 0\\n",tm_clock_order_cases;
}
TmClockOrderTest;
`;
  const files=[{name:'CLOCK.BIN',bytes:packed}];
  return {source,files,expect:[/CLOCK ORDER 256 CASES BAD 0/],vars:{tm_clock_order_done:1,tm_clock_order_cases:256}};
}},
{name:'collision',timeout:240,only:'qemu',warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),defs=readFileSync(resolve(root,'Demo/Games/Toom/TmData.HH'),'ascii');
  const flag=name=>Number(defs.match(new RegExp(`#define TM_MF_${name}\\s+(\\d+)`))[1]);
  const MF=Object.fromEntries(['NOCLIP','DROPOFF','FLOAT','TELEPORT','MISSILE'].map(n=>[n,flag(n)]));
  const maps=lumps.flatMap((l,i)=>/^E[1-4]M[1-9]$/.test(l.name)?[MapRead(lumps,i)]:[]);
  const tests=[],offsets=[];
  let rng=0x12345678;const next=()=>rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  function scan(m,q) {
    const [x,y,z,r,height,flags,player]=q,sector=sectorAt(m,x,y),base=m.sectors[sector];
    let floor=base.floor*65536,ceil=base.ceil*65536,dropoff=floor,special=0,good=true;
    if(flags&MF.NOCLIP)return [1,sector,floor,ceil,dropoff,0];
    const corners=[[x-r,y-r],[x+r,y-r],[x-r,y+r],[x+r,y+r]];
    // Deliberately scan every linedef: the native query uses the WAD blockmap.
    for(let i=0;i<m.lines.length;i++) {
      const l=m.lines[i],[ax,ay]=m.vertices[l[0]].map(n=>n*65536),[bx,by]=m.vertices[l[1]].map(n=>n*65536);
      if(x+r<=Math.min(ax,bx)||x-r>=Math.max(ax,bx)||y+r<=Math.min(ay,by)||y-r>=Math.max(ay,by))continue;
      const sides=corners.map(([px,py])=>side(px,py,ax,ay,(bx-ax)/65536,(by-ay)/65536));
      if(sides.every(v=>v===sides[0]))continue;
      if(!(l[2]&4)||l[6]===65535||!(flags&MF.MISSILE)&&(l[2]&1||!player&&(l[2]&2))) {good=false;break;}
      const front=m.sectors[m.sides[l[5]].sector],back=m.sectors[m.sides[l[6]].sector];
      floor=Math.max(floor,front.floor*65536,back.floor*65536);
      ceil=Math.min(ceil,front.ceil*65536,back.ceil*65536);
      dropoff=Math.min(dropoff,front.floor*65536,back.floor*65536);
      if(l[3])special=(special^Math.imul(i+1,2654435761))>>>0;
    }
    good=good&&ceil-floor>=height&&((flags&MF.TELEPORT)||ceil-z>=height&&floor-z<=24*65536)&&
      ((flags&(MF.DROPOFF|MF.FLOAT))||floor-dropoff<=24*65536);
    return [Number(!!good),sector,floor,ceil,dropoff,special];
  }
  for(const m of maps) {
    offsets.push(tests.length);
    const points=m.things.map(t=>[t[0]*65536,t[1]*65536]);
    for(let i=0;i<m.lines.length;i+=Math.max(1,Math.floor(m.lines.length/512))) {
      const a=m.vertices[m.lines[i][0]],b=m.vertices[m.lines[i][1]];
      points.push([(a[0]+b[0])*32768+32767,(a[1]+b[1])*32768-32767]);
      points.push([a[0]*65536+1,a[1]*65536-1]);
    }
    const minx=Math.min(...m.vertices.map(v=>v[0])),maxx=Math.max(...m.vertices.map(v=>v[0]));
    const miny=Math.min(...m.vertices.map(v=>v[1])),maxy=Math.max(...m.vertices.map(v=>v[1]));
    for(let i=0;i<256;i++)points.push([(minx+next()%(maxx-minx+1))*65536+next()%65536,
      (miny+next()%(maxy-miny+1))*65536+next()%65536]);
    for(let i=0;i<points.length;i++) {
      const [x,y]=points[i],base=m.sectors[sectorAt(m,x,y)].floor*65536;
      const [r,h,f,player,z]=[[16,56,MF.DROPOFF,1,base],[20,56,0,0,base],
        [6,8,MF.MISSILE|MF.DROPOFF,0,base+32*65536],[16,56,MF.NOCLIP,1,base],
        [16,56,MF.TELEPORT|MF.DROPOFF,1,base-100*65536],[31,64,MF.FLOAT,0,base+8*65536]][i%6];
      const q=[x,y,z,r*65536,h*65536,f,player];tests.push([...q,...scan(m,q)]);
    }
  }
  offsets.push(tests.length);
  const records=Buffer.alloc(tests.length*13*8),ranges=Buffer.alloc(offsets.length*8);
  tests.flat().forEach((n,i)=>records.writeBigInt64LE(BigInt(n),i*8));
  offsets.forEach((n,i)=>ranges.writeBigInt64LE(BigInt(n),i*8));
  let source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC');
  source+=`
U0 TmCollisionTest()
{
  I64 i,j,k,n,got,bad=0,hash,passed=0,*q,*tests=FileRead("C:/ORACLE/TESTS.BIN"),
        *offsets=FileRead("C:/ORACLE/OFFSETS.BIN");
  F64 start=tS;
  U8 name[9];
  Wad *tmpw=WadNew("C:/ORACLE/FREEDOOM.WAD");
  Map *tmpm;
  Collision *tmpc;
  if (!tmpw || !tests || !offsets) throw('Files');
  for (i=0;i<36;i++) {
    StrPrint(name,"E%dM%d",i/9+1,i%9+1);
    tmpm=MapNew(tmpw,name); tmpc=CollisionNew(tmpm);
    for (j=offsets[i];j<offsets[i+1];j++) {
      q=tests+j*13;
      got=CollisionCheck(tmpc,q[0],q[1],q[2],q[3],q[4],q[5],q[6]);
      hash=0;
      for (k=0;k<tmpc->special_cnt;k++)
        hash^=(tmpc->special[k]+1)*2654435761&0xFFFFFFFF;
      n=0;
      if (got!=q[7] || tmpc->sector!=q[8]) n=1;
      if (got && q[7] && (tmpc->floor!=q[9] || tmpc->ceil!=q[10] ||
            tmpc->dropoff!=q[11] || hash!=q[12])) n=1;
      if (n) {
        if (bad<12) "%s %d GOT %d/%d SECTOR %d/%d FLOOR %d/%d CEIL %d/%d DROP %d/%d SPECIAL %d/%d\\n",
              name,j-offsets[i],got,q[7],tmpc->sector,q[8],tmpc->floor,q[9],tmpc->ceil,q[10],tmpc->dropoff,q[11],hash,q[12];
        bad++;
      }
      if (got) passed++;
    }
    CollisionDel(tmpc); MapDel(tmpm);
  }
  "COLLISION ${tests.length} QUERIES BAD %d PASSABLE %d MS %.1f\\n",bad,passed,(tS-start)*1000;
  WadDel(tmpw); Free(tests); Free(offsets);
  if (bad) throw('Collide');
}
TmCollisionTest;
`;
  return {source,files:[
  {name:'FREEDOOM.WAD',bytes},{name:'TESTS.BIN',bytes:records},{name:'OFFSETS.BIN',bytes:ranges}],expect:[/COLLISION \d+ QUERIES BAD 0/]};
}},
{name:'combat',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Combat.HC');
  const files=[TMDATA];
  return {source,files,expect:[/COMBAT 24 REAL CASES BAD 0/],check:"\nif (tm_combat_real_done!=1 || tm_combat_real_cases!=24) throw('Count');\n"};
}},
{name:'combat-decisions',timeout:180,build:async()=>{
  const rows=await CombatReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && !['TmEnemy','TmChase','TmCombat','TmEffect','TmVile','TmBrain'].includes(name));
  source+='\n'+T('CombatProbe.HC')+
    '\n#define ActorSight TmCombatSight\n#define AngleFrom TmCombatAngle\n#define ActorState TmCombatState\n'+
    '#define ActorDamage TmCombatDamage\n#define ActorMissileNew TmCombatMissile\n'+
    '#define AttackAim TmCombatAim\n#define AttackFire TmCombatFire\n#define AttackApply TmCombatApply\n'+
    G('TmEnemy.HC','TmCombat.HC')+'\n'+
    T('Rooms.HC','CombatDecisions.HC');
  const files=[TMDATA,{name:'COMBAT.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`COMBAT ${rows.length} DECISIONS BAD 0`)],vars:{tm_combat_done:1,tm_combat_cases:rows.length}};
}},
{name:'contact',timeout:180,only:'qemu',warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),defs=readFileSync(resolve(root,'Demo/Games/Toom/TmData.HH'),'ascii');
  const constant=n=>Number(defs.match(new RegExp(`#define TM_${n}\\s+(\\d+)`))[1]);
  const F=n=>constant(`MF_${n}`),T=n=>constant(`MT_${n}`),records=[];
  const roles=[[0,T('PLAYER')],[F('PICKUP'),T('PLAYER')],[F('MISSILE'),T('ROCKET')],
    [F('SKULLFLY'),T('SKULL')],[F('SKULLFLY')|F('MISSILE'),T('SKULL')]];
  const targets=[0,F('SOLID'),F('SPECIAL'),F('SPECIAL')|F('SOLID'),F('SHOOTABLE'),
    F('SHOOTABLE')|F('SOLID'),F('SPECIAL')|F('SHOOTABLE')];
  const outcomes=[[0,1,0,1,0,1,0],[0,1,2,2,0,1,2],[0,1,0,1,3,3,3],
    [0,4,4,4,4,4,4],[0,4,4,4,4,4,4]];
  for(let r=0;r<roles.length;r++)for(let t=0;t<targets.length;t++) {
    for(const [dx,dy,inside]of[[0,0,true],[36*65536,0,false],[36*65536-1,0,true],
        [0,36*65536,false],[0,36*65536-1,true]])
      for(const [mz,oz,overlap]of[[0,0,true],[65*65536,0,false],[64*65536,0,true],
          [0,57*65536,false],[0,56*65536,true]])
        for(const active of [0,1]) {
          let answer=active&&inside?outcomes[r][t]:0;
          if(r===2&&!overlap)answer=0;
          records.push([roles[r][0],targets[t],dx,dy,mz,oz,roles[r][1],T('TROOP'),T('PLAYER'),1,active,answer]);
        }
  }
  for(const [other,source,mode,answer]of[
    ['TROOP','TROOP',1,1],['BRUISER','KNIGHT',1,1],['KNIGHT','BRUISER',1,1],
    ['PLAYER','PLAYER',1,3],['TROOP','TROOP',2,0],['TROOP','TROOP',3,3]])
    records.push([F('MISSILE'),F('SHOOTABLE'),0,0,0,0,T('ROCKET'),T(other),T(source),mode,1,answer]);
  const map=MapRead(lumps,lumps.findIndex(l=>l.name==='E1M1')),block=lumps[map.index+10].bytes;
  const ox=block.readInt16LE(0),oy=block.readInt16LE(2),width=block.readUInt16LE(4),height=block.readUInt16LE(6);
  assert(width>=5&&height>=4);
  let rng=0x31415926;const next=()=>rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  const bodies=[[(ox+389)*65536,(oy+256)*65536,128*65536,1]];
  for(let i=1;i<256;i++)bodies.push([(ox+64+next()%(width*128-128))*65536,
    (oy+64+next()%(height*128-128))*65536,[8,16,20,32,64,128][next()%6]*65536,i%5?1:0]);
  const queries=[[(ox+251)*65536,(oy+256)*65536]];
  for(let i=1;i<1024;i++)queries.push([(ox+next()%(width*128))*65536+32767,
    (oy+next()%(height*128))*65536-32767]);
  for(const q of queries)q.push(Number(!bodies.some(([x,y,r,active])=>active&&Math.abs(x-q[0])<r+16*65536&&Math.abs(y-q[1])<r+16*65536)));
  assert.equal(queries[0][2],0,'Large-radius actor must be found across two block cells.');
  const pack=values=>{const b=Buffer.alloc(values.length*8);values.forEach((n,i)=>b.writeBigInt64LE(BigInt(n),i*8));return b;};
  let source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmWorld.HC','TmContact.HC');
  source+=`
I64 tm_touches;
U0 TmTouch(Actor *mover,Actor *other,I64 kind)
{
  if (mover->world!=other->world || kind!=TM_CONTACT_PICKUP) throw('Touch');
  tm_touches++;
  other->active=FALSE;
}
U0 TmContactTest()
{
  I64 i,got,bad=0,id,x,y,type,*q,*cases=FileRead("C:/ORACLE/CASES.BIN"),
        *bodies=FileRead("C:/ORACLE/BODIES.BIN"),*queries=FileRead("C:/ORACLE/QUERIES.BIN");
  Wad *wad=WadNew("C:/ORACLE/FREEDOOM.WAD");
  GameData *data=GameDataNew("C:/ORACLE/TMDATA.BIN");
  Map *map=MapNew(wad,"E1M1");
  World *world=WorldNew(map,data);
  Actor *mover=WorldSpawn(world,TM_MT_PLAYER,0,0),
        *other=WorldSpawn(world,TM_MT_TROOP,0,0),
        *origin=WorldSpawn(world,TM_MT_PLAYER,0,0);
  Line *line;
  if (!cases || !bodies || !queries) throw('Files');
  mover->radius=16*65536; mover->height=56*65536;
  other->radius=20*65536; other->height=64*65536;
  for (i=0;i<${records.length};i++) {
    q=cases+i*12;
    mover->flags=q[0]; other->flags=q[1]; other->x=q[2]; other->y=q[3];
    mover->z=q[4]; other->z=q[5]; mover->type=q[6]; other->type=q[7];
    origin->type=q[8]; origin->active=q[9]!=3;
    mover->target=origin->id;
    if (q[9]==2) mover->target=other->id;
    other->active=q[10];
    got=WorldContactKind(world,mover,other,0,0);
    if (got!=q[11]) {
      if (bad<8) "CASE %d GOT %d/%d\\n",i,got,q[11];
      bad++;
    }
  }
  if (WorldContactKind(world,mover,mover,0,0)) throw('Self');
  WorldDel(world); world=WorldNew(map,data);
  for (i=0;i<256;i++) {
    q=bodies+i*4; type=TM_MT_TROOP;
    if (!i) type=TM_MT_SPIDER;
    other=WorldSpawn(world,type,q[0],q[1]);
    WorldActorUnlink(world,other);
    other->radius=q[2]; other->flags=TM_MF_SOLID; other->active=q[3];
    WorldActorLink(world,other);
  }
  mover=WorldSpawn(world,TM_MT_PLAYER,0,0); mover->flags=0;
  for (i=0;i<1024;i++) {
    q=queries+i*3;
    got=WorldContacts(world,mover,q[0],q[1]);
    if (got!=q[2]) {
      if (bad<8) "GRID %d GOT %d/%d\\n",i,got,q[2];
      bad++;
    }
  }
  WorldDel(world); world=WorldNew(map,data);
  i=0;
  while (i<map->line_cnt && map->line[i].side[1]!=0xFFFF) i++;
  if (i==map->line_cnt) throw('Wall');
  line=map->line+i;
  x=(map->vertex[line->v1].x+map->vertex[line->v2].x)*32768;
  y=(map->vertex[line->v1].y+map->vertex[line->v2].y)*32768;
  mover=WorldSpawn(world,TM_MT_PLAYER,x,y);
  other=WorldSpawn(world,TM_MT_CLIP,x,y); other->flags=TM_MF_SPECIAL|TM_MF_SOLID;
  id=other->id; tm_touches=0;
  if (WorldContacts(world,mover,x,y,&TmTouch) || tm_touches!=1 || other->active ||
        world->hit_actor!=id) throw('Solid');
  if (!WorldContacts(world,mover,x,y,&TmTouch) || tm_touches!=1) throw('Inactive');
  WorldSweep(world);
  if (WorldActorGet(world,id,FALSE)) throw('Sweep');
  other=WorldSpawn(world,TM_MT_CLIP,x,y); other->flags=TM_MF_SPECIAL;
  if (WorldPosition(world,mover,x,y,&TmTouch) || tm_touches!=2 ||
        other->active || world->collision->blocking<0) throw('Order');
  other->active=TRUE; mover->flags|=TM_MF_NOCLIP;
  if (!WorldPosition(world,mover,x,y,&TmTouch) || tm_touches!=2 || !other->active)
    throw('NoClip');
  "CONTACTS ${records.length} GRID 1024 BAD %d\\n",bad;
  WorldDel(world); MapDel(map); GameDataDel(data); WadDel(wad);
  Free(cases); Free(bodies); Free(queries);
  if (bad) throw('Contacts');
}
TmContactTest;
`;
  return {source,files:[
  {name:'FREEDOOM.WAD',bytes},TMDATA,
  {name:'CASES.BIN',bytes:pack(records.flat())},{name:'BODIES.BIN',bytes:pack(bodies.flat())},
  {name:'QUERIES.BIN',bytes:pack(queries.flat())}],expect:[/CONTACTS \d+ GRID 1024 BAD 0/]};
}},
{name:'cube',timeout:180,build:async()=>{
  const rows=await CubeReference(),packed=pack(rows);
  const source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && name!=='TmBrain')+'\n'+
    T('CubeProbe.HC')+
    '\n#define WorldSpawn TmCubeSpawn\n#define EnemyPlayer TmCubePlayer\n'+
    '#define ActorState TmCubeState\n#define ActorTeleportMove TmCubeTeleport\n'+G('TmBrain.HC')+'\n'+
    T('Rooms.HC','Cube.HC');
  const files=[TMDATA,{name:'CUBE.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`CUBE ${rows.length} DECISIONS BAD 0`)],vars:{tm_cube_done:1,tm_cube_cases:rows.length}};
}},
{name:'cube-map',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','CubeMap.HC');
  const {bytes,manifest}=await BrainMaps(),rows=manifest.maps.flatMap(m=>m.spitters.flatMap(s=>m.targets.map(t=>[...s.slice(0,2),...t.slice(0,2)])));
  const values=[rows.length,...rows.flat()],packed=Buffer.alloc(values.length*8);
  values.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  const decisions=await CubeReference(),types=Buffer.alloc(4*8);
  for(let i=0;i<4;i++) {
    const row=decisions.find(r=>r[0]===((i*85+2)&255)&&r[1]===1&&r[2]===0&&r[3]===0&&r[4]===0);assert(row);
    types.writeBigInt64LE(BigInt(row[11]),i*8);
  }
  const total=rows.length*4,files=[TMDATA,
    {name:'CUBETYPE.BIN',bytes:types},{name:'CUBEMAP.WAD',bytes},{name:'CUBEMAP.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`CUBE ${total} MAP PATHS BAD 0`)],check:`\nif (tm_cube_map_done!=1 || tm_cube_map_cases!=${total}) throw('Count');\n`};
}},
{name:'cube-real',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','CubeReal.HC');
  const data=readFileSync(resolve(game,'TMDATA.BIN')),packed=Buffer.alloc(256*8),rows=await CubeReference();
  for(let seed=0;seed<256;seed++) {
    const row=rows.find(r=>r[0]===seed&&r[1]===1&&r[2]===0&&r[3]===0&&r[4]===0);assert(row);
    packed.writeBigInt64LE(BigInt(row[11]),seed*8);
  }
  const files=[{name:'TMDATA.BIN',bytes:data},{name:'CUBER.BIN',bytes:packed}];
  return {source,files,expect:[/CUBE 282 REAL CASES BAD 0/],check:"\nif (tm_cube_real_done!=1 || tm_cube_real_cases!=282) throw('Count');\n"};
}},
{name:'damage',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const cases=[];
  for(const health of [1,100,200])for(const armor of [0,1,50,200])
    for(const type of [0,1,2])for(const damage of [-1,0,1,2,3,20,99,100,999,1000,10000])
      for(const skill of [0,2])for(const guard of [0,1,2])for(const sector of [0,11]) {
        let hp=health,ar=armor,at=type,count=0;
        if(damage>=0) {
          let d=skill===0?damage>>1:damage;
          if(sector===11&&d>=hp)d=hp-1;
          if(!(d<1000&&guard)) {
            if(at) {
              let save=Math.floor(d/(at===1?3:2));
              if(ar<=save){save=ar;at=0;}
              ar-=save;d-=save;
            }
            hp-=d;count=Math.min(d,100);
          }
        }
        cases.push([health,armor,type,damage,skill,guard===1?1:0,guard===2?1:0,sector,
          hp,ar,at,count,hp<=0?1:0,(hp<=0?14:56)*65536]);
      }
  const records=Buffer.alloc(8+cases.length*112);records.writeBigInt64LE(BigInt(cases.length));
  cases.flat().forEach((n,i)=>records.writeBigInt64LE(BigInt(n),8+i*8));
  const badMass=Buffer.from(bytes);badMass.writeInt32LE(0,32+967*28+18*4);
  const total=cases.length+20;
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC')+'\n'+
    T('Rooms.HC','Damage.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'DAMAGE.BIN',bytes:records},{name:'BADMASS.BIN',bytes:badMass}];
  return {source,files,expect:[new RegExp(`DAMAGE ${total} CASES BAD 0`)],vars:{tm_damage_done:1,tm_damage_cnt:total}};
}},
{name:'door',timeout:180,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),cases=[];
  // State/time expectations from the pinned T_VerticalDoor with empty-space planes.
  for(let type=0;type<8;type++) {
    const closing=[1,2,7].includes(type),initial=closing?128*65536:0;
    const count=[300,1250,80,80,10800,220,24,24][type];
    let height=initial,dir=closing?-1:1,delay=0,active=1,kind=type;
    let sounds=type===4?0:1,last=closing?(type===7?89:21):(type>=5?88:20);
    if(type===4){dir=2;delay=10500;last=0;}
    const speed=(type>=5?8:2)*65536,top=128*65536;
    const sound=open=>{sounds++;last=kind>=5?(open?88:89):(open?20:21);};
    cases.push(type,initial,count);
    for(let tic=0;tic<count;tic++) {
      if(active)switch(dir) {
        case 0:
          if(--delay===0){dir=kind===1?1:-1;sound(dir===1);}break;
        case 2:
          if(--delay===0){dir=1;kind=0;sound(true);}break;
        case -1:
          height-=speed;
          if(height<0){height=0;if(kind===1){dir=0;delay=1050;}
            else {active=0;if(kind===5||kind===7)sound(false);}}
          break;
        case 1:
          height+=speed;
          if(height>top){height=top;if(kind===0||kind===5){dir=0;delay=150;}else active=0;}
          break;
      }
      cases.push(height,active,active?kind:-1,active?dir:0,active?delay:0,sounds,last);
    }
  }
  const records=Buffer.alloc(cases.length*8);cases.forEach((n,i)=>records.writeBigInt64LE(BigInt(n),i*8));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC','TmSector.HC','TmDoor.HC')+'\n'+
    T('Rooms.HC','Door.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'DOORS.BIN',bytes:records}];
  return {source,files,expect:[/DOOR 14873 CASES BAD 0/],vars:{tm_door_done:1,tm_door_cnt:14873}};
}},
{name:'effect',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Effect.HC');
  const files=[TMDATA];
  return {source,files,expect:[/EFFECT 19 REAL CASES BAD 0/],check:"\nif (tm_effect_real_done!=1 || tm_effect_real_cases!=19) throw('Count');\n"};
}},
{name:'effect-decisions',timeout:180,build:async()=>{
  const rows=await EffectReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && name!=='TmEffect');
  source+='\n'+T('EffectProbe.HC')+
    '\n#define EnemyChase TmEffectChase\n#define ActorRadius TmEffectRadius\n'+
    G('TmEffect.HC')+'\n'+
    T('Rooms.HC','EffectDecisions.HC');
  const files=[TMDATA,{name:'EFFECT.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`EFFECT ${rows.length} DECISIONS BAD 0`)],vars:{tm_effect_done:1,tm_effect_cases:rows.length}};
}},
{name:'ending',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Ending.HC');
  const files=[TMDATA];
  return {source,files,expect:[/ENDING 9 REAL CASES BAD 0/],check:"\nif (tm_end_real_done!=1 || tm_end_real_cases!=9) throw('Count');\n"};
}},
{name:'ending-decisions',timeout:180,build:async()=>{
  const rows=await EndingReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && name!=='TmBoss');
  source+='\n'+T('EndingProbe.HC')+
    '\n#define WorldSpawn TmEndSpawn\n'+
    G('TmBoss.HC')+'\n'+
    T('Rooms.HC','EndingDecisions.HC');
  const files=[TMDATA,{name:'ENDING.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`ENDING ${rows.length} DECISIONS BAD 0`)],vars:{tm_end_done:1,tm_end_cases:rows.length}};
}},
{name:'enemy',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Enemy.HC');
  const files=[TMDATA];
  return {source,files,expect:[/ENEMY 21 REAL CASES BAD 0/],check:"\nif (tm_enemy_real_done!=1 || tm_enemy_real_cases!=21) throw('Count');\n"};
}},
{name:'enemy-decisions',timeout:180,build:async()=>{
  const rows=await EnemyReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && !['TmEnemy','TmChase','TmCombat','TmEffect','TmVile','TmBrain'].includes(name));
  source+='\n'+T('EnemyProbe.HC')+
    '\n#define ActorSight TmEnemySight\n#define AngleFrom TmEnemyAngle\n#define ActorState TmEnemyState\n'+
    G('TmEnemy.HC')+
    '\n'+
    T('Rooms.HC','EnemyDecisions.HC');
  const files=[TMDATA,{name:'ENEMY.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`ENEMY ${rows.length} DECISIONS BAD 0`)],vars:{tm_enemy_done:1,tm_enemy_cases:rows.length}};
}},
{name:'fat',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Fat.HC');
  const data=readFileSync(resolve(game,'TMDATA.BIN')),rnd=data.subarray(-256),rows=[];
  const trig=32+967*28+137*92+138*4+109*8,sine=n=>data.readInt32LE(trig+n*4);
  const fixed=(a,b)=>Number(BigInt.asIntN(32,BigInt(a)*BigInt(b)>>16n));
  const type=9,off=32+967*28+type*92,speed=data.readInt32LE(off+15*4),state=data.readInt32LE(off+4);
  for(const n of [1,2,3])for(const shadow of [0,262144])for(const seed of [0,1,63,127,255])for(const z of [-40*65536,0,60*65536]) {
    let index=seed;const rand=()=>rnd[index=(index+1)&255];
    let actorAngle=0;if(shadow){const first=rand();actorAngle=((first-rand())*2097152)>>>0;}
    actorAngle=(actorAngle+(n===1?0x8000000:n===2?-0x8000000:0))>>>0;
    const missiles=[];
    for(let j=0;j<2;j++) {
      const look=rand()&3,soundRng=index;let angle=0;
      if(shadow){const first=rand();angle=((first-rand())*1048576)>>>0;}
      let vx=fixed(speed,sine((angle>>>19)+2048)),vy=fixed(speed,sine(angle>>>19));
      const vz=Math.trunc(z/6),x=-64*65536+(vx>>1),y=vy>>1,pz=32*65536+(vz>>1);
      const tics=Math.max(1,data.readInt32LE(32+state*28+8)-(rand()&3));
      const delta=n===3?(j?0x4000000:-0x4000000):(j?(n===1?0x8000000:-0x10000000):0);
      if(delta){angle=(angle+delta)>>>0;vx=fixed(speed,sine((angle>>>19)+2048));vy=fixed(speed,sine(angle>>>19));}
      missiles.push(angle,vx,vy,vz,x,y,pz,tics,look,soundRng);
    }
    rows.push([n,shadow,seed,z,actorAngle,index,...missiles]);
  }
  const values=[rows.length,...rows.flat()],packed=Buffer.alloc(values.length*8);
  values.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  const total=rows.length+12,files=[{name:'TMDATA.BIN',bytes:data},{name:'FATREAL.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`FAT ${total} REAL CASES BAD 0`)],check:`\nif (tm_fat_real_done!=1 || tm_fat_real_cases!=${total}) throw('Count');\n`};
}},
{name:'fat-decisions',timeout:180,build:async()=>{
  const rows=await FatReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && !['TmEnemy','TmChase','TmCombat','TmEffect','TmVile','TmBrain'].includes(name));
  source+='\n'+T('FatProbe.HC')+
    '\n#define AngleFrom TmFatAngle\n#define ActorMissileNew TmFatMissile\n'+
    G('TmEnemy.HC','TmCombat.HC')+'\n'+
    T('Rooms.HC','FatDecisions.HC');
  const files=[TMDATA,{name:'FAT.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`FAT ${rows.length} DECISIONS BAD 0`)],vars:{tm_fat_done:1,tm_fat_cases:rows.length}};
}},
{name:'finale',iters:8000,build:async()=>{
  const {bytes}=await FinaleReference();
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=ToomText(()=>true,read)+'\n'+
    T('Finale.HC');
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    referenceSha256=hash(bytes),files=[{name:'FINALE.BIN',bytes}];
  return {source,files,expect:[/FINALE 120 CASES 180000 TICS 64 FAULTS BAD 0/],check:"\nif (!tm_final_done || tm_final_cases!=120 || tm_final_ticks!=180000 || tm_final_faults!=64) throw('Count');\n",info:{referenceSha256}};
}},
{name:'finale-alloc',timeout:180,iters:8000,build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=T('LoadProbe.HC')+
    '\n#define MAlloc TmLoadAlloc\n#define CAlloc TmLoadCAlloc\n#define FOpen TmLoadOpen\n#define FClose TmLoadClose\n#define FileRead TmLoadRead\n#define FBlkRead TmLoadBlocks\n'+
    ToomText(()=>true,read)+'\n'+
    T('FinaleAlloc.HC');
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()}],assetSha256=hash(files[0].bytes);
  return {source,files,expect:[/FINALE ALLOC 187 CASES 181 FAULTS BAD 0/],check:"\nif (!tm_final_alloc_done || tm_final_alloc_cases!=187 || tm_final_alloc_faults!=181) throw('Count');\n",info:{assetSha256}};
}},
{name:'finale-gr',timeout:180,iters:8000,build:async()=>{
  const reference=await FinaleDrawReference(),header=Buffer.alloc(8);header.writeBigInt64LE(BigInt(reference.scenes.length));
  const bytes=Buffer.concat([header,...reference.scenes.flatMap(s=>{
    const row=Buffer.alloc(48);[s.phase,s.episode,s.map,s.stage,s.tic,s.sounds].forEach((n,i)=>row.writeBigInt64LE(BigInt(n),i*8));
    return [row,s.pixels];
  })]);
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=ToomText(()=>true,read)+'\n'+
    T('FinaleGr.HC');
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    referenceSha256=hash(bytes),assetHashes=reference.wads.map(hash),referenceSourceSha256=reference.sourceSha256,
    files=[{name:'PHASE1.WAD',bytes:reference.wads[0]},{name:'PHASE2.WAD',bytes:reference.wads[1]},{name:'ENDGR.BIN',bytes}];
  return {source,files,expect:[/FINALE GR 154 CASES 9856000 PIXELS BAD 0/],check:"\nif (!tm_final_gr_done || tm_final_gr_cases!=154 || tm_final_gr_pixels!=9856000) throw('Count');\n",info:{referenceSha256,referenceSourceSha256,assetHashes}};
}},
{name:'finale-play',timeout:180,iters:16000,build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1'),
    hook="Bool tm_final_next_fail=FALSE;\nU8 *TmFinaleNextAlloc(I64 size)\n{\n  if (tm_final_next_fail) throw('NextFail');\n  return CAlloc(size);\n}\n",
    source=T('LoadProbe.HC')+'\n'+hook+
      '\n#define MAlloc TmLoadAlloc\n#define CAlloc TmLoadCAlloc\n#define FOpen TmLoadOpen\n#define FClose TmLoadClose\n#define FileRead TmLoadRead\n#define FBlkRead TmLoadBlocks\n'+
      ToomIncludes(read).map(ToomFile).map(n=>{
        const s=read(n);
        return n==='TmLevel.HC'?s.replace('tmpl=CAlloc(sizeof(Level))','tmpl=TmFinaleNextAlloc(sizeof(Level))'):s;
      }).join('\n')+'\n'+['TmOverlay.HC','TmScreen.HC','TmPlay.HC'].map(read).join('\n')+'\n'+
      T('FinalePlay.HC'),
    hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    files=[{name:'PHASE1.WAD',bytes:FreedoomRead()},
      {name:'PHASE2.WAD',bytes:readFileSync(resolve(root,'Demo/Games/Toom/Test/.assets/freedoom-0.13.0-phase2.wad'))},
      TMDATA],
    assetHashes=Object.fromEntries(files.map(f=>[f.name,hash(f.bytes)]));
  assert.equal(assetHashes['PHASE2.WAD'],'a8772e088847032510d97ba2312406a6998f21cbab44d4ff10696faa9c0ecd4b');
  return {source,files,expect:[/FINALE PLAY 21 CASES BAD 0/],check:"\nif (!tm_final_play_done || tm_final_play_cases!=21) throw('Count');\n",info:{assetHashes}};
}},
{name:'fire',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Fire.HC');
  const files=[TMDATA];
  return {source,files,expect:[/FIRE 36 REAL CASES BAD 0/],check:"\nif (tm_fire_real_done!=1 || tm_fire_real_cases!=36) throw('Count');\n"};
}},
{name:'fire-decisions',timeout:180,build:async()=>{
  const rows=await FireReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && name!=='TmVile');
  source+='\n'+T('FireProbe.HC')+
    '\n#define EnemyFace TmFireFace\n#define EnemySnd TmFireSound\n'+
    '#define ActorSight TmFireSight\n#define WorldSpawn TmFireSpawn\n'+
    '#define ActorDamage TmFireDamage\n#define ActorRadius TmFireRadius\n'+
    G('TmVile.HC')+'\n'+
    T('Rooms.HC','FireDecisions.HC');
  const files=[TMDATA,{name:'FIRE.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`FIRE ${rows.length} DECISIONS BAD 0`)],vars:{tm_fire_done:1,tm_fire_cases:rows.length}};
}},
{name:'floor',timeout:180,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),cases=[];
  let steps=0;
  for(let type=0;type<12;type++)for(const old of [-513,-32,0,48])
   for(const near of [-768,-16,16,64])for(const ceiling of [64,128])for(const nearCeil of [64,192]) {
    let dest=old,direction=1,speed=1,changed=false;
    switch(type) {
      case 0:direction=-1;dest=near;break;
      case 1:direction=-1;dest=Math.min(old,near);break;
      case 2:direction=-1;dest=near+(near===old?0:8);speed=4;break;
      case 3:dest=Math.min(ceiling,nearCeil);break;
      case 4:dest=Math.min(ceiling,nearCeil)-8;break;
      case 5:speed=4;
      case 6:dest=near>old?near:old;break;
      case 7:dest=old+24;break;
      case 8:dest=old+512;break;
      case 9:dest=old+24;changed=true;break;
      case 10:dest=old+24;break;
      case 11:direction=-1;dest=Math.min(old,near);changed=near<=old;break;
    }
    const count=Math.max(1,Math.floor(direction*(dest-old)/speed)+1);steps+=count;
    cases.push([type,old*65536,near*65536,ceiling*65536,nearCeil*65536,
      direction,speed*65536,dest*65536,count,+changed]);
   }
  const records=Buffer.alloc(8+cases.length*80);records.writeBigInt64LE(BigInt(cases.length));
  cases.flat().forEach((n,i)=>records.writeBigInt64LE(BigInt(n),8+i*8));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmGr.HC','TmTex.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC','TmSector.HC','TmFloor.HC')+'\n'+
    T('Rooms.HC','Floor.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'FLOORS.BIN',bytes:records}];
  return {source,files,expect:[new RegExp(`FLOOR ${cases.length} CASES ${steps} TICS BAD 0`)],vars:{tm_floor_done:1,tm_floor_cnt:cases.length,tm_floor_tics:steps}};
}},
{name:'floor-links',build:async()=>{
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmGr.HC','TmTex.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC','TmSector.HC','TmFloor.HC')+'\n'+
    T('Rooms.HC','FloorLinks.HC');
  return {source,files:[],expect:[/FLOOR LINKS 607 CASES BAD 0/],vars:{tm_floor_links_done:1,tm_floor_links_cnt:607}};
}},
{name:'hazard',timeout:180,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),randomTable=bytes.subarray(-256);
  const records=[384];
  for(const original of [4,5,7,9,11,16])for(const boots of [0,1])for(const originalGod of [0,1])
  for(const airborne of [0,1])for(const seed of [0,1,64,255])for(const skill of [0,2]) {
    const initialHealth=original===11?40:1000;
    let special=original,god=originalGod,health=initialHealth,random=seed,secrets=3,exits=0,damageCount=0;
    const rnd=()=>randomTable[random=(random+1)&255];
    records.push(original,boots,originalGod,airborne,seed,skill,128,initialHealth);
    for(let tic=0;tic<128;tic++) {
      if(!airborne) {
        let damage=0;
        if(special===5&&!boots)damage=10;
        if(special===7&&!boots)damage=5;
        if([4,16].includes(special)&&(!boots||rnd()<5))damage=20;
        if(special===9){secrets++;special=0;}
        if(special===11){god=0;damage=20;}
        if(damage&&!(tic&31)) {
          if(!skill)damage>>=1;
          if(special===11&&damage>=health)damage=health-1;
          if(!god){health-=damage;damageCount=Math.min(100,damageCount+damage);rnd();}
        }
        if(special===11&&health<=10)exits++;
      }
      records.push(health,random,special,god,secrets,exits,damageCount);
    }
  }
  const packed=Buffer.alloc(records.length*8);records.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  const source=ToomText()+'\n'+
    T('Rooms.HC','Hazard.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'HAZARD.BIN',bytes:packed}];
  return {source,files,expect:[/HAZARD 391 CASES 49152 TICS BAD 0/],vars:{tm_hazard_done:1,tm_hazard_cases:391,tm_hazard_tics:49152}};
}},
{name:'impact',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmAttack.HC','TmDamage.HC','TmItems.HC','TmImpact.HC')+'\n'+
    T('Rooms.HC','Impact.HC');
  const files=[{name:'TMDATA.BIN',bytes}];
  return {source,files,expect:[/IMPACT 18 CASES BAD 0/],vars:{tm_impact_done:1,tm_impact_cnt:18}};
}},
{name:'input',build:async()=>{
  const {rows,reference}=await InputReference(),packed=pack(rows);
  const buttons=[...G('TmWeapon.HC').matchAll(/^#define TM_BTF_.*$/gm)].map(m=>m[0]);
  assert.equal(buttons.length,2);
  const source=G('TmData.HH')+'\n'+buttons.join('\n')+'\n'+
    G('TmInput.HC')+'\n'+
    T('Input.HC');
  const files=[{name:'INPUT.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`INPUT ${rows.length} COMMANDS 276 BITMAPS BAD 0`)],check:`\nif (tm_input_done!=1 || tm_input_cases!=${rows.length} || tm_input_keys!=276) throw('Count');\n`,info:{reference}};
}},
{name:'intermission',build:async()=>{
  const {bytes}=await IntermissionReference();
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=ToomText(()=>true,read)+'\n'+
    T('Intermission.HC');
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    referenceSha256=hash(bytes),files=[{name:'INTER.BIN',bytes}];
  return {source,files,expect:[/INTERMISSION 144 CASES 92160 TICS BAD 0/],check:"\nif (!tm_im_done) throw('Count');\n",info:{referenceSha256}};
}},
{name:'intermission-alloc',timeout:180,iters:16000,build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1'),
    source=T('LoadProbe.HC')+
      '\n#define MAlloc TmLoadAlloc\n#define CAlloc TmLoadCAlloc\n#define FOpen TmLoadOpen\n#define FClose TmLoadClose\n#define FileRead TmLoadRead\n#define FBlkRead TmLoadBlocks\n'+
      ToomText(()=>true,read)+'\n'+T('IntermissionAlloc.HC'),
    hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()}],assetSha256=hash(files[0].bytes);
  return {source,files,expect:[/INTERMISSION ALLOC \d+ CASES \d+ FAULTS BAD 0/],check:"\nif (!tm_im_alloc_done || tm_im_alloc_cases<100 || tm_im_alloc_faults!=tm_im_alloc_cases-6) throw('Count');\n",info:{assetSha256}};
}},
{name:'intermission-gr',timeout:180,iters:16000,build:async()=>{
  const reference=await IntermissionDrawReference(),cases=reference.scenes.length,header=Buffer.alloc(8);
  header.writeBigInt64LE(BigInt(cases));
  const bytes=Buffer.concat([header,...reference.scenes.flatMap(s=>{
    const row=Buffer.alloc(128);[...s.row,s.result].forEach((n,i)=>row.writeBigInt64LE(BigInt(n),i*8));
    return [row,s.pixels];
  })]);
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1'),
    source=ToomText(()=>true,read)+'\n'+T('IntermissionGr.HC'),
    hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    referenceSha256=hash(bytes),referenceSourceSha256=reference.sourceSha256,assetHashes=reference.wads.map(hash),
    files=[{name:'PHASE1.WAD',bytes:reference.wads[0]},{name:'PHASE2.WAD',bytes:reference.wads[1]},
      {name:'IMGR.BIN',bytes}];
  return {source,files,expect:[new RegExp(`INTERMISSION GR ${cases} CASES ${cases*64000} PIXELS BAD 0`)],check:`\nif (!tm_im_gr_done || tm_im_gr_cases!=${cases}) throw('Count');\n`,info:{referenceSha256,referenceSourceSha256,assetHashes,cases}};
}},
{name:'io',timeout:180,only:'qemu',warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),records=[];
  let rng=0x31415926;
  const next=()=>rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  const add=(offset,size)=>{
    let hash=2166136261;
    for(const b of bytes.subarray(offset,offset+size))hash=Math.imul(hash^b,16777619)>>>0;
    records.push([offset,size,hash]);
  };
  // Reopening the cached first cluster used to repeat it during a larger read.
  for(const l of lumps)if(l.size>=8&&l.size<=16384&&l.start%512===0)add(l.start,l.size);
  for(let i=0;i<512;i++) {const size=8+next()%16377;add(next()%(bytes.length-size),size);}
  const expected=Buffer.alloc(records.length*12);records.flat().forEach((n,i)=>expected.writeUInt32LE(n,i*4));
  const source=G('TmGlbls.HH','TmWad.HC')+`
U0 TmIoTest()
{
  I64 i,j,pass,offset,size,hash,bad=0;
  U8 *mem=MAlloc(16384+128),*buf=mem+64;
  U32 *expected=FileRead("C:/ORACLE/RANGES.BIN");
  Wad *tmpw=WadNew("C:/ORACLE/FREEDOOM.WAD");
  if (!tmpw || !expected) throw('Files');
  MemSet(mem,0xA5,16384+128);
  for (i=0;i<${records.length};i++) {
    offset=expected[i*3]; size=expected[i*3+1];
    MemSet(mem,0xA5,16384+128);
    if (!WadRead(tmpw,buf,offset,8)) throw('Header');
    for (j=0;j<64;j++)
      if (mem[j]!=0xA5 || buf[8+j]!=0xA5) throw('Guard');
    for (pass=0;pass<2;pass++) {
      MemSet(mem,0xA5,16384+128);
      if (!WadRead(tmpw,buf,offset,size)) throw('Read');
      hash=2166136261;
      for (j=0;j<size;j++) hash=(hash^buf[j])*16777619&0xFFFFFFFF;
      if (hash!=expected[i*3+2]) {
        if (bad<8) "BAD %d OFFSET %d SIZE %d PASS %d\\n",i,offset,size,pass;
        bad++;
      }
      for (j=0;j<64;j++)
        if (mem[j]!=0xA5 || buf[size+j]!=0xA5) throw('Guard');
    }
  }
  if (WadRead(tmpw,buf,-1,8) || WadRead(tmpw,buf,tmpw->size-4,8))
    throw('Range');
  "RANGES ${records.length} READS ${records.length*3} BAD %d SPC %d\\n",bad,tmpw->file->dv->spc;
  WadDel(tmpw); Free(mem); Free(expected);
  if (bad) throw('Bytes');
}
TmIoTest;
`;
  return {source,files:[
  {name:'FREEDOOM.WAD',bytes},{name:'RANGES.BIN',bytes:expected}],expect:[/RANGES \d+ READS \d+ BAD 0/]};
}},
{name:'items',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const definitions=Object.fromEntries([...readFileSync(resolve(root,'Demo/Games/Toom/TmData.HH'),'ascii')
    .matchAll(/^#define (TM_\w+)\s+(-?\d+)$/gm)].map(m=>[m[1],Number(m[2])]));
  const clips=[10,4,20,1],maxima=[200,50,300,50],cases=[];
  for(const skill of [0,2,4])for(const ready of [0,1,2,5])for(const owned of [3,511])
    for(let type=0;type<4;type++)for(const scale of [1,2]) {
      const max=maxima[type]*scale;
      for(const old of [0,max-1,max])for(const loads of [0,1,2,5]) {
        let count=old,pending=definitions.TM_WP_NOCHANGE,ok=old<max;
        if(ok) {
          const n=(loads?loads*clips[type]:Math.floor(clips[type]/2))*(skill===0||skill===4?2:1);
          count=Math.min(old+n,max);
          if(!old) {
            if(type===0&&ready===0)pending=owned&8?3:1;
            if(type===1&&ready<=1&&(owned&4))pending=2;
            if(type===2&&ready<=1&&(owned&32))pending=5;
            if(type===3&&ready===0&&(owned&16))pending=4;
          }
        }
        cases.push([skill,ready,owned,type,old,max,loads,ok?1:0,count,pending]);
      }
    }
  const records=Buffer.alloc(8+cases.length*80);records.writeBigInt64LE(BigInt(cases.length));
  cases.flat().forEach((n,i)=>records.writeBigInt64LE(BigInt(n),8+i*8));
  const total=cases.length+52;
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmItems.HC')+'\n'+
    T('Rooms.HC','Items.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'AMMO.BIN',bytes:records}];
  return {source,files,expect:[new RegExp(`ITEMS ${total} CASES BAD 0`)],vars:{tm_items_done:1,tm_items_cnt:total}};
}},
{name:'level',build:async()=>{
  const source=ToomText(name=>name!=='TmLevel')+'\n'+
    [G('TmLevel.HC')].join('\n')+'\n'+
    T('Level.HC');
  const files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA];
  return {source,files,expect:[/LEVEL 20 CASES BAD 0/],check:"\nif (tm_level_done!=1 || tm_level_cases!=20) throw('Count');\n"};
}},
{name:'level-alloc',timeout:240,build:async()=>{
  const read=name=>process.env.GAME_REF?execFileSync('git',['show',`${process.env.GAME_REF}:Demo/Games/Toom/${name}`],{cwd:root,encoding:'latin1'}):readFileSync(resolve(game,name),'latin1');
  const source=T('LoadProbe.HC')+'\n#define MAlloc TmLoadAlloc\n#define CAlloc TmLoadCAlloc\n#define FOpen TmLoadOpen\n#define FClose TmLoadClose\n#define FileRead TmLoadRead\n#define FBlkRead TmLoadBlocks\n'+ToomText(name=>name!=='TmLevel',read)+'\n'+
    [G('TmLevel.HC')].join('\n')+'\n'+
    T('LevelAlloc.HC');
  const files=[{name:'BAD.WAD',bytes:Buffer.alloc(12)},{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA];
  return {source,files,expect:[/LEVEL ALLOC \d+ CASES \d+ FAULTS BAD 0/],check:"\nif (tm_level_alloc_done!=1 || tm_level_alloc_cases!=tm_level_alloc_faults+3) throw('Count');\n"};
}},
{name:'level-maps',timeout:180,build:async()=>{
  const phase1=FreedoomRead(),{bytes:phase2}=await BrainMaps(),data=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const types=Array.from({length:137},(_,i)=>({number:data.readInt32LE(32+967*28+i*92),flags:data.readUInt32LE(32+967*28+i*92+84)}));
  const rows=[];
  for(const [phase,bytes]of [[1,phase1],[2,phase2]]) {
    const lumps=WadRead(bytes);
    for(let i=0;i<lumps.length;i++)if(phase===1?/^E[1-4]M[1-9]$/.test(lumps[i].name):/^MAP\d\d$/.test(lumps[i].name)) {
      const map=MapRead(lumps,i),episode=phase===1?Number(map.name[1]):1,num=Number(map.name.slice(3));
      let actors=0,kills=0,items=0,players=0;
      for(const [,,,type,flags]of map.things) {
        if(type===1)players=1;
        else if((flags&2)&&!(flags&16)&&!(type>=2&&type<=4)&&type!==11) {
          const info=types.find(t=>t.number===type);assert(info,`${map.name}: unknown thing ${type}`);
          actors++;if(info.flags&0x400000)kills++;if(info.flags&0x800000)items++;
        }
      }
      assert.equal(players,1);actors+=players;
      rows.push([phase,episode,num,actors,kills,items,map.sectors.filter(s=>s.special===9).length,
        phase===1?episode:num<12?1:num<21?2:3]);
    }
  }
  assert.equal(rows.length,68);
  const packed=Buffer.alloc(8+rows.length*64);packed.writeBigInt64LE(BigInt(rows.length));
  rows.flat().forEach((n,i)=>packed.writeBigInt64LE(BigInt(n),8+i*8));
  const source=ToomText(name=>name!=='TmLevel')+'\n'+
    G('TmLevel.HC')+'\n'+T('LevelMaps.HC');
  const files=[{name:'PHASE1.WAD',bytes:phase1},{name:'PHASE2.WAD',bytes:phase2},{name:'TMDATA.BIN',bytes:data},{name:'LVLMAPS.BIN',bytes:packed}];
  const sourceSha256=createHash('sha256').update(Buffer.from(source,'latin1')).digest('hex'),assetHashes=Object.fromEntries(files.map(f=>[f.name,createHash('sha256').update(f.bytes).digest('hex')]));
  return {source,files,expect:[/LEVEL MAPS 68 ACTORS \d+ BAD 0/],check:"\nif (tm_level_map_done!=1 || tm_level_map_cases!=68) throw('Count');\n",info:{assetHashes},qemu:r=>{
      const trace=[...r.out.matchAll(/LEVEL MAP (\d+) (\d+) (\d+) ACTORS (\d+) RNG (\d+) HASH (\d+)/g)].map(m=>m.slice(1).map(Number));
      assert.equal(trace.length,68);return {trace};
    },hemu:async(h,ref)=>{
      await h.Exec('I64 tm_trace_size;U8 *tm_trace_bytes=FileRead("C:/ORACLE/LVLTRACE.BIN",&tm_trace_size);');
      const ptr=h.gx.rd64(h.gx.varFind('tm_trace_bytes')),size=h.gx.rd64(h.gx.varFind('tm_trace_size'));
      assert(ptr);assert.equal(size,68*6*8);
      const bytes=Buffer.from(h.gx.rdBytes(ptr,size)),trace=Array.from({length:68},(_,i)=>Array.from({length:6},(_,j)=>Number(bytes.readBigInt64LE((i*6+j)*8))));
      await h.Exec('Free(tm_trace_bytes);');
      if(ref){assert.deepEqual(assetHashes,ref.assetHashes);assert.deepEqual(trace,ref.trace);}
      return {trace};
    }};
}},
{name:'light',timeout:180,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),randomTable=bytes.subarray(-256);
  const records=[200];let seed=0;
  // Timelines from pinned p_lights.c, including external light changes during cycles.
  for(const special of [1,2,3,4,8,12,13,17])for(const high of [0,8,32,128,255])for(const neighbor of [0,8,16,128,255]) {
    let random=(seed++*43)&255,light=high,low=Math.min(high,neighbor),tics=0,direction=-1,dark=0;
    const initial=random,rnd=()=>randomTable[random=(random+1)&255];
    let kind='strobe',retained=0;
    if(special===1){kind='flash';tics=(rnd()&64)+1;}
    else if(special===8)kind='glow';
    else if(special===17){kind='fire';low+=16;tics=4;}
    else {if(low===high)low=0;dark=[2,4,13].includes(special)?15:35;tics=special>=12?1:(rnd()&7)+1;if(special===4)retained=4;}
    records.push(special,high,neighbor,initial,257);
    for(let tic=0;tic<=256;tic++) {
      if(tic) {
        if(tic===31)light=255;if(tic===79)light=0;
        if(kind==='glow') {
          if(direction<0){light-=8;if(light<=low){light+=8;direction=1;}}
          else {light+=8;if(light>=high){light-=8;direction=-1;}}
        } else if(--tics===0) {
          if(kind==='flash'){if(light===high){light=low;tics=(rnd()&7)+1;}else {light=high;tics=(rnd()&64)+1;}}
          else if(kind==='strobe'){if(light===low){light=high;tics=5;}else {light=low;tics=dark;}}
          else {const amount=(rnd()&3)*16;light=light-amount<low?low:high-amount;tics=4;}
        }
      }
      records.push(light,low,high,tics,direction,dark,random,retained);
    }
  }
  const packed=Buffer.alloc(records.length*8);records.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  const source=ToomText()+'\n'+
    T('Rooms.HC','Light.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'LIGHTS.BIN',bytes:packed}];
  return {source,files,expect:[/LIGHT 209 CASES 51200 TICS BAD 0/],vars:{tm_light_done:1,tm_light_cases:209,tm_light_tics:51200}};
}},
{name:'light-map',timeout:180,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),data=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),
    randomTable=data.subarray(-256),names=Array.from({length:36},(_,i)=>`E${1+Math.floor(i/9)}M${1+i%9}`);
  const records=[];let lights=0,sectors=0;
  for(const [index,name] of names.entries()) {
    const map=MapRead(lumps,lumps.findIndex(l=>l.name===name)),neighbors=map.sectors.map(()=>new Set());
    for(const line of map.lines)if((line[2]&4)&&line[6]!==65535) {
      const a=map.sides[line[5]].sector,b=map.sides[line[6]].sector;
      if(a!==b){neighbors[a].add(b);neighbors[b].add(a);}
    }
    let random=index*7&255;const rnd=()=>randomTable[random=(random+1)&255],rows=[],specials=[];
    for(const [i,sector] of map.sectors.entries()) {
      const special=sector.special,high=sector.light;
      let low=Math.min(high,...[...neighbors[i]].map(n=>map.sectors[n].light)),kind=-1,tics=0,dark=0;
      if(special===1){kind=0;tics=(rnd()&64)+1;}
      else if([2,3,4,12,13].includes(special)) {
        kind=1;if(low===high)low=0;dark=[2,4,13].includes(special)?15:35;tics=special>=12?1:(rnd()&7)+1;
      } else if(special===8)kind=2;
      else if(special===17){kind=3;low+=16;tics=4;}
      specials.push(kind<0||special===4?special:0);
      if(kind>=0)rows.push(i,kind,low,high,tics,dark,-1);
    }
    records.push(map.sectors.length,rows.length/7,random,...specials,...rows);
    lights+=rows.length/7;sectors+=map.sectors.length;
  }
  const packed=Buffer.alloc(records.length*8);records.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  let source=ToomText();
  source+=`
U8 *tm_lightmap_names="${names.join('')}";
I64 tm_lightmap_cnt=0,tm_lightmap_sectors=0,tm_lightmap_done=0;
U0 TmLightMaps()
{
  I64 *body=FileRead("C:/ORACLE/LIGHTMAP.BIN"),*row=body,i,j,n,random;
  Wad *wad=WadNew("C:/ORACLE/FREEDOOM.WAD");
  GameData *data=GameDataNew("C:/ORACLE/TMDATA.BIN");
  Map *map;
  World *world;
  Motion *motion;
  Sectors *sectors;
  Lights *lights;
  Light *light;
  U8 name[5];
  if (!body || !wad || !data) throw('Files');
  name[4]=0;
  for (i=0;i<36;i++) {
    MemCpy(name,tm_lightmap_names+i*4,4); map=MapNew(wad,name);
    if (!map || map->sector_cnt!=row[0]) throw('Map');
    n=row[1]; random=row[2]; row+=3;
    world=WorldNew(map,data); world->random=i*7&255;
    motion=MotionNew(world); sectors=SectorsNew(motion); lights=LightsNew(sectors);
    LightsInit(lights);
    if (world->random!=random) throw('Random');
    for (j=0;j<map->sector_cnt;j++)
      if (map->sector[j].special!=*row++) throw('Special');
    tm_lightmap_sectors+=map->sector_cnt;
    light=lights->first;
    for (j=0;j<n;j++,row+=7) {
      if (!light || light->sector!=row[0] || light->kind!=row[1] ||
            light->low!=row[2] || light->high!=row[3] ||
            light->tics!=row[4] || light->dark!=row[5] ||
            light->direction!=row[6]) throw('Light');
      light=light->next; tm_lightmap_cnt++;
    }
    if (light) throw('Extra');
    LightsDel(lights); SectorsDel(sectors); MotionDel(motion);
    WorldDel(world); MapDel(map);
  }
  Free(body); GameDataDel(data); WadDel(wad); tm_lightmap_done=1;
  "LIGHTMAP %d LIGHTS %d SECTORS BAD 0\\n",tm_lightmap_cnt,tm_lightmap_sectors;
}
TmLightMaps;
`;
  const files=[{name:'FREEDOOM.WAD',bytes},{name:'TMDATA.BIN',bytes:data},{name:'LIGHTMAP.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`LIGHTMAP ${lights} LIGHTS ${sectors} SECTORS BAD 0`)],vars:{tm_lightmap_done:1,tm_lightmap_cnt:lights,tm_lightmap_sectors:sectors}};
}},
{name:'load-alloc',build:async()=>{
  const read=name=>process.env.GAME_REF?execFileSync('git',['show',`${process.env.GAME_REF}:Demo/Games/Toom/${name}`],{cwd:root,encoding:'latin1'}):readFileSync(resolve(game,name),'latin1');
  const source=T('LoadProbe.HC')+'\n#define MAlloc TmLoadAlloc\n#define CAlloc TmLoadCAlloc\n#define FOpen TmLoadOpen\n#define FClose TmLoadClose\n#define FileRead TmLoadRead\n#define FBlkRead TmLoadBlocks\n'+ToomText(()=>true,read)+'\n'+
    T('LoadAlloc.HC');
  const files=[{name:'BAD.WAD',bytes:Buffer.alloc(12)},{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA];
  return {source,files,expect:[/LOAD \d+ CASES \d+ FAULTS BAD 0/],check:"\nif (tm_load_done!=1 || tm_load_cases!=tm_load_faults+19) throw('Count');\n"};
}},
{name:'map',timeout:240,only:'qemu',warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),maps=[];
  for (let i=0;i<lumps.length;i++) if (/^E[1-4]M[1-9]$/.test(lumps[i].name))
    maps.push(MapRead(lumps,i));
  assert.equal(maps.length,36);
  const queries=[];
  for (const map of maps) {
    map.first=queries.length;
    const points=map.things.map(t=>t.slice(0,2));
    for (const node of map.nodes) {
      points.push(node.origin);
      points.push([node.origin[0]+0.5,node.origin[1]-0.5]);
    }
    for (const [x,y] of points) {
      const sub=SubsectorAt(map,x,y),[count,first]=map.subsectors[sub];
      assert(count>0);
      const seg=map.segs[first],line=map.lines[seg[3]],sector=map.sides[line[5+seg[4]]].sector;
      queries.push([x,y,sub,sector]);
    }
    map.end=queries.length;
  }
  const array=(type,name,values)=>`${type} ${name}[${values.length}]={\n`+
    values.map((v,i)=>(i&&i%16===0?'\n':'')+v).join(',')+'};\n';
  let source=['TmGlbls.HH','TmWad.HC','TmMap.HC']
    .map(name=>readFileSync(resolve(root,'Demo/Games/Toom',name),'latin1')).join('\n');
  source+='F64 *tm_queries;I64 *tm_sectors;\n'+
    array('I64','tm_offsets',[...maps.map(m=>m.first),queries.length])+
    array('I64','tm_counts',maps.flatMap(m=>[m.vertices.length,m.lines.length,
      m.sides.length,m.sectors.length,m.segs.length,m.subsectors.length,
      m.nodes.length,m.things.length]));
  source+=`
U0 TmTest()
{
  I64 i,j,n,q,bad=0,peak=0,old,first,size,offset,lump_offset;
  F64 start=tS;
  U8 name[9],buf[16];
  Wad *tmpw;
  Map *tmpm;
  tm_queries=FileRead("C:/ORACLE/QUERIES.BIN");
  tm_sectors=FileRead("C:/ORACLE/SECTORS.BIN");
  if (!tm_sectors || sizeof(SectorDisk)!=26) throw('Sectors');
  if (!tm_queries) throw('Queries');
  tmpw=WadNew("C:/ORACLE/FREEDOOM.WAD");
  if (!tmpw) throw('Wad');
  if (tmpw->cnt!=${lumps.length}) throw('Lumps');
  if (tmpw->read_bytes!=12+16*tmpw->cnt) throw('Eager');
  if (WadRead(tmpw,buf,-1,1) || WadRead(tmpw,buf,0,-1) ||
        WadRead(tmpw,buf,tmpw->size,1)) throw('Bounds');
  offset=0;
  for (i=0;i<36;i++) {
    StrPrint(name,"E%dM%d",i/9+1,i%9+1);
    tmpm=MapNew(tmpw,name);
    if (!tmpm) {"REJECT %s\\n",name; throw('Map');}
    n=i*8;
    if (tmpm->vertex_cnt!=tm_counts[n++] ||
        tmpm->line_cnt!=tm_counts[n++] ||
        tmpm->side_cnt!=tm_counts[n++] ||
        tmpm->sector_cnt!=tm_counts[n++] ||
        tmpm->seg_cnt!=tm_counts[n++] ||
        tmpm->subsector_cnt!=tm_counts[n++] ||
        tmpm->node_cnt!=tm_counts[n++] ||
        tmpm->thing_cnt!=tm_counts[n++]) throw('Counts');
    for (j=tm_offsets[i];j<tm_offsets[i+1];j++) {
      q=j*4;
      if (MapSubsector(tmpm,tm_queries[q],tm_queries[q+1])!=
            tm_queries[q+2] ||
          MapSector(tmpm,tm_queries[q],tm_queries[q+1])!=tm_queries[q+3])
        bad++;
    }
    for (j=0;j<tmpm->sector_cnt;j++,offset+=5)
      if (tmpm->sector[j].floor!=tm_sectors[offset]*65536 ||
          tmpm->sector[j].ceil!=tm_sectors[offset+1]*65536 ||
          tmpm->sector[j].light!=tm_sectors[offset+2] ||
          tmpm->sector[j].special!=tm_sectors[offset+3] ||
          tmpm->sector[j].tag!=tm_sectors[offset+4]) throw('Sector');
    peak=MaxI64(peak,tmpm->bytes);
    if (!i) {
      old=tmpm->line[0].v1; tmpm->line[0].v1=0xFFFF;
      if (MapChk(tmpm)) throw('Vertex');
      tmpm->line[0].v1=old;
      old=tmpm->seg[0].side; tmpm->seg[0].side=2;
      if (MapChk(tmpm)) throw('Side');
      tmpm->seg[0].side=old;
      old=tmpm->node[0].child[0]; tmpm->node[0].child[0]=0;
      if (MapChk(tmpm)) throw('Cycle');
      tmpm->node[0].child[0]=old;
      old=tmpm->blockmap[4]; tmpm->blockmap[4]=0;
      if (MapChk(tmpm)) throw('Block');
      tmpm->blockmap[4]=old;
      first=tmpm->lump+2; size=tmpw->dir[first].size;
      tmpw->dir[first].size--;
      if (MapNew(tmpw,name)) throw('Align');
      tmpw->dir[first].size=size;
      lump_offset=tmpw->dir[first].offset;
      tmpw->dir[first].offset=tmpw->size;
      if (MapNew(tmpw,name)) throw('Range');
      tmpw->dir[first].offset=lump_offset;
    }
    MapDel(tmpm);
  }
  "MAPS 36 QUERIES ${queries.length} BAD %d PEAK %d READ %d MS %.1f\\n",
        bad,peak,tmpw->read_bytes,(tS-start)*1000;
  WadDel(tmpw);
  Free(tm_queries); Free(tm_sectors);
  if (bad) throw('BSP');
}
TmTest;
`;
  const queryBytes=Buffer.alloc(queries.length*32);
  queries.flat().forEach((value,i)=>queryBytes.writeDoubleLE(value,i*8));
  const sectorValues=maps.flatMap(m=>{const b=lumps[m.index+8].bytes;
    return m.sectors.flatMap((_,i)=>[b.readInt16LE(i*26),b.readInt16LE(i*26+2),
      b.readInt16LE(i*26+20),b.readUInt16LE(i*26+22),b.readUInt16LE(i*26+24)]);});
  const sectorBytes=Buffer.alloc(sectorValues.length*8);
  sectorValues.forEach((v,i)=>sectorBytes.writeBigInt64LE(BigInt(v),i*8));
  return {source,files:[{name:'FREEDOOM.WAD',bytes},{name:'QUERIES.BIN',bytes:queryBytes},{name:'SECTORS.BIN',bytes:sectorBytes}],expect:[new RegExp(`MAPS 36 QUERIES ${queries.length} BAD 0`)]};
}},
{name:'mask',timeout:240,warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),find=name=>lumps.findLast(l=>l.name===name),textures=[];
  const pn=find('PNAMES').bytes,pnames=Array.from({length:pn.readUInt32LE(0)},(_,i)=>pn.toString('ascii',4+i*8,12+i*8).replace(/\0.*$/s,''));
  for(const table of ['TEXTURE1','TEXTURE2']) {
    const b=find(table).bytes;
    for(let i=0;i<b.readUInt32LE(0);i++) {
      const offset=b.readUInt32LE(4+i*4),name=b.toString('ascii',offset,offset+8).replace(/\0.*$/s,''),w=b.readUInt16LE(offset+12),h=b.readUInt16LE(offset+14);
      if(!name.startsWith('MID'))continue;
      const pix=new Uint16Array(w*h).fill(256);
      for(let j=0;j<b.readUInt16LE(offset+20);j++) {
        const p=offset+22+j*10,x0=b.readInt16LE(p),y0=b.readInt16LE(p+2),patch=find(pnames[b.readUInt16LE(p+4)]).bytes;
        for(let x=0;x<patch.readUInt16LE(0);x++) {
          let at=patch.readUInt32LE(8+x*4),prev=-1;
          while(patch[at]!==255) {
            let y=patch[at];if(y<=prev)y+=prev;prev=y;
            for(let k=0;k<patch[at+1];k++) {
              const dx=x0+x,dy=y0+y+k;
              if(dx>=0&&dx<w&&dy>=0&&dy<h)pix[dy*w+dx]=patch[at+3+k];
            }
            at+=patch[at+1]+4;
          }
        }
      }
      if(pix.includes(256)&&pix.some(p=>p!==256))textures.push({name,w,h,pix});
    }
  }
  assert(textures.length>=3);textures.length=3;
  const tests=[],colormap=find('COLORMAP').bytes;
  const hash=values=>{let h=2166136261;for(const n of values)h=Math.imul(h^n,16777619)>>>0;return h;};
  function fixed(value) {
    const scaled=value*65536,low=Math.floor(scaled),fraction=scaled-low;
    return fraction<.5?low:fraction>.5?low+1:low%2===0?low:low+1;
  }
  const texel=value=>Math.floor(fixed(value)/65536);
  for(const [floor,ceil] of [[8,112],[8.25,111.5]])for(let texture=0;texture<3;texture++)for(let geometry=0;geometry<4;geometry++)for(let peg=0;peg<2;peg++)for(let scroll=0;scroll<2;scroll++) {
    let [ax,ay,bx,by]=[[80,96,80,-96],[32,96,144,-96],[0,96,128,-96],[80,-96,80,96]][geometry];
    const im=textures[texture],xoff=scroll?-23:0,yoff=scroll?19:0,origin=(peg?floor+im.h:ceil)+yoff;
    const pix=new Uint8Array(320*168).fill(77),depth=new Int32Array(320*168),lx=bx-ax,ly=by-ay,len=Math.hypot(lx,ly);
    for(let x=0;x<320;x++) {
      const dx=1,dy=-(x+.5-160)/160,den=dx*ly-dy*lx;
      const d=(ax*ly-ay*lx)/den,u=(ax*dy-ay*dx)/den;
      const visible=den<0&&d>=1&&u>=0&&u<1;
      const ya=Math.max(0,Math.ceil(84-(ceil-41)*160/d-.500000001));
      const iz=Math.min(2147483647,Math.trunc(1e8/d));
      const light=Math.max(0,Math.min(31,(ax===bx?8:12)-Math.floor(Math.min(texel(2560/d),47)/2)));
      // Horizontal texture lookup uses the ray/segment intersection; the row
      // coordinate is the renderer's documented Q16 stepping contract.
      const tx=((texel(xoff+u*len)%im.w)+im.w)%im.w;
      const v0=fixed(origin-41+(ya+.5-84)*d/160),step=fixed(d/160);
      for(let y=0;y<168;y++) {
        const at=x+y*320;depth[at]=x%13===0?4000000:x%17===0?-4000000:0;
        const wz=41+(84-y-.5)*d/160,v=Math.floor((v0+step*(y-ya))/65536);
        if(!visible||wz>ceil+1e-9||wz<=floor+1e-9||v<0||v>=im.h)continue;
        const c=im.pix[tx+v*im.w];
        if(c!==256&&iz>Math.abs(depth[at])) {pix[at]=colormap[light*256+c];depth[at]=iz;}
      }
    }
    tests.push([texture,ax,ay,bx,by,peg,xoff,yoff,hash(pix),hash(depth),floor*65536,ceil*65536]);
  }
  const names=Buffer.alloc(24);textures.forEach((t,i)=>names.write(t.name,i*8,8,'ascii'));
  const expected=Buffer.alloc(tests.length*48);tests.flat().forEach((n,i)=>expected.writeUInt32LE(n>>>0,i*4));
  let source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmGr.HC','TmTex.HC','TmPal.HC','TmDraw.HC','TmMask.HC');
  source+=`
I64 tm_mask_done=0,tm_mask_bad=0;
U0 TmMaskTest()
{
  I64 i,j,x,y,n,bad=0,ph,dh;
  U8 *names=FileRead("C:/ORACLE/NAMES.BIN");
  I32 *tests=FileRead("C:/ORACLE/TESTS.BIN");
  Wad *tmpw=WadNew("C:/ORACLE/FREEDOOM.WAD");
  Graphics *tmpg=GraphicsNew(tmpw);
  Map *tmpm=MapNew(tmpw,"E1M1");
  View *tmpv=ViewNew(tmpm,tmpg);
  Seg *tmps=tmpm->seg;
  if (!tmpv || !names || !tests) throw('Files');
  if (SampleFixed(1.0/131072.0) || SampleFixed(-1.0/131072.0) ||
        SampleFixed(3.0/131072.0)!=2 || SampleFixed(-3.0/131072.0)!=-2 ||
        SampleFixed(1.0-1.0e-12)>>16!=1 ||
        SampleFixed(-1.0-1.0e-12)>>16!=-1) throw('Q16');
  tmpv->x=tmpv->y=0; tmpv->z=41; tmpv->cs=1; tmpv->sn=0;
  tmps->v1=0; tmps->v2=1; tmps->line=0; tmps->side=0; tmps->offset=0;
  tmpm->line[0].side[0]=0; tmpm->line[0].side[1]=1;
  tmpm->side[0].sector=0; tmpm->side[1].sector=1;
  tmpm->sector[0].floor=-8*65536; tmpm->sector[0].ceil=128*65536; tmpm->sector[0].light=192;
  tmpm->sector[1].floor=8*65536; tmpm->sector[1].ceil=112*65536;
  tmpv->masked[0]=tmps; tmpv->masked_cnt=1;
  for (i=0;i<${tests.length};i++) {
    tmpm->sector[1].floor=tests[i*12+10]; tmpm->sector[1].ceil=tests[i*12+11];
    n=tests[i*12];
    MemCpy(tmpm->side[0].middle,names+n*8,8);
    tmpm->vertex[0].x=tests[i*12+1]; tmpm->vertex[0].y=tests[i*12+2];
    tmpm->vertex[1].x=tests[i*12+3]; tmpm->vertex[1].y=tests[i*12+4];
    tmpm->line[0].flags=4+tests[i*12+5]*16;
    tmpm->side[0].x=tests[i*12+6]; tmpm->side[0].y=tests[i*12+7];
    MemSet(tmpv->pix,77,320*168);
    for (y=0;y<168;y++)
      for (x=0;x<320;x++) {
        n=0; if (!(x%17)) n=-4000000;
        if (!(x%13)) n=4000000;
        tmpv->depth[x+y*320]=n;
      }
    ViewMasked(tmpv);
    ph=dh=2166136261;
    for (j=0;j<320*168;j++) {
      ph=(ph^tmpv->pix[j])*16777619&0xFFFFFFFF;
      dh=(dh^tmpv->depth[j])*16777619&0xFFFFFFFF;
    }
    if (ph!=tests(U32 *)[i*12+8] || dh!=tests(U32 *)[i*12+9]) {
      if (bad<12) "%d PIX %d/%d DEPTH %d/%d\\n",i,ph,tests(U32 *)[i*12+8],dh,tests(U32 *)[i*12+9];
      bad++;
    }
  }
  "MASKED ${tests.length} VIEWS BAD %d\\n",bad;
  ViewDel(tmpv); GraphicsDel(tmpg); MapDel(tmpm); WadDel(tmpw); Free(names); Free(tests);
  tm_mask_bad=bad;
  if (bad) throw('Masked');
  tm_mask_done=1;
}
TmMaskTest;
`;
  const files=[{name:'FREEDOOM.WAD',bytes},{name:'NAMES.BIN',bytes:names},{name:'TESTS.BIN',bytes:expected}];
  return {source,files,expect:[/MASKED 96 VIEWS BAD 0/],vars:{tm_mask_done:1,tm_mask_bad:0}};
}},
{name:'math',warn:false,build:async()=>{
  const data=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),meta=JSON.parse(readFileSync(resolve(root,'Demo/Games/Toom/data.json')));
  assert.equal(meta.format,3);
  const offset=32+meta.states*28+meta.actors*92+meta.sprites*4+meta.sounds*8;
  const sine=Array.from({length:10240},(_,i)=>data.readInt32LE(offset+i*4));
  const angle=Array.from({length:2049},(_,i)=>data.readUInt32LE(offset+40960+i*4));
  const trig=Buffer.alloc(8192*8);
  for(let i=0;i<8192;i++){trig.writeInt32LE(sine[i],i*8);trig.writeInt32LE(sine[i+2048],i*8+4);}
  const abs=n=>n<0n?-n:n,word=n=>Number(BigInt.asIntN(32,n));
  const mul=(a,b)=>word((BigInt(a)*BigInt(b))>>16n);
  const div=(a,b)=>{
    a=BigInt(a);b=BigInt(b);
    if((abs(a)>>14n)>=abs(b))return (a^b)<0n?-2147483648:2147483647;
    return Number((a*65536n)/b);
  };
  const direction=(x,y)=>{
    if(!x&&!y)return 0;
    const slope=(n,d)=>d<512?2048:Math.min(2048,Number((BigInt(n)<<3n)/(BigInt(d)>>8n)));
    const low=angle[slope(Math.min(Math.abs(x),Math.abs(y)),Math.max(Math.abs(x),Math.abs(y)))];
    let a;
    if(x>=0&&y>=0)a=x>y?low:0x40000000-1-low;
    else if(x<0&&y>=0)a=-x>y?0x80000000-1-low:0x40000000+low;
    else if(x<0&&y<0)a=-x>-y?0x80000000+low:0xC0000000-1-low;
    else a=x>-y?-low:0xC0000000+low;
    return a>>>0;
  };
  const records=[],edge=[-2147483648,-2147483647,-65537,-65536,-65535,-513,-512,-511,-1,0,1,511,512,513,65535,65536,65537,2147483646,2147483647];
  for(const a of edge)for(const b of edge)records.push([a,b,mul(a,b),div(a,b),direction(a,b)]);
  let random=0x29ABED30;
  const next=()=>random=(Math.imul(random,1664525)+1013904223)>>>0;
  for(let i=0;i<4096;i++){const a=next()|0,b=next()|0;records.push([a,b,mul(a,b),div(a,b),direction(a,b)]);}
  const expected=Buffer.alloc(records.length*40);records.flat().forEach((n,i)=>expected.writeBigInt64LE(BigInt(n),i*8));
  const wide=[],ratios=[],limits=[-(1n<<63n),-(1n<<63n)+1n,-(1n<<32n),-1n,0n,1n,
    (1n<<31n)-1n,1n<<31n,(1n<<32n)-1n,1n<<32n,(1n<<48n)-1n,1n<<48n,(1n<<63n)-2n,(1n<<63n)-1n];
  const cmp=(a,b)=>a<b?-1n:a>b?1n:0n;
  const wideCase=(a,b,c,d)=>{
    const product=BigInt.asUintN(64,a)*BigInt.asUintN(64,b);
    wide.push([a,b,c,d,BigInt.asIntN(64,product),BigInt.asIntN(64,product>>64n),cmp(a*b,c*d)]);
  };
  for(const a of limits)for(const b of limits){wideCase(a,b,b,a);wideCase(a,b,limits[next()%limits.length],limits[next()%limits.length]);}
  for(const a of [1n<<31n,1n<<32n,1n<<48n,1n<<62n,(1n<<63n)-2n]) {
    wideCase(a,a,a-1n,a+1n);wideCase(-a,a,1n-a,a+1n);
  }
  const u64=()=>BigInt(next())<<32n|BigInt(next());
  for(let i=0;i<4096;i++)wideCase(...Array.from({length:4},()=>BigInt.asIntN(64,u64())));
  for(let i=0;i<4096;i++)wideCase(...Array.from({length:4},()=>BigInt(next()|0)));
  for(const den of [1n,2n,3n,(1n<<48n)-1n,1n<<48n,(1n<<63n)-1n,1n<<63n,(1n<<64n)-1n])
    for(const num of [0n,den/2n,den-1n,den])ratios.push([num,den,(num<<16n)/den]);
  for(let i=0;i<4096;i++){const den=u64()||1n,num=u64()%den;ratios.push([num,den,(num<<16n)/den]);}
  const pack64=records=>{const values=records.flat(),bytes=Buffer.alloc(values.length*8);values.forEach((v,i)=>bytes.writeBigInt64LE(BigInt.asIntN(64,v),i*8));return bytes;};
  const bad=Buffer.from(data);bad.writeInt32LE(65537,offset);
  const badAngles=Buffer.from(data);badAngles.writeUInt32LE(0xFFFFFFFF,offset+40960);
  const source=G('TmData.HH','TmState.HC','TmMath.HC')+`
I64 tm_math_done=0;
U0 TmMathTest()
{
  I64 i,n,a,b,bad=0,*expected=FileRead("C:/ORACLE/MATH.BIN"),
        *wide=FileRead("C:/ORACLE/WIDE.BIN");
  U64 low,high,*ratios=FileRead("C:/ORACLE/RATIO.BIN");
  I32 *trig=FileRead("C:/ORACLE/TRIG.BIN");
  GameData *data=GameDataNew("C:/ORACLE/TMDATA.BIN");
  if (!data || !expected || !trig || !wide || !ratios) throw('Files');
  for (i=0;i<8192;i++)
    if (AngleSin(data,i<<19+357)!=trig[i*2] ||
          AngleCos(data,i<<19+357)!=trig[i*2+1]) throw('Trig');
  for (i=0;i<${records.length};i++) {
    n=i*5; a=expected[n]; b=expected[n+1];
    if (FixedMul(a,b)!=expected[n+2] || FixedDiv(a,b)!=expected[n+3] ||
          AngleFrom(data,a,b)!=expected[n+4]) {
      if (bad<8) "%d %d,%d MUL %d/%d DIV %d/%d ANG %d/%d\\n",i,a,b,
            FixedMul(a,b),expected[n+2],FixedDiv(a,b),expected[n+3],AngleFrom(data,a,b),expected[n+4];
      bad++;
    }
  }
  for (i=0;i<${wide.length};i++) {
    n=i*7;
    WideMul(wide[n],wide[n+1],&low,&high);
    if (low!=wide[n+4] || high!=wide[n+5] ||
          ProductCmp(wide[n],wide[n+1],wide[n+2],wide[n+3])!=wide[n+6]) {
      if (bad<8) "WIDE %d\\n",i;
      bad++;
    }
  }
  for (i=0;i<${ratios.length};i++) {
    n=i*3;
    if (Fraction16(ratios[n],ratios[n+1])!=ratios[n+2]) {
      if (bad<8) "RATIO %d\\n",i;
      bad++;
    }
  }
  if (GameDataNew("C:/ORACLE/BADSIN.BIN") || GameDataNew("C:/ORACLE/BADANG.BIN"))
    throw('Invalid');
  "MATH ${records.length} VECTORS TRIG 16384 BAD %d\\n",bad;
  "WIDE ${wide.length} RATIO ${ratios.length} BAD %d\\n",bad;
  GameDataDel(data); Free(expected); Free(trig); Free(wide); Free(ratios);
  if (bad) throw('Math');
  tm_math_done=1;
}
TmMathTest;
`;
  const files=[
    {name:'TMDATA.BIN',bytes:data},{name:'MATH.BIN',bytes:expected},{name:'TRIG.BIN',bytes:trig},
    {name:'WIDE.BIN',bytes:pack64(wide)},{name:'RATIO.BIN',bytes:pack64(ratios)},
    {name:'BADSIN.BIN',bytes:bad},{name:'BADANG.BIN',bytes:badAngles}];
  return {source,files,expect:[/MATH \d+ VECTORS TRIG 16384 BAD 0/,/WIDE \d+ RATIO \d+ BAD 0/],vars:{tm_math_done:1}};
}},
{name:'motion',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC')+'\n'+
    T('Rooms.HC','Motion.HC');
  const files=[{name:'TMDATA.BIN',bytes}];
  return {source,files,expect:[/MOTION 35 CASES BAD 0/],vars:{tm_motion_done:1,tm_motion_cnt:35}};
}},
{name:'movement',only:'qemu',warn:false,build:async()=>{
  let source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmWorld.HC','TmContact.HC','TmMove.HC');
  source+=T('Rooms.HC');
  source+=`
I64 tm_move_cnt,tm_cross_cnt,tm_cross[128],tm_touch_cnt;
Bool tm_reenter;
U0 TmMoveCross(Actor *actor,I64 line,I64 side)
{
  if (tm_cross_cnt>=128 || side!=1 || actor->x!=8*65536 || actor->sector)
    throw('Cross');
  tm_cross[tm_cross_cnt++]=line;
  if (tm_reenter) {
    actor->world->map->line[6].special=0;
    WorldPosition(actor->world,actor,-64*65536,0);
  }
}
U0 TmMoveThrow(Actor *,I64,I64)
{
  throw('CrossErr',TRUE);
}
U0 TmMoveTouch(Actor *,Actor *other,I64 kind)
{
  if (kind!=TM_CONTACT_PICKUP) throw('Touch');
  other->active=FALSE; tm_touch_cnt++;
}
U0 TmMoveExpect(World *world,Actor *actor,I64 x,I64 y,Bool pass)
{
  I64 old_x=actor->x,old_y=actor->y,old_sector=actor->sector,
        old_block=actor->block,old_floor=actor->floor,old_ceil=actor->ceil;
  Bool got=WorldTryMove(world,actor,x*65536,y*65536,&TmMoveTouch,&TmMoveCross);
  tm_move_cnt++;
  if (got!=pass) {
    "MOVE %d GOT %d/%d\\n",tm_move_cnt,got,pass;
    throw('Move');
  }
  if (pass) {
    if (actor->x!=x*65536 || actor->y!=y*65536 ||
          actor->block>=0 && WorldActorGet(world,world->blocks[actor->block])!=actor)
      throw('Link');
  } else if (actor->x!=old_x || actor->y!=old_y || actor->sector!=old_sector ||
        actor->block!=old_block || actor->floor!=old_floor || actor->ceil!=old_ceil)
    throw('Atomic');
}
U0 TmMovementTest()
{
  I64 flags,before;
  Bool caught=FALSE;
  Map *map=RoomsNew;
  GameData *data=GameDataNew("C:/ORACLE/TMDATA.BIN");
  World *world=WorldNew(map,data);
  Actor *actor=WorldSpawn(world,TM_MT_PLAYER,-64*65536,0),*other;
  tm_move_cnt=tm_cross_cnt=tm_touch_cnt=0; tm_reenter=FALSE;
  flags=actor->flags;
  TmMoveExpect(world,actor,-32,0,TRUE);
  if (actor->sector!=1 || actor->floor || actor->ceil!=128*65536) throw('Bounds');
  TmMoveExpect(world,actor,-8,0,TRUE);
  if (tm_cross_cnt) throw('Side');
  TmMoveExpect(world,actor,8,0,TRUE);
  if (tm_cross_cnt!=3 || tm_cross[0]!=8 || tm_cross[1]!=7 || tm_cross[2]!=6)
    throw('Order');
  actor->flags|=TM_MF_TELEPORT;
  TmMoveExpect(world,actor,-64,0,TRUE);
  if (tm_cross_cnt!=3) throw('Teleport');
  actor->flags=flags;
  TmMoveExpect(world,actor,120,0,FALSE);
  if (world->collision->float_ok) throw('Solid');
  map->sector[0].floor=24*65536;
  TmMoveExpect(world,actor,8,0,TRUE);
  if (actor->floor!=24*65536 || actor->z) throw('Step');
  actor->flags|=TM_MF_TELEPORT;
  TmMoveExpect(world,actor,-64,0,TRUE);
  actor->flags=flags; map->sector[0].floor=25*65536;
  TmMoveExpect(world,actor,8,0,FALSE);
  if (!world->collision->float_ok) throw('Float');
  actor->flags|=TM_MF_TELEPORT;
  TmMoveExpect(world,actor,8,0,TRUE);
  TmMoveExpect(world,actor,-64,0,TRUE);
  actor->flags=flags; map->sector[0].floor=0; map->sector[0].ceil=55*65536;
  TmMoveExpect(world,actor,8,0,FALSE);
  if (world->collision->float_ok) throw('Height');
  map->sector[0].ceil=56*65536;
  TmMoveExpect(world,actor,8,0,TRUE);
  actor->flags|=TM_MF_TELEPORT;
  TmMoveExpect(world,actor,-64,0,TRUE);
  actor->flags=flags; map->sector[0].ceil=128*65536;
  actor->z=73*65536;
  TmMoveExpect(world,actor,8,0,FALSE);
  if (!world->collision->float_ok) throw('Lower');
  actor->flags|=TM_MF_TELEPORT;
  TmMoveExpect(world,actor,8,0,TRUE);
  TmMoveExpect(world,actor,-64,0,TRUE);
  actor->z=0; actor->flags=flags&~TM_MF_DROPOFF;
  map->sector[0].floor=-25*65536;
  TmMoveExpect(world,actor,8,0,FALSE);
  actor->flags|=TM_MF_FLOAT;
  TmMoveExpect(world,actor,8,0,TRUE);
  actor->flags=flags|TM_MF_TELEPORT;
  TmMoveExpect(world,actor,-64,0,TRUE);
  actor->flags=flags; map->sector[0].floor=0;
  other=WorldSpawn(world,TM_MT_TROOP,8*65536,0);
  TmMoveExpect(world,actor,8,0,FALSE);
  other->active=FALSE; WorldSweep(world);
  other=WorldSpawn(world,TM_MT_CLIP,8*65536,0);
  tm_cross_cnt=0; tm_reenter=TRUE;
  TmMoveExpect(world,actor,8,0,TRUE);
  if (tm_cross_cnt!=2 || tm_cross[0]!=8 || tm_cross[1]!=7 || tm_touch_cnt!=1 ||
        other->active) throw('Reenter');
  tm_reenter=FALSE;
  actor->flags=flags|TM_MF_NOCLIP;
  TmMoveExpect(world,actor,400,0,TRUE);
  if (actor->block!=-1 || tm_cross_cnt!=2) throw('NoClip');
  actor->flags=flags|TM_MF_TELEPORT;
  WorldTryMove(world,actor,-64*65536,0); actor->flags=flags;
  map->line[6].special=97; before=Fs->data_heap->used_u8s;
  try {
    WorldTryMove(world,actor,8*65536,0,NULL,&TmMoveThrow);
  } catch {
    if (Fs->except_ch=='CrossErr') {caught=TRUE; Fs->catch_except=TRUE;}
  }
  if (!caught || Fs->data_heap->used_u8s!=before || actor->x!=8*65536)
    throw('Cleanup');
  tm_move_cnt++;
  actor->flags=flags|TM_MF_TELEPORT;
  WorldTryMove(world,actor,-64*65536,0); actor->flags=flags;
  map->sector[0].floor=24*65536+1;
  TmMoveExpect(world,actor,8,0,FALSE);
  map->sector[0].floor=24*65536-1;
  TmMoveExpect(world,actor,8,0,TRUE);
  if (actor->floor!=24*65536-1) throw('FracStep');
  actor->flags=flags|TM_MF_TELEPORT;
  WorldTryMove(world,actor,-64*65536,0); actor->flags=flags;
  map->sector[0].floor=0; map->sector[0].ceil=56*65536-1;
  TmMoveExpect(world,actor,8,0,FALSE);
  map->sector[0].ceil=56*65536+1;
  TmMoveExpect(world,actor,8,0,TRUE);
  if (actor->ceil!=56*65536+1) throw('FracCeil');
  "MOVEMENT %d CHECKS BAD 0\\n",tm_move_cnt;
  WorldDel(world); MapDel(map); GameDataDel(data);
}
TmMovementTest;
`;
  return {source,files:[
  TMDATA],expect:[/MOVEMENT \d+ CHECKS BAD 0/]};
}},
{name:'movers',timeout:180,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),rows=[];
  const random=bytes[bytes.length-255];let tics=0;
  for(let kind=3;kind<=4;kind++)for(let type=0;type<(kind===3?5:6);type++) {
    const count=kind===3?500:800,initial=kind===3?32*65536:128*65536;
    let value=initial,active=1,direction=-1,delay=0,sounds=0,last=0;
    let speed=65536,low=0,high=initial,wait=105;
    const sound=n=>{sounds++;last=n;};
    if(kind===3) {
      switch(type) {
        case 0:direction=random&1?-1:1;break;
        case 1:speed*=4;break;
        case 2:speed/=2;wait=0;direction=1;high+=24*65536;low=initial;break;
        case 3:speed/=2;wait=0;direction=1;high=64*65536;low=initial;break;
        case 4:speed*=8;break;
      }
      sound(type===2||type===3?22:18);
    } else {
      if(type!==0)low=8*65536;
      if(type===1){direction=1;high=192*65536;}
      if(type===4)speed*=2;
    }
    rows.push(kind,type,count);
    for(let tic=0;tic<count;tic++) {
      if(active) {
        if(kind===3&&direction===0) {
          if(delay>0)delay--;
          if(!delay){direction=value===low?1:-1;sound(18);}
        } else {
          const dest=direction===1?high:low,next=value+direction*speed;
          const past=direction===1?next>dest:next<dest;
          value=past?dest:next;
          if(kind===3) {
            if(direction===1&&(type===2||type===3)&&!(tic&7))sound(22);
            if(past){delay=wait;const wasUp=direction===1;direction=0;sound(19);
              if(wasUp&&type!==0)active=0;}
          } else {
            if(!(tic&7)&&type!==5)sound(22);
            if(past) {
              if(type<3)active=0;
              else {if(type===5)sound(19);if(direction===-1&&type!==4)speed=65536;direction=-direction;}
            }
          }
        }
      }
      rows.push(value,active,active?direction:0,active?delay:0,active?speed:0,sounds,last);
    }
    tics+=count;
  }
  const records=Buffer.alloc(rows.length*8);rows.forEach((n,i)=>records.writeBigInt64LE(BigInt(n),i*8));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmGr.HC','TmTex.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC','TmSector.HC','TmFloor.HC','TmPlat.HC','TmCeil.HC')+'\n'+
    T('Rooms.HC','Movers.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'MOVERS.BIN',bytes:records}];
  return {source,files,expect:[new RegExp(`MOVERS ${tics} TICS BAD 0`)],vars:{tm_movers_done:1,tm_movers_tics:tics}};
}},
{name:'noise',timeout:180,build:async()=>{
  const rows=await NoiseReference(),packed=pack(rows);
  const source=ToomText()+'\n'+
    T('Rooms.HC','Noise.HC');
  const files=[TMDATA,{name:'NOISE.BIN',bytes:packed}];
  const count=rows.reduce((n,row)=>n+row[2],0);
  return {source,files,expect:[new RegExp(`NOISE ${rows.length} GRAPHS ${count} FLOODS BAD 0`)],vars:{tm_noise_done:1,tm_noise_graphs:rows.length,tm_noise_cases:count}};
}},
{name:'overlay',timeout:180,build:async()=>{
  const {rows,reference}=await OverlayReference(),packed=pack(rows);
  const source=ToomText(name=>name!=='TmOverlay')+'\n'+
    G('TmOverlay.HC')+'\n'+T('Overlay.HC');
  const {bytes:wad}=await BrainMaps(),files=[{name:'FREEDOOM.WAD',bytes:wad},TMDATA,{name:'OVERLAY.BIN',bytes:packed}];
  const sourceSha256=createHash('sha256').update(Buffer.from(source,'latin1')).digest('hex'),
    assetHashes=Object.fromEntries(files.map(f=>[f.name,createHash('sha256').update(f.bytes).digest('hex')]));
  return {source,files,expect:[new RegExp(`OVERLAY ${rows.length} CASES BAD 0`)],check:`\nif (tm_overlay_done!=1 || tm_overlay_cases!=${rows.length}) throw('Count');\n`,info:{assetHashes,reference}};
}},
{name:'pain',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Pain.HC');
  const files=[TMDATA];
  return {source,files,expect:[/PAIN 16 REAL CASES BAD 0/],check:"\nif (tm_pain_real_done!=1 || tm_pain_real_cases!=16) throw('Count');\n"};
}},
{name:'pain-decisions',timeout:180,build:async()=>{
  const rows=await PainReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && !['TmCombat','TmEffect','TmVile','TmBrain'].includes(name));
  const combat=G('TmCombat.HC'),split=combat.indexOf('U0 EnemyPainSpawn');assert(split>0);
  source+='\n'+combat.slice(0,split)+'\n'+T('PainProbe.HC')+
    '\n#define WorldSpawn TmPainSpawn\n#define WorldTryMove TmPainMove\n'+
    '#define ActorDamage TmPainDamage\n#define EnemySkull TmPainSkull\n'+combat.slice(split)+
    '\n'+
    T('Rooms.HC','PainDecisions.HC');
  const files=[TMDATA,{name:'PAIN.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`PAIN ${rows.length} DECISIONS BAD 0`)],vars:{tm_pain_done:1,tm_pain_cases:rows.length}};
}},
{name:'patch',timeout:240,only:'qemu',warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),indices=new Set();
  const find=name=>lumps.findLastIndex(l=>l.name===name);
  const names=lumps[find('PNAMES')].bytes;
  for (let i=0;i<names.readUInt32LE(0);i++) {
    const name=names.toString('ascii',4+i*8,12+i*8).replace(/\0.*$/s,'');
    const index=find(name);assert(index>=0,name);indices.add(index);
  }
  for (let i=find('S_START')+1;i<find('S_END');i++) indices.add(i);
  for (let i=0;i<lumps.length;i++)
    if (/^(STBAR|STT|STY|STG|STF|STARMS$|STKEYS|STDISK$|STCDROM$|WI|M_|BRDR|AMMNUM|TITLEPIC$|CREDIT$|HELP[12]$|ENDPIC$|INTERPIC$)/.test(lumps[i].name))
      indices.add(i);
  const records=[];
  for (const index of indices) {
    const b=lumps[index].bytes,w=b.readUInt16LE(0),h=b.readUInt16LE(2);
    const pixels=new Uint16Array(w*h).fill(256);
    for (let x=0;x<w;x++) {
      let at=b.readUInt32LE(8+x*4),previous=-1;
      while (b[at]!==255) {
        assert(at+3<b.length,lumps[index].name);
        const count=b[at+1];let y=b[at];
        if (y<=previous)y+=previous;
        previous=y;
        assert(y+count<=h&&at+count+4<=b.length,lumps[index].name);
        for (let i=0;i<count;i++) pixels[(y+i)*w+x]=b[at+3+i];
        at+=count+4;
      }
    }
    let hash=2166136261;
    for (const p of pixels)hash=Math.imul(hash^p,16777619)>>>0;
    records.push([index,w,h,b.readInt16LE(4),b.readInt16LE(6),hash]);
  }
  const expected=Buffer.alloc(records.length*24);
  records.flat().forEach((value,i)=>expected.writeUInt32LE(value>>>0,i*4));
  let source=['TmGlbls.HH','TmWad.HC','TmGr.HC']
    .map(name=>readFileSync(resolve(root,'Demo/Games/Toom',name),'latin1')).join('\n');
  source+=`
U0 TmPatchTest()
{
  I64 i,j,lump,bad=0,hash,pixels=0,peak=0;
  F64 start=tS;
  U8 *src;
  U32 *expected=FileRead("C:/ORACLE/PATCHES.BIN");
  Wad *tmpw=WadNew("C:/ORACLE/FREEDOOM.WAD");
  Image *tmpi;
  if (!tmpw || !expected) throw('Files');
  for (i=0;i<${records.length};i++) {
    lump=expected[i*6];
    tmpi=PatchNew(tmpw,lump);
    if (!tmpi) {"REJECT PATCH %d\\n",lump; throw('Patch');}
    if (tmpi->width!=expected[i*6+1] || tmpi->height!=expected[i*6+2] ||
        tmpi->left!=expected(I32 *)[i*6+3] ||
        tmpi->top!=expected(I32 *)[i*6+4]) throw('Header');
    hash=2166136261;
    for (j=0;j<tmpi->width*tmpi->height;j++)
      hash=(hash^tmpi->pix[j])*16777619&0xFFFFFFFF;
    if (hash!=expected[i*6+5]) bad++;
    pixels+=j;
    peak=MaxI64(peak,j*2);
    ImageDel(tmpi);
    if (!i) {
      src=LumpRead(tmpw,lump);
      if (PatchChk(src,7) || PatchChk(src,8)) throw('Truncate');
      *(src+8)(U32 *)=tmpw->dir[lump].size;
      if (PatchChk(src,tmpw->dir[lump].size)) throw('Column');
      Free(src);
    }
  }
  "PATCHES ${records.length} PIXELS %d BAD %d PEAK %d MS %.1f\\n",
        pixels,bad,peak,(tS-start)*1000;
  Free(expected);
  WadDel(tmpw);
  if (bad) throw('Pixels');
}
TmPatchTest;
`;
  return {source,files:[
  {name:'FREEDOOM.WAD',bytes},{name:'PATCHES.BIN',bytes:expected}],expect:[new RegExp(`PATCHES ${records.length} PIXELS \\d+ BAD 0`)]};
}},
{name:'path',timeout:240,warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),names=process.env.MAP?[process.env.MAP]:
    Array.from({length:36},(_,i)=>`E${1+Math.floor(i/9)}M${1+i%9}`);
  assert(names.every(name=>/^E[1-4]M[1-9]$/.test(name)));
  let random=0x7184AB33;const next=()=>random=(Math.imul(random,1664525)+1013904223)>>>0;
  const side=([x,y,dx,dy],px,py)=>{
    if(!dx)return px<=x?Number(dy>0n):Number(dy<0n);
    if(!dy)return py<=y?Number(dx<0n):Number(dx>0n);
    return Number(dx*(py-y)>=dy*(px-x));
  };
  function hits(map,ray,actors=[]) {
    const [x,y,x2,y2]=ray.map(BigInt),dx=x2-x,dy=y2-y,trace=[x,y,dx,dy],out=[];
    if(!dx&&!dy)return out;
    function segment(ax,ay,bx,by,line,actor=0) {
      [ax,ay,bx,by]=[ax,ay,bx,by].map(BigInt);
      if(side(trace,ax,ay)===side(trace,bx,by))return;
      const lx=bx-ax,ly=by-ay;let den=dx*ly-dy*lx,num=(ax-x)*ly-(ay-y)*lx;
      if(den<0n){den=-den;num=-num;}
      if(den&&num>=0n&&num<=den)out.push([Number((num<<16n)/den),line,actor]);
    }
    map.lines.forEach((line,i)=>{
      const a=map.vertices[line[0]],b=map.vertices[line[1]];
      segment(a[0]*65536,a[1]*65536,b[0]*65536,b[1]*65536,i);
    });
    actors.forEach(([ax,ay,r,active,linked],i)=>{
      if(!active||!linked)return;
      const positive=(dx<0n)===(dy<0n);
      segment(ax-r,ay+(positive?r:-r),ax+r,ay+(positive?-r:r),-1,0x100000001+i);
    });
    out.sort((a,b)=>a[0]-b[0]||((a[1]<0?map.lines.length+a[2]%0x100000000:a[1])-
      (b[1]<0?map.lines.length+b[2]%0x100000000:b[1])));
    return out;
  }
  function rayRecords(map,rays,actors=[]) {
    const records=[rays.length];
    for(const ray of rays){const expected=hits(map,ray,actors);records.push(...ray,expected.length,...expected.flat());}
    return records;
  }
  const records=[],counts=[];
  for(const name of names) {
    const map=MapRead(lumps,lumps.findIndex(l=>l.name===name)),block=lumps[map.index+10].bytes,
      ox=block.readInt16LE(0),oy=block.readInt16LE(2),w=block.readUInt16LE(4),h=block.readUInt16LE(6);
    const rays=[];
    for(let i=0;i<48;i++) {
      const a=map.vertices[next()%map.vertices.length],b=map.vertices[next()%map.vertices.length];
      rays.push([a[0]*65536+(next()&65535),a[1]*65536+(next()&65535),
        b[0]*65536+(next()&65535),b[1]*65536+(next()&65535)]);
    }
    for(let i=0;i<40;i++) {
      const x=(ox+(next()%w)*128)*65536,y=(oy+(next()%h)*128)*65536;
      const [dx,dy]=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]][i%8];
      rays.push([x,y,x+dx*(128+(next()%1024))*65536,y+dy*(128+(next()%1024))*65536]);
    }
    for(let i=0;i<32;i++) {
      const line=map.lines[next()%map.lines.length],a=map.vertices[line[0]],b=map.vertices[line[1]];
      rays.push([a[0]*65536,a[1]*65536,b[0]*65536+(i&1),b[1]*65536+(i&2)]);
    }
    const a=map.vertices[0];
    rays.push([-32767*65536,a[1]*65536,32767*65536,a[1]*65536],
      [a[0]*65536,-32767*65536,a[0]*65536,32767*65536],
      [-32767*65536,-32767*65536,32767*65536,32767*65536],
      [-32767*65536,32767*65536,32767*65536,-32767*65536],
      [a[0]*65536,a[1]*65536,a[0]*65536,a[1]*65536]);
    records.push(...rayRecords(map,rays));counts.push(rays.length);
  }
  const actorMap=MapRead(lumps,lumps.findIndex(l=>l.name==='E1M1')),block=lumps[actorMap.index+10].bytes,
    ox=block.readInt16LE(0),oy=block.readInt16LE(2),w=block.readUInt16LE(4),h=block.readUInt16LE(6),actors=[];
  for(let i=0;i<256;i++)actors.push([(ox+32+next()%(w*128-64))*65536,
    (oy+32+next()%(h*128-64))*65536,[8,16,20,32,64,128][next()%6]*65536,i%7?1:0,i%9?1:0]);
  actors[0]=[(ox+389)*65536,(oy+256)*65536,128*65536,1,1];
  const rays=[[(ox+270)*65536,(oy+128)*65536,(ox+270)*65536,(oy+512)*65536]];
  const tieLine=actorMap.lines.findIndex(l=>l[0]!==l[1]),tieA=actorMap.vertices[actorMap.lines[tieLine][0]],
    tieB=actorMap.vertices[actorMap.lines[tieLine][1]],mx=(tieA[0]+tieB[0])*32768,my=(tieA[1]+tieB[1])*32768,
    vx=Math.sign(tieB[1]-tieA[1])*64*65536,vy=-Math.sign(tieB[0]-tieA[0])*64*65536;
  actors[1]=[mx,my,20*65536,1,1];rays.push([mx-vx,my-vy,mx+vx,my+vy]);
  for(let i=0;i<510;i++)rays.push([(ox+next()%(w*128))*65536,(oy+next()%(h*128))*65536,
    (ox+next()%(w*128))*65536,(oy+next()%(h*128))*65536]);
  assert(hits(actorMap,rays[0],actors).some(h=>h[2]===0x100000001),'Large actor crosses the neighboring block.');
  const tied=hits(actorMap,rays[1],actors),wallAt=tied.findIndex(h=>h[0]===32768&&h[1]===tieLine),
    actorAt=tied.findIndex(h=>h[0]===32768&&h[2]===0x100000002);
  assert(wallAt>=0&&actorAt>wallAt,'An exact wall/actor tie must visit the wall first.');
  const pack=values=>{const b=Buffer.alloc(values.length*8);values.forEach((v,i)=>b.writeBigInt64LE(BigInt(v),i*8));return b;};
  let source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmPath.HC');
  source+=`
U8 *tm_names="${names.join('')}";
I64 tm_path_cnt,tm_path_bad;
F64 tm_path_time;
I64 *TmPathCases(Path *path,I64 *data,I64 flags)
{
  I64 i,j,n=*data++,count;
  F64 start=tS;
  for (i=0;i<n;i++) {
    count=data[4];
    if (!PathRun(path,data[0],data[1],data[2],data[3],flags)) throw('Range');
    if (path->cnt!=count) {
      if (tm_path_bad<8) "COUNT %d %d/%d\\n",tm_path_cnt,path->cnt,count;
      tm_path_bad++;
    } else for (j=0;j<count;j++)
      if (path->hit[j].fraction!=data[5+j*3] || path->hit[j].line!=data[6+j*3] ||
            path->hit[j].actor!=data[7+j*3]) {
        if (tm_path_bad<8) "HIT %d:%d %d,%d,%d/%d,%d,%d\\n",tm_path_cnt,j,
              path->hit[j].fraction,path->hit[j].line,path->hit[j].actor,
              data[5+j*3],data[6+j*3],data[7+j*3];
        tm_path_bad++;break;
      }
    data+=5+count*3;tm_path_cnt++;
  }
  tm_path_time+=tS-start;
  return data;
}
U0 TmPathTest()
{
  I64 i,x,y,vx,vy,old_id,new_id,*data=FileRead("C:/ORACLE/PATH.BIN"),*at=data,
        *actors=FileRead("C:/ORACLE/ACTORS.BIN"),
        *actor_rays=FileRead("C:/ORACLE/ACTRAY.BIN");
  U8 name[5];
  Wad *wad=WadNew("C:/ORACLE/FREEDOOM.WAD");
  GameData *game=GameDataNew("C:/ORACLE/TMDATA.BIN");
  Map *map;
  World *world;
  Path *path;
  Actor *actor;
  if (!data || !actors || !actor_rays || !game || !wad) throw('Files');
  tm_path_cnt=tm_path_bad=0;tm_path_time=0;name[4]=0;
  for (i=0;i<${names.length};i++) {
    MemCpy(name,tm_names+i*4,4);map=MapNew(wad,name);
    if (!map) {"MAP %s\\n",name;throw('Map');}
    world=WorldNew(map,game);path=PathNew(world);
    at=TmPathCases(path,at,TM_PATH_LINES);
    PathDel(path);WorldDel(world);MapDel(map);
  }
  map=MapNew(wad,"E1M1");world=WorldNew(map,game);path=PathNew(world);
  for (i=0;i<256;i++) {
    actor=WorldSpawn(world,TM_MT_SPIDER,actors[i*5],actors[i*5+1]);
    WorldActorUnlink(world,actor);actor->radius=actors[i*5+2];
    actor->active=actors[i*5+3];
    if (!actors[i*5+4]) actor->flags|=TM_MF_NOBLOCKMAP;
    WorldActorLink(world,actor);
  }
  TmPathCases(path,actor_rays,TM_PATH_LINES|TM_PATH_ACTORS);
  PathDel(path);WorldDel(world);world=WorldNew(map,game);path=PathNew(world);
  x=(map->blockmap[0]+256)*65536;y=(map->blockmap[1]+256)*65536;
  PathRun(path,x-64*65536,y,x+64*65536,y,TM_PATH_ACTORS);
  for (i=0;i<300;i++) WorldSpawn(world,TM_MT_TROOP,x,y);
  path->stamp=-1;
  if (!PathRun(path,x-64*65536,y,x+64*65536,y,TM_PATH_ACTORS) || path->cnt!=300)
    throw('Growth');
  for (i=0;i<300;i++)
    if (path->hit[i].fraction!=32768 || path->hit[i].line!=-1 ||
          path->hit[i].actor!=0x100000001+i) throw('Order');
  for (i=0;i<4;i++) {
    vx=vy=64*65536;if (i&1) vx=-vx;if (i&2) vy=-vy;
    if (!PathRun(path,x-vx,y-vy,x+vx,y+vy,TM_PATH_ACTORS) ||
          path->cnt!=300 || path->hit[0].fraction!=32768) throw('Diagonal');
  }
  old_id=world->slot[100].actor->id;
  WorldRemove(world,world->slot[100].actor);
  actor=WorldSpawn(world,TM_MT_TROOP,x,y);new_id=actor->id;
  if (old_id==new_id || !PathRun(path,x-64*65536,y,x+64*65536,y,TM_PATH_ACTORS) ||
        path->cnt!=300 || path->hit[100].actor!=new_id) throw('Reuse');
  if (PathRun(path,I64_MAX,0,0,0) || path->cnt ||
        PathRun(path,0,0,I64_MAX,0) || path->cnt) throw('Bounds');
  "PATH %d RAYS BAD %d MS %.3f\\n",tm_path_cnt,tm_path_bad,tm_path_time*1000;
  PathDel(path);WorldDel(world);MapDel(map);GameDataDel(game);WadDel(wad);
  Free(data);Free(actors);Free(actor_rays);
  if (tm_path_bad) throw('Path');
}
TmPathTest;
`;
  const files=[
    {name:'FREEDOOM.WAD',bytes},TMDATA,
    {name:'PATH.BIN',bytes:pack(records)},{name:'ACTORS.BIN',bytes:pack(actors.flat())},
    {name:'ACTRAY.BIN',bytes:pack(rayRecords(actorMap,rays,actors))}];
  const total=counts.reduce((a,b)=>a+b,0)+rays.length;
  return {source,files,expect:[new RegExp(`PATH ${total} RAYS BAD 0`)],vars:{tm_path_cnt:total,tm_path_bad:0}};
}},
{name:'place',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Place.HC');
  const files=[TMDATA];
  return {source,files,expect:[/PLACE 165 CASES BAD 0/],check:"\nif (tm_place_done!=1 || tm_place_cases!=165) throw('Count');\n"};
}},
{name:'play',timeout:180,build:async()=>{
  const source=ToomText()+'\n'+
    G('TmOverlay.HC','TmScreen.HC','TmPlay.HC')+'\n'+
    T('Play.HC');
  const files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA];
  return {source,files,expect:[/PLAY 18 CASES HASH \d+ BAD 0/],check:"\nif (tm_play_done!=1 || tm_play_cases!=18 || tm_play_hash!=3858873714) throw('Count');\n"};
}},
{name:'play-alloc',timeout:240,iters:30000,build:async()=>{
  const source=T('LoadProbe.HC')+'\n#define MAlloc TmLoadAlloc\n#define CAlloc TmLoadCAlloc\n#define FOpen TmLoadOpen\n#define FClose TmLoadClose\n#define FileRead TmLoadRead\n#define FBlkRead TmLoadBlocks\n'+ToomText()+'\n'+
    G('TmOverlay.HC','TmScreen.HC','TmPlay.HC')+'\n'+
    T('PlayAlloc.HC');
  const files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA];
  return {source,files,expect:[/PLAY ALLOC \d+ CASES \d+ FAULTS BAD 0/],check:"\nif (tm_play_alloc_done!=1 || tm_play_alloc_cases!=tm_play_alloc_faults+1) throw('Count');\n",qemu:r=>{
      const counts=r.out.match(/PLAY ALLOC (\d+) CASES (\d+) FAULTS BAD 0/);
      return {cases:Number(counts[1]),faults:Number(counts[2])};
    },hemu:async(h,ref)=>{
      await h.Exec('I64 play_size;U8 *play_bytes=FileRead("C:/ORACLE/PLAYALL.BIN",&play_size);');
      const ptr=h.gx.rd64(h.gx.varFind('play_bytes')),size=h.gx.rd64(h.gx.varFind('play_size'));
      assert(ptr);assert.equal(size,16);
      const bytes=Buffer.from(h.gx.rdBytes(ptr,size)),cases=Number(bytes.readBigInt64LE()),faults=Number(bytes.readBigInt64LE(8));
      await h.Exec('Free(play_bytes);');
      assert.equal(cases,faults+1);assert(faults>0);
      if(ref){assert.equal(cases,ref.cases);assert.equal(faults,ref.faults);}
      return {cases,faults};
}};
}},
{name:'play-create',timeout:240,iters:20000,build:async()=>{
  const source=T('LoadProbe.HC')+'\nCDC *TmPlayDC(I64 width,I64 height)\n{\n  TmLoadFault;\n  return DCNew(width,height);\n}\n#define DCNew TmPlayDC\n#define MAlloc TmLoadAlloc\n#define CAlloc TmLoadCAlloc\n#define FOpen TmLoadOpen\n#define FClose TmLoadClose\n#define FileRead TmLoadRead\n#define FBlkRead TmLoadBlocks\n'+ToomText()+'\n'+
    G('TmOverlay.HC','TmScreen.HC','TmPlay.HC')+'\n'+
    T('PlayCreate.HC');
  const files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA];
  return {source,files,expect:[/PLAY CREATE \d+ CASES \d+ FAULTS BAD 0/],check:"\nif (tm_play_create_done!=1 || tm_play_create_cases!=tm_play_create_faults+1) throw('Count');\n"};
}},
{name:'player',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const source=ToomText()+'\n'+
    T('Rooms.HC','Player.HC');
  const defs=Object.fromEntries([...readFileSync(resolve(root,'Demo/Games/Toom/TmData.HH'),'ascii')
    .matchAll(/^#define (TM_\w+)\s+(\d+)$/gm)].map(m=>[m[1],Number(m[2])]));
  const trig=32+967*28+137*92+138*4+109*8;
  const sine=n=>bytes.readInt32LE(trig+n*4),fixed=(a,b)=>Number(BigInt.asIntN(32,BigInt(a)*BigInt(b)>>16n));
  const cases=[];
  for(const angle of [0,1,0x1fffffff,0x20000000,0x40000000,0x7fffffff,0x80000000,0xbfffffff,0xc0000000,0xffffffff])
   for(const forward of [-100,-50,0,50,100])for(const side of [-50,0,50])for(const turn of [-40000,-1024,0,1024,40000])for(const air of [0,1]){
    const f=Math.max(-50,Math.min(50,forward)),t=Math.max(-32768,Math.min(32767,turn));
    const a=(angle+t*65536)>>>0,ix=a>>>19,si=((a-0x40000000)>>>0)>>>19;
    const vx=air?0:fixed(f*2048,sine(ix+2048))+fixed(side*2048,sine(si+2048));
    const vy=air?0:fixed(f*2048,sine(ix))+fixed(side*2048,sine(si));
    cases.push([angle,forward,side,turn,air,a,vx,vy,f||side?defs.TM_S_PLAY_RUN1:defs.TM_S_PLAY]);
   }
  const records=Buffer.alloc(8+cases.length*72);records.writeBigInt64LE(BigInt(cases.length));
  cases.flat().forEach((n,i)=>records.writeBigInt64LE(BigInt(n),8+i*8));
  const total=cases.length+181;
  const files=[{name:'TMDATA.BIN',bytes},{name:'PLAYER.BIN',bytes:records}];
  return {source,files,expect:[new RegExp(`PLAYER ${total} CASES BAD 0`)],vars:{tm_player_done:1,tm_player_cnt:total}};
}},
{name:'position',timeout:180,build:async()=>{
  const rows=await PositionReference(),packed=pack(rows);
  const source=ToomText()+'\n'+
    T('Rooms.HC','Position.HC');
  const files=[TMDATA,{name:'POSITION.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`POSITION ${rows.length} CASES BAD 0`)],vars:{tm_position_done:1,tm_position_cases:rows.length}};
}},
{name:'progress',timeout:180,iters:8000,build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const hook="Bool tm_progress_fail=FALSE;\nU8 *TmProgressAlloc(I64 size)\n{\n  if (tm_progress_fail) throw('NextFail');\n  return CAlloc(size);\n}\n";
  const source=hook+ToomIncludes(read).map(ToomFile)
    .map(n=>{const s=read(n);
      return n==='TmLevel.HC'?s.replace('tmpl=CAlloc(sizeof(Level))','tmpl=TmProgressAlloc(sizeof(Level))'):s;}).join('\n')+'\n'+
    ['TmOverlay.HC','TmScreen.HC','TmPlay.HC'].map(read).join('\n')+'\n'+
    T('Progress.HC');
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA],
    assetHashes=Object.fromEntries(files.map(f=>[f.name,hash(f.bytes)]));
  return {source,files,expect:[/PROGRESS 8 CASES HASH 2903551559 BAD 0/],check:"\nif (!tm_progress_done || tm_progress_cases!=8 || tm_progress_hash!=2903551559) throw('Count');\n",info:{assetHashes}};
}},
{name:'projectile',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Projectile.HC');
  const data=readFileSync(resolve(game,'TMDATA.BIN')),rnd=data.subarray(-256),rows=[];
  const trig=32+967*28+137*92+138*4+109*8,sine=n=>data.readInt32LE(trig+n*4);
  const fixed=(a,b)=>Number(BigInt.asIntN(32,BigInt(a)*BigInt(b)>>16n));
  for(const type of [6,9,16,28,31,32,33,36])for(const shadow of [0,262144])for(const seed of [0,1,127,255])for(const z of [0,20*65536]) {
    const off=32+967*28+type*92,speed=data.readInt32LE(off+15*4),state=data.readInt32LE(off+4),sound=data.readInt32LE(off+16);
    let index=(seed+1)&255;const look=rnd[index]&3,soundRng=sound?index:-1;
    let angle=0;
    if(shadow){index=(index+1)&255;const first=rnd[index];index=(index+1)&255;angle=((first-rnd[index])*1048576)>>>0;}
    const vx=fixed(speed,sine((angle>>>19)+2048)),vy=fixed(speed,sine(angle>>>19));
    const vz=Math.trunc(z/Math.max(1,Math.trunc(128*65536/speed)));
    index=(index+1)&255;const tics=Math.max(1,data.readInt32LE(32+state*28+8)-(rnd[index]&3));
    rows.push([type,shadow,seed,z,angle,vx,vy,vz,-64*65536+(vx>>1),vy>>1,32*65536+(vz>>1),tics,look,index,sound||-1,soundRng]);
  }
  const values=[rows.length,...rows.flat()],packed=Buffer.alloc(values.length*8);
  values.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  const total=rows.length+9,files=[{name:'TMDATA.BIN',bytes:data},{name:'PROJREAL.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`PROJECTILE ${total} REAL CASES BAD 0`)],check:`\nif (tm_proj_real_done!=1 || tm_proj_real_cases!=${total}) throw('Count');\n`};
}},
{name:'projectile-decisions',timeout:180,build:async()=>{
  const rows=await ProjectileReference(),packed=pack(rows);
  const impact=G('TmImpact.HC'),split=impact.indexOf('Actor *ActorMissileNew(');assert(split>0);
  let source=ToomIncludes().filter(n=>!['TmActions','TmLevel','TmCombat','TmEffect','TmVile','TmBrain'].includes(n))
    .map(n=>n==='TmImpact'?impact.slice(0,split):readFileSync(resolve(game,ToomFile(n)),'latin1')).join('\n');
  source+='\n'+T('ProjectileProbe.HC')+
    '\n#define WorldSpawn TmProjSpawn\n#define AngleFrom TmProjAngle\n#define MissileStart TmProjStart\n'+impact.slice(split)+'\n'+
    T('Rooms.HC','ProjectileDecisions.HC');
  const files=[TMDATA,{name:'PROJECT.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`PROJECTILE ${rows.length} DECISIONS BAD 0`)],vars:{tm_proj_done:1,tm_proj_cases:rows.length}};
}},
{name:'respawn',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Respawn.HC');
  const files=[TMDATA];
  return {source,files,expect:[/RESPAWN 12 REAL CASES BAD 0/],check:"\nif (tm_respawn_real_done!=1 || tm_respawn_real_cases!=12) throw('Count');\n"};
}},
{name:'respawn-decisions',timeout:180,build:async()=>{
  const {rows,reference}=RespawnReference(),packed=pack(rows);
  const game=resolve(root,'Demo/Games/Toom'),
    names=ToomIncludes(),
    probe=T('RespawnProbe.HC')+'\n'+
      G('TmRespawn.HC')
        .replace(/\bWorldPosition\b/g,'TmRespawnPosition').replace(/\bWorldSpawn\b/g,'TmRespawnSpawn')
        .replace(/\bFixedSector\b/g,'TmRespawnSector').replace(/\bActorTick\b/g,'TmRespawnTick'),
    source=names.map(n=>n==='TmRespawn'?probe:readFileSync(resolve(game,n.includes('.')?n:n+'.HC'),'latin1')).join('\n')+'\n'+
      ['Rooms.HC','RespawnDecisions.HC'].map(n=>readFileSync(new URL(n,import.meta.url),'latin1')).join('\n'),
    sourceSha256=createHash('sha256').update(Buffer.from(source,'latin1')).digest('hex'),
    fixtureSha256=createHash('sha256').update(packed).digest('hex'),
    files=[TMDATA,{name:'RESPAWN.BIN',bytes:packed}];
  assert(names.includes('TmRespawn'));
  return {source,files,expect:[new RegExp(`RESPAWN ${rows.length} DECISIONS BAD 0`)],vars:{tm_respawn_done:1,tm_respawn_cases:rows.length},info:{fixtureSha256,reference,cases:rows.length}};
}},
{name:'respawn-maps',timeout:180,build:async()=>{
  const wad=FreedoomRead(),data=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),lumps=WadRead(wad),
    types=Array.from({length:137},(_,i)=>({number:data.readInt32LE(32+967*28+i*92),flags:data.readUInt32LE(32+967*28+i*92+84)})),
    expected=[];
  for(let episode=1;episode<=4;episode++)for(let n=1;n<=9;n++) {
    const map=MapRead(lumps,lumps.findIndex(l=>l.name===`E${episode}M${n}`));
    expected.push(map.things.filter(t=>t[4]&4&&!(t[4]&16)&&types.some(info=>info.number===t[3]&&info.flags&0x400000)).length);
  }
  const packed=Buffer.alloc(36*8);expected.forEach((n,i)=>packed.writeBigInt64LE(BigInt(n),i*8));
  const 
    source=ToomText()+'\n'+
      T('RespawnMaps.HC'),
    hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    files=[{name:'FREEDOOM.WAD',bytes:wad},{name:'TMDATA.BIN',bytes:data},{name:'MAPS.BIN',bytes:packed}],
    assetHashes=Object.fromEntries(files.map(f=>[f.name,hash(f.bytes)]));
  return {source,files,expect:[/RESPAWN MAPS 36 BAD 0/],vars:{tm_respawn_map_done:1,tm_respawn_map_cases:36},info:{assetHashes},qemu:r=>{
      const trace=[...r.out.matchAll(/RESPAWN MAP (\d+) MONSTERS (\d+) REPLACED (\d+) BLOCKED (\d+) HASH (\d+)/g)].map(m=>m.slice(1).map(Number));
      assert.equal(trace.length,36);return {trace};
    },hemu:async(h,ref)=>{
      const buf=Buffer.from(h.gx.rdBytes(h.gx.varFind('tm_respawn_map_trace'),36*5*8)),
        trace=Array.from({length:36},(_,i)=>Array.from({length:5},(_,j)=>Number(buf.readBigInt64LE((i*5+j)*8))));
      if(ref){assert.deepEqual(ref.assetHashes,assetHashes);assert.deepEqual(trace,ref.trace);}
      return {trace};
    }};
}},
{name:'route',timeout:90,build:async()=>{
  const cases=await RouteReference(),bytes=Buffer.alloc(cases.length*8*8);
  cases.flat().forEach((v,i)=>bytes.writeBigInt64LE(BigInt(v),i*8));
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=ToomText(()=>true,read)+'\n'+
    T('Route.HC');
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    referenceSha256=hash(bytes),files=[{name:'ROUTES.BIN',bytes}];
  return {source,files,expect:[/ROUTE 212 CASES 36 FAULTS BAD 0/],check:"\nif (!tm_route_done) throw('Count');\n",info:{referenceSha256}};
}},
{name:'screen',timeout:180,build:async()=>{
  const game=resolve(process.env.GAME_DIR||resolve(root,'Demo/Games/Toom'));
  let source=ToomText(name=>name!=='TmScreen',ToomReader(game))+'\n'+
    readFileSync(resolve(game,'TmOverlay.HC'),'latin1')+'\n'+
    readFileSync(resolve(game,'TmScreen.HC'),'latin1')+'\n'+T('Screen.HC');
  if(process.env.YIELD_MS) {
    const ms=Number(process.env.YIELD_MS);assert(Number.isInteger(ms)&&ms>0&&ms<=1000);
    assert.equal(source.split('ControlsInit(&input);').length,2);
    source=source.replace('ControlsInit(&input);',`game->level->view->yield_mS=${ms};game->level->view->yield_jiffy=0;ControlsInit(&input);`);
  }
  const {bytes:phase2}=await BrainMaps();
  const files=[{name:'PHASE1.WAD',bytes:FreedoomRead()},{name:'PHASE2.WAD',bytes:phase2},{name:'TMDATA.BIN',bytes:readFileSync(resolve(game,'TMDATA.BIN'))}];
  const assetHashes=Object.fromEntries(files.map(f=>[f.name,createHash('sha256').update(f.bytes).digest('hex')]));
  return {source,files,expect:[/SCREEN 31 CASES BAD 0/],check:"\nif (tm_screen_done!=1 || tm_screen_cases!=31) throw('Count');\n",info:{assetHashes},qemu:r=>{
      const trace=[...r.out.matchAll(/^SCREEN (\d+) (\d+) (\d+) (\d+) (\d+) (\d+) (\d+) (\d+)$/gm)].map(m=>m.slice(1).map(Number));
      assert.equal(trace.length,24);return {trace};
    },hemu:async(h,ref)=>{
      await h.Exec('I64 tm_screen_size;U8 *tm_screen_bytes=FileRead("C:/ORACLE/SCREEN.BIN",&tm_screen_size);');
      const ptr=h.gx.rd64(h.gx.varFind('tm_screen_bytes')),size=h.gx.rd64(h.gx.varFind('tm_screen_size'));
      assert(ptr);assert.equal(size,24*8*8);
      const bytes=Buffer.from(h.gx.rdBytes(ptr,size)),trace=Array.from({length:24},(_,i)=>Array.from({length:8},(_,j)=>Number(bytes.readBigInt64LE((i*8+j)*8))));
      await h.Exec('Free(tm_screen_bytes);');
      if(ref){assert.deepEqual(assetHashes,ref.assetHashes);assert.deepEqual(trace,ref.trace);}
      return {trace};
    }};
}},
{name:'sector',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN')),cases=[];
  for(const ceiling of [0,1])for(const direction of [-1,1])
    for(const old of [-1234567,-1,0,1,1234567])for(const distance of [0,1,65536,65537,655360])
      for(const speed of [1,32768,65536,196608])
        cases.push([ceiling,direction,old,speed,old+direction*distance,
          +(distance<speed)*2,old+direction*Math.min(speed,distance)]);
  const records=Buffer.alloc(8+cases.length*56);records.writeBigInt64LE(BigInt(cases.length));
  cases.flat().forEach((n,i)=>records.writeBigInt64LE(BigInt(n),8+i*8));
  const test=T('Sector.HC');
  const total=cases.length+test.match(/TmSectorChk\(/g).length-2;
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC','TmSector.HC')+'\n'+
    T('Rooms.HC')+'\n'+test;
  const files=[{name:'TMDATA.BIN',bytes},{name:'PLANES.BIN',bytes:records}];
  return {source,files,expect:[new RegExp(`SECTOR ${total} CASES BAD 0`)],vars:{tm_sector_done:1,tm_sector_cnt:total}};
}},
{name:'sector-index',timeout:180,warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),values=[],max=(1n<<63n)-1n;
  let sectors=0,edges=0;
  for(let i=0;i<lumps.length;i++)if(/^E[1-4]M[1-9]$/.test(lumps[i].name)) {
    const map=MapRead(lumps,i);values.push(map.sectors.length);
    for(let n=0;n<map.sectors.length;n++) {
      const lines=[];let left=max,right=-max-1n,bottom=max,top=-max-1n;
      for(let j=0;j<map.lines.length;j++) {
        const line=map.lines[j],front=map.sides[line[5]].sector;
        const back=line[6]===65535?-1:map.sides[line[6]].sector;
        if(front===n||back===n) {
          const other=(line[2]&4)&&front!==back?(front===n?back:front):-1;
          lines.push(j,other);
          for(const vertex of [map.vertices[line[0]],map.vertices[line[1]]]) {
            const x=BigInt(vertex[0])*65536n,y=BigInt(vertex[1])*65536n;
            if(x<left)left=x;if(x>right)right=x;if(y<bottom)bottom=y;if(y>top)top=y;
          }
        }
      }
      values.push(lines.length/2,left,right,bottom,top,...lines);
      sectors++;edges+=lines.length/2;
    }
  }
  const records=Buffer.alloc(values.length*8);values.forEach((n,i)=>records.writeBigInt64LE(BigInt(n),i*8));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC','TmSector.HC')+`
I64 tm_sector_index_done=0,tm_sector_index_cnt=0,tm_sector_edge_cnt=0;
U0 TmSectorIndex()
{
  Wad *wad=WadNew("C:/ORACLE/FREEDOOM.WAD");
  Map *map;
  World *world;
  Motion *motion;
  Sectors *sectors;
  SectorArea *area;
  I64 i,j,k,used,size,*rows=FileRead("C:/ORACLE/INDEX.BIN",&size),*q=rows;
  U8 name[9];
  if (!rows) throw('Index');
  for (i=0;i<36;i++) {
    StrPrint(name,"E%dM%d",i/9+1,i%9+1);
    map=MapNew(wad,name); world=WorldNew(map,NULL); motion=MotionNew(world);
    used=Fs->data_heap->used_u8s; sectors=SectorsNew(motion);
    if (*q++!=map->sector_cnt) throw('Count');
    for (j=0;j<map->sector_cnt;j++) {
      area=sectors->area+j;
      if (area->cnt!=q[0] || area->left!=q[1] || area->right!=q[2] ||
            area->bottom!=q[3] || area->top!=q[4]) throw('Bounds');
      q+=5;
      for (k=0;k<area->cnt;k++,q+=2) {
        if (sectors->lines[area->first+k]!=q[0] ||
              SectorOther(sectors,j,q[0])!=q[1]) throw('Neighbor');
        tm_sector_edge_cnt++;
      }
      tm_sector_index_cnt++;
    }
    SectorsDel(sectors);
    if (Fs->data_heap->used_u8s!=used) throw('IndexMem');
    MotionDel(motion); WorldDel(world); MapDel(map);
  }
  if ((q(U8 *)-rows(U8 *))!=size) throw('Size');
  Free(rows); WadDel(wad); tm_sector_index_done=1;
  "INDEX %d SECTORS %d EDGES BAD 0\\n",tm_sector_index_cnt,tm_sector_edge_cnt;
}
TmSectorIndex;
`;
  const files=[{name:'FREEDOOM.WAD',bytes},{name:'INDEX.BIN',bytes:records}];
  return {source,files,expect:[new RegExp(`INDEX ${sectors} SECTORS ${edges} EDGES BAD 0`)],vars:{tm_sector_index_done:1,tm_sector_index_cnt:sectors,tm_sector_edge_cnt:edges}};
}},
{name:'setup',build:async()=>{
  const {rows,fastData,reference}=await SetupReference(),packed=Buffer.alloc(8+rows.length*60*8);
  packed.writeBigInt64LE(BigInt(rows.length));rows.flat().forEach((n,i)=>packed.writeBigInt64LE(BigInt(n),8+i*8));
  const source=ToomText(name=>name!=='TmLevel')+'\n'+
    [readFileSync(process.env.LEVEL_SOURCE||resolve(game,'TmLevel.HC'),'latin1')].join('\n')+'\n'+
    T('Setup.HC');
  const files=[{name:'SETUP.BIN',bytes:packed},...fastData.map((bytes,i)=>({name:`FAST${i}.BIN`,bytes})),{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA];
  return {source,files,expect:[/SETUP 111 CASES BAD 0/],check:"\nif (tm_setup_done!=1 || tm_setup_cases!=111) throw('Count');\n",info:{reference}};
}},
{name:'sight',timeout:240,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),names=process.env.MAP?[process.env.MAP]:
    Array.from({length:36},(_,i)=>`E${1+Math.floor(i/9)}M${1+i%9}`);
  let random=0x591aaf31;const next=()=>random=(Math.imul(random,1664525)+1013904223)>>>0;
  const clamp=n=>Number(n< -2147483648n?-2147483648n:n>2147483647n?2147483647n:n);
  const divide=(a,b)=>!b?(a<0?-2147483648:2147483647):clamp(BigInt(a)*65536n/BigInt(b));
  function visible(map,reject,a,b) {
    const s1=FixedSectorAt(map,a[0],a[1]),s2=FixedSectorAt(map,b[0],b[1]),bit=s1*map.sectors.length+s2;
    if(reject[bit>>>3]&(1<<(bit&7)))return false;
    const [x,y]=a.map(BigInt),dx=BigInt(b[0])-x,dy=BigInt(b[1])-y;
    if(!dx&&!dy)return true;
    const side=(px,py)=>!dx?(px<=x?dy>0n:dy<0n):!dy?(py<=y?dx<0n:dx>0n):dx*(py-y)>=dy*(px-x);
    const eye=a[2]+a[3]-Math.floor(a[3]/4);let low=b[2]-eye,high=b[2]+b[3]-eye;
    for(const line of map.lines) {
      const av=map.vertices[line[0]],bv=map.vertices[line[1]],ax=BigInt(av[0])*65536n,ay=BigInt(av[1])*65536n,
        bx=BigInt(bv[0])*65536n,by=BigInt(bv[1])*65536n;
      if(side(ax,ay)===side(bx,by))continue;
      let den=dx*(by-ay)-dy*(bx-ax),num=(ax-x)*(by-ay)-(ay-y)*(bx-ax);
      if(den<0n){den=-den;num=-num;}
      if(!den||num<0n||num>den)continue;
      if(!(line[2]&4)||line[6]===65535)return false;
      const front=map.sectors[map.sides[line[5]].sector],back=map.sectors[map.sides[line[6]].sector],
        floor=Math.max(front.floor,back.floor)*65536,ceil=Math.min(front.ceil,back.ceil)*65536;
      if(floor>=ceil)return false;
      const fraction=Number((num<<16n)/den);
      if(front.floor!==back.floor)low=Math.max(low,divide(floor-eye,fraction));
      if(front.ceil!==back.ceil)high=Math.min(high,divide(ceil-eye,fraction));
      if(high<=low)return false;
    }
    return true;
  }
  const records=[];let total=0,seen=0;
  for(const name of names) {
    const map=MapRead(lumps,lumps.findIndex(l=>l.name===name)),reject=lumps[map.index+9].bytes;
    records.push(192);
    function point() {
      const t=map.things[next()%map.things.length],x=t[0]*65536,y=t[1]*65536,
        sector=map.sectors[FixedSectorAt(map,x,y)];
      return [x,y,(sector.floor+[0,16,32,64][next()%4])*65536,[16,56,64,110][next()%4]*65536];
    }
    for(let i=0;i<192;i++) {
      const a=point(),b=i%8?point():[a[0]+64*65536,a[1],a[2],56*65536];
      const ok=visible(map,reject,a,b);records.push(...a,...b,+ok);total++;seen+=+ok;
    }
  }
  assert(seen>0&&seen<total,'Fixture includes visible and occluded pairs.');
  const packed=Buffer.alloc(records.length*8);records.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  let source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmPath.HC','TmSight.HC');
  source+=`
U8 *tm_sight_names="${names.join('')}";
I64 tm_sight_cnt=0,tm_sight_bad=0;
U0 TmSightTest()
{
  I64 i,j,n,*body=FileRead("C:/ORACLE/SIGHT.BIN"),*at=body;
  U8 name[5];
  Wad *wad=WadNew("C:/ORACLE/FREEDOOM.WAD");
  GameData *data=GameDataNew("C:/ORACLE/TMDATA.BIN");
  Map *map;
  World *world;
  Path *path;
  Actor a,b;
  Bool result;
  if (!body || !wad || !data) throw('Files');
  MemSet(&a,0,sizeof(Actor)); MemSet(&b,0,sizeof(Actor));
  a.active=b.active=TRUE; name[4]=0;
  for (i=0;i<${names.length};i++) {
    MemCpy(name,tm_sight_names+i*4,4); map=MapNew(wad,name);
    if (!map) throw('Map');
    world=WorldNew(map,data); path=PathNew(world); a.world=b.world=world;
    n=*at++;
    for (j=0;j<n;j++,at+=9) {
      a.x=at[0]; a.y=at[1]; a.z=at[2]; a.height=at[3];
      b.x=at[4]; b.y=at[5]; b.z=at[6]; b.height=at[7];
      a.sector=FixedSector(map,a.x,a.y); b.sector=FixedSector(map,b.x,b.y);
      result=ActorSight(path,&a,&b);
      if (result!=at[8]) {
        if (tm_sight_bad<8) "SIGHT %s %d GOT %d EXPECT %d\\n",name,j,result,at[8];
        tm_sight_bad++;
      }
      tm_sight_cnt++;
    }
    PathDel(path); WorldDel(world); MapDel(map);
  }
  Free(body); GameDataDel(data); WadDel(wad);
  "SIGHT %d RAYS BAD %d\\n",tm_sight_cnt,tm_sight_bad;
  if (tm_sight_bad) throw('Sight');
}
TmSightTest;
`;
  const files=[{name:'FREEDOOM.WAD',bytes},TMDATA,
    {name:'SIGHT.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`SIGHT ${total} RAYS BAD 0`)],vars:{tm_sight_cnt:total,tm_sight_bad:0},info:{reference:{total,visible:seen}}};
}},
{name:'slide',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const meta=JSON.parse(readFileSync(resolve(root,'Demo/Games/Toom/data.json')));
  const offset=32+meta.states*28+meta.actors*92+meta.sprites*4+meta.sounds*8;
  const sine=Array.from({length:10240},(_,i)=>bytes.readInt32LE(offset+i*4));
  const angles=Array.from({length:2049},(_,i)=>bytes.readUInt32LE(offset+40960+i*4));
  const mul=(a,b)=>Number(BigInt.asIntN(32,BigInt(a)*BigInt(b)>>16n));
  const angle=(x,y)=>{
    if(!x&&!y)return 0;
    const ax=Math.abs(x),ay=Math.abs(y),n=Math.min(ax,ay),d=Math.max(ax,ay);
    const low=angles[d<512?2048:Math.min(2048,Number((BigInt(n)<<3n)/(BigInt(d)>>8n)))];
    if(x>=0&&y>=0)return (ax>ay?low:0x40000000-1-low)>>>0;
    if(x<0&&y>=0)return (ax>ay?0x80000000-1-low:0x40000000+low)>>>0;
    if(x<0&&y<0)return (ax>ay?0x80000000+low:0xC0000000-1-low)>>>0;
    return (ax>ay?-low:0xC0000000+low)>>>0;
  };
  const project=(dx,dy,x,y,vx,vy)=>{
    if(!dy)return [vx,0];
    if(!dx)return [0,vy];
    let a=angle(dx*65536,dy*65536);
    if((BigInt(dx)*BigInt(y)>>16n)>=(BigInt(dy)*BigInt(x)>>16n))a=(a+0x80000000)>>>0;
    let delta=(angle(vx,vy)-a)>>>0;
    if(delta>0x80000000)delta=(delta+0x80000000)>>>0;
    const distance=Math.abs(vx)+Math.abs(vy)-Math.floor(Math.min(Math.abs(vx),Math.abs(vy))/2);
    const length=mul(distance,sine[(delta>>>19)+2048]);
    return [mul(length,sine[(a>>>19)+2048]),mul(length,sine[a>>>19])];
  };
  let seed=0xCEDA1534;
  const next=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const records=[];
  for(let i=0;i<1024;i++) {
    let dx=next()%1025-512,dy=next()%1025-512;
    if(i<8) {dx=[0,0,1,-1,1,-1,1,-1][i];dy=[1,-1,0,0,1,-1,-1,1][i];}
    const x=(next()%257-128)*65536,y=(next()%257-128)*65536;
    const vx=(next()%3932161)-1966080,vy=(next()%3932161)-1966080;
    records.push([dx,dy,x,y,vx,vy,...project(dx,dy,x,y,vx,vy)]);
  }
  const vectors=Buffer.alloc(records.length*64);
  records.flat().forEach((n,i)=>vectors.writeBigInt64LE(BigInt(n),i*8));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC')+'\n'+
    T('Rooms.HC','Slide.HC');
  const files=[{name:'TMDATA.BIN',bytes},{name:'SLIDE.BIN',bytes:vectors}];
  return {source,files,expect:[/SLIDE 19 CASES VECTORS 1024 BAD 0/],vars:{tm_slide_done:1,tm_slide_cnt:19}};
}},
{name:'sound',build:async()=>{
  const {wad,expected,reference}=await SoundReference(),game=resolve(root,'Demo/Games/Toom');
  const hook=T('SoundHook.HC');
  const source=G('TmGlbls.HH','TmWad.HC')+'\n'+hook+'\n'+
    G('TmSnd.HC').replace(/\bWadRead\(/g,'TmSoundRead(')
      .replace(/\bMAlloc\(/g,'TmSoundAlloc(').replace(/\bCAlloc\(/g,'TmSoundCAlloc(')+'\n'+
    T('Sound.HC');
  const files=[{name:'SOUNDS.WAD',bytes:wad},{name:'SOUND.BIN',bytes:expected}],hash=b=>createHash('sha256').update(b).digest('hex'),
    sourceSha256=hash(Buffer.from(source,'latin1')),assetHashes=Object.fromEntries(files.map(f=>[f.name,hash(f.bytes)]));
  return {source,files,expect:[new RegExp(`SOUND ${reference.cases} LUMPS ${reference.samples} SAMPLES 8 FAULTS BAD 0`)],check:`\nif (tm_sound_done!=1 || tm_sound_cases!=${reference.cases} || tm_sound_samples!=${reference.samples} || tm_sound_faults!=8) throw('Count');\n`,info:{assetHashes,reference}};
}},
{name:'sound-bank',build:async()=>{
  const {files,reference}=await SoundBankReference(),game=resolve(root,'Demo/Games/Toom');
  files.push(TMDATA);
  const read=n=>readFileSync(resolve(game,n),'latin1');
  const source=['TmGlbls.HH','TmWad.HC','TmData.HH','TmState.HC'].map(read).join('\n')+'\n'+
    T('SoundHook.HC')+'\n'+
    ['TmSnd.HC','TmSoundBank.HC'].map(n=>read(n).replace(/\bWadRead\(/g,'TmSoundRead(')
      .replace(/\bMAlloc\(/g,'TmSoundAlloc(').replace(/\bCAlloc\(/g,'TmSoundCAlloc(')).join('\n')+'\n'+
    T('SoundBank.HC');
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    assetHashes=Object.fromEntries(files.map(f=>[f.name,hash(f.bytes)]));
  return {source,files,expect:[/SOUND BANK 218 CASES 24 FAULTS LAZY NAMES HEAP BAD 0/],check:"\nif (tm_bank_done!=1 || tm_bank_cases!=218 || tm_bank_faults!=24) throw('Count');\n",info:{assetHashes,reference}};
}},
{name:'sound-scene',timeout:180,build:async()=>{
  const {files,reference}=await SoundSceneReference(),game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=ToomText(name=>!['TmSnd','TmSpeaker','TmSoundBank','TmSoundData.HH','TmAudio','TmSoundScene'].includes(name),read)+'\n'+read('TmSnd.HC')+'\n'+
    T('SpeakerHook.HC')+'\n'+
    read('TmSpeaker.HC').replace(/\bInU8\(/g,'TmSpeakerIn(').replace(/\bOutU8\(/g,'TmSpeakerOut(')+'\n'+
    ['TmSoundBank.HC','TmSoundData.HH','TmAudio.HC','TmSoundScene.HC'].map(read).join('\n')+'\n'+
    T('SoundScene.HC');
  files.push(TMDATA);
  const hash=b=>createHash('sha256').update(b).digest('hex'),sourceSha256=hash(Buffer.from(source,'latin1')),
    assetHashes=Object.fromEntries(files.map(f=>[f.name,hash(f.bytes)]));
  return {source,files,expect:[new RegExp(`SOUND SCENE ${reference.sectors} ORIGINS 39 CASES BAD 0`)],check:`\nif (tm_scene_done!=1 || tm_scene_origins!=${reference.sectors} || tm_scene_cases!=39) throw('Count');\n`,info:{assetHashes,reference}};
}},
{name:'speaker',timeout:90,build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=['TmGlbls.HH','TmWad.HC','TmSnd.HC'].map(read).join('\n')+'\n'+
    T('SpeakerHook.HC')+'\n'+
    read('TmSpeaker.HC').replace(/\bInU8\(/g,'TmSpeakerIn(').replace(/\bOutU8\(/g,'TmSpeakerOut(')+'\n'+
    T('Speaker.HC');
  return {source,files:[],expect:[/SPEAKER 1000 CLOCK POINTS PORTS MUTE BUSY PAUSE STOP BAD 0/],check:"\nif (tm_speaker_done!=1 || tm_speaker_cases!=1000) throw('Count');\n"};
}},
{name:'speaker-render',timeout:180,iters:5000,harness:{disk:true,exports:['TmSpeakerGate'],extraSource:'\nI64 TmSpeakerGate(){return spk_on;}\n'},build:async()=>{
  const render=process.env.RENDER!=='0';
  const {source,files}=SpeakerRenderSource(render);
  return {source,files,expect:[/AUDIO RENDER \d+ FRAMES \d+ MS \d+ SAMPLES \d+ SKIPPED GAP \d+ MS BAD 0/,/HARDWARE GATE 0/],check:"\nif (tm_audio_done!=1) throw('Count');\n",info:{render},hemu:async(h,ref)=>{
      await h.Exec('I64 tm_audio_size=0;U8 *tm_audio_record=FileRead("C:/ORACLE/AUDIO.BIN",&tm_audio_size);');
      assert.equal(h.gx.rd64(h.gx.varFind('tm_audio_size')),48);
      const pointer=h.gx.rd64(h.gx.varFind('tm_audio_record'));
      assert(pointer);
      const bytes=Buffer.from(h.gx.rdBytes(pointer,48));
      const [frames,elapsed,samples,skipped,maxGap,period]=Array.from({length:6},(_,i)=>Number(bytes.readBigInt64LE(i*8)));
      await h.Exec('Free(tm_audio_record);tm_audio_record=NULL;');
      assert.equal(period,0);assert.equal(samples+skipped,420);assert.equal(frames>0,render);
      assert.equal(h.ex.TmSpeakerGate(),0n);
    }};
}},
{name:'speaker-task',timeout:90,harness:{disk:true,exports:['TmSpeakerGate'],extraSource:'\nI64 TmSpeakerGate(){return spk_on;}\n'},build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=['TmGlbls.HH','TmWad.HC','TmSnd.HC'].map(read).join('\n')+'\n'+
    T('SpeakerTaskHook.HC')+'\n'+
    read('TmSpeaker.HC').replace(/\bOutU8\(/g,'TmSongOut(')
      .replace('U0 SongTask(', 'extern I64 TmSongTick(Speaker *tmps,I64 now);\n\nU0 SongTask(')
      .replace('SleepUntil(SpeakerTick(tmps,cnts.jiffies))','SleepUntil(TmSongTick(tmps,cnts.jiffies))')+'\n'+
    T('SpeakerTask.HC');
  return {source,files:[],expect:[/SONG 2 RUNS SUSPEND RESUME PAUSE EXIT FAULT BAD 0/,/HARDWARE GATE 0/],check:"\nif (tm_song_done!=1 || tm_song_runs!=2) throw('Count');\n",hemu:async(h,ref)=>{
      assert.equal(h.ex.TmSpeakerGate(),0n,'The real HEMU PIT speaker gate remains enabled.');
    }};
}},
{name:'special-dispatch',timeout:180,build:async()=>{
  const game=resolve(root,'Demo/Games/Toom'),reference=await SpecialReference(),constants=new Map();
  for(const file of ['TmData.HH','TmDoor.HC','TmFloor.HC','TmPlat.HC','TmCeil.HC'])
    for(const m of readFileSync(resolve(game,file),'latin1').matchAll(/^#define\s+(TM_\w+)\s+(-?\d+)\s*$/gm))
      constants.set(m[1],Number(m[2]));
  const value=name=>{assert(constants.has(name),name);return constants.get(name);};
  const door={normal:'RAISE',close30ThenOpen:'CLOSE_OPEN',close:'CLOSE',open:'OPEN',
    blazeRaise:'BLAZE_RAISE',blazeOpen:'BLAZE_OPEN',blazeClose:'BLAZE_CLOSE'};
  const floor={lowerFloor:'LOWER',lowerFloorToLowest:'LOWEST',turboLower:'TURBO_LOWER',raiseFloor:'RAISE',
    raiseFloorCrush:'CRUSH',raiseFloorTurbo:'TURBO_RAISE',raiseFloorToNearest:'NEAREST',
    raiseFloor24:'RAISE_24',raiseFloor512:'RAISE_512',raiseFloor24AndChange:'RAISE_CHANGE',
    raiseToTexture:'TEXTURE',lowerAndChange:'LOWER_CHANGE'};
  const plat={perpetualRaise:'PERPETUAL',downWaitUpStay:'DOWN_WAIT_UP',raiseAndChange:'RAISE_CHANGE',
    raiseToNearestAndChange:'NEAREST_CHANGE',blazeDWUS:'BLAZE'};
  const ceil={lowerToFloor:'LOWER_FLOOR',raiseToHighest:'RAISE_HIGHEST',lowerAndCrush:'LOWER_CRUSH',
    crushAndRaise:'CRUSH_RAISE',fastCrushAndRaise:'FAST',silentCrushAndRaise:'SILENT'};
  function decode({name,args},side) {
    const type=(prefix,table)=>{assert(table[args[1]],args.join(','));return value(`TM_${prefix}_${table[args[1]]}`);};
    switch(name) {
      case 'EV_VerticalDoor':return [1,0,0,side];
      case 'EV_BuildStairs':assert(['build8','turbo16'].includes(args[1]));return [2,+(args[1]==='turbo16'),0,0];
      case 'EV_DoDonut':return [3,0,0,0];
      case 'EV_DoDoor':return [4,type('DOOR',door),0,0];
      case 'EV_DoFloor':return [5,type('FLOOR',floor),0,0];
      case 'EV_DoPlat':return [6,type('PLAT',plat),Number(args[2]),0];
      case 'EV_DoCeiling':return [7,type('CEIL',ceil),0,0];
      case 'EV_DoLockedDoor':return [8,type('DOOR',door),0,0];
      case 'EV_LightTurnOn':return [9,Number(args[1]),0,0];
      case 'P_ChangeSwitchTexture':return [10,Number(args[1]),0,0];
      case 'G_ExitLevel':return [11,0,0,0];
      case 'G_SecretExitLevel':return [11,1,0,0];
      case 'EV_Teleport':return [12,0,0,side];
      case 'EV_StartLightStrobing':return [13,0,0,0];
      case 'EV_TurnTagLightsOff':return [14,0,0,0];
      case 'EV_StopPlat':return [15,0,0,0];
      case 'EV_CeilingCrushStop':return [16,0,0,0];
      default:assert.fail(name);
    }
  }
  const data=readFileSync(resolve(game,'TMDATA.BIN')),
    types=['MT_PLAYER','MT_TROOP','MT_ROCKET','MT_PLASMA','MT_BFG','MT_TROOPSHOT','MT_HEADSHOT','MT_BRUISERSHOT','MT_TRACER'];
  const records=[0];let cases=0,calls=0;
  for(let event=0;event<3;event++)for(let special=0;special<=150;special++)for(const player of [0,1])
  for(const side of [0,1])for(const secret of [0,1])for(const success of [0,1])for(const typeName of types) {
    const ref=reference.events[event],type=value(`TM_${typeName}`),desc=ref.cases.get(special);
    let allowed=true,after=special;
    if(!player&&(!ref.monsters.includes(special)||ref.blockedTypes.includes(typeName)))allowed=false;
    if(event===0&&(side&&!ref.backSides.includes(special)||!player&&secret))allowed=false;
    const result=+(event===0&&allowed),actions=[];
    if(allowed&&desc&&!(desc.monstersOnly&&player)) {
      for(const call of desc.calls) {
        if(call.name==='P_ChangeSwitchTexture'&&desc.conditional&&!success)continue;
        const action=decode(call,side);assert(action.every(Number.isInteger));actions.push(...action);
        if(action[0]===10&&!action[1])after=0;
      }
      if(desc.consume)after=0;
    }
    const flags=data.readInt32LE(32+967*28+type*92+21*4);
    records.push(event,special,player,side,secret,success,type,flags,result,after,actions.length/4,...actions);
    cases++;calls+=actions.length/4;
  }
  records[0]=cases;assert.equal(cases,65232);
  const packed=Buffer.alloc(records.length*8);records.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  const signatures=[
    ['DoorUse','Bool','Sectors *,Actor *actor,I64 line,I64 side',1,'0,0,side',true],
    ['FloorStairs','Bool','Sectors *,I64 line,Bool turbo=FALSE',2,'turbo,0,0'],
    ['FloorDonut','Bool','Sectors *,I64 line',3,'0,0,0'],
    ['DoorTag','Bool','Sectors *,I64 line,I64 type',4,'type,0,0'],
    ['FloorTag','Bool','Sectors *,I64 line,I64 type',5,'type,0,0'],
    ['PlatTag','Bool','Sectors *,I64 line,I64 type,I64 amount=0',6,'type,amount,0'],
    ['CeilTag','Bool','Sectors *,I64 line,I64 type',7,'type,0,0'],
    ['DoorLocked','Bool','Sectors *,Actor *actor,I64 line,I64 type',8,'type,0,0',true],
    ['LightTagOn','U0','Sectors *,I64 line,I64 bright',9,'bright,0,0'],
    ['SwitchChange','Bool','Switches *,I64 line,Bool repeat',10,'repeat,0,0'],
    ['ActorTeleport','Bool','Motion *,Actor *actor,I64 line,I64 side,Bool monsters_stomp=FALSE',12,'0,monsters_stomp,side',true],
    ['LightStrobeTag','Bool','Lights *,I64 line',13,'0,0,0'],
    ['LightTagOff','U0','Sectors *,I64 line',14,'0,0,0'],
    ['PlatStop','Bool','Sectors *,I64 line',15,'0,0,0'],
    ['CeilStop','Bool','Sectors *,I64 line',16,'0,0,0'],
  ];
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && !['TmSpecial','TmTick'].includes(name));
  source+=`
I64 tm_event_cases=0,tm_event_done=0,tm_event_calls=0,tm_probe_cnt=0,tm_probe_values[16];
Bool tm_probe_success;
Actor *tm_probe_actor;
Map *tm_probe_map;
U0 TmProbe(I64 action,I64 value,I64 amount,I64 side)
{
  if (tm_probe_cnt>=4) throw('Calls');
  tm_probe_values[tm_probe_cnt*4]=action;
  tm_probe_values[tm_probe_cnt*4+1]=value;
  tm_probe_values[tm_probe_cnt*4+2]=amount;
  tm_probe_values[tm_probe_cnt*4+3]=side; tm_probe_cnt++;
}
`;
  for(const [name,result,args,id,values,actor] of signatures)source+=`
${result} TmProbe${name}(${args})
{
  if (line!=3${actor?' || actor!=tm_probe_actor':''}) throw('Args');
  ${name==='SwitchChange'?"if (tm_probe_actor->world->exit_rqst) throw('ExitOrd');":''}
  TmProbe(${id},${values});
  ${name==='SwitchChange'?'if (!repeat) tm_probe_map->line[line].special=0;':''}
  ${result==='Bool'?'return tm_probe_success;':''}
}
`;
  source+='\n'+signatures.map(([name])=>`#define ${name} TmProbe${name}`).join('\n')+'\n'+
    G('TmSpecial.HC')+'\n';
  source+=`
U0 TmEventsTest()
{
  I64 *body,*row,size,i,j,n,result;
  Map map;
  Line lines[4];
  World world;
  Motion motion;
  Player player;
  Actor actor;
  Sectors sectors;
  Specials specials;
  MemSet(&map,0,sizeof(Map)); MemSet(lines,0,sizeof(lines));
  MemSet(&world,0,sizeof(World)); MemSet(&motion,0,sizeof(Motion));
  MemSet(&player,0,sizeof(Player)); MemSet(&actor,0,sizeof(Actor));
  MemSet(&sectors,0,sizeof(Sectors)); MemSet(&specials,0,sizeof(Specials));
  map.line=lines; map.line_cnt=4; world.map=&map;
  motion.world=&world; motion.player=&player; actor.world=&world; actor.id=1;
  actor.active=TRUE; sectors.motion=&motion; specials.sectors=&sectors;
  tm_probe_actor=&actor; tm_probe_map=&map;
  body=FileRead("C:/ORACLE/EVENTS.BIN",&size); row=body+1;
  if (!body) throw('Files');
  for (i=0;i<body[0];i++) {
    lines[3].special=row[1]; world.player=row[2]; lines[3].flags=4|row[4]*32;
    tm_probe_success=row[5]; actor.type=row[6]; actor.flags=row[7];
    tm_probe_cnt=0; result=0; world.exit_rqst=0;
    switch (row[0]) {
      case 0: result=LineUse(&specials,&actor,3,row[3]); break;
      case 1: LineCross(&specials,&actor,3,row[3]); break;
      case 2: LineShoot(&specials,&actor,3); break;
    }
    if (world.exit_rqst) TmProbe(11,world.exit_rqst-TM_EXIT_NORMAL,0,0);
    if (result!=row[8] || lines[3].special!=row[9] || tm_probe_cnt!=row[10]) {
      "EVENT %d KIND %d SPECIAL %d PLAYER %d SIDE %d SECRET %d OK %d TYPE %d\\n",
            i,row[0],row[1],row[2],row[3],row[4],row[5],row[6];
      "GOT %d %d %d EXPECT %d %d %d\\n",result,lines[3].special,tm_probe_cnt,
            row[8],row[9],row[10];
      throw('Dispatch');
    }
    n=row[10]; row+=11;
    for (j=0;j<n*4;j++)
      if (tm_probe_values[j]!=row[j]) {
        "EVENT %d ARG %d GOT %d EXPECT %d\\n",i,j,tm_probe_values[j],row[j];
        throw('Argument');
      }
    row+=n*4; tm_event_cases++; tm_event_calls+=n;
  }
  if (row(U8 *)-body(U8 *)!=size) throw('Rows');
  Free(body); tm_event_done=1;
  "EVENTS %d CASES %d CALLS BAD 0\\n",tm_event_cases,tm_event_calls;
}
TmEventsTest;
`;
  const files=[{name:'EVENTS.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`EVENTS ${cases} CASES ${calls} CALLS BAD 0`)],vars:{tm_event_done:1,tm_event_cases:cases,tm_event_calls:calls}};
}},
{name:'special-use',timeout:180,build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','SpecialUse.HC');
  const files=[TMDATA];
  return {source,files,expect:[/USE 25 CROSS 37 CASES BAD 0/],vars:{tm_use_done:1,tm_use_cases:25,tm_cross_cases:37}};
}},
{name:'spit',timeout:180,build:async()=>{
  const {rows,failures}=await SpitReference(),packed=pack(rows);
  const source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && name!=='TmBrain')+'\n'+
    T('SpitProbe.HC')+
    '\n#define ActorMissileNew TmSpitMissile\n'+G('TmBrain.HC')+'\n'+
    T('Rooms.HC','Spit.HC');
  const files=[TMDATA,{name:'SPIT.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`SPIT ${rows.length} DECISIONS BAD 0`)],vars:{tm_spit_done:1,tm_spit_cases:rows.length},info:{failures}};
}},
{name:'spit-real',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','SpitReal.HC');
  const {bytes,manifest}=await BrainMaps(),rows=manifest.maps.flatMap(m=>m.spitters.flatMap(s=>m.targets.map(t=>[...s.slice(0,2),...t.slice(0,2)])));
  const values=[rows.length,...rows.flat()],packed=Buffer.alloc(values.length*8);
  values.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  const total=23+rows.length*4,files=[TMDATA,
    {name:'SPITMAP.WAD',bytes},{name:'SPITMAP.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`SPIT ${total} REAL CASES BAD 0`)],check:`\nif (tm_spit_real_done!=1 || tm_spit_real_cases!=${total}) throw('Count');\n`};
}},
{name:'sprite',timeout:240,only:'qemu',warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),data=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const states=Array.from({length:967},(_,i)=>[data.readInt32LE(32+i*28),data.readInt32LE(36+i*28)]);
  const names=Array.from({length:138},(_,i)=>data.toString('ascii',32+967*28+137*92+i*4,32+967*28+137*92+i*4+4));
  const frames=new Map(),images=new Map();
  const first=lumps.findIndex(l=>l.name==='S_START'),last=lumps.findIndex(l=>l.name==='S_END');
  for(let i=first+1;i<last;i++) {
    const name=lumps[i].name;
    for(let pair=4;pair<name.length;pair+=2) {
      const frame=name.charCodeAt(pair)-65,rot=Number(name[pair+1]);
      for(const angle of rot?[rot-1]:[0,1,2,3,4,5,6,7])
        frames.set(`${name.slice(0,4)}:${frame}:${angle}`,pair===4?i+1:-i-1);
    }
    const b=lumps[i].bytes,w=b.readUInt16LE(0),h=b.readUInt16LE(2),pixels=new Uint16Array(w*h).fill(256);
    for(let x=0;x<w;x++) {
      let at=b.readUInt32LE(8+x*4),prev=-1;
      while(b[at]!==255) {
        let y=b[at];if(y<=prev)y+=prev;prev=y;
        for(let j=0;j<b[at+1];j++)pixels[(y+j)*w+x]=b[at+3+j];
        at+=b[at+1]+4;
      }
    }
    images.set(i+1,{w,h,left:b.readInt16LE(4),top:b.readInt16LE(6),pixels});
  }
  const frameBytes=Buffer.alloc(states.length*8*4);
  for(let i=0;i<states.length;i++)for(let angle=0;angle<8;angle++) {
    const [sprite,frame]=states[i],code=frames.get(`${names[sprite]}:${frame&32767}:${angle}`);
    frameBytes.writeInt32LE(code||0,(i*8+angle)*4);
  }
  const hash=pixels=>{let h=2166136261;for(const p of pixels)h=Math.imul(h^p,16777619)>>>0;return h;};
  function texel(value) {
    const scaled=value*65536,low=Math.floor(scaled),fraction=scaled-low;
    const fixed=fraction<.5?low:fraction>.5?low+1:low%2===0?low:low+1;
    return Math.floor(fixed/65536);
  }
  const imageBytes=Buffer.alloc(images.size*8);
  [...images].forEach(([code,image],i)=>{imageBytes.writeInt32LE(code,i*8);imageBytes.writeUInt32LE(hash(image.pixels),i*8+4);});
  const colormap=lumps.find(l=>l.name==='COLORMAP').bytes,tests=[];
  const chosen=['PLAY','POSS','TROO','PISF','BFGF','BON1'].map(name=>states.findIndex(s=>names[s[0]]===name));
  for(const state of chosen)for(let angle=0;angle<8;angle++) {
    const d=[48,96,128][angle%3],r=[-32,0,32][angle%3],z=angle%2?8:0;
    const a=angle*Math.PI/4,rot=((Math.floor((Math.atan2(r,-d)-a+Math.PI/8)/(Math.PI/4))%8)+8)%8;
    const [sprite,frame]=states[state],code=frames.get(`${names[sprite]}:${frame&32767}:${rot}`),im=images.get(Math.abs(code));
    const light=frame&32768?0:Math.max(0,Math.min(31,4*(15-10)-Math.floor(Math.min(texel(2560/d),47)/2)));
    const pix=new Uint8Array(320*168).fill(77),depth=new Int32Array(320*168),iz=Math.trunc(1e8/d);
    for(let y=0;y<168;y++)for(let x=0;x<320;x++) {
      const at=x+y*320;depth[at]=x%13===0?4000000:x%17===0?-4000000:0;
      const worldZ=41+(84-y-.5)*d/160;
      let u=texel((x+.5-160)*d/160-r+(code<0?im.w-im.left:im.left));
      const v=texel(z+im.top-worldZ);
      if(code<0)u=im.w-1-u;
      if(worldZ>128||worldZ<=0||u<0||u>=im.w||v<0||v>=im.h)continue;
      const c=im.pixels[u+v*im.w];
      if(c!==256&&iz>Math.abs(depth[at])) {pix[at]=colormap[light*256+c];depth[at]=iz;}
    }
    tests.push([state,d,r,z,angle,hash(pix),hash(depth),0]);
  }
  const hidden=tests[0].slice(),emptyPix=new Uint8Array(320*168).fill(77),emptyDepth=new Int32Array(320*168);
  for(let y=0;y<168;y++)for(let x=0;x<320;x++)emptyDepth[x+y*320]=x%13===0?4000000:x%17===0?-4000000:0;
  hidden[5]=hash(emptyPix);hidden[6]=hash(emptyDepth);
  hidden[7]=Number(readFileSync(resolve(root,'Demo/Games/Toom/TmData.HH'),'ascii').match(/#define TM_MF_NOSECTOR\s+(\d+)/)[1]);
  tests.push(hidden);
  const testBytes=Buffer.alloc(tests.length*32);tests.flat().forEach((n,i)=>testBytes.writeUInt32LE(n>>>0,i*4));
  let source=['TmGlbls.HH','TmWad.HC','TmMap.HC','TmGr.HC','TmTex.HC','TmAnim.HC','TmData.HH','TmState.HC','TmPal.HC','TmDraw.HC','TmSprite.HC']
    .map(name=>readFileSync(resolve(root,'Demo/Games/Toom',name),'latin1')).join('\n');
  source+=`
U0 TmSpriteTest()
{
  I64 i,j,k,pass,n,bad=0,hash,ph,dh,peak=0,reads;
  I32 *frames=FileRead("C:/ORACLE/FRAMES.BIN"),*images=FileRead("C:/ORACLE/IMAGES.BIN"),
        *tests=FileRead("C:/ORACLE/TESTS.BIN");
  Wad *tmpw=WadNew("C:/ORACLE/FREEDOOM.WAD");
  GameData *tmpd=GameDataNew("C:/ORACLE/TMDATA.BIN");
  Sprites *tmps=SpritesNew(tmpw,tmpd);
  Image *tmpi;
  Graphics *tmpg=GraphicsNew(tmpw);
  Map *tmpm=MapNew(tmpw,"E1M1");
  View *tmpv=ViewNew(tmpm,tmpg);
  Actor *tmpa=CAlloc(sizeof(Actor));
  if (!tmps || !tmpv || !frames || !images || !tests) throw('Files');
  for (i=0;i<TM_STATE_NUM;i++)
    for (j=0;j<8;j++)
      if (SpriteFrame(tmps,tmpd->state[i].sprite,tmpd->state[i].frame,j)!=frames[i*8+j])
        throw('Frame');
  for (pass=0;pass<2;pass++)
    for (i=0;i<${images.size};i++) {
      if (!(tmpi=SpriteGet(tmps,images[i*2]))) {
        "IMAGE %d CODE %d CACHE %d\\n",i,images[i*2],tmps->cache_size;
        throw('Image');
      }
      hash=2166136261;
      for (j=0;j<tmpi->width*tmpi->height;j++)
        hash=(hash^tmpi->pix[j])*16777619&0xFFFFFFFF;
      if (hash!=images(U32 *)[i*2+1]) throw('Pixels');
      reads=tmpw->read_bytes;
      if (SpriteGet(tmps,-images[i*2])!=tmpi || reads!=tmpw->read_bytes) throw('Hit');
      peak=MaxI64(peak,tmps->cache_size);
      if (peak>TM_SPRITE_CACHE_SIZE) throw('Cache');
    }
  tmpv->x=tmpv->y=0; tmpv->z=41; tmpv->cs=1; tmpv->sn=0;
  tmpm->sector[0].floor=0; tmpm->sector[0].ceil=128*65536; tmpm->sector[0].light=160;
  tmpa->active=TRUE; tmpa->sector=0;
  for (i=0;i<${tests.length};i++) {
    n=tests[i*8];
    tmpa->sprite=tmpd->state[n].sprite; tmpa->frame=tmpd->state[n].frame;
    tmpa->flags=tests[i*8+7];
    tmpa->x=tests[i*8+1]*65536; tmpa->y=-tests[i*8+2]*65536;
    tmpa->z=tests[i*8+3]*65536; tmpa->angle=tests[i*8+4]*536870912;
    MemSet(tmpv->pix,77,320*168);
    for (j=0;j<168;j++)
      for (k=0;k<320;k++) {
        n=0; if (!(k%17)) n=-4000000;
        if (!(k%13)) n=4000000;
        tmpv->depth[k+j*320]=n;
      }
    SpriteDraw(tmpv,tmps,tmpa);
    ph=dh=2166136261;
    for (j=0;j<320*168;j++) {
      ph=(ph^tmpv->pix[j])*16777619&0xFFFFFFFF;
      dh=(dh^tmpv->depth[j])*16777619&0xFFFFFFFF;
    }
    if (ph!=tests(U32 *)[i*8+5] || dh!=tests(U32 *)[i*8+6]) {
      "%d PIX %d/%d DEPTH %d/%d\\n",i,ph,tests(U32 *)[i*8+5],dh,tests(U32 *)[i*8+6];
      bad++;
    }
  }
  "FRAMES 7736 IMAGES ${images.size} VIEWS ${tests.length} BAD %d PEAK %d\\n",bad,peak;
  Free(frames); Free(images); Free(tests); Free(tmpa);
  SpritesDel(tmps); ViewDel(tmpv); GraphicsDel(tmpg); MapDel(tmpm);
  GameDataDel(tmpd); WadDel(tmpw);
  if (bad) throw('Draw');
}
TmSpriteTest;
`;
  return {source,files:[
  {name:'FREEDOOM.WAD',bytes},{name:'TMDATA.BIN',bytes:data},{name:'FRAMES.BIN',bytes:frameBytes},
  {name:'IMAGES.BIN',bytes:imageBytes},{name:'TESTS.BIN',bytes:testBytes}],expect:[new RegExp(`FRAMES 7736 IMAGES \\d+ VIEWS ${tests.length} BAD 0`)]};
}},
{name:'state',only:'qemu',warn:false,build:async()=>{
  const data=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const meta=JSON.parse(readFileSync(resolve(root,'Demo/Games/Toom/data.json')));
  assert.equal(createHash('sha256').update(data).digest('hex'),meta.sha256);
  const states=Array.from({length:meta.states},(_,i)=>Array.from({length:7},(_,j)=>
    data.readInt32LE(32+(i*7+j)*4)));
  for (const {frame,column,to} of meta.freedoomFrameChanges)
    assert.equal(states[frame][column??1],to);
  const expected=Buffer.alloc(meta.states*16);
  for (let first=0;first<states.length;first++) {
    let current=first,tics=0,actions=0,hash=0,active=true;
    const enter=()=>{
      let count=0;
      while (current) {
        assert(++count<=states.length,'Zero-tic state cycle');
        const state=states[current];tics=state[2];
        if (state[3]) {actions++;hash=(Math.imul(hash,33)+state[3])>>>0;}
        if (tics) return;
        current=state[4];
      }
      active=false;
    };
    enter();
    for (let tic=0;tic<120;tic++)if(active&&tics!==-1&&!--tics) {
      current=states[current][4];enter();
    }
    [current,tics,actions,hash].forEach((value,i)=>expected.writeUInt32LE(value>>>0,first*16+i*4));
  }
  const invalid=Buffer.from(data);invalid.writeUInt32LE(0xFFFFFFFF,32+16);
  const weaponOffset=data.length-256-meta.weapons*24;
  const badAmmo=Buffer.from(data);badAmmo.writeInt32LE(4,weaponOffset);
  const badWeapon=Buffer.from(data);badWeapon.writeInt32LE(meta.states,weaponOffset+4);
  const oldFormat=Buffer.from(data);oldFormat.writeUInt32LE(2,4);
  let source=['TmData.HH','TmState.HC']
    .map(name=>readFileSync(resolve(root,'Demo/Games/Toom',name),'latin1')).join('\n');
  source+=`
I64 tm_actions,tm_hash;
U0 TmAction(Actor *tmpa,I64 n)
{
  if (!tmpa->active) throw('Action');
  tm_actions++;
  tm_hash=(tm_hash*33+n)&0xFFFFFFFF;
}
U0 TmStateTest()
{
  I64 i,j,bad=0,rng=0,hash=0;
  I32 *expected=FileRead("C:/ORACLE/STATES.BIN");
  U8 *random;
  GameData *tmpd=GameDataNew("C:/ORACLE/TMDATA.BIN");
  Actor *tmpa=CAlloc(sizeof(Actor));
  if (!tmpd || !expected) throw('Files');
  for (i=0;i<TM_STATE_NUM;i++) {
    MemSet(tmpa,0,sizeof(Actor));
    tmpa->active=TRUE;
    tm_actions=0; tm_hash=0;
    ActorState(tmpd,tmpa,i,&TmAction);
    for (j=0;j<120;j++) ActorTick(tmpd,tmpa,&TmAction);
    if (tmpa->state!=expected[i*4] || tmpa->tics!=expected[i*4+1] ||
        tm_actions!=expected[i*4+2] || tm_hash!=expected(U32 *)[i*4+3])
      bad++;
  }
  random=tmpd->random;
  for (i=0;i<768;i++) {
    j=GameRand(tmpd,&rng);
    if (j!=random[(i+1)&255]) throw('Random');
    hash=(hash*33+j)&0xFFFFFFFF;
  }
  if (rng) throw('Wrap');
  if (GameDataNew("C:/ORACLE/BAD.BIN")) throw('StateBad');
  if (GameDataNew("C:/ORACLE/BADAMMO.BIN")) throw('AmmoBad');
  if (GameDataNew("C:/ORACLE/BADWPN.BIN")) throw('WpnBad');
  if (GameDataNew("C:/ORACLE/OLD.BIN")) throw('OldBad');
  "STATES %d TICS %d BAD %d RANDOM %d\\n",TM_STATE_NUM,
        TM_STATE_NUM*120,bad,hash;
  GameDataDel(tmpd);
  Free(tmpa);
  Free(expected);
  if (bad) throw('States');
}
TmStateTest;
`;
  return {source,files:[
  {name:'TMDATA.BIN',bytes:data},{name:'STATES.BIN',bytes:expected},
  {name:'BAD.BIN',bytes:invalid},{name:'BADAMMO.BIN',bytes:badAmmo},
  {name:'BADWPN.BIN',bytes:badWeapon},{name:'OLD.BIN',bytes:oldFormat}],expect:[/STATES 967 TICS 116040 BAD 0/]};
}},
{name:'story',build:async()=>{
  const hash=b=>createHash('sha256').update(b).digest('hex');
  const reference=await StoryReference(),rows=[];
  function word(n){const b=Buffer.alloc(8);b.writeBigInt64LE(BigInt(n));return b;}
  function row(input,exception='',expected=null,missing=false){
    const wad=Buffer.alloc(28+input.length);wad.write('IWAD');wad.writeUInt32LE(1,4);
    wad.writeUInt32LE(12+input.length,8);input.copy(wad,12);
    wad.writeUInt32LE(12,12+input.length);wad.writeUInt32LE(input.length,16+input.length);
    wad.write(missing?'NOMETA':'DEHACKED',20+input.length);
    const ex=Buffer.alloc(8);ex.write(exception);
    const body=[ex,word(wad.length),wad];
    if(expected){body.push(...expected.pars.map(word));for(const s of expected.strings)body.push(word(s===null?-1:s.length),...(s===null?[]:[s]));}
    const bytes=Buffer.concat(body);rows.push(word(bytes.length),bytes);
  }
  for(const c of reference.cases)row(c.input,'',c);
  row(Buffer.alloc(0),'',{pars:Array(68).fill(0),strings:Array(storyKeys.length).fill(null)},true);
  const malformed=[['[PARS]\npar 0 1 30','Map'],['[PARS]\npar 5 1 30','Map'],
    ['[PARS]\npar 1 10 30','Map'],['[PARS]\npar 0 30','Map'],['[PARS]\npar 33 30','Map'],
    ['[PARS]\npar 1 -1','Number'],['[PARS]\npar 1 99999999999999999999999','Number'],
    ['[PARS]\npar 1 1 30 5','Par'],['[STRINGS]\nBGFLATE1 = NINEBYTES','Flat'],
    ['[STRINGS]\nE1TEXT = invalid\0tail','Text']];
  for(const [text,except] of malformed)row(Buffer.from(text,'latin1'),except);
  const bytes=Buffer.concat([word(rows.length/2),...rows]),count=rows.length/2,
    strings=reference.cases.reduce((n,c)=>n+c.strings.filter(s=>s!==null).length,0),
    game=resolve(root,'Demo/Games/Toom'),read=n=>readFileSync(resolve(game,n),'latin1');
  const source=['TmGlbls.HH','TmWad.HC'].map(read).join('\n')+'\n'+
    T('StoryHook.HC')+'\n'+
    read('TmStory.HC').replace(/\bMAlloc\(/g,'TmStoryAlloc(').replace(/\bCAlloc\(/g,'TmStoryCAlloc(')
      .replace(/\bWadRead\(/g,'TmStoryRead(')+'\n'+T('Story.HC');
  const sourceSha256=hash(Buffer.from(source,'latin1')),referenceSha256=hash(bytes),
    provenance={assets:reference.assets,referenceSourceSha256:reference.referenceSourceSha256,
      cases:count,strings,faults:4,malformed:malformed.length},files=[{name:'STORY.BIN',bytes}];
  return {source,files,expect:[new RegExp(`STORY ${count} CASES ${strings} STRINGS 4 FAULTS BAD 0`)],check:"\nif (!tm_story_done) throw('Count');\n",info:{referenceSha256,provenance}};
}},
{name:'switch',timeout:180,build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Switch.HC','SwitchAssets.HC');
  const files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()}];
  return {source,files,expect:[/SWITCH 154 CASES BAD 0/,/SWITCH ASSETS 240 CASES BAD 0/],vars:{tm_switch_done:1,tm_switch_cnt:154,tm_switch_assets:240}};
}},
{name:'teleport',timeout:180,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC','TmTeleport.HC')+'\n'+
    T('Rooms.HC','Teleport.HC');
  const files=[{name:'TMDATA.BIN',bytes}];
  return {source,files,expect:[/TELEPORT 544 CASES BAD 0/],vars:{tm_teleport_done:1,tm_teleport_cnt:544}};
}},
{name:'teleport-map',timeout:180,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),names=Array.from({length:36},(_,i)=>`E${1+Math.floor(i/9)}M${1+i%9}`);
  // Tags and specials are unsigned words; light remains signed.
  const fixture=lumps.slice(),sectorIndex=lumps.findIndex(l=>l.name==='E1M1')+8;
  fixture[sectorIndex]={...fixture[sectorIndex],bytes:Buffer.from(fixture[sectorIndex].bytes)};
  fixture[sectorIndex].bytes.writeUInt16LE(0xabcd,24);
  fixture[sectorIndex].bytes.writeUInt16LE(0xf000,22);
  fixture[sectorIndex].bytes.writeInt16LE(-1,20);
  const sector=MapRead(fixture,sectorIndex-8).sectors[0];
  assert.equal(sector.tag,0xabcd);assert.equal(sector.special,0xf000);assert.equal(sector.light,-1);
  const records=[];let total=0,missing=0;
  for(const name of names) {
    const map=MapRead(lumps,lumps.findIndex(l=>l.name===name));
    const destinations=map.things.map((t,i)=>({t,i,sector:FixedSectorAt(map,t[0]*65536,t[1]*65536)}))
      .filter(({t})=>t[3]===14&&(t[4]&2)&&!(t[4]&16)).sort((a,b)=>a.sector-b.sector||a.i-b.i);
    const lines=map.lines.map((line,i)=>({line,i})).filter(({line})=>[39,97,125,126].includes(line[3]));
    records.push(lines.length);
    for(const {line,i} of lines) {
      const dest=destinations.find(d=>map.sectors[d.sector].tag===line[4]);
      records.push(i,dest?.i??-1,dest?.sector??-1);total++;if(!dest)missing++;
    }
  }
  assert(total>0);
  const packed=Buffer.alloc(records.length*8);records.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  let source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmDamage.HC','TmTeleport.HC');
  source+=`
U8 *tm_telemap_names="${names.join('')}";
I64 tm_telemap_cnt=0,tm_telemap_missing=0,tm_telemap_done=0;
U0 TmTeleportMaps()
{
  I64 *body=FileRead("C:/ORACLE/TELEMAP.BIN"),*row=body,i,j,n,angle,before,random;
  Wad *wad=WadNew("C:/ORACLE/FREEDOOM.WAD");
  GameData *data=GameDataNew("C:/ORACLE/TMDATA.BIN");
  U8 name[5];
  Map *map;
  World *world;
  Motion *motion;
  Actor *actor,*fog,*old_fog;
  Thing *dest;
  Player player;
  Bool result;
  if (!body || !wad || !data) throw('Files');
  name[4]=0;
  for (i=0;i<36;i++) {
    MemCpy(name,tm_telemap_names+i*4,4); map=MapNew(wad,name);
    if (!map) throw('Map');
    world=WorldNew(map,data); WorldLoadThings(world);
    MemSet(&player,0,sizeof(Player)); player.view_height=41*65536;
    motion=MotionNew(world,&player); actor=WorldActorGet(world,world->player);
    if (!actor) throw('Player');
    n=*row++;
    for (j=0;j<n;j++,row+=3) {
      before=world->actor_cnt; random=world->random;
      result=ActorTeleport(motion,actor,row[0],0);
      if (row[1]<0) {
        if (result || world->actor_cnt!=before || world->random!=random)
          throw('Missing');
        tm_telemap_missing++;
      } else {
        dest=map->thing+row[1]; angle=536870912*(dest->angle/45)&0xFFFFFFFF;
        if (!result || actor->x!=dest->x*65536 || actor->y!=dest->y*65536 ||
              actor->sector!=row[2] || actor->angle!=angle ||
              actor->z!=map->sector[row[2]].floor || actor->reaction!=18 ||
              player.view_z!=actor->z+41*65536) {
          "TELEPORT MAP %s LINE %d THING %d RESULT %d\\n",name,row[0],row[1],result;
          throw('Dest');
        }
        fog=WorldActorGet(world,world->last); old_fog=WorldActorGet(world,fog->tick_last);
        if (fog->type!=TM_MT_TFOG || old_fog->type!=TM_MT_TFOG) throw('Fog');
        WorldRemove(world,fog); WorldRemove(world,old_fog);
      }
      tm_telemap_cnt++;
    }
    MotionDel(motion); WorldDel(world); MapDel(map);
  }
  Free(body); GameDataDel(data); WadDel(wad); tm_telemap_done=1;
  "TELEMAP %d LINES MISSING %d BAD 0\\n",tm_telemap_cnt,tm_telemap_missing;
}
TmTeleportMaps;
`;
  const files=[{name:'FREEDOOM.WAD',bytes},{name:'TELEMAP.BIN',bytes:packed},
    TMDATA];
  return {source,files,expect:[new RegExp(`TELEMAP ${total} LINES MISSING ${missing} BAD 0`)],vars:{tm_telemap_done:1,tm_telemap_cnt:total,tm_telemap_missing:missing}};
}},
{name:'texture',timeout:240,only:'qemu',warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),find=name=>lumps.findLast(l=>l.name===name);
  const pn=find('PNAMES').bytes,pnames=Array.from({length:pn.readUInt32LE(0)},(_,i)=>
    pn.toString('ascii',4+i*8,12+i*8).replace(/\0.*$/s,''));
  const records=[];
  for (const name of ['TEXTURE1','TEXTURE2']) {
    const b=find(name).bytes;
    for (let i=0;i<b.readUInt32LE(0);i++) {
      const offset=b.readUInt32LE(4+i*4),w=b.readUInt16LE(offset+12),h=b.readUInt16LE(offset+14);
      const pixels=new Uint16Array(w*h).fill(256);
      for (let j=0;j<b.readUInt16LE(offset+20);j++) {
        const p=offset+22+j*10,x0=b.readInt16LE(p),y0=b.readInt16LE(p+2);
        const patch=find(pnames[b.readUInt16LE(p+4)]).bytes;
        for (let x=0;x<patch.readUInt16LE(0);x++) {
          let at=patch.readUInt32LE(8+x*4),previous=-1;
          while (patch[at]!==255) {
            const count=patch[at+1];let y=patch[at];
            if (y<=previous)y+=previous;
            previous=y;
            for (let k=0;k<count;k++) {
              const dx=x0+x,dy=y0+y+k;
              if (dx>=0&&dx<w&&dy>=0&&dy<h)pixels[dy*w+dx]=patch[at+3+k];
            }
            at+=count+4;
          }
        }
      }
      let hash=2166136261;
      for(const p of pixels)hash=Math.imul(hash^p,16777619)>>>0;
      records.push([w,h,hash]);
    }
  }
  assert.equal(records.length,asset.textures);
  const expected=Buffer.alloc(records.length*12);
  records.flat().forEach((value,i)=>expected.writeUInt32LE(value>>>0,i*4));
  let source=['TmGlbls.HH','TmWad.HC','TmGr.HC','TmTex.HC']
    .map(name=>readFileSync(resolve(root,'Demo/Games/Toom',name),'latin1')).join('\n');
  source+=`
U0 TmTextureTest()
{
  I64 i,j,k,hash,bad=0,peak=0,pixels=0,read_bytes;
  F64 start=tS;
  U32 *expected=FileRead("C:/ORACLE/TEXTURES.BIN");
  Wad *tmpw=WadNew("C:/ORACLE/FREEDOOM.WAD");
  Graphics *tmpg;
  Image *tmpi;
  if (!tmpw || !expected) throw('Files');
  tmpg=GraphicsNew(tmpw);
  if (!tmpg || tmpg->tex_cnt!=${records.length}) throw('Graphics');
  if (tmpg->cache_size) throw('Eager');
  read_bytes=tmpw->read_bytes;
  if (read_bytes>150000) throw('ReadAll');
  for (i=0;i<${records.length};i++) {
    tmpi=TextureGet(tmpg,i);
    if (!tmpi) {"REJECT TEXTURE %d\\n",i;throw('Texture');}
    if (tmpi->width!=expected[i*3] || tmpi->height!=expected[i*3+1])
      throw('Size');
    hash=2166136261;
    for (j=0;j<tmpi->width*tmpi->height;j++)
      hash=(hash^tmpi->pix[j])*16777619&0xFFFFFFFF;
    if (hash!=expected[i*3+2]) bad++;
    pixels+=j;
    peak=MaxI64(peak,tmpg->cache_size);
    k=tmpw->read_bytes;
    if (TextureGet(tmpg,i)!=tmpi || tmpw->read_bytes!=k)
      throw('Cache');
    if (peak>TM_CACHE_SIZE) throw('Limit');
  }
  tmpi=TextureGet(tmpg,0);
  if (!tmpi) throw('Reload');
  hash=2166136261;
  for (j=0;j<tmpi->width*tmpi->height;j++)
    hash=(hash^tmpi->pix[j])*16777619&0xFFFFFFFF;
  if (hash!=expected[2]) throw('Evict');
  tmpi=TextureHold(tmpg,0);
  for (i=0;i<${records.length};i++) {
    if (!TextureGet(tmpg,i)) throw('Pinned');
    if (tmpg->texture[0].image!=tmpi) throw('FreedPin');
    if (tmpg->cache_size>TM_CACHE_SIZE) throw('Limit');
  }
  TextureDrop(tmpg,0);
  if (tmpg->texture[0].pins) throw('Unpin');
  "TEXTURES ${records.length} PIXELS %d BAD %d START_READ %d CACHE_PEAK %d MS %.1f\\n",
        pixels,bad,read_bytes,peak,(tS-start)*1000;
  GraphicsDel(tmpg);
  WadDel(tmpw);
  Free(expected);
  if (bad) throw('Pixels');
}
TmTextureTest;
`;
  return {source,files:[
  {name:'FREEDOOM.WAD',bytes},{name:'TEXTURES.BIN',bytes:expected}],expect:[new RegExp(`TEXTURES ${records.length} PIXELS \\d+ BAD 0`)]};
}},
{name:'think',timeout:180,build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Think.HC');
  const files=[TMDATA];
  return {source,files,expect:[/THINK 18 REAL CASES BAD 0/],vars:{tm_think_done:1,tm_think_cases:18}};
}},
{name:'think-map',timeout:180,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),names=Array.from({length:36},(_,i)=>`E${1+Math.floor(i/9)}M${1+i%9}`),
    records=[];let controllers=0,secrets=0,sectors=0;
  for(const name of names) {
    const map=MapRead(lumps,lumps.findIndex(l=>l.name===name)),order=[],specials=[];let count=0;
    for(const [i,sector] of map.sectors.entries()) {
      const n=sector.special;let kind=0;
      if([1,2,3,4,8,12,13,17].includes(n))kind=3;
      else if([10,14].includes(n))kind=2;
      if(n===9)count++;
      if(kind)order.push(kind,i);
      specials.push(kind&&n!==4?0:n);
    }
    records.push(map.sectors.length,order.length/2,count,...specials,...order);
    controllers+=order.length/2;secrets+=count;sectors+=map.sectors.length;
  }
  const packed=Buffer.alloc(records.length*8);records.forEach((n,i)=>packed.writeBigInt64LE(BigInt(n),i*8));
  let source=ToomText();
  source+=`
U8 *tm_thinkmap_names="${names.join('')}";
I64 tm_thinkmap_cnt=0,tm_thinkmap_secrets=0,tm_thinkmap_done=0;
U0 TmThinkMaps()
{
  I64 *body=FileRead("C:/ORACLE/THINKMAP.BIN"),*row=body,i,j,n,secrets,id;
  Wad *wad=WadNew("C:/ORACLE/FREEDOOM.WAD");
  GameData *data=GameDataNew("C:/ORACLE/TMDATA.BIN");
  Map *map;
  World *world;
  Motion *motion;
  Sectors *sectors;
  Specials *specials;
  Actor *actor;
  Mover *mover;
  Light *light;
  Thinker *tmpq;
  U8 name[5];
  if (!body || !wad || !data) throw('Files');
  name[4]=0;
  for (i=0;i<36;i++) {
    MemCpy(name,tm_thinkmap_names+i*4,4); map=MapNew(wad,name);
    if (!map || map->sector_cnt!=row[0]) throw('Map');
    n=row[1]; secrets=row[2]; row+=3;
    world=WorldNew(map,data); WorldLoadThings(world);
    motion=MotionNew(world); sectors=SectorsNew(motion);
    specials=SpecialsNew(sectors); SpecialsInit(specials);
    if (world->total_secrets!=secrets) throw('Secrets');
    tm_thinkmap_secrets+=secrets;
    for (j=0;j<map->sector_cnt;j++)
      if (map->sector[j].special!=*row++) throw('Special');
    tmpq=world->thinkers.next; id=world->first;
    while (actor=WorldActorGet(world,id)) {
      if (tmpq!=&actor->thinker || tmpq->kind!=TM_THINK_ACTOR) throw('Actors');
      tmpq=tmpq->next; id=actor->tick_next;
    }
    for (j=0;j<n;j++,row+=2) {
      if (tmpq==&world->thinkers || tmpq->kind!=row[0]) throw('Kind');
      if (tmpq->kind==TM_THINK_MOVER) {
        mover=tmpq;
        if (mover->sector!=row[1]) throw('Door');
      } else {
        light=tmpq;
        if (light->sector!=row[1]) throw('Light');
      }
      if (tmpq->next->last!=tmpq || tmpq->last->next!=tmpq) throw('Links');
      tmpq=tmpq->next; tm_thinkmap_cnt++;
    }
    if (tmpq!=&world->thinkers) throw('Extra');
    SpecialsDel(specials); SectorsDel(sectors); MotionDel(motion);
    WorldDel(world); MapDel(map);
  }
  GameDataDel(data); WadDel(wad); Free(body); tm_thinkmap_done=1;
  "THINKMAP %d CONTROLLERS %d SECRETS BAD 0\\n",tm_thinkmap_cnt,tm_thinkmap_secrets;
}
TmThinkMaps;
`;
  const files=[{name:'THINKMAP.BIN',bytes:packed},{name:'FREEDOOM.WAD',bytes},
    TMDATA];
  return {source,files,expect:[new RegExp(`THINKMAP ${controllers} CONTROLLERS ${secrets} SECRETS BAD 0`)],vars:{tm_thinkmap_done:1,tm_thinkmap_cnt:controllers,tm_thinkmap_secrets:secrets}};
}},
{name:'think-order',timeout:180,build:async()=>{
  const {rows}=await ThinkReference(),records=[rows.length,...rows.flat()],packed=Buffer.alloc(records.length*8);
  records.forEach((n,i)=>packed.writeBigInt64LE(BigInt(n),i*8));
  let calls=0;
  for(const row of rows) {let at=7;for(let pass=0;pass<2;pass++){const n=row[at++];calls+=n;at+=n;}assert.equal(at,row.length);}
  const names=ToomIncludes(),end=names.indexOf('TmTick');assert(end>0);
  let source=names.slice(0,end)
    .map(n=>readFileSync(resolve(game,ToomFile(n)),'latin1')).join('\n')+'\n'+
    T('Rooms.HC');
  const fixture=T('ThinkOrder.HC'),marker='//ThinkersTick.';
  assert.equal(fixture.split(marker).length,2);
  source+='\n'+fixture.replace(marker,`
#define ActorThink TmOrderActor
#define DoorTick TmOrderMover
#define FloorTick TmOrderMover
#define PlatTick TmOrderMover
#define CeilTick TmOrderMover
#define LightTick TmOrderLight
${G('TmTick.HC')}
`);
  const files=[{name:'THINK.BIN',bytes:packed},TMDATA];
  return {source,files,expect:[new RegExp(`THINK ${rows.length} CASES ${calls} CALLS BAD 0`)],vars:{tm_order_done:1,tm_order_cases:rows.length,tm_order_calls:calls}};
}},
{name:'touch',timeout:180,build:async()=>{
  const {rows,reference}=await TouchReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmTouch','TmLevel'].includes(name));
  source+='\n'+T('TouchProbe.HC')+
    '\n#define ActorDamage TmTouchDamage\n#define PlayerTouch TmTouchPickup\n#define ActorState TmTouchState\n'+
    G('TmTouch.HC')+'\n'+
    T('Rooms.HC','Touch.HC');
  const files=[TMDATA,{name:'TOUCH.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`TOUCH ${rows.length} DECISIONS BAD 0`)],vars:{tm_touch_done:1,tm_touch_cases:rows.length},info:{reference}};
}},
{name:'touch-real',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','TouchReal.HC');
  const files=[TMDATA];
  return {source,files,expect:[/TOUCH 1037 REAL CASES BAD 0/],check:"\nif (tm_touch_real_done!=1 || tm_touch_real_cases!=1037) throw('Count');\n"};
}},
{name:'tracer',build:async()=>{
  let source=ToomText()+'\n'+
    T('Rooms.HC','Tracer.HC');
  const data=readFileSync(resolve(game,'TMDATA.BIN')),rnd=data.subarray(-256),rows=[];
  const trig=32+967*28+137*92+138*4+109*8,sine=n=>data.readInt32LE(trig+n*4);
  const fixed=(a,b)=>Number(BigInt.asIntN(32,BigInt(a)*BigInt(b)>>16n));
  const type=6,off=32+967*28+type*92,speed=data.readInt32LE(off+15*4),state=data.readInt32LE(off+4),sound=data.readInt32LE(off+16);
  for(const x of [-64*65536,-10*65536])for(const z of [0,16*65536])for(const tz of [0,20*65536,80*65536])
    for(const shadow of [0,262144])for(const seed of [0,1,127,255]) {
    let index=seed;const rand=()=>rnd[index=(index+1)&255];
    let face=0;if(shadow){const first=rand();face=((first-rand())*2097152)>>>0;}
    const look=rand()&3,soundRng=index;let angle=0;
    if(shadow){const first=rand();angle=((first-rand())*1048576)>>>0;}
    const vx=fixed(speed,sine((angle>>>19)+2048)),vy=fixed(speed,sine(angle>>>19));
    const vz=Math.trunc((tz-z-16*65536)/Math.max(1,Math.trunc(128*65536/speed)));
    const tics=Math.max(1,data.readInt32LE(32+state*28+8)-(rand()&3));
    const px=x+(vx>>1)+vx,py=(vy>>1)+vy,pz=z+48*65536+(vz>>1),sector=px<=0?1:0;
    rows.push([x,z,tz,shadow,seed,face,z,index,angle,vx,vy,vz,px,py,pz,tics,look,sector,(sector?-3:7)*65536,(sector?128:96)*65536,sound,soundRng]);
  }
  const spawnTics=type=>{const state=data.readInt32LE(32+967*28+type*92+4);return data.readInt32LE(32+state*28+8);};
  const defs=Object.fromEntries([...readFileSync(resolve(game,'TmData.HH'),'ascii').matchAll(/^#define (TM_\w+)\s+(\d+)$/gm)].map(m=>[m[1],Number(m[2])]));
  source=`#define TM_TRACER_VX ${fixed(speed,sine(2048))}\n#define TM_TRACER_VY ${fixed(speed,sine(0))}\n`+
    `#define TM_TRACER_PUFF_Z ${32*65536+(rnd[1]-rnd[2])*1024}\n`+
    `#define TM_TRACER_PUFF_TICS ${Math.max(1,spawnTics(defs.TM_MT_PUFF)-(rnd[4]&3))}\n`+
    `#define TM_TRACER_SMOKE_TICS ${Math.max(1,spawnTics(defs.TM_MT_SMOKE)-(rnd[6]&3))}\n`+source;
  const values=[rows.length,...rows.flat()],packed=Buffer.alloc(values.length*8);
  values.forEach((v,i)=>packed.writeBigInt64LE(BigInt(v),i*8));
  const total=rows.length+14,files=[{name:'TMDATA.BIN',bytes:data},{name:'TRACREAL.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`TRACER ${total} REAL CASES BAD 0`)],check:`\nif (tm_tracer_real_done!=1 || tm_tracer_real_cases!=${total}) throw('Count');\n`};
}},
{name:'tracer-decisions',timeout:180,build:async()=>{
  const rows=await TracerReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && !['TmCombat','TmEffect','TmVile','TmBrain'].includes(name));
  const combat=G('TmCombat.HC'),split=combat.indexOf('U0 EnemySkelMissile');assert(split>0);
  source+='\n'+combat.slice(0,split)+'\n'+T('TracerProbe.HC')+
    '\n#define WorldSpawn TmTracerSpawn\n#define ImpactNew TmTracerPuff\n'+
    '#define AngleFrom TmTracerAngle\n'+combat.slice(split)+'\n'+
    T('Rooms.HC','TracerDecisions.HC');
  const files=[TMDATA,{name:'TRACER.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`TRACER ${rows.length} DECISIONS BAD 0`)],vars:{tm_tracer_done:1,tm_tracer_cases:rows.length}};
}},
{name:'vile',build:async()=>{
  const source=ToomText()+'\n'+
    T('Rooms.HC','Vile.HC');
  const files=[TMDATA];
  return {source,files,expect:[/VILE 25 REAL CASES BAD 0/],check:"\nif (tm_vile_real_done!=1 || tm_vile_real_cases!=25) throw('Count');\n"};
}},
{name:'vile-decisions',timeout:180,build:async()=>{
  const rows=await VileReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && name!=='TmVile');
  source+='\n'+T('VileProbe.HC')+
    '\n#define WorldPosition TmVilePosition\n#define EnemyFace TmVileFace\n'+
    '#define ActorState TmVileState\n#define EnemySnd TmVileSound\n#define EnemyChase TmVileChase\n'+
    G('TmVile.HC')+'\n'+
    T('Rooms.HC','VileDecisions.HC');
  const files=[TMDATA,{name:'VILE.BIN',bytes:packed}];
  return {source,files,expect:[new RegExp(`VILE ${rows.length} DECISIONS BAD 0`)],vars:{tm_vile_done:1,tm_vile_cases:rows.length}};
}},
{name:'wad-lock',timeout:90,build:async()=>{
  const read=n=>readFileSync(resolve(root,n),'latin1');
  const source=read('Demo/Games/Toom/TmGlbls.HH')+'\n'+read('Demo/Games/Toom/Test/WadLockHook.HC')+
    '\n#define FBlkRead TmWadBlocks\n'+read('Demo/Games/Toom/TmWad.HC')+
    '\n'+read('Demo/Games/Toom/Test/WadLock.HC');
  return {source,files:[],expect:[/WAD LOCK 26 CASES 16 FAULTS [1-7] GAPS BAD 0/],check:"\nif (!tm_wad_done || tm_wad_cases!=26 || tm_wad_faults!=16 || !tm_wad_gaps) throw('Count');\n"};
}},
{name:'walk-decisions',timeout:180,build:async()=>{
  const rows=await WalkReference(),packed=pack(rows);
  let source=ToomText(name=>!['TmActions','TmLevel'].includes(name) && !['TmChase','TmEffect','TmVile','TmBrain'].includes(name));
  const chase=G('TmChase.HC'),split=chase.indexOf('Bool EnemyWalk(');assert(split>0);
  source+='\n'+T('WalkProbe.HC')+
    '\n#define WorldTryMove TmWalkTry\n#define LineUse TmWalkUse\n'+chase.slice(0,split)+'\n'+
    T('Rooms.HC','WalkDecisions.HC');
  const files=[TMDATA,{name:'WALK.BIN',bytes:packed}];
  const total=rows.length+2;
  return {source,files,expect:[new RegExp(`WALK ${total} DECISIONS BAD 0`)],check:`\nif (tm_walk_done!=1 || tm_walk_cases!=${total}) throw('Count');\n`};
}},
{name:'weapon',warn:false,build:async()=>{
  const bytes=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmMath.HC','TmWorld.HC','TmContact.HC','TmMove.HC','TmPath.HC','TmSlide.HC','TmPlayer.HH','TmMotion.HC','TmAttack.HC','TmDamage.HC','TmItems.HC','TmImpact.HC','TmWeapon.HC')+'\n'+
    T('Rooms.HC','Weapon.HC');
  const offset=bytes.length-256-216;
  const rows=Array.from({length:9},(_,i)=>Array.from({length:6},(_,j)=>bytes.readInt32LE(offset+i*24+j*4)));
  const profiles=[[0,0,0,0],[1,1,1,1],[0,2,39,0],[0,2,40,1],[0,0,41,0],[50,8,100,2]];
  const priorities=[5,8,3,2,1,7,4,6,0],need=n=>n===6?40:n===8?2:1,cases=[];
  for(let ready=0;ready<9;ready++)for(let mask=1;mask<512;mask+=2)for(const ammo of profiles){
    const own=mask|1<<ready,kind=rows[ready][0],ok=kind===5||ammo[kind]>=need(ready);
    const pending=ok?10:priorities.find(n=>(own&(1<<n))&&(rows[n][0]===5||ammo[rows[n][0]]>=need(n)));
    cases.push([ready,own,...ammo,+ok,pending,ok?0:rows[ready][2]]);
  }
  const records=Buffer.alloc(8+cases.length*72);records.writeBigInt64LE(BigInt(cases.length));
  cases.flat().forEach((n,i)=>records.writeBigInt64LE(BigInt(n),8+i*8));
  const total=cases.length+35;
  const files=[{name:'TMDATA.BIN',bytes},{name:'WPAMMO.BIN',bytes:records}];
  return {source,files,expect:[new RegExp(`WEAPON ${total} CASES BAD 0`)],vars:{tm_weapon_done:1,tm_weapon_cnt:total}};
}},
{name:'window',timeout:180,build:async()=>{
  const source=ToomText()+'\n'+
    G('TmOverlay.HC','TmScreen.HC','TmPlay.HC')+'\n'+
    T('Window.HC');
  const files=[{name:'FREEDOOM.WAD',bytes:FreedoomRead()},TMDATA];
  return {source,files,expect:[/WINDOW 3 RUNS INPUT FOCUS PAUSE EXIT FAULT RESTORE BAD 0/],check:"\nif (tm_window_done!=1) throw('Count');\n"};
}},
{name:'world',timeout:240,only:'qemu',warn:false,build:async()=>{
  const bytes=FreedoomRead(),lumps=WadRead(bytes),data=readFileSync(resolve(root,'Demo/Games/Toom/TMDATA.BIN'));
  const defs=readFileSync(resolve(root,'Demo/Games/Toom/TmData.HH'),'ascii'),constant=name=>Number(defs.match(new RegExp(`#define TM_${name}\\s+(\\d+)`))[1]);
  const states=Array.from({length:967},(_,i)=>Array.from({length:7},(_,j)=>data.readInt32LE(32+i*28+j*4)));
  const infos=Array.from({length:137},(_,i)=>Array.from({length:23},(_,j)=>data.readInt32LE(32+967*28+i*92+j*4)));
  const random=data.subarray(data.length-256),records=[];
  for(const lump of lumps)if(/^E[1-4]M[1-9]$/.test(lump.name)) {
    const map=MapRead(lumps,lumps.indexOf(lump));
    for(const skill of [0,2,4]) {
      let index=0,kills=0,items=0,player=0;const actors=[];
      const rand=()=>random[index=(index+1)&255];
      for(let i=0;i<map.things.length;i++) {
        const thing=map.things[i],isPlayer=thing[3]===1,bit=skill<2?1:skill===2?2:4;
        if(!isPlayer&&(!(thing[4]&bit)||thing[4]&16||[2,3,4,11].includes(thing[3])))continue;
        const type=isPlayer?constant('MT_PLAYER'):infos.findIndex(inf=>inf[0]===thing[3]);assert(type>=0,`${map.name}:${thing[3]}`);
        const info=infos[type],state=states[info[1]],lastlook=rand()&3;
        const x=thing[0]*65536,y=thing[1]*65536,sector=FixedSectorAt(map,x,y),s=map.sectors[sector];
        const z=(info[21]&constant('MF_SPAWNCEILING'))?s.ceil*65536-info[17]:s.floor*65536;
        let tics=state[2],flags=info[21];
        if(!isPlayer) {
          if(tics>0)tics=1+rand()%tics;
          if(thing[4]&8)flags|=constant('MF_AMBUSH');
          if(info[21]&constant('MF_COUNTKILL'))kills++;
          if(info[21]&constant('MF_COUNTITEM'))items++;
        }
        if(isPlayer)player=actors.length+1;
        actors.push([type,info[1],tics,state[0],state[1],info[2],flags,x,y,z,
          Math.imul(Math.trunc(thing[2]/45),0x20000000)>>>0,sector,skill===4?0:info[5],lastlook,
          isPlayer?-1:i,s.floor*65536,s.ceil*65536,info[16],info[17]]);
      }
      let hash=2166136261;
      for(const a of actors)for(const n of a)hash=Math.imul(hash^n,16777619)>>>0;
      records.push([actors.length,kills,items,index,hash,player]);
    }
  }
  const expected=Buffer.alloc(records.length*24);records.flat().forEach((n,i)=>expected.writeUInt32LE(n>>>0,i*4));
  let source=G('TmGlbls.HH','TmWad.HC','TmMap.HC','TmData.HH','TmClip.HC','TmState.HC','TmWorld.HC');
  source+=`
I64 TmActorHash(I64 hash,Actor *tmpa)
{
  I64 i,values[19];
  values[0]=tmpa->type; values[1]=tmpa->state; values[2]=tmpa->tics;
  values[3]=tmpa->sprite; values[4]=tmpa->frame; values[5]=tmpa->health;
  values[6]=tmpa->flags; values[7]=tmpa->x; values[8]=tmpa->y; values[9]=tmpa->z;
  values[10]=tmpa->angle; values[11]=tmpa->sector; values[12]=tmpa->reaction;
  values[13]=tmpa->lastlook; values[14]=tmpa->spawn;
  values[15]=tmpa->floor; values[16]=tmpa->ceil;
  values[17]=tmpa->radius; values[18]=tmpa->height;
  for (i=0;i<19;i++) hash=(hash^values[i])*16777619&0xFFFFFFFF;
  return hash;
}
U0 TmLinksChk(World *tmpw)
{
  I64 i,n,id,prev,count=0;
  U8 *seen=CAlloc(tmpw->slot_cap);
  Actor *tmpa;
  for (i=0;i<tmpw->map->blockmap(U16 *)[2]*tmpw->map->blockmap(U16 *)[3];i++) {
    id=tmpw->blocks[i]; prev=0;
    while (id) {
      tmpa=WorldActorGet(tmpw,id,FALSE);
      if (!tmpa || tmpa->world!=tmpw || tmpa->block!=i || tmpa->block_last!=prev) throw('Link');
      n=id.u32[0]-1;
      if (seen[n]) throw('Dup');
      seen[n]=1;
      if (++count>tmpw->actor_cnt) throw('Cycle');
      prev=id; id=tmpa->block_next;
    }
  }
  for (i=0;i<tmpw->slot_cap;i++)
    if (tmpa=tmpw->slot[i].actor) {
      if (seen[i]!=(tmpa->block>=0)) throw('Missing');
      if (tmpa->flags&TM_MF_NOBLOCKMAP && tmpa->block>=0) throw('Effect');
    }
  id=tmpw->first; prev=0; count=0;
  while (id) {
    tmpa=WorldActorGet(tmpw,id,FALSE);
    if (!tmpa || tmpa->tick_last!=prev) throw('Thinker');
    if (++count>tmpw->actor_cnt) throw('Cycle');
    prev=id; id=tmpa->tick_next;
  }
  if (count!=tmpw->actor_cnt || tmpw->last!=prev) throw('Order');
  Free(seen);
}
U0 TmWorldTest()
{
  I64 i,j,k,n=0,hash,bad=0,total=0,id,newid,old_cap;
  F64 start=tS;
  U32 *expected=FileRead("C:/ORACLE/WORLDS.BIN");
  U8 name[9];
  Wad *wad=WadNew("C:/ORACLE/FREEDOOM.WAD");
  GameData *data=GameDataNew("C:/ORACLE/TMDATA.BIN");
  Map *map;
  World *world;
  Actor *tmpa,*keep;
  if (!wad || !data || !expected) throw('Files');
  for (i=0;i<36;i++) {
    StrPrint(name,"E%dM%d",i/9+1,i%9+1); map=MapNew(wad,name);
    for (j=0;j<3;j++) {
      world=WorldNew(map,data,j*2); WorldLoadThings(world);
      hash=2166136261;
      for (k=0;k<world->slot_cap;k++)
        if (tmpa=world->slot[k].actor) hash=TmActorHash(hash,tmpa);
      if (world->actor_cnt!=expected[n] || world->total_kills!=expected[n+1] ||
            world->total_items!=expected[n+2] || world->random!=expected[n+3] ||
            hash!=expected[n+4] || world->player.u32[0]!=expected[n+5]) {
        if (bad<8) "%s SKILL %d COUNT %d/%d HASH %d/%d RANDOM %d/%d\\n",
              name,j*2,world->actor_cnt,expected[n],hash,expected[n+4],world->random,expected[n+3];
        bad++;
      }
      total+=world->actor_cnt; n+=6;
      TmLinksChk(world);
      if (!i && !j) {
        keep=WorldActorGet(world,world->player); id=keep->id; old_cap=world->slot_cap;
        for (k=0;k<old_cap+1;k++) WorldSpawn(world,TM_MT_PUFF,keep->x,keep->y);
        if (world->slot_cap<=old_cap || WorldActorGet(world,id)!=keep) throw('Growth');
        TmLinksChk(world);
        keep->active=FALSE;
        if (WorldActorGet(world,id) || WorldActorGet(world,id,FALSE)!=keep) throw('Active');
        WorldSweep(world);
        if (WorldActorGet(world,id,FALSE)) throw('Stale');
        tmpa=WorldSpawn(world,TM_MT_PLAYER,0,0);
        newid=tmpa->id;
        if (world->last!=newid) throw('Append');
        if (newid==id || newid.u32[0]!=id.u32[0] || WorldActorGet(world,id,FALSE)) throw('Reuse');
        WorldActorUnlink(world,tmpa);
        tmpa->x=map->blockmap[0]*65536-1000*65536;
        WorldActorLink(world,tmpa);
        if (tmpa->block!=-1) throw('Outside');
        WorldActorUnlink(world,tmpa); tmpa->x=0; tmpa->y=0; WorldActorLink(world,tmpa);
        TmLinksChk(world);
        if (WorldActorGet(world,0) || WorldActorGet(world,I64_MAX)) throw('Handle');
      }
      WorldDel(world);
    }
    MapDel(map);
  }
  "WORLDS 108 ACTORS %d BAD %d MS %.1f\\n",total,bad,(tS-start)*1000;
  WadDel(wad); GameDataDel(data); Free(expected);
  if (bad) throw('Spawn');
}
TmWorldTest;
`;
  return {source,files:[
  {name:'FREEDOOM.WAD',bytes},{name:'TMDATA.BIN',bytes:data},{name:'WORLDS.BIN',bytes:expected}],expect:[/WORLDS 108 ACTORS \d+ BAD 0/]};
}},
//Standalone drivers: several sources, a built module, real workers or Chromium.
{name:'browser',script:'browser.test.mjs',only:'hemu'},
{name:'draw',script:'draw.test.mjs',only:'qemu'},
{name:'games-window',script:'games-window.test.mjs',only:'hemu'},
{name:'module',script:'module.test.mjs',only:'qemu'},
{name:'module-browser',script:'module-browser.test.mjs',only:'hemu',needs:['MODULE']},
{name:'module-build',script:'module-build.test.mjs',only:'qemu'},
{name:'module-worker',script:'module-worker.test.mjs',only:'hemu',needs:['MODULE']},
{name:'play-audio',script:'play-audio.test.mjs',only:'qemu'},
{name:'speaker-worker',script:'speaker-worker.test.mjs',only:'hemu'},
{name:'surface-draw',script:'surface-draw.test.mjs'},
{name:'worker',script:'worker.test.mjs',only:'hemu'}
];

async function Wait(h,id,iters)
{//Runs HEMU until a guest job ends; it must end done.
  for(let i=0;i<iters&&!['done','failed','error'].includes(h.gx.status(id)?.state);i++)await h.Run();
  assert.equal(h.gx.status(id)?.state,'done',JSON.stringify(h.gx.status(id)));
}

async function Qemu(row,b)
{//Runs a built check in original TempleOS.
  assert(process.env.HOLYC_WASM,'Set HOLYC_WASM to the checkout with tests/oracle/Qemu.mjs.');
  const {QemuRun}=await import(pathToFileURL(resolve(process.env.HOLYC_WASM,'tests/oracle/Qemu.mjs')));
  const result=await QemuRun([Buffer.from(b.source,'latin1')],{files:b.files,timeout:row.timeout||120});
  const r=result.results[0],save=extra=>writeFileSync(resolve(out,`${row.name}-qemu.json`),
    JSON.stringify({...result,sourceSha256:sha(Buffer.from(b.source,'latin1')),...b.info,...extra},null,2)+'\n');
  save({});
  assert.equal(result.results.length,1);assert.equal(r.except,'',r.out.slice(-2000));
  if(row.warn!==false)assert.doesNotMatch(r.out,/WARNING/);
  for(const e of b.expect)assert.match(r.out,e);
  if(b.qemu)save(b.qemu(r));
}

async function Hemu(row,b)
{//Runs a built check in HEMU, as a launched file or compiled in Adam.
  assert(process.env.TEMPLEOS_WEB,'Set TEMPLEOS_WEB to the checkout with built HEMU dependencies.');
  const {GuestHarness}=await import(pathToFileURL(resolve(process.env.TEMPLEOS_WEB,'hemu/holyc-wasm/Apps/HEMU/Kernel/Test/GuestHarness.mjs')));
  const h=await GuestHarness(row.harness||{disk:true}),iters=row.iters||4000;
  const files=b.check?[...b.files,{name:'CHK.HC',bytes:Buffer.from(b.source+b.check,'latin1')}]:b.files;
  for(const file of files)await Wait(h,h.gx.writeFile({path:`C:/ORACLE/${file.name}`,bytes:file.bytes}),iters);
  if(b.check)await Wait(h,h.gx.launch({path:'C:/ORACLE/CHK.HC'}),iters);
  else {
    await h.Exec(b.source);
    for(const [name,n] of Object.entries(b.vars||{})) {
      const v=h.gx.varFind(name);assert(v,name);assert.equal(h.gx.rd64(v),n,name);
    }
  }
  if(!b.hemu)return {};
  const path=resolve(out,`${row.name}-qemu.json`),ref=existsSync(path)?JSON.parse(readFileSync(path)):null;
  if(ref)assert.equal(ref.sourceSha256,sha(Buffer.from(b.source,'latin1')),'The native reference ran another source.');
  return b.hemu(h,ref);
}

async function Script(row)
{//Runs a standalone driver; it passes when it exits 0.
  const child=spawn(process.execPath,[resolve(here,row.script)],{stdio:['ignore','pipe','inherit']});
  let text='';child.stdout.on('data',d=>text+=d);
  const [code]=await new Promise(ok=>child.on('close',(...a)=>ok(a)));
  writeFileSync(resolve(out,`${row.name}-${backend}.json`),text);
  assert.equal(code,0,`${row.script} exited ${code}`);
  return {};
}

async function One(name)
{//Runs one check in this process and prints one line.
  const row=Chks.find(r=>r.name===name),start=performance.now();
  mkdirSync(out,{recursive:true});
  if(row.script)return Script(row);
  const b=await row.build(),extra=await (backend==='qemu'?Qemu:Hemu)(row,b)||{};
  if(backend==='hemu')writeFileSync(resolve(out,`${row.name}-hemu.json`),
    JSON.stringify({backend,sourceSha256:sha(Buffer.from(b.source,'latin1')),...b.info,...extra},null,2)+'\n');
  console.log(`sha ${sha(Buffer.from(b.source,'latin1')).slice(0,12)} ${((performance.now()-start)/1000).toFixed(1)} s`);
}

function Runs(row)
{//Says whether a row runs on this backend, or why not.
  if(row.only&&row.only!==backend)return `${row.only} only`;
  for(const v of row.needs||[])if(!process.env[v])return `needs ${v}`;
  return '';
}

async function Main(names)
{//Runs the checks in child processes and prints a summary.
  if(names[0]==='--list') {
    for(const r of Chks)console.log(`${r.name.padEnd(22)}${r.script?'script '+r.script:''}${r.only?' '+r.only+' only':''}`);
    return;
  }
  if(names[0]==='--one')return One(names[1]);
  const unknown=names.filter(n=>!Chks.some(r=>r.name===n));
  assert(!unknown.length,`No check named ${unknown.join(', ')}.`);
  const rows=Chks.filter(r=>!names.length||names.includes(r.name)),todo=[],done=[];
  for(const r of rows) {const why=Runs(r);if(why)done.push([r.name,'SKIP',why]);else todo.push(r);}
  const jobs=Math.max(1,Number(process.env.JOBS||1)),start=performance.now();
  async function Worker()
  {
    for(let r;(r=todo.shift());) {
      const child=spawn(process.execPath,[fileURLToPath(import.meta.url),'--one',r.name],{stdio:['ignore','pipe','pipe']});
      let text='';child.stdout.on('data',d=>text+=d);child.stderr.on('data',d=>text+=d);
      const [code]=await new Promise(ok=>child.on('close',(...a)=>ok(a)));
      const line=text.trim().split('\n').at(-1)||'';
      done.push([r.name,code?'FAIL':'PASS',line]);
      console.log(`${code?'FAIL':'PASS'} ${r.name} ${backend} ${line}`);
      if(code)console.log(text.trim().split('\n').slice(-30).map(l=>'  '+l).join('\n'));
    }
  }
  await Promise.all(Array.from({length:jobs},Worker));
  for(const [n,s,why] of done)if(s==='SKIP')console.log(`SKIP ${n} ${why}`);
  const cnt=s=>done.filter(d=>d[1]===s).length;
  console.log(`CHK ${backend} ${cnt('PASS')} PASS ${cnt('FAIL')} FAIL ${cnt('SKIP')} SKIP ${((performance.now()-start)/1000).toFixed(0)} S`);
  if(cnt('FAIL'))process.exitCode=1;
}

await Main(process.argv.slice(2));
