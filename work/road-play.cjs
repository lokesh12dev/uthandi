const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
 try{
 const p=await browser.newPage({viewport:{width:720,height:430}})
 p.on('pageerror',e=>console.log('ERROR',e.message.slice(0,250)))
 p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('unit'))console.log(m.text().slice(0,180))})
 await p.addInitScript(()=>localStorage.setItem('lastSet2',JSON.stringify({quality:0,volume:0,blur:0})))
 await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000})
 console.log('loaded')
 await p.evaluate(()=>{const a=meridianApi;a.ui.command('play');a.gym.people.setThirdPerson(false);a.traffic.patrol.report(true)})
 await p.waitForFunction(()=>meridianApi.gym.crowd.active.length>=18,null,{timeout:150000})
 console.log('crowd')
 for(const key of ['street','car']){
 const result=await p.evaluate(k=>{
   const a=meridianApi, patrol=a.traffic.patrol,game=a.game
   if(k==='street'){
     const n=a.gym.crowd.active.find(e=>e.npc.person.group.position.x<17).npc
     const q=n.person.group.position
     game.setWalk(q.x-3.1,q.z-1,-1.88,-.15)
   }else{
     for(let i=0;i<180;i++)patrol.tick(.05,game,a.gym.npcs,{uiMode:()=> 'play',combat:a.gym.combat,notice(){},alertNpc(){},patrolCombat(){}})
     const v=patrol.vehicle
     game.setWalk(v.x-5.6,v.z-3.6,-2.14,-.13);console.log('unit',v.x,v.z)
   }
   a.draw(.016)
   return [a.ui.mode,a.gym.crowd.active.length,a.traffic.patrol.level,a.renderer.domElement.toDataURL('image/jpeg',.94)]
 },key)
 fs.writeFileSync('work/real-'+key+'.jpg',Buffer.from(result.pop().split(',')[1],'base64'));console.log(key,result)
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
