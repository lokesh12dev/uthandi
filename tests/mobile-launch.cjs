const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
 const p=await browser.newPage({viewport:{width:393,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 const errors=[],videos=[]
 p.on('request',r=>{if(r.url().includes('.mp4'))videos.push(r.url())})
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 const start=Date.now(),log=(...args)=>console.log(Date.now()-start,...args)
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765/',{waitUntil:'commit'})
 const snap=name=>p.screenshot({path:'work/'+name+'.jpg',quality:85,scale:'css'})
 await p.locator('#quickPlay').waitFor({timeout:30000})
 log('button')
 await p.locator('#quickPlay').tap()
 await p.setViewportSize({width:735,height:272})
 const wait=async fn=>{
  await p.waitForFunction(()=>!document.querySelector('#failure').hidden||window.meridianApi?.ui,null,{timeout:100000})
  const error=await p.locator('#failure pre').textContent()
  if(error)throw Error(error)
  await p.waitForFunction(fn,null,{timeout:80000})
 }
 await wait(()=>meridianApi.ui.mode==='play')
 log('play',await p.evaluate(()=>!!document.fullscreenElement))
 await wait(()=>meridianApi.gym.people.player.loaded)
 log('player')
 await p.waitForTimeout(1200);await snap('short17')
 await wait(()=>meridianApi.gym.people.loaded)
 log('cast',await p.evaluate(()=>[meridianApi.renderer.info.memory,meridianApi.renderer.info.render]))
 for(const [width,height] of [[640,320],[844,390],[735,272]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(420)
  await snap('hud17-'+width)
  const bad=await p.evaluate(()=>[...document.querySelectorAll('#touchPad button,#stick,#restorePeople,#openPhone')].filter(b=>b.offsetWidth).filter(b=>{
    const r=b.getBoundingClientRect();return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }).map(b=>b.id||b.className))
  log('blocked',width,bad);assert.deepEqual(bad,[])
 }
 await p.locator('#tcPowerWheel').tap();await p.waitForTimeout(200);await snap('wheel17')
 await p.locator('#pwWheel [data-power=fly]').tap()
 await wait(()=>meridianApi.powers.flying)
 await snap('fly17')
 const data=await p.evaluate(async()=>{
 const a=meridianApi
 const run=async()=>{
 let t=a.time,last=performance.now(),start=last,frames=[]
 while(last-start<6000){
 await new Promise(requestAnimationFrame)
 if(t===a.time)continue
 t=a.time;const now=performance.now();frames.push(now-last);last=now
 }
 return {fps:1000*frames.length/(last-start),p95:frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)],max:frames.at(-1)}
 }
 a.game.key('Space',true);a.game.key('KeyW',true)
 const flight=await run()
 a.game.key('Space',false);a.game.key('KeyW',false)

 return {flight,altitude:a.powers.altitude}
 })
 log(data,errors,videos);assert.deepEqual(videos,[]);assert(data.altitude>1)
 const reception=p.waitForRequest(r=>r.url().includes("/club.mp4"),{timeout:12000})
 await p.evaluate(()=>{
   const a=meridianApi
   a.powers.setFlying(false)
   a.game.setWalk(29,-280,-Math.PI/2,0)
 })
 await reception
 assert(videos.some(url=>url.includes('/club.mp4')))
 log('Reception video available inside')
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
