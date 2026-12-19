const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:900,height:560}})
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,140)))
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await p.waitForTimeout(1200)
await p.click('[data-act="desktop"]');await p.waitForTimeout(1100)
console.log(JSON.stringify(await p.evaluate(async()=>{
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const press=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}))
 const tools=i=>{press('KeyQ');document.getElementById('kit'+i).click()}
 const out={}
 // clear the floor: everyone to the lobby corner
 for(const n of meridianApi.gym.npcs.values()){meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:999,goal:null,path:null,panic:0,stun:0,dead:false,hp:100});n.person.group.position.set(29+(n.rng()*2),0,-287+(n.rng()*2))}
 step(2)
 // real kill
 const v=meridianApi.gym.npcs.get('memberKabir')
 Object.assign(v,{dead:false,hp:1,panic:0,goal:null,path:null,station:null,state:'idle',timer:999})
 v.person.group.position.set(44,meridianApi.world.floor(44,-279),-279)
 tools(2);step(1)
 meridianApi.game.setWalk(46,-279,Math.PI/2,0);step(1)
 press('KeyJ');step(16)
 out.kill={dead:v.dead,hp:v.hp,clip:v.person.current?.getClip()?.name,corpseY:v.corpseY,pos:[+v.person.group.position.x.toFixed(2),+v.person.group.position.y.toFixed(2),+v.person.group.position.z.toFixed(2)]}
 // push-out against the real corpse
 const pos=v.person.group.position
 meridianApi.game.setWalk(pos.x+.1,pos.z,0,0);step(2)
 out.pushReal=+Math.hypot(meridianApi.game.walk.x-pos.x,meridianApi.game.walk.z-pos.z).toFixed(2)
 // deterministic check of the same collision path with a synthetic corpse
 const s=meridianApi.gym.npcs.get('memberSana')
 Object.assign(s,{dead:true,corpseY:meridianApi.world.floor(48,-280)})
 s.person.group.position.set(48,meridianApi.world.floor(48,-280)+.9,-280)
 meridianApi.game.setWalk(48.05,-280,0,0);step(2)
 out.pushSynthetic=+Math.hypot(meridianApi.game.walk.x-48,meridianApi.game.walk.z+280).toFixed(2)
 // other floor must not push
 meridianApi.game.setWalk(48.05,-280,0,0);const g=meridianApi.game;const y0=meridianApi.world.floor(48,-280)
 out.lowerFloorDist=await (async()=>{g.setWalk(48.05,-280,0,0);
   // temporarily pretend the corpse is on the lower floor
   s.corpseY=y0-3.6;step(2);const d=Math.hypot(g.walk.x-48,g.walk.z+280);s.corpseY=y0;return +d.toFixed(2)})()
 return out
})))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
