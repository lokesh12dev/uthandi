const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {writeFileSync}=require('node:fs')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist']})
 try{
   const p=await browser.newPage({viewport:{width:800,height:360},hasTouch:true,isMobile:true,deviceScaleFactor:2})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
   await p.waitForFunction(()=>window.meridianApi?.gym.people.loaded,null,{timeout:90000})
   await p.evaluate(()=>{
     const a=meridianApi
     a.ui.command('play')
     a.game.setWalk(7,-280,0,-.08)
     a.powers.select('storm')
   })
   await p.waitForFunction(()=>meridianApi.powers.storm.hammer.visible)
   // Step fixed intervals including a slower device. This measures poses, not FPS.
   for(const hz of [30,60]){
     const {metrics,pics}=await p.evaluate(({hz,capture})=>{
       const a=meridianApi,k=a.powers.storm,h=k.hammer,person=a.gym.people.player
       const v=h.position.clone(),start=person.boneWorld('Wrist.R',v).clone(),q=h.quaternion.clone()
       let reach=0,gap=0,spin=0,phases=[],pics={}
       k.cast()
       for(let n=0;n<hz*3;n++){
         a.draw(1/hz)
         if(k.phase!==phases.at(-1))phases.push(k.phase)
         if(k.phase==='windup'||k.phase==='ready'){
           person.boneWorld('Wrist.R',v)
           gap=Math.max(gap,v.distanceTo(h.position))
           if(k.phase==='windup'){
             reach=Math.max(reach,v.distanceTo(start))
             spin+=q.angleTo(h.quaternion)
           }
         }
         q.copy(h.quaternion)
         if(capture&&[0,6,10,13,16,18,21,67,71,74].includes(n)){
           pics[n]=a.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]
         }
       }
       return {metrics:{hz,reach,gap,spin,phases},pics}
     },{hz,capture:!!process.env.SPIN_CAPTURE&&hz===30})
     for(const [n,data] of Object.entries(pics))writeFileSync('work/spin-'+n+'.jpg',Buffer.from(data,'base64'))
     console.log(metrics)
     assert.deepEqual(metrics.phases,['windup','orbit','return','ready'])
     assert(metrics.reach>.35&&metrics.gap<.13&&metrics.spin>Math.PI*3.45&&metrics.spin<Math.PI*4.2)
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
