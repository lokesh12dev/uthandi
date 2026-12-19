// Run with Playwright installed and the game served on 127.0.0.1:8765.
// The simulation loads the actual game modules and actors without rendering the valley.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')

async function run() {
 const browser = await chromium.launch({headless:false,args:['--disable-gpu'], executablePath:process.env.CHROMIUM_PATH })
 try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  await page.route('**/gym-test', route=>route.fulfill({
    contentType:'text/html',
    body:'<script type="importmap">{"imports":{"three":"/vendor/package/build/three.module.js","three/addons/":"/vendor/package/examples/jsm/"}}</script><body><div id="menu"></div></body>'
  }))
  await page.goto('http://127.0.0.1:8765/gym-test')
  const stations = await page.evaluate(async()=>{
   const T = await import('three')
   const { createGym, registerSite } = await import('/src/gym.js')
   const { makeWorld } = await import('/src/atlas.js')
   const { controller } = await import('/src/control.js')
   const world = makeWorld()
   registerSite(world)
   const camera = new T.PerspectiveCamera(55,1.7,.1,100)
   const audio = {cue(){}}
   const game = controller({world,traffic:{blocked:()=>false},camera,settings:{},audio})
   const ui = {mode:'play',pause(){this.mode='pause'},command(){this.mode='play'}}
   const scene=new T.Scene()
   const {createPatrol}=await import('/src/patrol.js')
   const patrol=createPatrol(scene,world)
   const gym = createGym(scene,world,{traffic:{patrol},camera,game,ui:()=>ui,uiMode:()=>ui.mode,
    notice(){},audio,settings:{volume:0,guidance:true,speech:false}})
   await patrol.ready
   check(scene.getObjectByName('WheelFrontL'),'Independent cruiser model')
   await gym.people.ensureLoaded()
   const player = gym.people.player
   function check(ok,reason) { if(!ok)throw new Error(reason) }
   check([...gym.people.persons.values()].every(p=>p.loaded),'Cast asset failed')
   const cast=[...gym.people.persons.values()]
   check(new Set(cast.map(p=>p.file.replace('alt.glb','.glb'))).size===11,'Repeated indoor face')
   check(player.jerseys?.length&&player.actions.Punch_Left&&player.actions.Kick_Right,'Player gear and clips')
   let time = 0
   function step(frames,moving=false){
    for(let i=0;i<frames;i++){
     time+=.05
     if(moving)game.tick(.05,time)
     gym.update(.05,time,game.position)
    }
   }
   const press=code=>dispatchEvent(new KeyboardEvent('keydown',{code}))
   game.setWalk(7,-280,-Math.PI/2,.34)
   // A street actor may stream before the slower indoor assets.
   gym.npcs.set('early',{isCrowd:true,person:player,dead:false})
   step(1)
   gym.npcs.delete('early')
   check(gym.npcs.has('receptionist')&&gym.stations.filter(s=>s.occupiedBy).length>=3,'Late indoor cast')
   game.setWalk(7,-280,-Math.PI/2,0)
   for(let i=0;i<200&&gym.crowd.active.length<24;i++){
     await new Promise(r=>setTimeout(r,100))
     step(2)
   }
   check(gym.crowd.rosterSize===800,'Population')
   const live=gym.crowd.active
   check(live.every(e=>e.npc.person.file.startsWith('metro/')&&e.npc.person.actions.Walk&&e.npc.person.actions.Death),'Rocketbox crowd and clips')
   check(live.length===24,'Rig pool '+live.length)
   check(new Set(live.map(e=>e.npc.id)).size===24,'Duplicate identity')
   check(new Set(live.map(e=>e.npc.person.file)).size===24,'Duplicate street outfit')
   for(const a of live)for(const b of live){
     if(a===b||a.npc.person.file.replace('alt.glb','.glb')!==b.npc.person.file.replace('alt.glb','.glb'))continue
     check(a.npc.person.group.position.distanceTo(b.npc.person.group.position)>30,'Nearby repeat')
   }
   check(!live.some(e=>e.npc.person.file.replace('alt.glb','.glb')===player.file.replace('alt.glb','.glb')),'Player double')
   const n=live[0].npc
   n.person.group.position.set(10,world.floor(10,-280),-280)
   const tools=i=>{press('KeyQ');document.getElementById('kit'+i).click()}
   tools(1)
   camera.position.set(7,1.42,-280);camera.lookAt(10,1.1,-280)
   press('KeyJ')
   check(n.dead&&patrol.level===2,'Gun hit and dispatch')
   step(64)
   check(!n.fall,'Street death animation completion')
   check(patrol.vehicle,'Patrol loaded')
   const v=patrol.vehicle
   const d=Math.hypot(v.x-7,v.z+280)
   step(24)
   check(Math.hypot(v.x-7,v.z+280)<d,'Patrol closes distance')
   for(let i=0;i<100&&!gym.npcs.has('patrol07');i++){
     await new Promise(r=>setTimeout(r,80))
     step(2)
   }
   const cop=gym.npcs.get('patrol07')
   check(cop&&cop.person.actions.Punch_Left&&cop.person.actions.Kick_Left,'Officer deployment and strike clips')
   check(!cop.person.model.getObjectByName('Pistol'),'No suit weapon prop')
   check(patrol.blocked(v.x,v.z,.3),'Patrol collider')
   const parked=[v.x,v.z]
   step(10)
   check(v.x===parked[0]&&v.z===parked[1],'Stationary while officer is on foot')
   const fleeing={driving:true,car:{x:0,z:-325}}
   for(let i=0;i<100;i++)patrol.tick(.05,fleeing,gym.npcs,{uiMode:()=> 'play',combat:gym.combat,notice(){}})
   check(!gym.npcs.has('patrol07')&&!cop.person.group.visible,'Officer returns to vehicle')
   check(Math.hypot(v.x-parked[0],v.z-parked[1])>3,'Pursuit resumes')
   tools(5);step(1)
   check(!n.dead&&!patrol.vehicle,'Clear scene')
   patrol.report(true)
   const driver={driving:true,car:{x:0,z:-600}}
   const ctx={uiMode:()=> 'play',combat:gym.combat,notice(){}}
   patrol.tick(.05,driver,gym.npcs,ctx)
   const start=patrol.vehicle.z
   const direction=Math.sign(driver.car.z-start)
   for(let i=0;i<120;i++){
     driver.car.z+=direction*.75
     patrol.tick(.05,driver,gym.npcs,ctx)
   }
   check((patrol.vehicle.z-start)*direction>65,'Pursuit follows a moving vehicle')
   patrol.reset()
   patrol.report(true)
   driver.car={x:0,z:-532}
   for(let i=0;i<280;i++){
     if(i<100)driver.car.z-=.6
     else if(i<240)driver.car.x+=.6
     patrol.tick(.05,driver,gym.npcs,ctx)
   }
   check(patrol.vehicle.x>68&&Math.abs(patrol.vehicle.z+592)<7,'Turn onto cross street '+JSON.stringify(patrol.vehicle))
   driver.car={x:-480,z:-1232}
   for(let i=0;i<300;i++)patrol.tick(.05,driver,gym.npcs,ctx)
   check(!patrol.level&&!patrol.vehicle,'Pursuit expires after sustained separation')
   patrol.reset()
   const away=gym.crowd.residents[400]
   game.setWalk(away.x,away.z,0);step(12)
   check(live.some(e=>e.r===away),'Stream remote road')
   return [gym.crowd.rosterSize,live.length]
  })
  assert.deepEqual(errors,[])
  console.log('Passed district integration. Population and remote active count',stations)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
