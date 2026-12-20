const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist']})
 try{
 const touch=process.argv.includes('--touch')
 const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:844,height:390}:{width:1024,height:600}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('response',r=>{if(r.status()>=400){errors.push(r.url());console.log(r.status(),r.url())}})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))})
 const t=Date.now()
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:90000})
 const wait=fn=>p.waitForFunction(fn,null,{timeout:155000})
 await wait(()=>window.meridianApi?.ui)
 console.log('Menu ms',Date.now()-t)
 await p.locator(touch?'[data-act=mobile]':'[data-act=desktop]').click()
 await wait(()=>meridianApi.gym.people.player.loaded)
 console.log('Player ms',Date.now()-t)
 await p.evaluate(()=>{window.a=meridianApi;a.game.setWalk(7,-291,0,-.1)})
 const k=key=>p.keyboard.press(key)
 const snap=name=>p.screenshot({path:'work/release-'+name+(touch?'-mobile':'')+'.jpg',quality:88})
 await wait(()=>a.gym.people.loaded)
 console.log('Cast ms',Date.now()-t)
 await p.evaluate(()=>{
  window.minHand=10
  const actor=a.gym.people.player
  function track(){
   if(a.powers.flightPhase==='landing'){
    const y=actor.boneWorld('Wrist.R',actor.group.position.clone()).y-a.world.floor(a.game.walk.x,a.game.walk.z)
    if(y<minHand){window.minHand=y}
    if(y<.45&&!window.slamShot){
      a.draw(0,true)
      window.slamShot=a.renderer.domElement.toDataURL('image/jpeg',.91)
    }
   }
   if(!window.slamShot)requestAnimationFrame(track)
  }
  requestAnimationFrame(track)
 })
 if(touch){await p.locator('#tcPowerWheel').tap();await p.locator('#pwWheel [data-power=slam]').tap()}
 else{await k('z');await k('5')}
 await p.waitForFunction(()=>a.powers.flightPhase==='landing',null,{timeout:6000})
 await p.waitForTimeout(560)
 const impact=await p.evaluate(()=>[window.minHand,window.slamShot])
 console.log('Wrist height',impact[0])
 if(impact[1])require('fs').writeFileSync('work/release-impact'+(touch?'-mobile':'')+'.jpg',Buffer.from(impact[1].split(',')[1],'base64'))
 else await snap('slam')
 await p.waitForTimeout(650)
 await k('u');await p.keyboard.down('Space')
 await p.waitForFunction(()=>a.powers.altitude>5,null,{timeout:7000})
 await p.keyboard.up('Space')
 await snap('flight')
 await k('q');await k('6')
 await wait(()=>!a.powers.flying&&!a.traffic.patrol.vehicle)
 await k('z');await snap('wheel');await k('Escape')
 assert.deepEqual(errors,[])
 console.log('PASS',touch?'touch':'desktop',p.url())
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
