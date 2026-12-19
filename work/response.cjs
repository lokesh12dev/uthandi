const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({headless:false,channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:800,height:480}})
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,160)))
await p.route('**/src/game.js*',async r=>{let a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replace('draw(.016,true)','renderer.shadowMap.enabled=false;return')})})
await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000})
console.log('ready')
await p.evaluate(async()=>{let a=meridianApi;a.gym.crowd.init();a.traffic.patrol.report(true)})
await p.waitForTimeout(7000)
console.log(await p.evaluate(async()=>{
 const a=meridianApi, patrol=a.traffic.patrol, crowd=a.gym.crowd
 const game={walk:{x:7,z:-280},driving:false},ctx={uiMode:()=> 'play',combat:{down:0},notice(){},alertNpc(){}}

 for(let i=0;i<160;i++){
   crowd.tick(.05,game.walk,()=>{},true)
   patrol.tick(.05,game,a.gym.npcs,ctx)
 }
 await new Promise(r=>setTimeout(r,2500))
 patrol.tick(.05,game,a.gym.npcs,ctx)
 a.traffic.update(0,game.walk,a.game.car,0)
 return [crowd.rosterSize,crowd.active.length,patrol.vehicle,a.gym.npcs.has('patrol07')]
}))
for(const k of ['response','walk','intersection']){
const buf=await p.evaluate(k=>{
 const {camera,renderer,scene,traffic,gym}=meridianApi,v=traffic.patrol.vehicle
 const cop=gym.npcs.get('patrol07')?.person.group.position||v
 if(k==='response'){
   camera.position.set(v.x-5,1.55,v.z-5);camera.lookAt(v.x,.95,v.z)
 }else if(k==='walk'){
   const p=gym.crowd.active.map(e=>e.npc.person.group.position).sort((a,b)=>Math.abs(a.z+280)-Math.abs(b.z+280))[0]
   camera.position.set(p.x-3,1.32,p.z-3);camera.lookAt(p.x,1,p.z)
 }else{camera.position.set(-5,2,-280);camera.lookAt(19,1.6,-280)}
 camera.far=95;camera.updateProjectionMatrix();renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/jpeg',.94)
},k)
require('fs').writeFileSync('work/unit-'+k+'.jpg',Buffer.from(buf.split(',')[1],'base64'));console.log(k)
}
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
