const {chromium}=require('playwright');const fs=require('fs')
const log=[];const L=(k,v)=>{log.push([k,v]);console.log(k,JSON.stringify(v)?.slice(0,800))}
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR#'+errs,e.message.slice(0,160))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1500)
await p.click('[data-act="desktop"]');await wait(1200)
await ev(()=>{meridianApi.settings.showFps=true;meridianApi.refresh();meridianApi.game.setWalk(41,-279,0,0)})
await wait(900)
const place=async(id,x,z)=>ev(a=>{const n=meridianApi.gym.npcs.get(a[0]);n.person.group.position.set(a[1],meridianApi.world.floor(a[1],a[2]),a[2]);meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:100,dead:false,hp:100,panic:0,stun:0,goal:null,path:null});n.person.yaw=Math.PI/2;n.person.group.rotation.y=Math.PI/2},[id,x,z])
const measure=async(id)=>ev(i=>{const n=meridianApi.gym.npcs.get(i);const g=n.person.group;g.updateMatrixWorld(true);let minY=1e9,maxY=-1e9;g.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();const bx=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);minY=Math.min(minY,bx.min.y);maxY=Math.max(maxY,bx.max.y)}});const fl=meridianApi.world.floor(g.position.x,g.position.z);return [i,'dead='+n.dead,'clip='+(n.person.current?.getClip()?.name||'-'),'groupY='+g.position.y.toFixed(2),'floor='+fl.toFixed(2),'bboxMin-floor='+(minY-fl).toFixed(2),'bboxMax-floor='+(maxY-fl).toFixed(2),'pos='+g.position.x.toFixed(1)+','+g.position.z.toFixed(1)]},id)
const shootFP=async(tx,tz)=>{ // player 2m east of target, FP, face west-ish computed
  const yaw=Math.atan2(-(tx-(tx+2)),-(tz-tz)) // dx=-2,dz=0 -> atan2(2,0)=PI/2
  await ev(a=>meridianApi.game.setWalk(a[0],a[1],a[2],0),[tx+2,tz,yaw]);await wait(750)
  await p.keyboard.press('j');await wait(650)
}
// ensure FP + pistol
await p.keyboard.press('v');await wait(500);L('FP?',await ev(()=>!meridianApi.gym.people.player.group.visible))
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit2');await wait(600)
// --- pile upstairs open floor ---
await place('memberKabir',41,-279);await place('memberSana',41.45,-279.45);await place('memberVikram',41.2,-278.55)
for(const id of ['memberKabir','memberSana','memberVikram']){
  const t=await ev(i=>{const g=meridianApi.gym.npcs.get(i).person.group.position;return [g.x,g.z]},id)
  await shootFP(t[0],t[1]);L('killed-'+id,await measure(id))
}
await p.screenshot({path:'work/review/41-pile-fp.jpg'})
await p.keyboard.press('v');await wait(600) // back to TP
await ev(()=>meridianApi.game.setWalk(41.2,-276.2,Math.PI,0.15));await wait(1200)
await p.screenshot({path:'work/review/42-pile-tp.jpg'})
L('pile-measures',await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))
await wait(5000);await p.screenshot({path:'work/review/43-pile-later.jpg'})
L('pile-later',await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))
// side view: stand east of pile facing west
await ev(()=>meridianApi.game.setWalk(44,-279,Math.PI/2,0.1));await wait(1100);await p.screenshot({path:'work/review/44-pile-side.jpg'})
// --- cardio suspended: exercising NPC shot ---
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit6');await wait(900)
let exInfo=await ev(()=>{const n=[...meridianApi.gym.npcs.values()].find(n=>n.station&&['treadmill','bike','elliptical'].includes(n.station.type));return n?[n.id,n.station.id,n.station.type]:null})
if(!exInfo){ // simulate start on bike (method note)
  exInfo=await ev(()=>{const st=meridianApi.gym.stations.find(s=>s.type==='bike'&&!s.occupiedBy);const n=meridianApi.gym.npcs.get('memberArun');const ok=st&&meridianApi.gym.startExercise(st,n.person,false);return ok?[ 'memberArun',st.id,'bike(simulated-start)']:null})
}
L('cardio-target',exInfo)
if(exInfo){
  await wait(1800);L('cardio-before-shot',await measure(exInfo[0]))
  const tp=await ev(i=>{const g=meridianApi.gym.npcs.get(i).person.group.position;return [g.x,g.z]},exInfo[0])
  await p.keyboard.press('v');await wait(400) // FP again
  await shootFP(tp[0],tp[1]-0.0).catch(()=>{})
  // shootFP placed player east of target; bikes face west wall? verify via measure anyway
  L('cardio-after-shot',await measure(exInfo[0]))
  await p.keyboard.press('v');await wait(500) // TP
  await ev(a=>meridianApi.game.setWalk(a[0]+2.6,a[1]-1.6,Math.atan2(-(-2.6),-(1.6)),0.08),tp);await wait(1200)
  await p.screenshot({path:'work/review/45-cardio-corpse.jpg'})
  await wait(3000);L('cardio-corpse-later',await measure(exInfo[0]));await p.screenshot({path:'work/review/46-cardio-corpse-later.jpg'})
}
// --- genuine camera occlusion poll in cardio aisle ---
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit6');await wait(900)
await ev(()=>meridianApi.game.setWalk(48,-280,-Math.PI/2,0));await wait(1000) // face east wall treadmills, TP cam west behind
let occluded=false
for(let i=0;i<80&&!occluded;i++){
  const hit=await ev(()=>{const cam=meridianApi.camera.position.clone();const pl=meridianApi.gym.people.player.group.position;const ax=cam.clone().sub(pl);const L2=ax.length();for(const n of meridianApi.gym.npcs.values()){if(n.dead)continue;const q=n.person.group.position.clone().sub(pl);const t=q.dot(ax)/(L2*L2);if(t>0.25&&t<1.05){const perp=q.clone().sub(ax.clone().multiplyScalar(t)).length();if(perp<0.55)return [n.id,t.toFixed(2),perp.toFixed(2),n.state]}}return null})
  if(hit){L('OCCLUDED-BY',hit);await p.screenshot({path:'work/review/47-occluded.jpg'});occluded=true}
  await wait(400)
}
L('occlusion-reproduced',occluded)
fs.writeFileSync('work/review/part6b.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part6b.json',JSON.stringify(log,null,1));process.exit(1)})
