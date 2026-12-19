const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1000,height:600}})
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,140)))
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await p.waitForTimeout(1500)
await p.click('[data-act="desktop"]');await p.waitForTimeout(1200)
console.log(JSON.stringify(await p.evaluate(async()=>{
 const T=await import('three')
 const V=()=>new T.Vector3()
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const pl=meridianApi.gym.people.player
 for(const n of meridianApi.gym.npcs.values()){meridianApi.gym.stopExercise(n.person);n.person.group.position.set(29,0,-287)}
 meridianApi.game.setWalk(40,-279,-Math.PI/2,0);step(1)
 const st=meridianApi.gym.stations.find(s=>s.id==='squat')
 meridianApi.gym.startExercise(st,pl,true);step(20)
 pl.group.updateMatrixWorld(true)
 const ang=()=>{const S=pl.boneWorld('UpperArm.L',V()),E=pl.boneWorld('LowerArm.L',V()),W=pl.boneWorld('Wrist.L',V())
   const u=S.clone().sub(E).normalize(),v=W.clone().sub(E).normalize()
   return {elbowAngle:+(Math.acos(Math.min(1,Math.max(-1,u.dot(v))))*180/Math.PI).toFixed(1),
    upperLen:+S.distanceTo(E).toFixed(3),foreLen:+E.distanceTo(W).toFixed(3),
    segLenU:+(pl.segLen.get('UpperArm.L')||0).toFixed(3),segLenF:+(pl.segLen.get('LowerArm.L')||0).toFixed(3),
    S:S.toArray().map(x=>+x.toFixed(2)),E:E.toArray().map(x=>+x.toFixed(2)),W:W.toArray().map(x=>+x.toFixed(2))}}
 const before=ang()
 const S=pl.boneWorld('UpperArm.L',V())
 pl.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',S.clone().add(new T.Vector3(.05,-.18,.02)),new T.Vector3(0,-1,0))
 pl.group.updateMatrixWorld(true)
 const after=ang()
 step(1)
 const afterFrame=ang()
 return {before,after,afterFrame}
})))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
