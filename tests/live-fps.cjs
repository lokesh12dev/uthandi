const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
 try{
 const p=await browser.newPage({viewport:{width:820,height:480}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('unit'))console.log(m.text().slice(0,180))})
 await p.addInitScript(()=>localStorage.setItem('lastSet2',JSON.stringify({quality:1,volume:0,blur:0})))
 await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.meridianApi,null,{timeout:120000})
 console.log('loaded')
 await p.evaluate(()=>{const a=meridianApi;a.ui.command('play');a.gym.people.setThirdPerson(false);a.traffic.patrol.report(true)})
 await p.waitForFunction(()=>meridianApi.gym.crowd.active.length>=24,null,{timeout:150000})
 await p.waitForFunction(()=>meridianApi.gym.npcs.has('receptionist'),null,{timeout:30000})
 console.log('crowd')
 const data=await p.evaluate(async()=>{
   const a=meridianApi,g=a.renderer.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info')
   const gpu=ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
   const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())))
   const samples=[];window.shots={}
   for(const [key,x,z] of [['player',15,-280],['portrait',15,-280],['gym',41,-281],['training',46,-282],['desk',28.5,-276.3],['cafeOutside',18,-306],['cafe',37,-306],['coffee',41,-306],['martOutside',18,-254],['mart',35,-254],['shelf',43,-257],['shop',41,-254]]){
     a.game.setWalk(x,z,key==='desk'?Math.PI:key==='training'?-2.05:key==='shelf'?0:-Math.PI/2,key.endsWith('Outside')?.05:key==='portrait'?0:key==='cafe'||key==='mart'?.07:-.12)
     a.gym.people.setThirdPerson(key==='player'||key==='portrait')
     a.game.key('KeyC',key==='portrait')
     for(let i=0;i<12;i++)await frame()
     a.draw(.016)
     console.log("unit roster",a.gym.npcs.size,a.gym.stations.filter(s=>s.occupiedBy).map(s=>s.id).join(","))
     if((key==='coffee'||key==='shop')&&a.gym.currentInteract?.kind!=='counter')throw Error(key+' counter prompt')
     shots[key]=a.renderer.domElement.toDataURL('image/jpeg',.94)
   }
   a.gym.people.setThirdPerson(true)
   a.game.setWalk(7,-280,-Math.PI/2,.21)
   a.traffic.patrol.reset()
   a.traffic.patrol.report(true)
   for(const mode of ['walk','drive']){
     const enter=performance.now()
     if(mode==='drive'){
       Object.assign(a.game.car,{x:1.7,z:-286,yaw:0})
       a.game.setWalk(a.game.car.x+1.5,a.game.car.z,0)
       a.game.key('KeyF',true);a.game.key('KeyF',false)
     }
     for(let i=0;i<4;i++)await frame()
     const settleMs=performance.now()-enter,origin=a.game.position.clone()
     a.game.key('KeyW',true)
     let prev=await frame(),last=a.time
     const start=prev,dt=[],stalls=[]
     while(prev-start<10000||dt.length<8){
       const now=await frame()
       if(last===a.time)continue
       if(now-prev>100)stalls.push({ms:now-prev,position:a.game.position.toArray(),programs:a.renderer.info.programs.length})
       dt.push(now-prev);last=a.time;prev=now
     }
     a.game.key('KeyW',false)
     a.draw(.016)
     shots[mode]=a.renderer.domElement.toDataURL('image/jpeg',.94)
     if(a.game.driving!==(mode==="drive")||origin.distanceTo(a.game.position)<1)throw Error("No movement during "+mode)
     const sorted=dt.slice().sort((x,y)=>x-y)
     samples.push({mode,settleMs,stalls,moved:origin.distanceTo(a.game.position),driving:a.game.driving,frames:dt.length,ms:prev-start,fps:1000*dt.length/(prev-start),maxFrame:sorted.at(-1),over100:dt.filter(t=>t>100).length,p99:sorted[Math.ceil(dt.length*.99)-1],p95:sorted[Math.ceil(dt.length*.95)-1],crowd:a.gym.crowd.active.length,level:a.traffic.patrol.level,position:a.game.position.toArray()})
   }
   return {gpu,viewport:[innerWidth,innerHeight],thirdPerson:true,quality:a.settings.quality,samples}
 })
 if(errors.length)throw Error(errors.join('\n'))
 console.log(JSON.stringify(data));fs.writeFileSync('work/'+(process.argv[2]||'live-fps')+'.json',JSON.stringify(data,null,2))
 for(const [key,url] of Object.entries(await p.evaluate(()=>window.shots)))fs.writeFileSync("work/"+key+".jpg",Buffer.from(url.split(",")[1],"base64"))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
