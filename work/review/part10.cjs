const {chromium}=require('playwright')
const L=(k,v)=>console.log(k,JSON.stringify(v)?.slice(0,800))
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR',e.message.slice(0,120))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1200)
await p.click('[data-act="desktop"]');await wait(1100)
const dl=async()=>ev(()=>{const d=document.getElementById('gymDialog');if(!d||d.hidden)return null;return {title:d.querySelector('h3').textContent,body:d.querySelector('p').textContent.slice(0,120),opts:[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText)}})
const clickOpt=async(t)=>{const ok=await ev(x=>{const b=[...document.querySelectorAll('#gymOptions button')].find(b=>b.innerText.includes(x));if(b){b.click();return true}return false},t);await wait(600);return ok}
// isolate Sana
const spot=await ev(async()=>{
 for(const n of meridianApi.gym.npcs.values())if(n.id!=='memberSana')Object.assign(n,{state:'idle',timer:999,goal:null,path:null}),n.person.group.position.set(31+n.rng()*3,0,-286)
 const s=meridianApi.gym.npcs.get('memberSana');meridianApi.gym.stopExercise(s.person)
 for(const [x,z] of [[44,-281],[36,-281],[44,-275],[50,-275],[36,-275],[28,-280]]){
  if(meridianApi.world.blocked(x,z,.4)||meridianApi.world.blocked(x,z+1.4,.4))continue
  s.person.group.position.set(x,meridianApi.world.floor(x,z),z);Object.assign(s,{state:'idle',timer:999,goal:null,path:null})
  meridianApi.game.setWalk(x,z+1.4,0,0)
  for(let i=0;i<3;i++)meridianApi.gym.update(.05,i*.05,meridianApi.game.position)
  const t=document.getElementById('gymPrompt')
  if(!t.hidden&&/Talk to Sana/.test(t.innerText))return [x,z,t.innerText]
 }
 return null})
L('spot',spot)
await wait(900)
L('prompt',await ev(()=>document.getElementById('gymPrompt').innerText))
await p.keyboard.press('e');await wait(700);L('sana-open',await dl())
await clickOpt('Lat');L('sana-topic',await dl())
await clickOpt('Ask');L('sana-back',await dl());await clickOpt('Leave')
// Tamil
await ev(()=>meridianApi.game.setWalk(28.5,-276.2,Math.PI,0));await wait(700);await p.keyboard.press('e');await wait(600)
await p.evaluate(()=>document.getElementById('voiceChoice')?.click());await wait(600)
L('aisha-tamil',await dl());await clickOpt('Leave')
await ev(()=>meridianApi.game.setWalk(...[spot[0],spot[1]+1.4],0,0));await wait(700);await p.keyboard.press('e');await wait(700)
L('sana-tamil',await dl())
await p.screenshot({path:'work/review/92-sana-tamil.jpg'})
await clickOpt('இழுப');L('sana-tamil-topic',await dl())
L('errors',errs)
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
