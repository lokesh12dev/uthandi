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
 tools(2);step(1)
 const n=meridianApi.gym.npcs.get('memberSana')
 Object.assign(n,{dead:false,hp:1,panic:0,stun:0,goal:null,path:null,station:null,state:'idle',timer:999})
 n.person.group.position.set(44,meridianApi.world.floor(44,-279),-279)
 meridianApi.game.setWalk(46,-279,Math.PI/2,0);step(1)
 press('KeyJ');step(16)
 const pos=n.person.group.position
 const before=meridianApi.game.walk
 const rec={dead:n.dead,hp:n.hp,corpseY:n.corpseY,pos:[+pos.x.toFixed(2),+pos.y.toFixed(2),+pos.z.toFixed(2)],playerFloor:meridianApi.world.floor(before.x,before.z)}
 meridianApi.game.setWalk(pos.x+.1,pos.z,0,0)
 rec.beforePush=[+meridianApi.game.walk.x.toFixed(2),+meridianApi.game.walk.z.toFixed(2)]
 step(2)
 rec.afterPush=[+meridianApi.game.walk.x.toFixed(2),+meridianApi.game.walk.z.toFixed(2)]
 rec.dist=+Math.hypot(meridianApi.game.walk.x-pos.x,meridianApi.game.walk.z-pos.z).toFixed(2)
 return rec
})))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
