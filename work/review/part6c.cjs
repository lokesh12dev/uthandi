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
await ev(()=>{meridianApi.settings.showFps=true;meridianApi.refresh()})
const place=async(id,x,z)=>ev(a=>{const n=meridianApi.gym.npcs.get(a[0]);n.person.group.position.set(a[1],meridianApi.world.floor(a[1],a[2]),a[2]);meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:100,dead:false,hp:100,panic:0,stun:0,goal:null,path:null})},[id,x,z])
const measure=async(id)=>ev(i=>{const n=meridianApi.gym.npcs.get(i);const g=n.person.group;g.updateMatrixWorld(true);let minY=1e9,maxY=-1e9;g.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();const bx=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);minY=Math.min(minY,bx.min.y);maxY=Math.max(maxY,bx.max.y)}});const fl=meridianApi.world.floor(g.position.x,g.position.z);return [i,'dead='+n.dead,'clip='+(n.person.current?.getClip()?.name||'-'),'bboxMin-floor='+(minY-fl).toFixed(2),'bboxH='+(maxY-minY).toFixed(2),'pos='+g.position.x.toFixed(1)+','+g.position.y.toFixed(2)+','+g.position.z.toFixed(1)]},id)
const vis=async()=>ev(()=>[meridianApi.gym.people.player.group.visible,meridianApi.camera.position.toArray().map(v=>v.toFixed(1))])
// FP + pistol
await p.keyboard.press('v');await wait(600);await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit2');await wait(600)
L('setup',await vis())
// --- rapid-fire pile ---
await place('memberKabir',41,-279);await place('memberSana',41.4,-279.3);await place('memberVikram',41.25,-278.7)
await ev(()=>meridianApi.game.setWalk(43,-279,Math.PI/2,0));await wait(800)
for(let i=0;i<4;i++){await p.keyboard.press('j');await wait(420);L('shot'+i,await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))}
await p.screenshot({path:'work/review/50-pile-fp.jpg'})
await p.keyboard.press('v');await wait(700);L('after-V-TP?',await vis())
await ev(()=>meridianApi.game.setWalk(41.2,-276.3,Math.PI,0.12));await wait(1300)
L('pile-view-state',await vis());await p.screenshot({path:'work/review/51-pile-tp.jpg'})
await ev(()=>meridianApi.game.setWalk(44.2,-279.2,Math.PI/2,0.05));await wait(1300);await p.screenshot({path:'work/review/52-pile-side.jpg'})
await wait(4000);L('pile-final',await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit6');await wait(1000)
// --- cardio bike kill from west ---
await ev(()=>{const st=meridianApi.gym.stations.find(s=>s.type==='bike'&&!s.occupiedBy);const n=meridianApi.gym.npcs.get('memberArun');return st?meridianApi.gym.startExercise(st,n.person,false):false})
await wait(1800);L('bike-before',await measure('memberArun'))
await p.keyboard.press('v');await wait(500)
await ev(()=>meridianApi.game.setWalk(50.6,-273.6,-Math.PI/2,0));await wait(800)
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit2');await wait(600)
await p.keyboard.press('j');await wait(700);L('bike-after-shot',await measure('memberArun'))
await p.keyboard.press('j');await wait(700);L('bike-after-shot2',await measure('memberArun'))
await p.screenshot({path:'work/review/53-bike-fp.jpg'})
await p.keyboard.press('v');await wait(700);L('bike-TP?',await vis())
await ev(()=>meridianApi.game.setWalk(50.9,-275.6,Math.atan2(-(52.5-50.9),-(-273.6+275.6)),0.1));await wait(1300)
await p.screenshot({path:'work/review/54-bike-corpse.jpg'})
await wait(3000);L('bike-corpse-later',await measure('memberArun'));await p.screenshot({path:'work/review/55-bike-corpse-later.jpg'})
// --- occlusion: stand on a walking NPC's line, facing it (camera behind on same line) ---
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit6');await wait(1000)
let occ=null
for(let trial=0;trial<6&&!occ;trial++){
  const w=await ev(()=>{const n=[...meridianApi.gym.npcs.values()].find(n=>n.state==='walk'&&n.goal&&n.person.group.position.y>2);if(!n)return null;const p=n.person.group.position;return [n.id,p.x,p.z,n.goal.x,n.goal.z]})
  if(!w){await wait(2500);continue}
  const [id,x,z,gx,gz]=w,dx=gx-x,dz=gz-z,d=Math.hypot(dx,dz);if(d<1){await wait(2000);continue}
  const px=x+dx/d*1.9,pz=z+dz/d*1.9
  await ev(a=>meridianApi.game.setWalk(a[0],a[1],Math.atan2(a[2],a[3]),0),[px,pz,dx,dz]) // yaw toward NPC: forward=(-sin,-cos) = -dir => yaw=atan2(dx,dz)... verify via screenshot
  L('occ-trial-'+trial,{npc:id,from:[x.toFixed(1),z.toFixed(1)],goal:[gx.toFixed(1),gz.toFixed(1)],player:[px.toFixed(1),pz.toFixed(1)]})
  for(let i=0;i<16&&!occ;i++){
    await wait(450)
    const hit=await ev(()=>{const cam=meridianApi.camera.position.clone(),pl=meridianApi.gym.people.player.group.position,ax=cam.clone().sub(pl),L2=ax.length();for(const n of meridianApi.gym.npcs.values()){if(n.dead)continue;const q=n.person.group.position.clone().sub(pl),t=q.dot(ax)/(L2*L2);if(t>0.3&&t<1.1){const perp=q.clone().sub(ax.clone().multiplyScalar(t)).length();if(perp<0.6)return [n.id,'t='+t.toFixed(2),'perp='+perp.toFixed(2)]}}return null})
    if(hit){occ=hit;L('OCCLUDING-NPC',hit);await p.screenshot({path:'work/review/56-occluded.jpg'})}
  }
}
L('occlusion-reproduced',occ)
fs.writeFileSync('work/review/part6c.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part6c.json',JSON.stringify(log,null,1));process.exit(1)})
