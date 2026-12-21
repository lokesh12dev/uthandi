const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
  const page=await browser.newPage()
  await page.route('**/audio-test',r=>r.fulfill({contentType:'text/html',body:'<button>Start</button>'}))
  await page.goto(new URL('/audio-test',process.env.GAME_URL||'http://127.0.0.1:8765/').href)
  await page.evaluate(async()=>{
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(target,...args){
    if(target===this.context.destination){
     window.meter=this.context.createAnalyser()
     connect.call(this,meter)
    }
    return connect.call(this,target,...args)
   }
   window.sfx=await import('/src/sfx.js')
   sfx.setVolume(.12)
  })
  await page.click('button')
  await page.waitForTimeout(800)
  const flight=await page.evaluate(async()=>{
   const samples=[]
   for(const speed of [0,24,null]){
    sfx.flightSound(speed)
    await new Promise(r=>setTimeout(r,550))
    const data=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(data)
    samples.push(Math.max(...data.map(Math.abs)))
   }
   return samples
  })
  console.log('Hover, boost, stopped',flight)
  assert(flight[0]>.0001&&flight[1]>flight[0]&&flight[1]<1&&flight[2]<.0001)
  const beam=await page.evaluate(async()=>{
   const samples=[],data=new Float32Array(meter.fftSize)
   for(let i=0;i<20;i++){
    sfx.beamSound(true)
    await new Promise(r=>setTimeout(r,75))
    meter.getFloatTimeDomainData(data)
    samples.push(Math.max(...data.map(Math.abs)))
   }
   sfx.beamSound(false)
   await new Promise(r=>setTimeout(r,350))
   meter.getFloatTimeDomainData(data)
   return [Math.min(...samples.slice(2)),Math.max(...samples),Math.max(...data.map(Math.abs))]
  })
  console.log('Beam minimum, maximum, stopped',beam)
  assert(beam[0]>.0001&&beam[1]<beam[0]*1.3&&beam[2]<.0001)
  for(const name of ['lift','crush','phase','mend','swing','punch','kick','bat','hit','fall','smg','carbine','beam','pistol','rifle','shotgun','ricochet','windup','hurl','whirl','thunder','parry','catchHammer']){
   const peak=await page.evaluate(async n=>{
    const data=new Float32Array(meter.fftSize)
    let peak=0
    if(!sfx.play(n))throw Error(n)
    for(let i=0;i<26;i++){
     await new Promise(r=>setTimeout(r,10))
     meter.getFloatTimeDomainData(data)
     for(const v of data)peak=Math.max(peak,Math.abs(v))
    }
    return peak
   },name)
   console.log(name,peak)
   assert(peak>.0001&&peak<1)
   await page.waitForTimeout(650)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
