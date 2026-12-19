const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1100,height:650}})
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,160)))
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000})
await p.waitForTimeout(1200);await p.evaluate(()=>meridianApi.ui.command('play'));await p.waitForTimeout(700)
const go=async(x,z,yaw)=>{await p.evaluate(a=>meridianApi.game.setWalk(a[0],a[1],a[2],0),[x,z,yaw]);await p.waitForTimeout(1300)}
await go(31,-282.5,-Math.PI/2);await p.screenshot({path:'work/v2-sign.jpg'})
await go(28.5,-279.5,Math.PI);await p.screenshot({path:'work/v2-checkin.jpg'})
console.log('fps',await p.evaluate(()=>document.getElementById('fps')?.innerText))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
