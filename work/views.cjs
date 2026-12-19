const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:800,height:480}})
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,160)))
await p.route('**/src/game.js*',async r=>{let a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replace('draw(.016,true)','renderer.shadowMap.enabled=false;return')})})
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000})
console.log('ready')
await p.evaluate(async()=>{let a=meridianApi;await a.gym.people.ensureLoaded();a.gym.update(.016,1,a.game.walk)})
await p.waitForTimeout(4500)
for(let [k,x,z,h=1.65,d=1] of [['street',9,-280],['desk',26,-280],['gym',35,-280],['cafe',33,-306],['mart',33,-254],['coffee',18,-306],['store',18,-254],['floor',42,-280,5.6],['reverse',49,-280,1.65,-1]]){
let buf=await p.evaluate(([x,z,h,d])=>{let {camera,renderer,scene}=meridianApi;camera.position.set(x,h,z);camera.rotation.set(-.06,-d*Math.PI/2,0,'YXZ');camera.far=70;camera.updateProjectionMatrix();renderer.render(scene,camera);return renderer.domElement.toDataURL('image/jpeg',.88)},[x,z,h,d])
require('fs').writeFileSync('work/view-'+k+'.jpg',Buffer.from(buf.split(',')[1],'base64'));console.log(k)
}
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
