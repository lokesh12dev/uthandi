const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const url=process.env.WEB||'http://127.0.0.1:18769/'
const game=process.env.APP||'http://127.0.0.1:18768/'
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:false})
 try{
  const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:804,height:360},deviceScaleFactor:2})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  await p.goto(url)
  const link=p.locator('#downloadApk')
  assert.equal(await link.getAttribute('href'),'https://github.com/lokesh12dev/uthandi/releases/latest/download/Forge-Uthandi.apk')
  assert.equal(await p.locator('canvas,#installSheet,#installApp').count(),0)
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of [[320,568],[390,844],[735,272],[804,360],[1366,768]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(250)
   const rect=await link.boundingBox()
   assert(rect.y>=0&&rect.x>=0&&rect.y+rect.height<=height&&rect.x+rect.width<=width,JSON.stringify(rect))
   assert(await link.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))
   await p.screenshot({path:'work/launch4-'+width+'.jpg',scale:'css',quality:90})
  }
  console.log('Direct Android link visible in five layouts')
  await p.setViewportSize({width:804,height:360})
  await p.goto(game,{waitUntil:'domcontentloaded',timeout:95000})
  const wait=fn=>p.waitForFunction(fn,null,{timeout:95000})
  await wait(()=>window.meridianApi?.gym.people.player.loaded||!document.getElementById('failure').hidden)
  assert.equal(await p.locator('#failure pre').textContent(),'')
  await p.screenshot({path:'work/launch4-game.jpg',quality:92,scale:'css'})
  await p.locator('#quickPlay').tap()
  await wait(()=>meridianApi.gym.people.loaded&&meridianApi.ui.mode==='play')
  assert.equal(await p.evaluate(()=>meridianApi.settings.quality),await p.evaluate(()=>document.documentElement.dataset.offline==='full'?1:0))
  for(const n of [1,2,3,0]){
   await p.locator('.tc-pause').tap()
   await p.locator('[data-act=settings]').tap()
   await p.locator('[data-act=q'+n+']').tap()
   await p.evaluate(()=>meridianApi.ui.command('play'))
   await p.waitForTimeout(900)
   const state=await p.evaluate(()=>[meridianApi.settings.quality,meridianApi.renderer.getContext().isContextLost(),!document.getElementById('failure').hidden])
   console.log('Graphics preset, context lost, launch error',state)
   assert.deepEqual(state,[n,false,false])
  }
  await p.locator('#tcPowerWheel').tap()
  await p.screenshot({path:'work/launch4-powers.jpg',quality:92,scale:'css'})
  await p.locator('#pwWheel [data-power=fly]').tap()
  await wait(()=>meridianApi.powers.flying)
  assert.deepEqual(errors,[])
  console.log('PASS',game)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
