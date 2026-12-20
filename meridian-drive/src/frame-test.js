// Opt-in real-time route for comparing builds on an attached Android phone.
// Count changes to the simulation clock, not callbacks on high-refresh panels.
export async function run(a){
 const g=a.game, pw=a.powers
 const start=performance.now()
 const next=()=>new Promise(requestAnimationFrame)
 const log=data=>console.log('FrameTest '+JSON.stringify(data))
 const wait=async test=>{
   const limit=performance.now()+60000
   while(!test()){
     if(performance.now()>limit||document.hidden)throw Error('Route interrupted')
     await next()
   }
 }
 const sample=async(name,ms)=>{
   const gaps=[],calls=[],tri=[]
   let t=a.time,start=performance.now(),last=start
   while(last-start<ms){
     await next()
     if(document.hidden||a.ui.mode!=='play'||performance.now()-start>120000)throw Error('Run interrupted')
     if(t===a.time)continue
     t=a.time
     const now=performance.now()
     gaps.push(now-last);last=now
     calls.push(a.renderer.info.render.calls);tri.push(a.renderer.info.render.triangles)
   }
   const median=list=>list.sort((a,b)=>a-b)[Math.floor(list.length/2)]
   gaps.sort((a,b)=>a-b)
   log({name,frames:gaps.length,fps:+(gaps.length*1000/(last-start)).toFixed(1),
     p95:Math.round(gaps[Math.ceil(.95*gaps.length)-1]),max:Math.round(gaps.at(-1)),
     calls:median(calls),triangles:median(tri),x:+g.walk.x.toFixed(1),hits:pw.storm.hits})
 }
 await wait(()=>a.gym.people.loaded&&a.ui.mode==='play')
 log({ready:Math.round(performance.now()),quality:a.settings.quality})
 g.key('KeyW',true)
 try{await sample('walk',6000)}finally{g.key('KeyW',false)}
 g.setWalk(7,-280,0,-.08)
 pw.select('storm')
 await sample('equip',1800)
 pw.storm.cast()
 await sample('first throw',2600)
 await wait(()=>pw.storm.phase==='ready')
 pw.storm.cast()
 await sample('repeat throw',2600)
 pw.select('off')
 pw.select('fly')
 g.key('Space',true);g.key('KeyW',true)
 try{await sample('flight',6000)}finally{g.key('Space',false);g.key('KeyW',false)}
 await wait(()=>pw.flying&&pw.altitude>1)
 log({complete:true,altitude:Math.round(pw.altitude),contextLost:a.renderer.getContext().isContextLost()})
 a.ui.pause()
}
