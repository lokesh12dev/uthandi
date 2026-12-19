const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:900,height:560}})
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,140)))
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await p.waitForTimeout(1200)
await p.click('[data-act="desktop"]');await p.waitForTimeout(1100)
console.log(JSON.stringify(await p.evaluate(async()=>{
 const T=await import('three')
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const press=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}))
 const tools=i=>{press('KeyQ');document.getElementById('kit'+i).click()}
 for(const n of meridianApi.gym.npcs.values()){meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:999,goal:null,path:null,panic:0,stun:0,dead:false,hp:100});n.person.group.position.set(29+(n.rng()*2),0,-287+(n.rng()*2))}
 step(2)
 const st=meridianApi.gym.stations.find(s=>s.id==='tread0')
 const v=meridianApi.gym.npcs.get('memberRohan')
 const started=meridianApi.gym.startExercise(st,v.person,false);step(6)
 const pos=v.person.group.position.clone()
 const measure=()=>{const g=v.person.group;g.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(g);const fl=meridianApi.world.floor(g.position.x,g.position.z);return {dead:v.dead,clip:v.person.current?.getClip()?.name,groupY:+g.position.y.toFixed(2),floor:+fl.toFixed(2),bboxMinFloor:+(bb.min.y-fl).toFixed(2),pos:g.position.toArray().map(x=>+x.toFixed(2))}}
 const before=measure()
 // shoot from the front, standing at the treadmill's approach
 tools(1);step(1)
 meridianApi.game.setWalk(st.approach.x,st.approach.z,-Math.PI/2,0);step(1)
 press('KeyJ');step(8)
 const after=measure()
 step(40)
 const later=measure()
 return {started,before,after,later,exit:st.exit.toArray().map(x=>+x.toFixed(2))}
})))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
