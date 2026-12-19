const {chromium}=require('playwright')
const L=(k,v)=>console.log(k,JSON.stringify(v)?.slice(0,900))
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR',e.message.slice(0,140))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1200)
await p.click('[data-act="desktop"]');await wait(1100)

// --- corpse stress x3 with collision push-out ---
L('corpse-stress',await ev(async()=>{
 const T=await import('three')
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 const press=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}))
 const tools=i=>{press('KeyQ');document.getElementById('kit'+i).click()}
 const ids=['memberKabir','memberSana','memberVikram']
 const out=[]
 for(let cycle=0;cycle<3;cycle++){
  tools(5);step(2)
  for(const id of ids){const n=meridianApi.gym.npcs.get(id);Object.assign(n,{dead:false,hp:1,panic:0,stun:0,goal:null,path:null,station:null,state:'idle',timer:999});n.person.group.position.set(44,meridianApi.world.floor(44,-279),-279)}
  tools(2);step(1)
  meridianApi.game.setWalk(46,-279,Math.PI/2,0);step(1)
  for(let k=0;k<3;k++){press('KeyJ');step(16)}
  const bodies=ids.map(id=>meridianApi.gym.npcs.get(id))
  let minPair=9
  for(let a=0;a<3;a++)for(let c=a+1;c<3;c++)minPair=Math.min(minPair,bodies[a].person.group.position.distanceTo(bodies[c].person.group.position))
  const grounded=bodies.map(n=>{const g=n.person.group;g.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(g);return +(bb.min.y-meridianApi.world.floor(g.position.x,g.position.z)).toFixed(2)})
  // push-out: stand inside a corpse
  const c0=bodies[0].person.group.position.clone()
  meridianApi.game.setWalk(c0.x+.1,c0.z,0,0);step(2)
  const wk=meridianApi.game.walk;const push=Math.hypot(wk.x-c0.x,wk.z-c0.z)
  out.push({cycle,dead:bodies.filter(n=>n.dead).length,minPair:+minPair.toFixed(2),grounded,pushDist:+push.toFixed(2)})
 }
 tools(5);step(2)
 out.push({resetAll:[...meridianApi.gym.npcs.values()].every(n=>!n.dead&&n.hp===100)})
 return out
}))
await p.screenshot({path:'work/review/95-corpses.jpg'})

// --- camera fade / recovery, real materials ---
L('camera-fade',await ev(async()=>{
 let tm=meridianApi.time||0
 const step=n=>{for(let i=0;i<n;i++){tm+=.05;meridianApi.gym.update(.05,tm,meridianApi.game.position)}}
 if(!meridianApi.gym.people.thirdPerson)meridianApi.gym.people.setThirdPerson(true)
 meridianApi.game.setWalk(48,-280,-Math.PI/2,0);step(3)
 const n=meridianApi.gym.npcs.get('memberIsha')
 meridianApi.gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:999,goal:null,path:null})
 const cam=meridianApi.camera.position
 const between=[(cam.x+48)/2,(cam.z-280)/2]
 n.person.group.position.set(between[0],meridianApi.world.floor(between[0],between[1]),between[1])
 step(1)
 const faded={opacity:n.person._opacity,materials:n.person._mats?.length,matOpacity:n.person._mats?.[0]?.opacity,transparent:n.person._mats?.[0]?.transparent,cam:[cam.x.toFixed(1),cam.z.toFixed(1)],npc:[between[0].toFixed(1),between[1].toFixed(1)]}
 n.person.group.position.set(52,-273.6,0)
 step(1)
 return {faded,recovered:{opacity:n.person._opacity,matOpacity:n.person._mats?.[0]?.opacity,transparent:n.person._mats?.[0]?.transparent}}
}))
await p.close()

// --- mobile landscape dialogue ---
const ctx=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2})
const m=await ctx.newPage()
m.on('pageerror',e=>L('MOBILE-PAGEERROR',e.message.slice(0,140)))
const mev=(f,a)=>m.evaluate(f,a)
await m.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await m.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await m.waitForTimeout(1500)
await m.click('[data-act="mobile"]');await m.waitForTimeout(1500)
await mev(()=>meridianApi.game.setWalk(28.5,-276.2,Math.PI,0));await m.waitForTimeout(900)
await m.evaluate(()=>document.getElementById('gymPrompt')?.click());await m.waitForTimeout(900)
const measure=async()=>mev(()=>{
 const card=document.getElementById('gymCard'),d=document.getElementById('gymDialog')
 const opts=[...document.querySelectorAll('#gymOptions button')]
 const leave=opts.find(b=>/Leave/.test(b.innerText))
 const r=card.getBoundingClientRect(),lr=leave?.getBoundingClientRect()
 return {open:!d.hidden,vw:innerWidth,vh:innerHeight,card:{top:Math.round(r.top),bottom:Math.round(r.bottom),h:Math.round(r.height),w:Math.round(r.width)},
  scrollable:card.scrollHeight>card.clientHeight+1,scrollH:card.scrollHeight,clientH:card.clientHeight,
  leave:{visible:!!lr&&lr.top>=0&&lr.bottom<=innerHeight,top:lr?Math.round(lr.top):null,bottom:lr?Math.round(lr.bottom):null},
  hOverflow:document.documentElement.scrollWidth>innerWidth+1,opts:opts.length}
})
L('landscape',await measure())
await m.screenshot({path:'work/review/96-mobile-landscape.jpg'})
await m.evaluate(()=>{const card=document.getElementById('gymCard');card.scrollTop=card.scrollHeight})
await m.waitForTimeout(300);L('landscape-scrolled',await measure())
await m.screenshot({path:'work/review/97-mobile-landscape-scrolled.jpg'})
// rotate while open
await m.setViewportSize({width:390,height:844});await m.waitForTimeout(1200)
L('portrait-after-rotate',await measure())
await m.screenshot({path:'work/review/98-mobile-portrait.jpg'})
L('errors',errs)
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
