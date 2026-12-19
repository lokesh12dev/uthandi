const {chromium}=require('playwright');const fs=require('fs')
const log=[];const L=(k,v)=>{log.push([k,v]);console.log(k,JSON.stringify(v)?.slice(0,850))}
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR#'+errs,e.message.slice(0,160))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1500)
await p.click('[data-act="desktop"]');await wait(1200)
await ev(()=>{meridianApi.settings.showFps=true;meridianApi.refresh()})
const place=async(id,x,z)=>ev(a=>{const n=meridianApi.gym.npcs.get(a[0]);meridianApi.gym.stopExercise(n.person);n.person.group.position.set(a[1],meridianApi.world.floor(a[1],a[2]),a[2]);Object.assign(n,{state:'idle',timer:100,dead:false,hp:100,panic:0,stun:0,goal:null,path:null});n.person.yaw=Math.PI;n.person.group.rotation.y=Math.PI},[id,x,z])
const measure=async(id)=>ev(i=>{const n=meridianApi.gym.npcs.get(i);const g=n.person.group;g.updateMatrixWorld(true);let minY=1e9,maxY=-1e9;g.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();const bx=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);minY=Math.min(minY,bx.min.y);maxY=Math.max(maxY,bx.max.y)}});const fl=meridianApi.world.floor(g.position.x,g.position.z);return [i,'hp='+n.hp,'dead='+n.dead,'clip='+(n.person.current?.getClip()?.name||'-'),'min-floor='+(minY-fl).toFixed(2),'H='+(maxY-minY).toFixed(2),'pos='+g.position.x.toFixed(1)+','+g.position.z.toFixed(1)]},id)
await p.keyboard.press('v');await wait(600);await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit2');await wait(600)
// pile by replacement at same spot
for(const id of ['memberKabir','memberSana','memberVikram']){
  await place(id,41,-279)
  await ev(()=>meridianApi.game.setWalk(43,-279,Math.PI/2,0));await wait(750)
  await p.keyboard.press('j');await wait(550);L('pilekill-'+id,await measure(id))
}
await p.screenshot({path:'work/review/60-pile-fp.jpg'})
await p.keyboard.press('v');await wait(700)
await ev(()=>meridianApi.game.setWalk(44,-276.8,Math.atan2(-(41-44),-(-279+276.8)),0));await wait(1300)
L('pileTPstate',await ev(()=>[meridianApi.gym.people.player.group.visible,meridianApi.gym.people.thirdPerson,meridianApi.camera.position.toArray().map(v=>v.toFixed(1))]))
await p.screenshot({path:'work/review/61-pile-tp.jpg'})
await ev(()=>meridianApi.game.setWalk(41,-277.6,0,0));await wait(1100);await p.screenshot({path:'work/review/62-pile-close.jpg'})
await wait(5000);L('pile-persist',await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))
await ev(()=>meridianApi.game.setWalk(41.3,-279.3,Math.PI/2,0));await wait(1100);await p.screenshot({path:'work/review/63-pile-standing-in.jpg'})
// reset, bike diagnostic
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit6');await wait(1000)
await ev(()=>{const st=meridianApi.gym.stations.find(s=>s.type==='bike'&&!s.occupiedBy);const n=meridianApi.gym.npcs.get('memberArun');return st?meridianApi.gym.startExercise(st,n.person,false):false})
await wait(1800)
await p.keyboard.press('v');await wait(500)
await ev(()=>meridianApi.game.setWalk(50.6,-273.6,-Math.PI/2,0));await wait(900)
L('bike-ray-diagnostic',await ev(()=>{const cam=meridianApi.camera,dir=cam.getWorldDirection(new meridianApi.scene.constructor()&&cam.position.clone()&&undefined||null);return null}).catch(()=>null))
L('bike-ray-diagnostic2',await ev(()=>{
  const cam=meridianApi.camera;const dir=cam.getWorldDirection(cam.position.clone());const n=meridianApi.gym.npcs.get('memberArun');const pp=n.person.group.position;
  const a=pp.clone();a.y+=.23;const b2=pp.clone();b2.y+=1.64;
  // distance from ray to segment (approx via THREE Ray if available on camera prototype chain objects)
  const w=meridianApi.game.walk;const blockedPts=[];const dx=pp.x-w.x,dz=pp.z-w.z,d=Math.hypot(dx,dz);
  for(let l=.25;l<d-.35;l+=.18){const bx=w.x+dx*l/d,bz=w.z+dz*l/d;if(meridianApi.world.blocked(bx,bz,.04,1.45))blockedPts.push([bx.toFixed(1),bz.toFixed(1)])}
  return ['camPos',cam.position.toArray().map(v=>v.toFixed(1)),'dir',dir.toArray().map(v=>v.toFixed(2)),'player',[w.x.toFixed(1),w.z.toFixed(1),'yaw',w.yaw.toFixed(2)],'arun',[pp.x.toFixed(1),pp.y.toFixed(2),pp.z.toFixed(1)],'blockedSamples',blockedPts]
}))
await p.keyboard.press('j');await wait(700);L('bike-shot-result',await measure('memberArun'))
await p.screenshot({path:'work/review/64-bike-shot.jpg'})
await wait(2500);L('bike-shot-later',await measure('memberArun'))
await p.keyboard.press('v');await wait(700)
await ev(()=>meridianApi.game.setWalk(50.9,-275.8,Math.atan2(-(52.5-50.9),-(-273.6+275.8)),0));await wait(1300)
L('bikeTPstate',await ev(()=>[meridianApi.gym.people.player.group.visible,meridianApi.gym.people.thirdPerson]))
await p.screenshot({path:'work/review/65-bike-view.jpg'})
// occlusion simulated crossing (NPC translated along camera line; walk anim playing)
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit6');await wait(1000)
await ev(()=>meridianApi.game.setWalk(48,-280,-Math.PI/2,0));await wait(1100)
L('occ-setup',await ev(()=>{const c=meridianApi.camera.position;return ['cam',c.x.toFixed(1),c.y.toFixed(1),c.z.toFixed(1),'tp',meridianApi.gym.people.thirdPerson]}))
await ev(()=>{const n=meridianApi.gym.npcs.get('memberRohan');meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:100,dead:false,hp:100,panic:0,stun:0,goal:null,path:null});const g=n.person.group;g.position.set(43,meridianApi.world.floor(43,-280),-280);n.person.yaw=-Math.PI/2;g.rotation.y=-Math.PI/2;n.person.play('Walk')})
for(let i=0;i<=10;i++){const x=43+i*0.5;await ev(xx=>{const n=meridianApi.gym.npcs.get('memberRohan');n.person.group.position.x=xx},x);await wait(230);if(i===3||i===5||i===7||i===10)await p.screenshot({path:'work/review/66-occ-x'+x+'.jpg'})}
L('occ-end-npc',await measure('memberRohan'))
fs.writeFileSync('work/review/part6d.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part6d.json',JSON.stringify(log,null,1));process.exit(1)})
