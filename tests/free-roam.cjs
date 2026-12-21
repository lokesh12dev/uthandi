const {chromium}=require('playwright'), assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:false})
 try{
  const p=await b.newPage({viewport:{width:1152,height:720}})
  const errors=[]
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  await p.addInitScript(()=>{
   const AudioClass=Audio
   window.Audio=class extends AudioClass{constructor(...args){super(...args);(window.sounds??=[]).push(this)}}
   const raf=requestAnimationFrame
   window.requestAnimationFrame=fn=>raf(t=>{if(window.drop&&fn.name==='render'){window.drop=false;window.lost=true;return}fn(t)})
  })
  await p.goto(process.env.GAME_URL,{waitUntil:'commit'})
  await p.locator('#quickPlay').click({timeout:90000})
  const wait=f=>p.waitForFunction(f,null,{timeout:12000,polling:100})
  await p.waitForFunction(()=>window.meridianApi?.gym.people.loaded&&meridianApi.ui.mode==='play',null,{timeout:60000})
  await p.evaluate(()=>{window.a=meridianApi;window.w=a.game.walk;window.radio=sounds.find(s=>s.src.includes('tamil-01'));window.drop=true})
  await wait(()=>window.lost)
  await p.evaluate(()=>{window.t=a.time;window.dispatchEvent(new Event('focus'))})
  await wait(()=>a.time>window.t+.2)
  assert.equal(await p.locator('#mission').count(),0)
  assert.deepEqual(await p.evaluate(()=>{
   const blocked=[]
   for(let x=30;x<=44;x+=.125)if(a.world.blocked(x,-286.5,.32))blocked.push(x)
   for(let z=-286.5;z<=-283;z+=.125)if(a.world.blocked(43.8,z,.32))blocked.push(z)
   return blocked
  }),[])
  const move=(x,z)=>p.evaluate(([x,z])=>Object.assign(w,{x,z})&&true,[x,z])
  await move(28,-280)
  await wait(()=>!radio.paused&&radio.currentTime>.2)
  await move(43.8,-286.5)
  await wait(()=>radio.currentTime>.7)
  await p.keyboard.press('n')
  await wait(()=>document.querySelector('#forge').open)
  await p.screenshot({path:'work/coast223.jpg'})
  await p.keyboard.press('Escape')
  await wait(()=>a.ui.mode==='play')
  await move(20,-280)
  await wait(()=>radio.paused)
  await p.keyboard.press('n')
  await p.locator('#listen').click()
  await wait(()=>!radio.paused)
  await p.locator('.auto input').uncheck()
  await p.locator('#stopSong').click()
  await p.keyboard.press('n')
  await move(28,-280)
  await p.waitForTimeout(800)
  assert(await p.evaluate(()=>radio.paused))
  assert.deepEqual(errors,[])
  console.log('PASS free roam, frame recovery, stairs, gym entry, upper floor, exit, manual playback, opt-out')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
