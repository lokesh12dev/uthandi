const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist']})
 const errors=[],capture=!process.env.STORM_BENCH
 try{
 const p=await browser.newPage({viewport:{width:820,height:480}})
 p.on('response',r=>{if(r.status()===404)errors.push('404 '+r.url())})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,210))})
 await p.addInitScript(()=>localStorage.setItem('lastSet2',JSON.stringify({quality:1,volume:.12,blur:0})))
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
 const wait=fn=>p.waitForFunction(fn,null,{timeout:90000})
 await wait(()=>window.meridianApi?.gym.people.loaded)
 await p.evaluate(()=>{window.a=meridianApi;a.ui.command('play');a.game.setWalk(6,-291,0,-.1)})
 const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'work/'+name+'.jpg',quality:88})}
 const key=k=>p.keyboard.press(k)
 const snap=async name=>p.screenshot({path:'work/storm-'+name+'.jpg',quality:91})
 const until=fn=>p.waitForFunction(fn,null,{timeout:12000})
 await wait(()=>a.gym.crowd.active.length>=24)
 await p.evaluate(()=>{a.game.setWalk(7,-280,0,-.08);window.kit=a.powers.storm;window.patrol=a.traffic.patrol})
 await key('z');await snap('wheel')
 await p.locator('#pwWheel [data-power=storm]').click({timeout:5000})
 await until(()=>kit.hammer.visible&&!kit.guard&&!a.scene.getObjectByName("Dynamo guard"))
 await shot('storm-equipped')
 await p.mouse.down({button:'right'});await until(()=>a.powers.shieldRaised)
 await p.keyboard.down('g')
 await p.mouse.up({button:'right'})
 assert(await p.evaluate(()=>a.powers.shieldRaised))
 await p.keyboard.up('g');await until(()=>!a.powers.shieldRaised)
 await key('q');await key('Escape')
 await until(()=>kit.hammer.visible&&a.powers.mode==='storm')
 await p.evaluate(()=>{patrol.report(true);patrol.report(true)})
 await until(()=>patrol.activeOfficers.filter(o=>o.deployed).length===3)
 await p.keyboard.down('o')
 await p.evaluate(()=>{
   window.squad=patrol.activeOfficers.slice()
   window.track=()=>{if(a.powers.mode!=='storm')return
     const o=squad.find(o=>o.aimT>0||o.burst>0)
     if(o){
       const pos=o.person.group.position,w=a.game.walk
       w.yaw=Math.atan2(w.x-pos.x,w.z-pos.z)
     }
     if(!kit.charge)requestAnimationFrame(track)
   };track()
 })
 await until(()=>kit.charge>0)
 await snap('block')
 console.log('block',await p.evaluate(()=>[kit.charge,a.gym.combat.hp,a.powers.shieldRaised]))
 await p.keyboard.up('o')
 await p.evaluate(()=>{window.times=[];window.sample=true;function frame(){if(!sample)return;times.push(performance.now());requestAnimationFrame(frame)}frame()})
 await key('j')
 await until(()=>kit.phase==='orbit'&&kit.hits>0)
 if(capture)await snap('strike')
 await p.waitForTimeout(330);if(capture)await snap('spin')
 await until(()=>kit.phase==='ready')
 const result=await p.evaluate(()=>{
   window.sample=false
   const dt=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b)
   return {hits:kit.hits,officers:squad.filter(o=>o.dead).length,charge:kit.charge,fps:1000*dt.length/(times.at(-1)-times[0]),worst:dt.at(-1),p95:dt[Math.floor(dt.length*.95)]}
 })
 // Time a full repeat with screen capture disabled.
 await p.evaluate(()=>{window.repeat=[performance.now()];window.recording=true;function frame(){if(recording){repeat.push(performance.now());requestAnimationFrame(frame)}}requestAnimationFrame(frame)})
 await key('j');await until(()=>kit.phase==='orbit');await until(()=>kit.phase==='ready')
 result.repeat=await p.evaluate(()=>{
   window.recording=false
   const dt=repeat.slice(1).map((v,i)=>v-repeat[i]).sort((a,b)=>a-b)
   return {hits:kit.hits,frames:dt.length,fps:1000*dt.length/(repeat.at(-1)-repeat[0]),worst:dt.at(-1),p95:dt[Math.floor(dt.length*.95)]}
 })
 console.log(result)
 require('fs').writeFileSync(capture?'work/storm-result.json':'work/storm-bench.json',JSON.stringify(result,null,2))
 assert(result.hits>=3&&result.officers===3&&result.charge===0)
 await key('j');await until(()=>kit.phase==='orbit')
 await key('q');await key('7')
 await until(()=>!kit.hammer.visible&&!kit.guard&&a.game.walk.armed)
 await p.keyboard.down('o');await until(()=>a.powers.shieldRaised)
 await p.keyboard.up('o');await until(()=>!a.powers.shieldRaised&&a.game.walk.armed)
 // Touch Guard uses the same quick-shield path and restores the firearm.
 await p.evaluate(()=>a.powers.setGuard(true));await until(()=>a.powers.shieldRaised&&a.powers.mode==='shield'&&!a.game.walk.armed)
 await p.evaluate(()=>a.powers.setGuard(false));await until(()=>!a.powers.shieldRaised&&a.game.walk.armed)
 // Test Y instant toggle: AK-47 -> Storm Hammer -> AK-47
 await key('y');await until(()=>kit.hammer.visible&&a.powers.mode==='storm'&&!a.game.walk.armed)
 await key('y');await until(()=>!kit.hammer.visible&&a.powers.mode==='off'&&a.game.walk.armed)
 // Test Captain America / Vibranium Pulse Shield (Z -> 4) equip + throw
 await key('z');await key('4')
 await until(()=>a.powers.mode==='shield'&&a.powers.shieldMesh.visible)
 if(capture)await shot('storm-shield')
 await key('j');await until(()=>a.powers.shieldThrown)
 await until(()=>!a.powers.shieldThrown)
 // Verify HUD vitals and bottom control hints do not overlap
 const hudOk=await p.evaluate(()=>{
   const v=document.getElementById('gymVitals'),h=document.getElementById('hint')
   if(!v||!h||v.hidden)return true
   const vr=v.getBoundingClientRect(),hr=h.getBoundingClientRect()
   return vr.bottom<=hr.top+2||vr.right<=hr.left||vr.left>=hr.right
 })
 assert(hudOk,'HUD #gymVitals overlaps #hint')
 await key('z');await key('9')
 await until(()=>kit.hammer.visible&&!a.game.walk.armed)
 await key('j');await until(()=>kit.phase==='orbit')
 await key('q');await key('6')
 await until(()=>!kit.hammer.visible&&!kit.guard&&!patrol.vehicle&&a.powers.mode==='off')
 await snap('reset');assert.deepEqual(errors,[])
 console.log('Passed throw, guard, repeat, switch and reset')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
