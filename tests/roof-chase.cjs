const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false,args:['--ignore-gpu-blocklist']})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:820,height:480}})
 p.on('response',r=>{if(r.status()===404)errors.push('404 '+r.url())})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,210))})
 await p.addInitScript(()=>localStorage.setItem('lastSet2',JSON.stringify({quality:1,volume:.12,blur:0})))
 await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
 const wait=fn=>p.waitForFunction(fn,null,{timeout:90000})
 await wait(()=>window.meridianApi?.gym.people.loaded)
 await p.evaluate(()=>{window.a=meridianApi;a.ui.command('play');a.game.setWalk(6,-291,0,-.1)})
 const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'work/'+name+'.jpg',quality:88})}
 const begin=()=>p.evaluate(()=>{
    const m=window.sample={start:performance.now(),last:performance.now(),time:a.time,frames:[]}
    requestAnimationFrame(function next(){
      if(window.sample!==m)return
      if(a.time!==m.time){
        const now=performance.now()
        m.frames.push(now-m.last);m.last=now;m.time=a.time
      }
      requestAnimationFrame(next)
    })
 })
 const end=async name=>{
    const data=await p.evaluate(()=>{
      const m=window.sample;window.sample=null
      const f=m.frames.sort((a,b)=>a-b)
      return {fps:f.length*1000/(m.last-m.start),p95:f[Math.ceil(f.length*.95)-1],worst:f.at(-1),frames:f.length}
    })
    console.log(name,data)
    require('fs').writeFileSync('work/v9-'+name+'.json',JSON.stringify(data,null,2))
 }
 if(process.env.WARM_FLIGHT){
   await wait(()=>a.gym.crowd.active.length>=24)
   await p.waitForTimeout(1500)
 }
 for(const [name,x,z,h] of [['gym',40,-280,7.64],['cafe',38,-306,5.1],['mart',38,-254,5.1]]){
   if(name==='gym'){
     await p.evaluate(()=>a.game.setWalk(16,-280,-Math.PI/2,-.16))
     await begin()
     await p.keyboard.press('u')
     await p.keyboard.down('Space')
     await wait(()=>a.powers.altitude>13)
     await p.keyboard.up('Space')
     await p.keyboard.down('w')
     await wait(()=>a.game.walk.x>=38.5)
     await p.keyboard.up('w')
     await end(process.env.WARM_FLIGHT?'flight-ready':'flight')
     await shot('v9-approach')
   }else await p.evaluate(([x,z])=>{
    a.game.setWalk(x,z,-Math.PI/2,-.16);a.powers.setFlying(true)
    a.game.walk.air=15-a.world.floor(x,z);a.game.walk.takeoff=0
   },[x,z])
   if(name==='cafe'){await p.keyboard.press('z');await p.keyboard.press('5')}
   else await p.keyboard.down('c')
   await p.waitForFunction(()=>!a.powers.flying,null,{timeout:6000})
   await p.keyboard.up('c')
   await p.keyboard.down('w');await p.waitForTimeout(850);await p.keyboard.up('w')
   await shot('v9-'+name)
   const result=await p.evaluate(()=>[a.powers.flightPhase,...a.gym.people.player.group.position.toArray()])
   console.log(name,result)
   assert(result[0]==='rooftop'&&Math.abs(result[2]-h)<.02&&result[1]>x-.5)
   if(name==='mart'){
      await p.keyboard.down('w');await p.keyboard.down('Shift')
      await p.waitForFunction(()=>!a.game.walk.roof&&a.game.walk.air===0,null,{timeout:6000})
      await p.keyboard.up('Shift');await p.keyboard.up('w')
      assert(await p.evaluate(()=>a.game.walk.x>46.5))
   }
   await p.keyboard.press('u')
   await p.waitForFunction(()=>a.powers.flightPhase==='hover',null,{timeout:4000})
   await p.keyboard.press('q');await p.keyboard.press('6')
 }
 const roof=await p.evaluate(()=>{
   const b=a.world.buildings.find(b=>b.type==='tower'&&b.deck)
   a.game.setWalk(b.x,b.z,0,-.35);a.powers.setFlying(true)
   a.game.walk.air=b.y+b.h+4-a.world.floor(b.x,b.z);a.game.walk.takeoff=0
   return b.y+b.h+.051
 })
 await p.keyboard.down('c')
 await p.waitForFunction(()=>a.powers.flightPhase==='rooftop',null,{timeout:8000})
 await p.keyboard.up('c')
 await shot('v9-tower')
 const height=await p.evaluate(()=>a.gym.people.player.group.position.y)
 console.log('tower',height,roof);assert(Math.abs(height-roof)<.01)
 await p.keyboard.press('q');await p.keyboard.press('6')
 assert(await p.evaluate(()=>a.powers.flightPhase==='rooftop'&&!a.powers.flying))
 await p.evaluate(()=>{
  a.game.setWalk(7,-280,0,0)
  a.traffic.patrol.report(true);a.traffic.patrol.report(true)
 })
 await wait(()=>a.traffic.patrol.units.length===2)
 await p.waitForTimeout(1400)
 await p.evaluate(()=>{
   const patrol=a.traffic.patrol,u=window.unit=patrol.vehicle
   const yaw=u.yaw
   a.game.setWalk(u.x-Math.sin(yaw)*7,u.z-Math.cos(yaw)*7,yaw+Math.PI,-.124)
 })
 await p.keyboard.down('i')
 await p.waitForTimeout(650)
 await shot('v9-laser')
 console.log('hp',await p.evaluate(()=>unit.hp))
 await p.waitForFunction(()=>unit.hp===0,null,{timeout:3500})
 await p.keyboard.up('i')
 await p.evaluate(()=>{const yaw=unit.yaw;a.game.setWalk(unit.x-Math.sin(yaw)*8,unit.z-Math.cos(yaw)*8,yaw+Math.PI,-.16)})
 await shot('v9-wreck')
 assert(await p.evaluate(()=>a.traffic.patrol.vehicle!==unit&&!!a.traffic.patrol.vehicle))
 await p.keyboard.press('q');await p.keyboard.press('6')
 assert(await p.evaluate(()=>a.traffic.patrol.units.length===0&&unit.hp===320))
 await p.evaluate(()=>{
    const {game,traffic}=a
    Object.assign(game.car,{x:1.7,z:-286,yaw:0})
    game.setWalk(3.2,-286,0)
    game.key('KeyF',true);game.key('KeyF',false)
    for(let i=0;i<4;i++)traffic.patrol.report(true)
 })
 await wait(()=>a.game.driving&&a.traffic.patrol.units.length===3)
 const start=await p.evaluate(()=>a.traffic.patrol.units.map(u=>[u.x,u.z]))
 await p.keyboard.down('w')
 await begin()
 await p.waitForTimeout(5000)
 await end(process.env.WARM_FLIGHT?'pursuit-ready':'pursuit')
 await shot('v9-chase')
 const run=await p.evaluate(start=>({distance:Math.abs(a.game.car.z+286),stars:a.traffic.patrol.stars,moved:a.traffic.patrol.units.map((u,i)=>Math.hypot(u.x-start[i][0],u.z-start[i][1]))}),start)
 console.log('pursuit',run)
 assert(run.distance>40&&run.stars===5&&run.moved.filter(x=>x>5).length>=2)
 await p.keyboard.up('w')
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
