const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)))
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000})
await p.waitForTimeout(1500)
console.log('mode',await p.evaluate(()=>meridianApi.ui.mode))
await p.evaluate(()=>{meridianApi.ui.command('play')}).catch(()=>{})
await p.waitForTimeout(800)
const shot=async(n)=>{await p.screenshot({path:'work/v-'+n+'.jpg'});console.log('shot',n,await p.evaluate(()=>document.getElementById('fps')?.innerText))}
const go=async(x,z,yaw,y=0)=>{await p.evaluate(a=>meridianApi.game.setWalk(a[0],a[1],a[2],0),[x,z,yaw]);await p.waitForTimeout(1400)}
await go(28,-278.5,Math.PI);await shot('reception')
await go(40,-280,Math.PI);await shot('mirrors')
await go(47,-280,-Math.PI/2);await shot('cardio')
await go(43,-278,0);await shot('strength')
await go(31,-282,-Math.PI/2);await shot('signs')
await go(40,-280,Math.PI)
// fps measure 3s
const fps=await p.evaluate(async()=>{let n=0;const t0=performance.now();await new Promise(r=>{const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else r()};requestAnimationFrame(f)});return Math.round(n/3)})
console.log('RAF-FPS',fps,'calls',await p.evaluate(()=>meridianApi.renderer.info.render.calls),'tris',await p.evaluate(()=>meridianApi.renderer.info.render.triangles))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
