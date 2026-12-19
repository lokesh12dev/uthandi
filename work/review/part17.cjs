const {chromium}=require('playwright')
const L=(k,v)=>console.log(k,JSON.stringify(v)?.slice(0,900))
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR',e.message.slice(0,140))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1200)
await p.click('[data-act="desktop"]');await wait(1100)
L('combat-run',await ev(async()=>{
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const press=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}))
 const out={states:[],hp:[]}
 // clear the floor
 for(const n of meridianApi.gym.npcs.values()){meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:999,goal:null,path:null,panic:0,fight:null,dead:false,hp:100});n.person.group.position.set(29+(n.rng()*2),0,-287+(n.rng()*2))}
 step(2)
 const c=meridianApi.gym.combat
 c.hp=100;c.lastHit=-99
 // punch Mira from the front -> trainer always confronts
 const mira=meridianApi.gym.npcs.get('trainerMira')
 mira.person.group.position.set(48,meridianApi.world.floor(48,-280),-280)
 meridianApi.game.setWalk(48,-278.9,0,0);step(1)
 // first person so the tool is visible, hands
 press('KeyQ');document.getElementById('kit0').click();step(1)
 press('KeyJ');step(2)
 out.alerted=!!mira.fight
 // let her close in and wind up
 let windupShot=false
 for(let i=0;i<80;i++){
  step(1)
  const f=mira.fight
  if(f)out.states.push(f.state)
  if(f?.state==='windup'&&!windupShot){windupShot=true;out.windupClip=mira.person.current?.getClip()?.name;out.hpAtWindup=c.hp}
  if(c.hp<100){out.hpAfterUnblocked=c.hp;break}
 }
 out.minDist=+Math.hypot(mira.person.group.position.x-meridianApi.game.walk.x,mira.person.group.position.z-meridianApi.game.walk.z).toFixed(2)
 await new Promise(r=>setTimeout(r,60))
 return out
}))
await p.screenshot({path:'work/review/A1-combat.png'})
L('combat-block',await ev(async()=>{
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const c=meridianApi.gym.combat
 const mira=meridianApi.gym.npcs.get('trainerMira')
 c.hp=100;c.lastHit=-99
 window.dispatchEvent(new MouseEvent('mousedown',{button:2}))
 let seen=null
 for(let i=0;i<90;i++){
  step(1)
  if(mira.fight?.state==='windup')seen='windup'
  if(seen&&c.hp<100){seen={blockedDamage:100-c.hp,blockFlag:c.block};break}
 }
 window.dispatchEvent(new MouseEvent('mouseup',{button:2}))
 return seen
}))
await p.screenshot({path:'work/review/A2-block.png'})
L('combat-disengage',await ev(async()=>{
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const mira=meridianApi.gym.npcs.get('trainerMira')
 meridianApi.game.setWalk(7,-280,-Math.PI/2,0);step(6)
 return {fight:mira.fight,state:mira.state,clip:mira.person.current?.getClip()?.name}
}))
L('separation',await ev(async()=>{
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const ids=['memberRohan','memberKabir','memberSana','memberVikram','memberArun','memberNila']
 const placed=[];let i=0
 for(const id of ids){const n=meridianApi.gym.npcs.get(id);meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:999,goal:null,path:null,panic:0,fight:null,dead:false});n.person.group.position.set(43.2+(i%3)*.12,meridianApi.world.floor(44,-280),-280+(Math.floor(i/3))*.1);placed.push(n);i++}
 const before=(()=>{let m=9;for(let a=0;a<placed.length;a++)for(let b=a+1;b<placed.length;b++)m=Math.min(m,placed[a].person.group.position.distanceTo(placed[b].person.group.position));return +m.toFixed(2)})()
 meridianApi.game.setWalk(40,-280,Math.PI/2,0);step(5)
 const after=(()=>{let m=9;for(let a=0;a<placed.length;a++)for(let b=a+1;b<placed.length;b++)m=Math.min(m,placed[a].person.group.position.distanceTo(placed[b].person.group.position));return +m.toFixed(2)})()
 return {before,after,positions:placed.map(n=>n.person.group.position.toArray().map(v=>+v.toFixed(1)))}
}))
await ev(()=>meridianApi.game.setWalk(40,-277.5,Math.PI,0));await wait(800)
await p.screenshot({path:'work/review/A3-separation.png'})
L('hit-fx',await ev(async()=>{
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const press=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}))
 const v=meridianApi.gym.npcs.get('memberIsha')
 Object.assign(v,{dead:false,hp:100,panic:0,stun:0,fight:null,goal:null,path:null,station:null,state:'idle',timer:999})
 v.person.group.position.set(40,meridianApi.world.floor(40,-280),-280)
 meridianApi.game.setWalk(40,-278.8,0,0);step(1)
 press('KeyQ');document.getElementById('kit0').click();step(1)
 press('KeyJ');step(2)
 const vis=meridianApi.scene.children.filter(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.material?.blending===2&&o.visible).length
 step(8)
 const later=meridianApi.scene.children.filter(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.material?.blending===2&&o.visible).length
 return {sparksVisibleAtHit:vis,after400ms:later,hp:v.hp}
}))
L('errors',errs)
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
