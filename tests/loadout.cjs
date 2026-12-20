const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
  const page=await browser.newPage({viewport:{width:812,height:360},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const tap=s=>page.locator(s).tap({timeout:8000})
  const mode=()=>page.evaluate(()=>meridianApi.powers.mode)
  await page.goto(process.env.GAME_URL,{waitUntil:'domcontentloaded'})
  await page.locator('#quickPlay').tap({timeout:90000})
  await page.waitForFunction(()=>window.meridianApi?.gym.people.loaded&&meridianApi.ui.mode==='play',null,{timeout:90000})
  const power=async id=>{
   await tap('#tcPowerWheel')
   await tap('#pwWheel [data-power="'+id+'"]')
   assert.equal(await mode(),id)
   console.log('Selected',id)
  }
  for(const i of [1,2,3,4,6,7,8,9]){
   await tap('#tcToolsWheel')
   await tap('#kit'+i)
   assert.equal(await page.evaluate(()=>meridianApi.game.walk.weaponKind),i===1?'pistol':i>=6?'rifle':null)
  }
  await tap('#tcArc1')
  await tap('#tcPrimary')
  assert(await page.evaluate(()=>meridianApi.game.walk.ads))
  for(const id of ['storm','shield','laser','flash']){
   await power(id)
   await tap('#tcArc2')
   assert.equal(await page.evaluate(()=>meridianApi.game.walk.weaponKind),'rifle')
  }
  await power('portal')
  await tap('#tcArc1')
  assert.equal(await mode(),'portal')
  await tap('#tcToolsWheel')
  await tap('#kit0')
  assert.equal(await mode(),'off')
  for(const id of ['cloak','mend','timeslow','off','fly','slam','thunder','off'])await power(id)
  await tap('#tcPowerWheel')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  assert.equal(await mode(),'storm')
  assert.equal(await page.evaluate(()=>meridianApi.renderer.getContext().getError()),0)
  assert.deepEqual(errors,[])
  console.log('PASS weapon selection, scope, quick gun, temporary guard, fists, all 12 powers and keyboard navigation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
