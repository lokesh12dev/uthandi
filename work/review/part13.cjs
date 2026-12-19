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
L('corpse-stress',await ev(async()=>{
 const T=await import('three')
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const press=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}))
 const tools=i=>{press('KeyQ');document.getElementById('kit'+i).click()}
 const ids=['memberKabir','memberSana','memberVikram']
 const out=[]
 for(let cycle=0;cycle<3;cycle++){
  tools(5);step(2)
  tools(2);step(1)
  for(let k=0;k<3;k++){
   // keep the remaining victims in place and calm so each shot has a target
   for(const id of ids.slice(k)){const n=meridianApi.gym.npcs.get(id);Object.assign(n,{dead:false,hp:1,panic:0,stun:0,goal:null,path:null,station:null,state:'idle',timer:999});n.person.group.position.set(44,meridianApi.world.floor(44,-279),-279)}
   meridianApi.game.setWalk(46,-279,Math.PI/2,0);step(1)
   press('KeyJ');step(16)
  }
  const bodies=ids.map(id=>meridianApi.gym.npcs.get(id))
  let minPair=9
  for(let a=0;a<3;a++)for(let c=a+1;c<3;c++)minPair=Math.min(minPair,bodies[a].person.group.position.distanceTo(bodies[c].person.group.position))
  const grounded=bodies.map(n=>{const g=n.person.group;g.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(g);return +(bb.min.y-meridianApi.world.floor(g.position.x,g.position.z)).toFixed(2)})
  const c0=bodies[0].person.group.position.clone()
  meridianApi.game.setWalk(c0.x+.1,c0.z,0,0);step(2)
  const wk=meridianApi.game.walk;const push=Math.hypot(wk.x-c0.x,wk.z-c0.z)
  out.push({cycle,dead:bodies.filter(n=>n.dead).length,minPair:+minPair.toFixed(2),grounded,pushDist:+push.toFixed(2)})
 }
 tools(5);step(2)
 out.push({resetAll:[...meridianApi.gym.npcs.values()].every(n=>!n.dead&&n.hp===100)})
 return out
}))
L('errors',errs)
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
