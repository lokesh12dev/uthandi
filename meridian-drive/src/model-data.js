// Keep the hero and world startup independent of background crowd transfers.
// A slot covers the whole response body, including failures after HTTP 200.
const waiting=[]
let active=0
const limit=matchMedia('(pointer:coarse)').matches?2:4
export const offline=document.documentElement.dataset.offline==='full'
const bundled=offline||location.hostname==='game.local'
// Retry idempotent asset loads only. Loaders may fail before returning a
// response (offline) or during a body read (connection reset).
export async function recoverAsset(load){
 for(let attempt=0;;attempt++){
   try{return await load()}
   catch(error){
     const status=error?.response?.status
     if(bundled||attempt>=2||error?.name==='AbortError'||
        (status>=400&&status<500&&status!==408&&status!==429))throw error
     await new Promise(resolve=>setTimeout(resolve,250*3**attempt+Math.random()*125))
   }
 }
}
export async function modelData(url,{gzip=false,background=false}={}){
 const queued=background
 if(queued){
   if(active<limit)active++
   else await new Promise(resolve=>waiting.push(resolve))
 }
 try{
   return await recoverAsset(async()=>{
     const response=await fetch(url,{priority:background?'low':'auto'})
     if(!response.ok)throw Object.assign(Error('HTTP '+response.status+' loading '+url),{response})
     if(!gzip)return response.arrayBuffer()
     return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   })
 }finally{
   if(queued){
     const next=waiting.shift()
     if(next)next()
     else active--
   }
 }
}
