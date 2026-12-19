const {chromium}=require('playwright');const fs=require('fs')
const log=[];const L=(k,v)=>{log.push([k,v]);console.log(k,JSON.stringify(v)?.slice(0,750))}
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
// --- tour (desktop context) ---
const p=await b.newPage({viewport:{width:1100,height:650}})
let errs=0;p.on('pageerror',e=>{errs++;L('PAGEERROR#'+errs,e.message.slice(0,160))})
const ev=(f,a)=>p.evaluate(f,a);const wait=ms=>p.waitForTimeout(ms)
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1500)
await p.click('[data-act="watch"]');await wait(1500)
for(const t of [0,5200,10400]){
  L('tour-'+t,await ev(()=>[meridianApi.ui.mode,document.getElementById('tourLocation')?.textContent,document.getElementById('tourLine')?.textContent?.slice(0,80),meridianApi.subject?meridianApi.subject.id+'/'+meridianApi.subject.occupiedBy:null]))
  await p.screenshot({path:'work/review/80-tour-'+t+'.jpg'});await wait(5200)
}
await p.click('[data-act="endTour"]');await wait(1000)
L('tour-exit',await ev(()=>[meridianApi.ui.mode,document.getElementById('menu')?.hidden]))
// --- profile: name + jersey, persist across reload ---
await p.click('[data-act="profile"]');await wait(700)
await p.fill('#playerTag','Reviewer');await wait(400)
await p.click('[data-act="kit2"]');await wait(500)
L('profile-set',await ev(()=>[meridianApi.settings.playerName,meridianApi.settings.jersey,localStorage.getItem('lastSet2')]))
await p.click('[data-act="back"]');await wait(500);await p.click('[data-act="desktop"]');await wait(1500)
await ev(()=>{meridianApi.settings.showFps=true;meridianApi.refresh()})
await p.screenshot({path:'work/review/81-profile-jersey.jpg'})
L('jersey-colour',await ev(()=>{const j=meridianApi.gym.people.player.jerseys||[];return [j.length,j[0]?.color.getHexString()]}))
await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1200)
L('profile-after-reload',await ev(()=>[meridianApi.settings.playerName,meridianApi.settings.jersey]))
await p.close()
// --- mobile layout ---
const m=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
m.on('pageerror',e=>L('MOBILE-PAGEERROR',e.message.slice(0,160)))
const mev=(f,a)=>m.evaluate(f,a)
await m.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await m.waitForFunction(()=>window.meridianApi,null,{timeout:120000});await wait(1800)
await m.screenshot({path:'work/review/82-mobile-menu.jpg'})
L('mobile-menu',await mev(()=>[meridianApi.ui.mode,[...document.querySelectorAll('#panel .row')].map(b=>b.dataset.act)]))
await m.click('[data-act="mobile"]');await wait(1800)
await mev(()=>{meridianApi.settings.showFps=true;meridianApi.refresh()})
L('mobile-play-ui',await mev(()=>({mode:meridianApi.ui.mode,touch:document.documentElement.classList.contains('touch-play'),pad:!document.getElementById('touchPad')?.hidden,padBtns:[...document.querySelectorAll('#touchPad button')].map(b=>b.innerText||b.getAttribute('aria-label')||b.id),mission:document.getElementById('mission')?.innerText.replace(/\s+/g,' '),promptHidden:document.getElementById('gymPrompt')?.hidden})))
await m.screenshot({path:'work/review/83-mobile-play.jpg'})
// stick drag via mouse on stick element
const stick=await m.locator('#stick').boundingBox().catch(()=>null)
L('stick-box',stick)
if(stick){
  const x0=await mev(()=>[meridianApi.game.walk.x,meridianApi.game.walk.z])
  await m.mouse.move(stick.x+stick.width/2,stick.y+stick.height/2);await m.mouse.down();await m.mouse.move(stick.x+stick.width/2,stick.y-38,{steps:6});await wait(1600);await m.mouse.up();await wait(500)
  L('stick-drag-moved',await mev(x=>[x,meridianApi.game.walk.x.toFixed(1),meridianApi.game.walk.z.toFixed(1)],x0))
}
// tap Attack button if present
const atk=await mev(()=>{const els=[...document.querySelectorAll('#touchPad button')];const b=els.find(e=>/attack/i.test(e.innerText+e.id+e.getAttribute('aria-label')||''));return b?[b.innerText,b.id]:null})
L('attack-btn',atk)
if(atk){await m.evaluate(()=>{const b=[...document.querySelectorAll('#touchPad button')].find(e=>/attack/i.test((e.innerText||'')+(e.id||'')+(e.getAttribute('aria-label')||'')));b?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));setTimeout(()=>b?.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),120)});await wait(800)}
await m.screenshot({path:'work/review/84-mobile-after.jpg'})
const mraf=await mev(async()=>{let n=0;const t0=performance.now();await new Promise(r=>{const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else r()};requestAnimationFrame(f)});return Math.round(n/3)})
L('mobile-perf',{rafFps:mraf,uiFps:await mev(()=>document.getElementById('fps')?.innerText),pr:await mev(()=>meridianApi.renderer.getPixelRatio()),errs})
// mobile reception dialogue (prompt tap path): teleport, tap prompt
await mev(()=>meridianApi.game.setWalk(28.5,-276.2,Math.PI,0));await wait(1100)
L('mobile-prompt',await mev(()=>{const e=document.getElementById('gymPrompt');return [e?.hidden,e?.innerText]}))
await m.screenshot({path:'work/review/85-mobile-dialogue-prompt.jpg'})
await m.evaluate(()=>document.getElementById('gymPrompt')?.click());await wait(900)
L('mobile-dialogue',await mev(()=>{const d=document.getElementById('gymDialog');return d&&!d.hidden?[d.querySelector('h3').textContent,[...d.querySelectorAll('#gymOptions button')].map(b=>b.innerText)]:null}))
await m.screenshot({path:'work/review/86-mobile-dialogue.jpg'})
fs.writeFileSync('work/review/part8.json',JSON.stringify(log,null,1))
await b.close()
})().catch(e=>{console.error(e);fs.writeFileSync('work/review/part8.json',JSON.stringify(log,null,1));process.exit(1)})
