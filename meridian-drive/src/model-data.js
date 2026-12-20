// Keep the hero and world startup independent of background crowd transfers.
// A slot covers the whole response body, including failures after HTTP 200.
const waiting=[]
let active=0
const limit=matchMedia('(pointer:coarse)').matches?2:4
const bundled=location.hostname==='game.local'
export async function modelData(url,{gzip=false,background=false}={}){
 const queued=background&&!bundled
 if(queued){
   if(active<limit)active++
   else await new Promise(resolve=>waiting.push(resolve))
 }
 try{
   for(let attempt=0;;attempt++){
     let response
     try{
       response=await fetch(url,{priority:background?'low':'auto'})
       if(!response.ok)throw Error('HTTP '+response.status+' loading '+url)
       if(!gzip)return await response.arrayBuffer()
       return await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
     }catch(error){
       const status=response?.status
       if(bundled||attempt>=2||error.name==='AbortError'||
          (status>=400&&status<500&&status!==408&&status!==429))throw error
       await new Promise(resolve=>setTimeout(resolve,250*3**attempt+Math.random()*125))
     }
   }
 }finally{
   if(queued){
     const next=waiting.shift()
     if(next)next()
     else active--
   }
 }
}
