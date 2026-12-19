const {chromium}=require('playwright');const fs=require('fs')
const log=[];const L=(k,v)=>{log.push([k,v]);console.log(k,JSON.stringify(v)?.slice(0,700))}
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
p.on('pageerror',e=>L('PAGEERROR',e.message.slice(0,200)))
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1500)
await p.click('[data-act="desktop"]');await wait(1200)
await ev(()=>{meridianApi.settings.showFps=true;meridianApi.refresh();window.__notes=[];new MutationObserver(()=>{const t=document.getElementById('note').innerText;if(t&&window.__notes[window.__notes.length-1]?.t!==t)window.__notes.push(t)}).observe(document.getElementById('note'),{childList:true,characterData:true,subtree:true})})
const dialog=async()=>ev(()=>{const d=document.getElementById('gymDialog');if(!d||d.hidden)return null;return {eyebrow:d.querySelector('.gymEyebrow').textContent,title:d.querySelector('h3').textContent,body:d.querySelector('p').textContent,opts:[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText),voice:document.getElementById('voiceChoice')?.innerText||null}})
const clickOpt=async(txt)=>{const ok=await ev(t=>{const b=[...document.querySelectorAll('#gymOptions button')].find(x=>x.innerText.includes(t));if(b){b.click();return true}return false},txt);await wait(650);return ok}
const ids=['trainerMira','trainerDev','memberRohan','memberKabir','memberSana','memberVikram','memberArun','memberNila','memberIsha']
for(const id of ids){
  const info=await ev(i=>{const n=meridianApi.gym.npcs.get(i);const pos=n.person.group.position;return [n.person.name,n.state,n.station?.id||'-',pos.x,pos.z,pos.y]},id)
  // stop exercise so the person is reachable/talking pose is clean (note this as method)
  await ev(i=>{const n=meridianApi.gym.npcs.get(i);if(n.station)meridianApi.gym.stopExercise(n.person)},id);await wait(900)
  const pos2=await ev(i=>{const p=meridianApi.gym.npcs.get(i).person.group.position;return [p.x,p.z,p.y]},id)
  await ev(a=>meridianApi.game.setWalk(a[0]+0.0,a[1]+1.35,0,0),pos2);await wait(900)
  const prompt=await ev(()=>{const e=document.getElementById('gymPrompt');return e&&!e.hidden?e.innerText.replace(/\s+/g,' '):null})
  await p.keyboard.press('e');await wait(850)
  const d1=await dialog()
  let optResults=[]
  if(d1){
    await p.screenshot({path:'work/review/npc-'+id+'.jpg'})
    for(const o of d1.opts.filter(o=>!o.startsWith('Leave'))){
      await clickOpt(o);optResults.push([o,await ev(()=>window.__notes.slice(-1)[0]||null),await dialog()])
      // reopen for next option
      await ev(a=>meridianApi.game.setWalk(a[0],a[1],0,0),pos2);await wait(500);await p.keyboard.press('e');await wait(700)
    }
    await clickOpt('Leave')
  }
  L('npc:'+id,{info,prompt,d1,optResults})
}
// second-talk line rotation check for Sana (user spoke to her)
await ev(()=>{const n=meridianApi.gym.npcs.get('memberSana');const p=n.person.group.position;meridianApi.game.setWalk(p.x,p.z+1.35,0,0)})
await wait(800);await p.keyboard.press('e');await wait(700);L('sana-second-talk',await dialog());await clickOpt('Leave')
// voice spy: patch Utterance constructor, call story.speak per name
L('voice-spy',await ev(async()=>{
  const Orig=window.SpeechSynthesisUtterance;window.__u=null
  try{window.SpeechSynthesisUtterance=function(t){const u=new Orig(t);window.__u=u;return u}}catch(e){}
  const names=['Aisha','Mira','Dev','Rohan','Kabir','Sana','Vikram','Arun','Nila','Isha']
  const out=[]
  for(const n of names){window.__u=null;try{meridianApi.gym.story.speak(n,'Test line for voice check.')}catch(e){out.push([n,'ERR '+e.message]);continue}await new Promise(r=>setTimeout(r,60));const u=window.__u;out.push(u?[n,u.voice?u.voice.name+'|'+u.voice.lang:'novoice',u.lang,'pitch='+u.pitch,'rate='+u.rate.toFixed(2)]:[n,'no-utterance-captured'])}
  try{window.SpeechSynthesisUtterance=Orig}catch(e){}
  speechSynthesis.cancel();return out
}))
fs.writeFileSync('work/review/part4.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part4.json',JSON.stringify(log,null,1));process.exit(1)})
