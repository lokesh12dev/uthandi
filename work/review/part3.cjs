const {chromium}=require('playwright');const fs=require('fs')
const log=[];const L=(k,v)=>{log.push([k,v]);console.log(k,JSON.stringify(v)?.slice(0,500))}
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
p.on('pageerror',e=>L('PAGEERROR',e.message.slice(0,200)))
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(6000)
await p.click('[data-act="desktop"]');await wait(1200)
await ev(()=>{meridianApi.settings.showFps=true;meridianApi.refresh();window.__notes=[];new MutationObserver(()=>{const t=document.getElementById('note').innerText;if(t&&window.__notes[window.__notes.length-1]?.t!==t)window.__notes.push(t)}).observe(document.getElementById('note'),{childList:true,characterData:true,subtree:true})})
const go=async(x,z,yaw,pitch=0)=>{await ev(a=>meridianApi.game.setWalk(a[0],a[1],a[2],a[3]),[x,z,yaw,pitch]);await wait(800)}
L('stations-initial',await ev(()=>meridianApi.gym.stations.map(s=>[s.id,s.name,s.type,s.occupiedBy||'-'])))
const list=await ev(()=>meridianApi.gym.stations.map(s=>s.id))
for(const id of list){
  const ap=await ev(i=>{const s=meridianApi.gym.stations.find(x=>x.id===i);return [s.approach.x,s.approach.z,s.occupiedBy||'-',s.name]},id)
  await go(ap[0],ap[1],Math.PI)
  const prompt=await ev(()=>{const e=document.getElementById('gymPrompt');return e&&!e.hidden?e.innerText.replace(/\s+/g,' '):null})
  await p.keyboard.press('e');await wait(850)
  const dlg=await ev(()=>{const d=document.getElementById('gymDialog');return d&&!d.hidden?d.querySelector('h3').textContent+' | '+[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText).join(','):null})
  const notes=await ev(()=>window.__notes.slice(-2))
  let started=null,after=null
  if(dlg&&dlg.includes('Start exercise')){
    await ev(()=>{const b=[...document.querySelectorAll('#gymOptions button')].find(x=>x.innerText.includes('Start'));b?.click()});await wait(1500)
    started=await ev(()=>[meridianApi.game.frozen,document.getElementById('gymStatus').innerText.replace(/\s+/g,' ')])
    await p.screenshot({path:'work/review/station-'+id+'.jpg'})
    await p.keyboard.press('e');await wait(1300)
    after=await ev(i=>{const s=meridianApi.gym.stations.find(x=>x.id===i);const w=meridianApi.game.walk;return [meridianApi.game.frozen,s.occupiedBy||'-',Math.hypot(w.x-s.approach.x,w.z-s.approach.z).toFixed(2),meridianApi.world.floor(w.x,w.z).toFixed(2)]},id)
  }else{
    await p.screenshot({path:'work/review/station-'+id+'-occupied.jpg'})
  }
  L('station:'+id,{atApproachOccupiedBy:ap[2],name:ap[3],prompt,dialog:dlg,notes,started,afterFinish:after})
}
L('stations-final',await ev(()=>meridianApi.gym.stations.map(s=>[s.id,s.occupiedBy||'-'])))
fs.writeFileSync('work/review/part3.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part3.json',JSON.stringify(log,null,1));process.exit(1)})
