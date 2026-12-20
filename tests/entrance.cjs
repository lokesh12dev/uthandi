const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:false})
 try{
 const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:812,height:375},deviceScaleFactor:2})
 const errors=[]
 await p.addInitScript(()=>{
   window.playback=[]
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
     window.playback.push({url:this.src,tag:this.tagName,muted:this.muted})
     return play.call(this)
   }
 })
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765/',{waitUntil:'commit'})
 await p.locator('#quickPlay').tap({timeout:45000})
 await p.waitForFunction(()=>window.meridianApi?.gym.people.loaded&&meridianApi.ui.mode==='play',null,{timeout:90000})
 const result=await p.evaluate(async()=>{
 const a=meridianApi,s=a.audio
 // Measure on the audio thread so scene uploads cannot hide the short chime.
 const source=`class Meter extends AudioWorkletProcessor {
   constructor(){super();this.n=0;this.sum=0}
   process(inputs){
     const samples=inputs[0][0]
     if(samples)for(const v of samples){
       this.sum+=v*v
       if(++this.n===2048){
         this.port.postMessage(Math.sqrt(this.sum/this.n))
         this.sum=0;this.n=0
       }
     }
     return true
   }
 }
 registerProcessor('entrance-meter',Meter)`
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
 await s.ctx.audioWorklet.addModule(url)
 URL.revokeObjectURL(url)
 const meter=new AudioWorkletNode(s.ctx,'entrance-meter')
 s.output.connect(meter).connect(s.ctx.destination)
 const vals=[]
 meter.port.onmessage=e=>vals.push(e.data)
 async function listen(){
   vals.length=0
   await new Promise(r=>setTimeout(r,2100))
   const frames=vals.slice().sort((x,y)=>x-y)
   return {peak:frames.at(-1),median:frames[Math.floor(frames.length/2)],frames:frames.length}
 }
 const outside=await listen()
 const stats={}
 const cues=[]
 const cue=s.cue.bind(s)
 s.cue=name=>{cues.push(name);cue(name)}
 const list=a.renderer.renderLists.get(a.scene,0)
 for(const {object:o,geometry:g,group} of [...list.opaque,...list.transparent,...list.transmissive]){
 if(!g)continue
 const key=o.isSkinnedMesh?'skin':o.name||o.parent?.name||'other'
 stats[key]=(stats[key]||0)+Math.min(g.drawRange.count,group?.count??Infinity,g.index?.count||g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)
 }
 const resources=performance.getEntriesByType('resource').sort((a,b)=>b.transferSize-a.transferSize)
 const top=resources.slice(0,10).map(e=>[e.name.split('/').pop(),e.transferSize])
 a.game.setWalk(22,-280,-Math.PI/2,0)
 const inside=await listen()
 a.game.setWalk(29,-280,-Math.PI/2,0)
 await new Promise(r=>setTimeout(r,1100))
 a.game.setWalk(38,-306,0,0)
 await new Promise(resolve=>setTimeout(resolve,750))
 return {outside,inside,cues,media:window.playback.map(v=>[v.url.split('/').pop(),v.tag,v.muted]),state:s.ctx.state,top,draw:a.renderer.info.render,stats:Object.entries(stats).sort((a,b)=>b[1]-a[1]).slice(0,12)}
 })
 console.log(result,errors)
 assert.deepEqual(errors,[])
 assert.equal(result.state,'running')
 assert(result.inside.peak>.001&&result.inside.peak<.15)
 assert(result.outside.median<.001&&result.inside.median<.001)
 assert.equal(result.cues.filter(n=>n==='reception').length,1)
 assert(!result.cues.some(n=>['plates','rep','treadmill'].includes(n)))
 assert(result.media.some(([name])=>name==='club.mp4'))
 assert(result.media.every(([,tag,muted])=>tag!=='VIDEO'||muted))
 assert(result.media.every(([name,tag])=>tag!=='AUDIO'||!name.endsWith('.mp3')))
 assert(!result.top.some(([name])=>name.startsWith('interceptor')))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
