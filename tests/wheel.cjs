const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
 const p=await browser.newPage({viewport:{width:812,height:360},deviceScaleFactor:2,hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 const c=await p.context().newCDPSession(p)
 const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
 const pt=async(sel,id)=>{const r=await p.locator(sel).boundingBox();assert(r,sel);return {x:r.x+r.width/2,y:r.y+r.height/2,id}}
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765/',{waitUntil:'commit'})
 const tap=s=>p.locator(s).tap({timeout:10000})
 const wait=fn=>p.waitForFunction(fn,null,{timeout:10000})
 await tap('#quickPlay')
 await p.waitForFunction(()=>window.meridianApi?.gym.people.loaded&&meridianApi.ui.mode==='play',null,{timeout:90000})
 await p.evaluate(()=>{
  const a=window.a=meridianApi
  a.game.setWalk(a.game.car.x-2,a.game.car.z,0)
 })
 await tap('#touchPad>.tc-seat')
 await wait(()=>a.game.driving)
 await p.evaluate(async()=>{
  const patrol=a.traffic.patrol
  for(let i=0;i<5;i++)patrol.report(true)
  await patrol.ready
 })
 await wait(()=>a.traffic.patrol.vehicle)
 const snap=n=>p.screenshot({path:'work/wheel20-'+n+'.jpg',quality:90,scale:'css'})
 for(const [width,height] of [[735,272],[390,804],[812,360]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(400)
  await snap(width)
  const overlap=await p.evaluate(()=>{
   const a=document.querySelector('.spd-dial').getBoundingClientRect(),b=document.getElementById('wanted').getBoundingClientRect()
   return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom
  })
  assert(!overlap,'Stars overlap dial at '+width)
  const blocked=await p.evaluate(()=>[...document.querySelectorAll('#touchPad button,#driveWheel')].filter(el=>{
   const r=el.getBoundingClientRect()
   return r.width&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }).map(e=>e.id||e.className))
  console.log(width,blocked)
  assert.deepEqual(blocked,[])
 }
 assert.deepEqual(await p.locator('.tc-pedals button').allTextContents(),['Reverse','Forward'])
 const gas=await pt('.tc-gas',1),wheel=await pt('#driveWheel',2)
 const reverse=await pt('.tc-brake',1)
 const start=await p.evaluate(()=>{
   const car=a.game.car,patrol=a.traffic.patrol
   Object.assign(patrol.vehicle,{x:car.x-3.1,z:car.z-.45,yaw:Math.PI/2})
   return [car.x,car.z,patrol.blocked(car.x,car.z,1.028)]
 })
 assert(start[2])
 await touch('touchStart',gas)
 await touch('touchStart',gas,wheel)
 await touch('touchMove',gas,{...wheel,x:wheel.x+19})
 await p.waitForTimeout(800)
 const moving=await p.evaluate(()=>[a.game.car.speed,a.game.car.input,a.game.car.x,a.game.car.z,a.traffic.patrol.level])
 console.log('Contact start',start,'Moving',moving)
 await snap('turn')
 assert(moving[0]>1&&moving[1]<-.1&&moving[4]>0)
 await touch('touchEnd')
 await touch('touchStart',reverse)
 await wait(()=>a.game.car.braking&&a.game.walk.steer===0)
 await wait(()=>a.game.car.speed<-.6)
 await touch('touchCancel')
 await wait(()=>!a.game.keys.has('KeyS'))
 await tap('#steer');await p.locator('#stick').waitFor({timeout:2500})
 await tap('#steer');await p.locator('.tc-left').waitFor({timeout:2500})
 await tap('#steer');await p.locator('#driveWheel').waitFor({timeout:2500})
 await p.evaluate(()=>{
   a.traffic.patrol.reset()
   Object.assign(a.game.car,{x:4.5,z:-286,yaw:0,yawRate:0,speed:0,slip:0})
 })
 await touch('touchStart',gas)
 const run=await p.evaluate(async()=>{
   const frames=[],start=performance.now(),car=a.game.car
   let last=start,t=a.time,peak=0
   while(last-start<6000){
     await new Promise(requestAnimationFrame)
     if(t===a.time)continue
     const now=performance.now()
     t=a.time;frames.push(now-last);last=now
     peak=Math.max(peak,car.speed*3.6)
   }
   frames.sort((a,b)=>a-b)
   return {fps:1000*frames.length/(last-start),p95:frames[Math.floor(frames.length*.95)],max:frames.at(-1),peakKmh:peak,z:car.z}
 })
 await touch('touchEnd')
 console.log('Driving sample',run)
 assert(run.peakKmh>15)
 assert.deepEqual(errors,[])
 console.log('PASS touch steering, pedals, reverse, cancellation and patrol contact')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
