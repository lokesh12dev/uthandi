const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:false})
 try{
 const p=await b.newPage({viewport:{width:800,height:360},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 const c=await p.context().newCDPSession(p)
 await c.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU||4)})
 const start=Date.now()
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765/',{waitUntil:'commit'})
 await p.locator('#quickPlay').tap({timeout:60000})
 const wait=fn=>p.waitForFunction(fn,null,{timeout:150000})
 await wait(()=>window.meridianApi?.gym.people.player.loaded&&meridianApi.ui.mode==='play')
 console.log('Player ready',Date.now()-start)
 await wait(()=>meridianApi.gym.people.loaded)
 console.log('Cast ready',Date.now()-start)
 const data=await p.evaluate(async()=>{
   const a=meridianApi,g=a.game,r=a.renderer,frame=()=>new Promise(requestAnimationFrame)
   const stats=async()=>{
    const times=[],calls=[],tris=[]
    let prev=performance.now(),start=prev,t=a.time
    while(prev-start<6000){
     await frame()
     if(a.time===t)continue
     const now=performance.now()
     t=a.time;times.push(now-prev);prev=now
     calls.push(r.info.render.calls);tris.push(r.info.render.triangles)
    }
    const q=(arr,n=.5)=>Math.round(arr.sort((a,b)=>a-b)[Math.floor(arr.length*n)])
    return {fps:+(times.length*1000/(prev-start)).toFixed(1),p95:q(times,.95),worst:Math.round(times.at(-1)),draws:q(calls),triangles:q(tris),textures:r.info.memory.textures}
   }
   g.key('KeyW',true)
   const walk=await stats()
   g.key('KeyW',false)
   const travel=g.walk.x
   const groups={},images=new Set()
   const list=r.renderLists.get(a.scene,0)
   for(const {object:o,material:m} of [...list.opaque,...list.transparent,...list.transmissive]){
    let top=o
    while(top.parent&&top.parent!==a.scene)top=top.parent
    const name=o.isSkinnedMesh?'Skin':top.name||top.type
    groups[name]=(groups[name]||0)+1
    for(const map of Object.values(m))if(map?.isTexture&&map.image?.width)images.add(map.image)
   }
   const pixels=[...images].reduce((n,i)=>n+i.width*i.height,0)
   const resources=performance.getEntriesByType('resource')
   a.powers.select('fly')
   g.key('Space',true);g.key('KeyW',true)
   const flight=await stats()
   return {walk,travel,flight,altitude:a.powers.altitude,drawGroups:Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,10),MP:Math.round(pixels/1e6),requests:resources.length,MB:Math.round(resources.reduce((n,e)=>n+e.transferSize,0)/1e6)}
 })
 console.log(data,errors)
 assert(data.travel>10&&data.altitude>1)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
