const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
   const p=await browser.newPage({viewport:{width:812,height:360},isMobile:true,hasTouch:true})
   const attempts=new Map(),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route(/\/(?:m8-v2\.bin|lucaalt\.glb\.bin|olivia\.glb\.bin|sky\.hdr|ground\.jpg\.webp|action\.json)(?:\?.*)?$/,route=>{
     const url=route.request().url().split('/').pop().split('?')[0]
     const n=(attempts.get(url)||0)+1
     attempts.set(url,n)
     return n===1?route.abort('connectionreset'):route.continue()
   })
   await p.goto(process.env.GAME_URL||'http://127.0.0.1:18771/',{waitUntil:'domcontentloaded'})
   await p.locator('#quickPlay').tap({timeout:90000})
   await p.waitForFunction(()=>window.meridianApi?.gym.people.loaded&&meridianApi.ui.mode==='play',null,{timeout:90000})
   await p.waitForTimeout(2500)
   console.log(Object.fromEntries(attempts),errors)
   for(const asset of ['m8-v2.bin','lucaalt.glb.bin','olivia.glb.bin','action.json','ground.jpg.webp','sky.hdr'])assert.equal(attempts.get(asset),2)
   assert.deepEqual(errors,[])
   assert(await p.locator('#failure').isHidden())
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
