const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1000,height:600}})
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,140)))
await p.goto('http://127.0.0.1:8765/?debug=1',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await p.waitForTimeout(1500)
await p.click('[data-act="desktop"]');await p.waitForTimeout(1200)
console.log(JSON.stringify(await p.evaluate(async()=>{
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const pl=meridianApi.gym.people.player,st=meridianApi.gym.stations.find(s=>s.id==='squat')
 meridianApi.game.setWalk(st.approach.x,st.approach.z,-Math.PI/2,0);step(1)
 meridianApi.gym.startExercise(st,pl,true)
 const out=[]
 for(let i=0;i<48;i++){step(1);if(i%8===7)out.push({i,...window.__squatDbg})}
 return out
})))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
