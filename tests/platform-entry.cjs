const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.env.WEB||'http://127.0.0.1:18772/'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
   for(const mobile of [false,true]){
     const p=await browser.newPage({viewport:mobile?{width:812,height:360}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1})
     const errors=[]
     p.on('pageerror',e=>errors.push(e.message))
     p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|feedback loop/i.test(m.text()))errors.push(m.text().slice(0,150))})
     await p.goto(base,{waitUntil:'domcontentloaded',timeout:65000})
     const mode=mobile?'mobile':'desktop'
     await p.screenshot({path:'work/entry-'+mode+'.jpg',quality:91,scale:'css'})
     await p.locator(mobile?'#playMobile':'#playDesktop').click()
     await p.waitForURL('**/play.html?controls='+mode)
     const btn=p.locator('#quickPlay')
     await btn.click({timeout:95000})
     await p.waitForFunction(()=>window.meridianApi?.ui.mode==='play'&&meridianApi.gym.people.loaded,null,{timeout:120000})
     await p.waitForTimeout(1500)
     const health=await p.evaluate(()=>[meridianApi.settings.quality,document.documentElement.classList.contains('touch-play'),meridianApi.renderer.getContext().getError(),document.querySelector('#failure').hidden])
     console.log(mode,health,errors.slice(0,3))
     await p.screenshot({path:'work/playing-'+mode+'.jpg',quality:91,scale:'css'})
     assert.deepEqual(health,[mobile?0:3,mobile,0,true])
     assert.deepEqual(errors,[])
     await p.close()
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
