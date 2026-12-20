const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try {
  const page=await browser.newPage()
  await page.goto(process.env.WEB||'http://127.0.0.1:18772/',{waitUntil:'load',timeout:65000})
  for(const [width,height] of [[320,568],[390,844],[735,272],[812,360],[1366,768]]){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>document.fonts.ready)
   await page.waitForTimeout(250)
   for(const [id,file] of [['downloadMac','Forge-Uthandi-Mac.zip'],['downloadApk','Forge-Uthandi.apk']]){
    const link=page.locator('#'+id)
    assert.equal(await link.getAttribute('href'),'https://github.com/lokesh12dev/uthandi/releases/latest/download/'+file)
    const rect=await link.boundingBox()
    console.log(width,id,rect.y+rect.height)
    assert(rect.y>=0&&rect.x>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height)
    assert(await link.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))
   }
   await page.screenshot({path:'work/mac-launch-'+width+'.jpg',quality:90})
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
