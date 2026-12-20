const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist']})
 const errors=[]
 try{
 const p=await browser.newPage({hasTouch:true,viewport:{width:820,height:480}})
 p.on('response',r=>{if(r.status()===404)errors.push('404 '+r.url())})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,210))})
 await p.addInitScript(()=>localStorage.setItem('lastSet2',JSON.stringify({quality:1,volume:.12,blur:0})))
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
 const wait=fn=>p.waitForFunction(fn,null,{timeout:90000})
 await wait(()=>window.meridianApi?.gym.people.loaded)
 await p.evaluate(()=>{window.a=meridianApi;a.ui.command('play');a.game.setWalk(6,-291,0,-.1)})
 const ring=p.locator('#pwWheel .pw-ring')
 await p.keyboard.press('z')
 await ring.waitFor({timeout:15000})
 await p.evaluate(async()=>{const i=new Image();i.src='./assets/power-art.webp';await i.decode()})
 for(const [width,height] of [[1470,735],[844,390],[390,844]]){
   await p.setViewportSize({width,height})
   const buttons=ring.locator('button')
   assert.equal(await buttons.count(),12)
   const positions=new Set()
   for(const b of await buttons.all()){
     await b.hover({timeout:10000})
     positions.add(await b.evaluate(el=>{
       const pos=node=>getComputedStyle(node).backgroundPosition
       const a=el.querySelector('.powerArt'),c=document.querySelector('#pwIcon .powerArt')
       if(!a||!c||pos(a)!==pos(c)||getComputedStyle(a).backgroundImage==='none')throw Error(el.dataset.power)
       return pos(a)
     }))
   }
   assert.equal(positions.size,12)
   await ring.locator('[data-power=storm]').hover()
   await p.waitForTimeout(320)
   await p.screenshot({path:'work/powers-'+width+'.jpg',quality:94})
   console.log(width,positions.size,'unique previews')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
