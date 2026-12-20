const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
  const context=await browser.newContext({viewport:{width:412,height:860},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  const p=await context.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  const base=process.env.GAME_URL||'http://127.0.0.1:8765/'
  await p.goto(new URL('download.html',base).href,{waitUntil:'load'})

  const manifest=await p.evaluate(async()=>{
   const href=document.querySelector('link[rel=manifest]')?.href
   if(!href)return null
   const response=await fetch(href)
   return {status:response.status,href,json:await response.json()}
  })
  assert.equal(manifest.status,200)
  assert.equal(manifest.json.short_name,'Forge')
  assert.equal(manifest.json.display_override[0],'fullscreen')
  assert(manifest.json.icons.some(i=>i.sizes==='192x192'))
  assert(manifest.json.icons.some(i=>i.sizes==='512x512'))

  const icons=await p.evaluate(async()=>{
   const href=document.querySelector('link[rel=manifest]').href
   const json=await fetch(href).then(r=>r.json())
   return Promise.all(json.icons.concat(json.screenshots).map(async icon=>{
    const url=new URL(icon.src,href)
    const response=await fetch(url)
    return [icon.src,response.status,response.headers.get('content-type')]
   }))
  })
  for(const [src,status,type] of icons){
   assert.equal(status,200,src)
   assert.match(type,/^image\//,src)
  }

  await p.waitForFunction(()=>navigator.serviceWorker?.controller||navigator.serviceWorker?.ready,null,{timeout:20000})
  await p.evaluate(()=>navigator.serviceWorker.ready)
  await p.reload({waitUntil:'load'})
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000})

  const cdp=await context.newCDPSession(p)
  await cdp.send('Page.enable')
  const appManifest=await cdp.send('Page.getAppManifest')
  assert.equal(appManifest.errors.length,0,JSON.stringify(appManifest.errors))
  assert(appManifest.data.includes('"name"'))
  let installability=[]
  try{installability=(await cdp.send('Page.getInstallabilityErrors')).installabilityErrors}
  catch(error){console.log('installability check unavailable',error.message.slice(0,120))}
  console.log('installability',installability)
  // Playwright runs in an incognito-style profile, where Chrome never offers
  // installation. Any other error (missing icon, start_url, display mode) is real.
  assert.deepEqual(installability.filter(e=>e.errorId!=='in-incognito'),[])

  // The shell must open with no network after one visit.
  await context.setOffline(true)
  await p.reload({waitUntil:'load'})
  assert.match(await p.title(),/Forge/)
  await p.locator('#getApp').waitFor({timeout:8000})
  await context.setOffline(false)
  console.log('offline shell ok')

  await p.goto(base,{waitUntil:'commit'})
  await p.locator('#installApp').waitFor({state:'attached',timeout:30000})
  console.log('launch install control ok')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
