const {chromium}=require('playwright');const fs=require('fs')
const log=[];const L=(k,v)=>{log.push([k,v]);console.log(k,JSON.stringify(v)?.slice(0,900))}
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR#'+errs,e.message.slice(0,160))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1500)
await p.click('[data-act="desktop"]');await wait(1200)
const dl=async()=>ev(()=>{const d=document.getElementById('gymDialog');if(!d||d.hidden)return null;return {title:d.querySelector('h3').textContent,body:d.querySelector('p').textContent.slice(0,150),opts:[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText)}})
const clickOpt=async(t)=>{const ok=await ev(x=>{const b=[...document.querySelectorAll('#gymOptions button')].find(b=>b.innerText.includes(x));if(b){b.click();return true}return false},t);await wait(650);return ok}
const place=async(id,x,z)=>ev(a=>{const n=meridianApi.gym.npcs.get(a[0]);meridianApi.gym.stopExercise(n.person);n.person.group.position.set(a[1],meridianApi.world.floor(a[1],a[2]),a[2]);Object.assign(n,{state:'idle',timer:999,goal:null,path:null})},[id,x,z])
// Sana conversation (English)
await place('memberSana',40,-280)
await ev(()=>meridianApi.game.setWalk(40,-278.6,0,0));await wait(900)
L('prompt',await ev(()=>document.getElementById('gymPrompt').innerText))
await p.keyboard.press('e');await wait(800);L('sana-open',await dl())
await clickOpt('Lat');L('sana-topic',await dl())
await clickOpt('Ask something else');L('sana-back',await dl())
await p.screenshot({path:'work/review/90-sana-dialogue.jpg'})
await clickOpt('Leave')
// Tamil mode via Aisha, then talk to Sana
await ev(()=>meridianApi.game.setWalk(28.5,-276.2,Math.PI,0));await wait(800)
await p.keyboard.press('e');await wait(700)
await p.evaluate(()=>document.getElementById('voiceChoice')?.click());await wait(700)
L('aisha-tamil',await dl())
await clickOpt('Leave')
await ev(()=>meridianApi.game.setWalk(40,-278.6,0,0));await wait(700)
await p.keyboard.press('e');await wait(700);L('sana-tamil-open',await dl())
await clickOpt('இழுப்பு');L('sana-tamil-topic',await dl())
await p.screenshot({path:'work/review/91-sana-tamil.jpg'})
await clickOpt('சரி');await wait(400)
// back to English for the rest via Aisha
await ev(()=>meridianApi.game.setWalk(28.5,-276.2,Math.PI,0));await wait(700);await p.keyboard.press('e');await wait(600)
await p.evaluate(()=>document.getElementById('voiceChoice')?.click());await wait(600);await clickOpt('Leave')
// distinct system voices per character
L('voice-distinct',await ev(async()=>{
 const Orig=window.SpeechSynthesisUtterance;window.__u=null
 try{window.SpeechSynthesisUtterance=function(t){const u=new Orig(t);window.__u=u;return u}}catch(e){}
 const names=['Aisha','Mira','Dev','Rohan','Kabir','Sana','Vikram','Arun','Nila','Isha']
 const out=[]
 for(const n of names){window.__u=null;meridianApi.gym.story.speak(n,'Line check.') ;await new Promise(r=>setTimeout(r,40));out.push([n,window.__u?.voice?.name||'-',+(window.__u?.pitch||0).toFixed(2)])}
 try{window.SpeechSynthesisUtterance=Orig}catch(e){}
 speechSynthesis.cancel();return out}))
// sfx bank sanity (cannot be auditioned here)
L('sfx',await ev(async()=>{const m=await import('/src/sfx.js');const r={names:m.soundNames.length,gun:m.play('gun',{force:true}),punch:m.play('punch',{force:true}),ding:m.play('ding',{force:true}),channels:m.channelLevels()};return r}))
L('errors',errs)
fs.writeFileSync('work/review/part9.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part9.json',JSON.stringify(log,null,1));process.exit(1)})
