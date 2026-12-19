const {chromium}=require('playwright')
const L=(k,v)=>console.log(k,JSON.stringify(v)?.slice(0,900))
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR',e.message.slice(0,120))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1500)
await p.click('[data-act="desktop"]');await wait(1100)
const found=await ev(async()=>{
 const out=[]
 for(const n of meridianApi.gym.npcs.values()){
  if(n.id==='receptionist')continue
  const pos=n.person.group.position
  // stand 1.4m south of them facing north (-Z is yaw 0; them at z-? ) -> face -Z if npc z < player z
  const px=pos.x,pz=pos.z+1.4
  if(meridianApi.world.blocked(px,pz,.35)){out.push([n.id,'player-spot-blocked']);continue}
  meridianApi.gym.stopExercise(n.person)
  Object.assign(n,{state:'idle',timer:999,goal:null,path:null})
  meridianApi.game.setWalk(px,pz,0,0)
  for(let i=0;i<3;i++)meridianApi.gym.update(.05,i*.05,meridianApi.game.position)
  const t=document.getElementById('gymPrompt')
  out.push([n.id,t.hidden?'(hidden)':t.innerText])
  if(!t.hidden&&/Talk to/.test(t.innerText)){
   dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))
   for(let i=0;i<3;i++)meridianApi.gym.update(.05,i*.05,meridianApi.game.position)
   const d=document.getElementById('gymDialog')
   if(d&&!d.hidden)return {id:n.id,prompt:t.innerText,title:d.querySelector('h3').textContent,opts:[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText)}
  }
 }
 return {none:out}
})
L('first-talkable',found)
if(found.id){
 await p.screenshot({path:'work/review/93-member-dialogue.jpg'})
 // open first topic and read it
 await ev(()=>document.querySelector('#gymOptions button')?.click());await wait(500)
 L('topic',await ev(()=>{const d=document.getElementById('gymDialog');return {body:d.querySelector('p').textContent.slice(0,160),opts:[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText)}}))
 // Tamil mode via Aisha then reopen the same member
 await ev(()=>meridianApi.game.setWalk(28.5,-276.2,Math.PI,0));await wait(600)
 await p.keyboard.press('e');await wait(600)
 await p.evaluate(()=>document.getElementById('voiceChoice')?.click());await wait(500)
 await ev(()=>{const b=[...document.querySelectorAll('#gymOptions button')].find(b=>b.innerText==='Leave');b?.click()});await wait(400)
 const again=await ev(async id=>{
  const n=meridianApi.gym.npcs.get(id);const pos=n.person.group.position
  Object.assign(n,{state:'idle',timer:999,goal:null,path:null})
  meridianApi.game.setWalk(pos.x,pos.z+1.4,0,0)
  for(let i=0;i<3;i++)meridianApi.gym.update(.05,i*.05,meridianApi.game.position)
  const t=document.getElementById('gymPrompt');if(t.hidden)return ['no-prompt',t.innerText]
  dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))
  for(let i=0;i<3;i++)meridianApi.gym.update(.05,i*.05,meridianApi.game.position)
  const d=document.getElementById('gymDialog');return d&&!d.hidden?{title:d.querySelector('h3').textContent,opts:[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText)}:'no-dialog'
 },found.id)
 L('tamil-reopen',again)
 await p.screenshot({path:'work/review/94-member-tamil.jpg'})
}
L('errors',errs)
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
