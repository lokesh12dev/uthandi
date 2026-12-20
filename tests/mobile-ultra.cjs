const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
  const p=await browser.newPage({viewport:{width:812,height:360},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|feedback loop/i.test(m.text()))errors.push(m.text().slice(0,180))})
  p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
  await p.addInitScript(()=>localStorage.setItem('lastSet2',JSON.stringify({quality:3,mobileGraphics:2,volume:0})))
  const start=Date.now()
  await p.goto(process.env.GAME_URL,{waitUntil:'domcontentloaded'})
  await p.locator('#quickPlay').tap({timeout:90000})
  await p.waitForFunction(()=>window.meridianApi?.gym.people.loaded&&meridianApi.ui.mode==='play',null,{timeout:90000})
  console.log('Ready ms',Date.now()-start)
  await p.waitForTimeout(2000)
  await p.evaluate(()=>{
    const a=window.a=meridianApi
    a.game.setWalk(7,-280,0,-.08)
    window.framesWritten=0
    const r=a.renderer,render=r.render
    r.render=function(...args){framesWritten++;return render.apply(this,args)}
    r.info.autoReset=false
  })
  for(const mode of ['walk','hammer','flight']){
    await p.evaluate(mode=>{
      if(mode==='walk')a.game.keys.add('KeyW')
      if(mode==='hammer'){a.game.keys.clear();a.powers.select('storm');a.powers.storm.cast()}
      if(mode==='flight'){a.powers.select('fly');if(!a.game.walk.flying)a.ui.command('play');a.game.keys.add('KeyW')}
    },mode)
    if(mode==='flight'&&!await p.evaluate(()=>a.game.walk.flying))await p.keyboard.press('u')
    const stats=await p.evaluate(async mode=>{
      const r=a.renderer,dt=[],calls=[],triangles=[],passes=[]
      const x=a.game.walk.x,z=a.game.walk.z
      let last=performance.now(),start=last,t=a.time
      r.info.reset();framesWritten=0
      for(;;){
        await new Promise(requestAnimationFrame)
        if(performance.now()-start>15000)throw Error('Render loop timed out')
        if(t===a.time)continue
        t=a.time
        const now=performance.now()
        dt.push(now-last);last=now
        calls.push(r.info.render.calls);triangles.push(r.info.render.triangles);passes.push(framesWritten)
        r.info.reset();framesWritten=0
        if(last-start>=4500)break
      }
      const avg=x=>Math.round(x.reduce((a,b)=>a+b,0)/x.length*10)/10
      return {fps:+(1000*dt.length/(last-start)).toFixed(1),p95:+dt.sort((a,b)=>a-b)[Math.floor(dt.length*.95)].toFixed(1),
       calls:avg(calls),triangles:avg(triangles),passes:avg(passes),width:r.domElement.width,
       gl:r.getContext().getError(),mode:a.powers.mode,altitude:a.game.walk.air,dist:Math.hypot(x-a.game.walk.x,z-a.game.walk.z),hits:a.powers.storm.hits}
    },mode)
    console.log(mode,JSON.stringify(stats))
    assert.equal(stats.gl,0)
    if(mode==='flight')assert(stats.altitude>.5)
    if(mode==='walk')assert(stats.dist>1)
    if(mode==='hammer')assert.equal(stats.mode,'storm')
    await p.screenshot({path:'work/'+(process.env.LABEL||'ultra')+'-'+mode+'.jpg',quality:94})
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
