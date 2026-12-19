const {chromium}=require('playwright')
const fs=require('fs')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,140)))
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await p.waitForTimeout(1500)
await p.click('[data-act="desktop"]');await p.waitForTimeout(1200)
const data=await p.evaluate(async()=>{
 const T=await import('three')
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const st=meridianApi.gym.stations.find(s=>s.id==='squat')
 for(const n of meridianApi.gym.npcs.values()){meridianApi.gym.stopExercise(n.person);n.person.group.position.set(29,0,-287)}
 step(2)
 const pl=meridianApi.gym.people.player
 meridianApi.game.setWalk(st.approach.x,st.approach.z,-Math.PI/2,0);step(1)
 meridianApi.gym.startExercise(st,pl,true)
 const samples=[]
 const V=()=>new T.Vector3()
 for(let i=0;i<56;i++){
  step(1)
  if(i%7!==6)continue
  pl.group.updateMatrixWorld(true)
  const S=pl.boneWorld('UpperArm.L',V()),E=pl.boneWorld('LowerArm.L',V()),Wr=pl.boneWorld('Wrist.L',V())
  const S2=pl.boneWorld('UpperArm.R',V()),E2=pl.boneWorld('LowerArm.R',V()),W2=pl.boneWorld('Wrist.R',V())
  const bar=st.parts.bar.getWorldPosition(V())
  const fwd=pl.facing(V()).setY(0).normalize(),right=pl.right(V()).setY(0).normalize(),up=new T.Vector3(0,1,0)
  // Independent check: distance to the bar axis (a line through the bar along right).
  const lineDist=(pt)=>{const v=pt.clone().sub(bar);return v.clone().addScaledVector(right,-v.dot(right)).length()}
  const gripL=bar.clone(),gripR=bar.clone()
  const pole=up.clone().multiplyScalar(-1).addScaledVector(right,-.15).addScaledVector(fwd,-.15).normalize()
  const ang=(a,b,c)=>{const u=a.clone().sub(b).normalize(),v=c.clone().sub(b).normalize();return Math.acos(Math.min(1,Math.max(-1,u.dot(v))))*180/Math.PI}
  samples.push({i,
   L:{shoulder:S.toArray().map(v=>+v.toFixed(3)),elbow:E.toArray().map(v=>+v.toFixed(3)),wrist:Wr.toArray().map(v=>+v.toFixed(3)),grip:gripL.toArray().map(v=>+v.toFixed(3)),wristToBarAxis:+lineDist(Wr).toFixed(3),elbowAngle:+(ang(S,E,Wr)).toFixed(1),upperLen:+(pl.segLen.get('UpperArm.L')||0).toFixed(3),foreLen:+(pl.segLen.get('LowerArm.L')||0).toFixed(3),shoulderToGrip:+S.distanceTo(gripL).toFixed(3)},
   R:{wristToBarAxis:+lineDist(W2).toFixed(3),elbowAngle:+(ang(S2,E2,W2)).toFixed(1)},
   bar:bar.toArray().map(v=>+v.toFixed(3)),barRot:st.parts.bar.rotation.toArray().slice(0,3).map(v=>+v.toFixed(2)),
   playerYaw:+pl.group.rotation.y.toFixed(2),facing:fwd.toArray().map(v=>+v.toFixed(2)),pole:pole.toArray().map(v=>+v.toFixed(2))})
 }
 return samples
})
fs.mkdirSync('work/review/phase5',{recursive:true})
fs.writeFileSync('work/review/phase5/squat-bone-diagnostics.json',JSON.stringify(data,null,1))
for(const s of data)console.log(s.i,'L: dGrip',s.L.wristToGrip,'elbow',s.L.elbowAngle,'reach',s.L.shoulderToGrip,'len',s.L.upperLen+s.L.foreLen,'| R: dGrip',s.R.wristToGrip,'elbow',s.R.elbowAngle,'| bar',s.bar.join(','),'yaw',s.playerYaw,'facing',s.facing.join(','))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
