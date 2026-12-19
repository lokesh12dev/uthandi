const {chromium}=require('playwright');const fs=require('fs')
const log=[];const L=(k,v)=>{log.push([k,v]);console.log(k,JSON.stringify(v)?.slice(0,900))}
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
p.on('pageerror',e=>L('PAGEERROR',e.message.slice(0,200)))
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1500)
await p.click('[data-act="desktop"]');await wait(1200)
await ev(()=>{meridianApi.settings.showFps=true;meridianApi.refresh();window.__notes=[];new MutationObserver(()=>{const t=document.getElementById('note').innerText;if(t&&window.__notes[window.__notes.length-1]?.t!==t)window.__notes.push({at:Date.now(),t})}).observe(document.getElementById('note'),{childList:true,characterData:true,subtree:true})})
const go=async(x,z,yaw,pitch=0)=>{await ev(a=>meridianApi.game.setWalk(a[0],a[1],a[2],a[3]),[x,z,yaw,pitch]);await wait(850)}
const mission=async()=>ev(()=>document.getElementById('mission')?.innerText.replace(/\s+/g,' '))
const dialog=async()=>ev(()=>{const d=document.getElementById('gymDialog');if(!d||d.hidden)return null;return {title:d.querySelector('h3').textContent,body:d.querySelector('p').textContent.slice(0,220),opts:[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText),voice:document.getElementById('voiceChoice')?.innerText||null}})
const clickOpt=async(txt)=>{const ok=await ev(t=>{const b=[...document.querySelectorAll('#gymOptions button')].find(x=>x.innerText.includes(t));if(b){b.click();return true}return false},txt);await wait(700);return ok}
const notes=async()=>ev(()=>window.__notes.slice(-4).map(n=>n.t))
// Ask-for-trainer long watch
await go(28.5,-276.2,Math.PI);await p.keyboard.press('e');await wait(800);await clickOpt('Ask for a trainer')
for(let i=0;i<5;i++){await wait(5000);L('mira-desk-watch-'+(i+1)*5+'s',await ev(()=>{const n=meridianApi.gym.npcs.get('trainerMira');return [n.state,n.person.group.position.toArray().map(v=>v.toFixed(1)),n.goal?[n.goal.x?.toFixed?.(1),n.goal.z?.toFixed?.(1)]:null]}))}
L('asktrainer-notes',await notes())
// check in
await p.keyboard.press('e');await wait(800);await clickOpt('Check in');L('relay-checkin',await mission())
// treadmill leg (find a free one)
const tread=await ev(()=>{const s=meridianApi.gym.stations.find(s=>s.type==='treadmill'&&!s.occupiedBy);return s?[s.id,s.approach.x,s.approach.z,s.approach.y]:null})
L('free-treadmill',tread)
await go(tread[1],tread[2],-Math.PI/2)
L('tread-prompt',await ev(()=>document.getElementById('gymPrompt').innerText))
await p.keyboard.press('e');await wait(800);L('tread-dialog',await dialog())
await clickOpt('Start exercise');await wait(12000)
L('tread-after-12s',await ev(()=>[document.getElementById('gymStatus').innerText.replace(/\s+/g,' '),meridianApi.game.frozen]))
await p.screenshot({path:'work/review/10-treadmill.jpg'})
await p.keyboard.press('e');await wait(1500);L('tread-finished-mission',await mission())
// strength leg: bench press if free else any strength
const str=await ev(()=>{const ex=['benchPress','squat','latPulldown','seatedRow','legPress','dumbbellPress','dumbbellRow','crossover'];const s=meridianApi.gym.stations.find(s=>ex.includes(s.type)&&!s.occupiedBy);return s?[s.id,s.name,s.type,s.approach.x,s.approach.z]:null})
L('free-strength',str)
await go(str[3],str[4],Math.PI)
await p.keyboard.press('e');await wait(800);L('str-dialog',await dialog());await clickOpt('Start exercise')
for(let i=0;i<8;i++){await wait(2500);const st=await ev(()=>document.getElementById('gymStatus').innerText.replace(/\s+/g,' '));L('str-status-'+i,st);if(/3|4|5/.test(st.split(' ').pop()||''))break}
await p.screenshot({path:'work/review/11-strength.jpg'})
await p.keyboard.press('e');await wait(1500);L('str-finished-mission',await mission())
// return to Aisha
await go(28.5,-276.2,Math.PI);await p.keyboard.press('e');await wait(900);L('result-dialog',await dialog());L('result-mission',await mission())
await p.screenshot({path:'work/review/12-result.jpg'})
await clickOpt('Run another');await wait(800);L('round2-mission',await mission())
await p.keyboard.press('e');await wait(800);L('round2-aisha',await dialog());await clickOpt('Leave')
fs.writeFileSync('work/review/part2.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part2.json',JSON.stringify(log,null,1));process.exit(1)})
