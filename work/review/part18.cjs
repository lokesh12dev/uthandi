const {chromium}=require('playwright')
const L=(k,v)=>console.log(k,JSON.stringify(v)?.slice(0,700))
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR',e.message.slice(0,140))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1500)
await p.click('[data-act="desktop"]');await wait(1200)
L('squat',await ev(async()=>{
 const T=await import('three')
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const st=meridianApi.gym.stations.find(s=>s.id==='squat')
 for(const n of meridianApi.gym.npcs.values()){meridianApi.gym.stopExercise(n.person);n.person.group.position.set(29,0,-287)}
 step(2)
 const player=meridianApi.gym.people.player
 meridianApi.game.setWalk(st.approach.x,st.approach.z,-Math.PI/2,0);step(1)
 const ok=meridianApi.gym.startExercise(st,player,true)
 const out={ok,samples:[]}
 for(let i=0;i<48;i++){
  step(1)
  if(i%8===7){
   player.group.updateMatrixWorld(true)
   const bar=st.parts.bar.getWorldPosition(new T.Vector3())
   const wl=player.boneWorld('Wrist.L',new T.Vector3()),wr=player.boneWorld('Wrist.R',new T.Vector3())
   out.samples.push({i,osc:+(st.phase??0).toFixed?.(2)||null,barHandL:+wl.distanceTo(bar).toFixed(3),barHandR:+wr.distanceTo(bar).toFixed(3),barY:+bar.y.toFixed(2),hipY:+player.group.position.y.toFixed(2),barAboveHip:+(bar.y-player.group.position.y).toFixed(2)})
  }
 }
 return out
}))
await p.screenshot({path:'work/review/B1-squat-depth.png'})
await wait(400)
await p.screenshot({path:'work/review/B2-squat-later.png'})
L('errors',errs)
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
