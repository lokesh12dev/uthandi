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
// speech instrumentation: count starts + max concurrent
await ev(()=>{window.__sp={starts:0,active:0,max:0,seq:[]};const orig=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=u=>{window.__sp.starts++;window.__sp.active++;window.__sp.max=Math.max(window.__sp.max,window.__sp.active);window.__sp.seq.push('start:'+(u.text||'').slice(0,40));const done=()=>{window.__sp.active=Math.max(0,window.__sp.active-1)};u.addEventListener('end',done);u.addEventListener('error',done);return orig(u)};const oc=speechSynthesis.cancel.bind(speechSynthesis);speechSynthesis.cancel=()=>{window.__sp.seq.push('cancel');window.__sp.active=0;return oc()}})
const place=async(id,x,z)=>ev(a=>{const n=meridianApi.gym.npcs.get(a[0]);n.person.group.position.set(a[1],meridianApi.world.floor(a[1],a[2]),a[2]);meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:100,dead:false,hp:100,panic:0,stun:0,goal:null,path:null})},[id,x,z])
const measure=async(id)=>ev(i=>{const n=meridianApi.gym.npcs.get(i);const g=n.person.group;g.updateMatrixWorld(true);const T3={min:g.position.clone()};let minY=1e9,maxY=-1e9;g.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);minY=Math.min(minY,b.min.y);maxY=Math.max(maxY,b.max.y)}});return [i,'groupY='+g.position.y.toFixed(2),'floor='+meridianApi.world.floor(g.position.x,g.position.z).toFixed(2),'bboxMinY='+minY.toFixed(2),'bboxMaxY='+maxY.toFixed(2),'rotX='+g.rotation.x.toFixed(2),'clip='+(n.person.current?.getClip()?.name||'-'),'dead='+n.dead]},id)
const aimShoot=async(x,z,yaw)=>{await ev(a=>meridianApi.game.setWalk(a[0],a[1],a[2],0),[x,z,yaw]);await wait(800);await p.keyboard.press('q');await wait(450);await p.keyboard.press('Digit2');await wait(500);await p.keyboard.press('j');await wait(650)}
// --- corpse pile upstairs near lift landing (x36-38,z-282) ---
await ev(()=>{meridianApi.game.setWalk(35,-282.4,0,0)});await wait(2500) // ride lift? ensure upstairs via stairs teleport fallback below
await ev(()=>{const w=meridianApi.game.walk;if(meridianApi.world.floor(w.x,w.z)<2)meridianApi.game.setWalk(38,-282.4,-Math.PI/2,0)});await wait(900)
L('pile-player-pos',await ev(()=>{const w=meridianApi.game.walk;return [w.x.toFixed(1),w.z.toFixed(1),meridianApi.world.floor(w.x,w.z).toFixed(2)]}))
await place('memberKabir',36.2,-282.4);await place('memberSana',36.7,-282.9);await place('memberVikram',36.4,-281.8)
await aimShoot(38.6,-282.4,-Math.PI/2) // facing west toward cluster... yaw for west = PI/2
L('pile-after-shot1',await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))
await p.screenshot({path:'work/review/30-pile1.jpg'})
await aimShoot(38.6,-282.4,Math.PI/2);await aimShoot(38.6,-282.4,Math.PI/2)
L('pile-after-shots',await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))
await p.screenshot({path:'work/review/31-pile2.jpg'})
await wait(4000);L('pile-after-4s',await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))
await p.screenshot({path:'work/review/32-pile3.jpg'})
// walk away and back
await ev(()=>meridianApi.game.setWalk(44,-280,Math.PI));await wait(1500);await ev(()=>meridianApi.game.setWalk(38.6,-282.4,Math.PI/2));await wait(1200)
L('pile-revisited',await Promise.all([measure('memberKabir'),measure('memberSana'),measure('memberVikram')]))
await p.screenshot({path:'work/review/33-pile-revisit.jpg'})
// reset for cardio test
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit6');await wait(900)
// --- cardio suspended: shoot exercising NPC on treadmill ---
await wait(3000)
const ex=await ev(()=>{const n=[...meridianApi.gym.npcs.values()].find(n=>n.station&&n.station.type==='treadmill');return n?[n.id,n.station.id,n.person.group.position.toArray()]:null})
L('cardio-exerciser',ex)
if(ex){
  const [id,,pos]=ex
  await ev(a=>meridianApi.game.setWalk(a[0]-2.2,a[1],-Math.PI/2,0),pos);await wait(800) // west of treadmill facing east
  await p.keyboard.press('q');await wait(450);await p.keyboard.press('Digit2');await wait(500);await p.keyboard.press('j');await wait(700)
  L('cardio-shot-measure',await measure(id))
  await p.screenshot({path:'work/review/34-cardio-shot.jpg'});await wait(2500);L('cardio-shot-later',await measure(id));await p.screenshot({path:'work/review/35-cardio-shot-later.jpg'})
}
// --- camera occlusion: stand in a walking NPC's path (cardio) ---
await p.keyboard.press('q');await wait(500);await p.keyboard.press('Digit6');await wait(800)
await p.keyboard.press('v');await wait(400);await p.keyboard.press('v');await wait(400) // ensure TP toggled twice -> TP if was FP? record below
L('cam-mode-pre-occlusion',await ev(()=>meridianApi.gym.people.player.group.visible))
const walkNpc=await ev(()=>{const n=[...meridianApi.gym.npcs.values()].find(n=>n.state==='walk'&&n.goal);if(!n)return null;const p=n.person.group.position;return [n.id,p.x,p.z,n.goal.x,n.goal.z]})
L('walking-npc-found',walkNpc)
if(walkNpc){
  const [id,x,z,gx,gz]=walkNpc;const dx=gx-x,dz=gz-z,d=Math.hypot(dx,dz)||1
  // stand ~2.2m ahead of NPC along its goal direction, facing it (yaw = atan2(-dx,-dz) per forward=(-sin,-cos))
  const tx=x+dx/d*2.2,tz=z+dz/d*2.2
  await ev(a=>meridianApi.game.setWalk(a[0],a[1],Math.atan2(-a[2],-a[3]),0),[tx,tz,dx,dz]);await wait(900)
  for(let i=0;i<3;i++){await wait(700);await p.screenshot({path:'work/review/36-occlusion-'+i+'.jpg'})}
  L('occlusion-npc-pos',await ev(i=>{const n=meridianApi.gym.npcs.get(i);const pp=meridianApi.game.walk;const cp=meridianApi.camera.position;return [n.state,n.person.group.position.toArray().map(v=>v.toFixed(1)),'player',pp.x.toFixed(1),pp.z.toFixed(1),'cam',cp.x.toFixed(1),cp.y.toFixed(1),cp.z.toFixed(1)]},id))
}
// --- stairs camera sequence ---
await ev(()=>meridianApi.game.setWalk(30.5,-286.4,-Math.PI/2,0));await wait(1000)
await p.screenshot({path:'work/review/37-stairs-cam1.jpg'})
await p.keyboard.down('w');await wait(3000);await p.screenshot({path:'work/review/38-stairs-cam2.jpg'});await wait(3000);await p.screenshot({path:'work/review/39-stairs-cam3.jpg'});await p.keyboard.up('w');await wait(600)
L('stairs-cam-end',await ev(()=>{const w=meridianApi.game.walk,c=meridianApi.camera.position;return ['walk',w.x.toFixed(1),w.z.toFixed(1),'floor',meridianApi.world.floor(w.x,w.z).toFixed(2),'cam',c.x.toFixed(1),c.y.toFixed(1),c.z.toFixed(1)]}))
await p.screenshot({path:'work/review/40-stairs-cam4.jpg'})
// --- speech overlap stress (single instance): rapid dialogue open/option/back/tamil + tour-less ---
await ev(()=>{window.__sp.starts=0;window.__sp.max=0;window.__sp.seq=[]})
await ev(()=>meridianApi.game.setWalk(28.5,-276.2,Math.PI,0));await wait(800)
await p.keyboard.press('e');await wait(600)
await ev(()=>{const b=[...document.querySelectorAll('#gymOptions button')].find(x=>x.innerText.includes('Membership'));b?.click()});await wait(500)
await ev(()=>{const b=[...document.querySelectorAll('#gymOptions button')].find(x=>x.innerText==='Back');b?.click()});await wait(500)
await ev(()=>document.getElementById('voiceChoice')?.click());await wait(500)
await ev(()=>document.getElementById('voiceChoice')?.click());await wait(500)
await ev(()=>{const b=[...document.querySelectorAll('#gymOptions button')].find(x=>x.innerText==='Leave');b?.click()});await wait(1200)
L('speech-overlap-single-instance',await ev(()=>window.__sp))
fs.writeFileSync('work/review/part6.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part6.json',JSON.stringify(log,null,1));process.exit(1)})
