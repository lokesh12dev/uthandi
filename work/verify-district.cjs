const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:800,height:480}})
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,160)))
await p.route('**/src/game.js*',async r=>{let a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replace('draw(.016,true)','renderer.shadowMap.enabled=false;return')})})
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000})
console.log('ready')
await p.evaluate(async()=>{let a=meridianApi;a.gym.crowd.init()})
await p.waitForTimeout(7000)
console.log(await p.evaluate(async()=>{
 const a=meridianApi, patrol=a.traffic.patrol, crowd=a.gym.crowd
 const game={walk:{x:7,z:-280},driving:false},ctx={uiMode:()=> 'play',combat:{down:0},notice(){},alertNpc(){}}
 patrol.report(true)
 for(let i=0;i<110;i++){
   crowd.tick(.05,game.walk,()=>{},true)
   patrol.tick(.05,game,a.gym.npcs,ctx)
 }
 await new Promise(r=>setTimeout(r,2500))
 patrol.tick(.05,game,a.gym.npcs,ctx)
 a.traffic.update(0,game.walk,a.game.car,0)
 return [crowd.rosterSize,crowd.active.length,patrol.vehicle,a.gym.npcs.has('patrol07')]
}))
for(let [k,x,z,h=1.65,d=1] of [['coffee',18,-306,2.4],['store',18,-254,2.4],['cafe',33,-306,2.05],['strength',51,-278,5.2,-1],['plaza',12,-280],['patrol',-5,-280,2.25]]){
let buf=await p.evaluate(([x,z,h,d])=>{let {camera,renderer,scene}=meridianApi;camera.position.set(x,h,z);camera.rotation.set(-.06,-d*Math.PI/2,0,'YXZ');camera.far=70;camera.updateProjectionMatrix();renderer.render(scene,camera);return renderer.domElement.toDataURL('image/jpeg',.88)},[x,z,h,d])
require('fs').writeFileSync('work/after-'+k+'.jpg',Buffer.from(buf.split(',')[1],'base64'));console.log(k)
}
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
