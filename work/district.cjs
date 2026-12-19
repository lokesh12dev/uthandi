const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:800,height:480}})
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,160)))
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000})
await p.waitForTimeout(1200);await p.evaluate(()=>meridianApi.ui.command('play'));await p.waitForTimeout(700)
for(const [key,x,z,y=1.57] of [['street',8,-280],['desk',26,-280],['gym',36,-280],['cafe',33,-306],['mart',33,-254],['coffee',18,-306],['store',18,-254],['floor',43,-280,-1.57]]){
await p.evaluate(([x,z,y])=>meridianApi.game.setWalk(x,z,-y,0),[x,z,y]);await p.waitForTimeout(1300)
await p.screenshot({path:'work/district-'+key+'.jpg'})
console.log(key,await p.evaluate(()=>meridianApi.gym.crowd.active.length))
}
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
