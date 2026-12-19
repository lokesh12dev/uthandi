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
   const gym = createGym(new T.Scene(),world,{camera,game,ui:()=>ui,uiMode:()=>ui.mode,
    notice(){},audio,settings:{volume:0,guidance:true,speech:false}})
   await gym.people.ensureLoaded()
   const player = gym.people.player
   function check(ok,reason) { if(!ok)throw new Error(reason) }
   check([...gym.people.persons.values()].every(p=>p.loaded),'Cast asset failed')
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
   step(1)
   check(gym.npcs.size===10,'Cast missing')
   press('KeyV');step(1);check(!player.group.visible,'First-person camera')
   press('KeyV');step(1);check(player.group.visible,'Third-person camera')
   game.key('Space',true);step(7,true);check(game.walk.air>.5,'Jump')
   game.key('Space',false);step(10,true);check(game.walk.air===0,'Landing')
   game.key('KeyX',true);game.key('KeyW',true)
   step(73,true);check(game.walk.x>28,'Sprint through the front doors')
   game.setWalk(29,-286.5,-Math.PI/2,0)
   step(48,true)
   check(game.walk.x>43 && world.floor(game.walk.x,game.walk.z)===3.62,'Stair landing')
   game.key('KeyW',false);game.key('KeyX',false)
   game.setWalk(27,-280,-Math.PI/2,0);step(1)
   const member=gym.npcs.get('memberVikram')
   const tools=i=>{press('KeyQ');document.getElementById('kit'+i).click()}
   function positionActor(x){
    member.person.group.position.set(x,.02,-280)
    Object.assign(member,{state:'idle',timer:100})
   }
   positionActor(28.25);press('KeyK')
   check(member.hp===100,'Kick should not land on keydown')
   step(6)
   check(member.hp===50 && !member.dead && member.stun>0,'Kick damage')
   tools(5);step(1)
   check(member.hp===100 && !member.stun,'Restore health')
   positionActor(30);tools(1)
   camera.position.set(27,1.42,-280);camera.lookAt(30,1.1,-280)
   press('KeyJ')
   check(member.dead && gym.npcs.get('receptionist').panic>0,'Hit and bystander response')
   tools(5);step(1)
   check(!game.walk.armed && [...gym.npcs.values()].every(n=>!n.dead&&!n.panic&&n.hp===100),'Reset cast')
   for(const z of [-306,-254]){
    for(let x=29;x<42;x+=.4)check(!world.blocked(x,z,.3),'Blocked shop aisle '+x+' '+z)
    check(world.blocked(31.5,z+3,.3),'Walk through storefront')
    game.setWalk(41.7,z,-Math.PI/2);step(1);press('KeyE')
    check(document.querySelector('#gymCard h3').textContent===(z===-306?'Coastal Café':'Fit Mart'),'Shop menu')
    document.querySelector('#gymOptions button').click();step(1)
    check(ui.mode==='play','Shop exit')
    game.setWalk(27,-280,-Math.PI/2,0);step(1)
   }
   for(const id of [6,7,8,9]){
    positionActor(30);tools(id)
    camera.position.set(27,1.42,-280);camera.lookAt(30,1.1,-280)
    press('KeyJ');dispatchEvent(new KeyboardEvent('keyup',{code:'KeyJ'}))
    check(member.hp===[45,66,35,0][id-6],'Tool damage '+id)
    tools(5);step(1)
   }
   positionActor(30);game.setWalk(27,-280,-1.405,-.13);tools(3);step(2)
   const shoes=gym.group.parent.children.filter(o=>o.name==='Thrown chappal')
   check(shoes.length===10,'Sandal pool')
   press('KeyJ');step(5)
   const thrown=shoes.find(o=>o.visible)
   check(thrown&&member.hp===100,'Sandal release')
   const origin=thrown.position.clone()
   step(8)
   check(thrown.position.distanceTo(origin)>1&&member.hp===80,'Sandal contact '+[member.hp,origin.toArray(),thrown.position.toArray(),member.person.group.position.toArray(),camera.position.toArray(),game.walk.yaw])
   step(32)
   check(Math.abs(thrown.position.y-.045)<.06&&member.hp===80,'Ground contact and single hit')
   press('KeyJ');step(6)
   check(shoes.filter(o=>o.visible).length===2,'Repeat throw')
   step(105)
   check(shoes.every(o=>!o.visible),'Sandal cleanup');game.setWalk(27,-280,-Math.PI/2,0)
   tools(5);step(1)
   for(const floor of [1,0]){
    game.setWalk(floor?31:35,-282.4);step(2)
    press('KeyE');step(2);press('KeyE');step(85)
    check(gym.lift.floor===floor && gym.lift.state==='idle' && !game.frozen,'Lift to floor '+floor)
   }
   for(const station of gym.stations){
    for(const n of gym.npcs.values())if(station.occupiedBy===n.person.name)gym.stopExercise(n.person)
    game.setWalk(station.approach.x,station.approach.z);step(1)
    check(gym.startExercise(station,player,true),'Enter '+station.id)
    step(15)
    const local=name=>station.group.worldToLocal(player.boneWorld(name,new T.Vector3()))
    const parts=station.parts
    const heights=[]
    const sledPts=[]
    const beltOffsets=[]
    for(let frame=0;frame<52;frame++){
     step(1)
     if(station.id==='squat'||station.id==='bench')heights.push(parts.bar.position.y)
     if(station.id==='legpress')sledPts.push([parts.sled.position.y,parts.sled.position.z])
     if(parts.beltTex)beltOffsets.push(parts.beltTex.offset.y)
     for(const [i,side] of ['R','L'].entries()){
      const sign=i?1:-1
      const wrist=local('Wrist.'+side),foot=local('Foot.'+side)
      if(parts.bar){
       const bar=parts.bar.position
       check(sign*wrist.x>.24 && Math.hypot(wrist.y-bar.y,wrist.z-bar.z)<.135,'Grip '+station.id+' '+side)
      }
      if(station.id==='bench'){
       check(sign*foot.x>.24 && sign*foot.x<.46 && foot.y<.24,'Bench straddle foot '+side+' '+JSON.stringify(foot.toArray()))
      }
      if(station.id==='squat'){
       check(Math.abs(foot.y-.145)<.035 && Math.abs(foot.z-.045)<.02,'Squat planted foot')
       check(local('LowerLeg.'+side).z>foot.z,'Squat knee direction')
      }
      if(station.id==='dbpress'){
       const dumb=i?parts.dL:parts.dR
       check(sign*dumb.position.x>.18 && wrist.distanceTo(dumb.position)<.14,'DB press grip '+side)
      }
      if(station.id==='dbrow'&&side==='L'){
       check(parts.dR.position.x>.18 && wrist.distanceTo(parts.dR.position)<.14,'DB row grip')
      }
      if(station.id==='crossover'){
       const h=parts.handles[side==='L'?0:1]
       check(h.visible && wrist.distanceTo(h.position)<.16,'Crossover handle '+side+' d='+wrist.distanceTo(h.position).toFixed(3))
      }
      if(station.id==='row'){
       check(Math.hypot(wrist.y-parts.handle.position.y,wrist.z-parts.handle.position.z)<.16,'Row handle '+side)
      }
      if(parts.pedals){
       const pedal=station.group.worldToLocal(parts.pedals[i].getWorldPosition(new T.Vector3()))
       const target=pedal.add(new T.Vector3(0,parts.crank?.145:.15,parts.crank?-.105:-.085))
       check(foot.distanceTo(target)<.03,station.id+' pedal drift '+foot.distanceTo(target))
       if(parts.supports){
        check(parts.supports[i].scale.y>=.075,'Elliptical support above baseplate')
       }
      }
      if(station.id==='matcore'){
       const head=local('Head')
       check(sign*(wrist.x-head.x)>.05,'Mat core hands uncrossed '+side)
      }
     }
    }
    if(station.id==='squat')check(Math.max(...heights)-Math.min(...heights)>.32&&station.reps===1,'Squat travel and count')
    if(station.id==='bench')check(Math.max(...heights)-Math.min(...heights)>.19,'Bench press bar travel '+(Math.max(...heights)-Math.min(...heights)).toFixed(3))
    if(sledPts.length){
     const dy=Math.max(...sledPts.map(a=>a[0]))-Math.min(...sledPts.map(a=>a[0]))
     const dz=Math.max(...sledPts.map(a=>a[1]))-Math.min(...sledPts.map(a=>a[1]))
     check(dy>.18 && Math.abs(dy/dz - 0.62/0.78)<.05,'Leg press rail angle')
    }
    if(beltOffsets.length)check(new Set(beltOffsets.map(v=>v.toFixed(3))).size>10,'Treadmill belt scrolls')
    check(Object.values(player.bones).every(b=>b.matrixWorld.elements.every(Number.isFinite)),'Pose '+station.id)
    press('KeyE');step(12)
    if(parts.dL)check(!parts.dL.visible && parts.dL.rotation.y===0,'DB L reset')
    if(parts.dR)check(!parts.dR.visible && parts.dR.rotation.y===0,'DB R reset')
    check(!game.frozen && !world.blocked(game.walk.x,game.walk.z,.31),'Exit '+station.id)
   }
   // --- regression checks for the seven-defect pass ---
   // Occupied station: prompt must not advertise the E key, and E must not start it.
   for(const n of gym.npcs.values())if(n.station)gym.stopExercise(n.person)
   const sq=gym.stations.find(s=>s.id==='squat')
   sq.occupiedBy='Tester'
   game.setWalk(sq.approach.x,sq.approach.z);step(2)
   const occupiedPrompt=document.getElementById('gymPrompt')
   check(!occupiedPrompt.querySelector('kbd') && /In use/.test(occupiedPrompt.textContent),'Occupied prompt has no key chip')
   press('KeyE');step(2)
   check(!gym.people.exerciseActive && sq.occupiedBy==='Tester','Occupied station refuses start')
   sq.occupiedBy=null;step(1)
   // Facing NPC beats the adjacent station prompt.
   const kab=gym.npcs.get('memberKabir')
   const bench=gym.stations.find(s=>s.id==='bench')
   kab.person.group.position.set(bench.approach.x+.6,bench.approach.y,bench.approach.z+.6)
   Object.assign(kab,{state:'idle',timer:99})
   game.setWalk(bench.approach.x+.6,bench.approach.z+1.3,0,0);step(2)
   check(/Talk to Kabir/.test(document.getElementById('gymPrompt').textContent),'Facing NPC wins prompt priority')
   check(gym.currentInteract?.kind==='person','Prompt resolver picked person')
   // Back to the same spot facing away: the station prompt returns.
   kab.person.group.position.set(30,0,-280)
   game.setWalk(bench.approach.x,bench.approach.z,Math.PI/2,0);step(2)
   check(document.getElementById('gymPrompt').textContent.includes('Bench Press'),'Station prompt returns when nobody is faced')
   // Double-click on a dialogue option must not throw (errors array is asserted below).
   game.setWalk(28.5,-276.2,Math.PI,0);step(1);press('KeyE');step(2)
   const firstOption=document.querySelector('#gymOptions button')
   firstOption.click();firstOption.click();step(2)
   // Exercising NPC can be hit from the front through its own machine collider.
   for(const n of gym.npcs.values())if(n.station)gym.stopExercise(n.person)
   for(const n of gym.npcs.values())Object.assign(n,{dead:false,hp:100,panic:0,stun:0})
   const bike=gym.stations.find(s=>s.id==='bike')
   const arun=gym.npcs.get('memberArun')
   step(26) // vacancy cooldown after the player's last set
   // Keep other walkers out of the sightline for this single-target test.
   for(const n of gym.npcs.values())if(n!==arun&&n.person.group.position.x>49){
    gym.stopExercise(n.person);n.person.group.position.set(42,3.62,-281)
    Object.assign(n,{goal:null,state:'idle',timer:50})
   }
   check(gym.startExercise(bike,arun.person,false),'Bike NPC started')
   step(6)
   const arunHp=arun.hp, before=arun.person.group.position.toArray()
   game.setWalk(bike.approach.x,bike.approach.z,-Math.PI/2,0);step(1)
   press('KeyQ');document.getElementById('kit1').click();step(1)
   camera.lookAt(arun.person.group.position.clone().add(new T.Vector3(0,1,0)))
   press('KeyJ');step(3)
   check(arun.hp<arunHp,'bike '+JSON.stringify([before,arun.person.group.position.toArray(),arun.state,arun.hp,arunHp,game.walk.x,game.walk.z]))
   press('KeyQ');document.getElementById('kit5').click();step(1)
   // Hit spark appears on contact and clears itself.
   const fxTarget=gym.npcs.get('memberIsha')
   Object.assign(fxTarget,{dead:false,hp:100,panic:0,stun:0,fight:null,goal:null,path:null,station:null,state:'idle',timer:999})
   fxTarget.person.group.position.set(44,world.floor(44,-282),-282)
   game.setWalk(44,-280.8,0,0);step(1)
   press('KeyJ');step(5)
   const sc=gym.group.parent
   const sparkNow=[...sc.children].some(o=>o.isMesh&&o.material?.blending===2&&o.visible)
   check(fxTarget.hp<100,'Punch landed at open spot')
   check(sparkNow,'Hit spark spawned')
   step(12)
   const sparkLater=[...sc.children].some(o=>o.isMesh&&o.material?.blending===2&&o.visible)
   check(!sparkLater,'Hit spark cleared')
   press('KeyQ');document.getElementById('kit5').click();step(1)
   // Corpse separation: kill three at one spot, then measure.
   const victims=['memberKabir','memberSana','memberVikram'].map(id=>gym.npcs.get(id))
   for(const n of gym.npcs.values())if(!victims.includes(n)){gym.stopExercise(n.person);Object.assign(n,{state:'idle',timer:999,goal:null,path:null,panic:0,fight:null,dead:false});n.person.group.position.set(29,0,-287)}
   press('KeyQ');document.getElementById('kit2').click();step(1)
   for(let round=0;round<3;round++){
    for(const n of gym.npcs.values())n.fight=null
    for(const n of victims)if(!n.dead){Object.assign(n,{dead:false,hp:1,panic:0,stun:0,goal:null,path:null,station:null,state:'idle',timer:999});n.person.group.position.set(44,world.floor(44,-279),-279)}
    game.setWalk(46,-279,Math.PI/2,0);step(1)
    press('KeyJ');step(16)
   }
   const bodies=victims.filter(n=>n.dead)
   check(bodies.length>=3,'Three NPCs died '+JSON.stringify(victims.map(n=>[n.dead,n.hp,n.person.group.position.toArray().map(v=>+v.toFixed(2))]))+' cam '+JSON.stringify(camera.position.toArray().map(v=>+v.toFixed(2)))+' armed '+game.walk.armed)
   let minPair=9
   for(let a=0;a<bodies.length;a++)for(let b=a+1;b<bodies.length;b++)minPair=Math.min(minPair,bodies[a].person.group.position.distanceTo(bodies[b].person.group.position))
   check(minPair>.5,'Corpses separated ('+minPair.toFixed(2)+')')
   step(30)
   const grounded=bodies.every(n=>{const g=n.person.group;g.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(g,true);const fl=world.floor(g.position.x,g.position.z);return Math.abs(bb.min.y-fl)<.035&&bb.max.y-fl<.62})
   check(grounded,'Corpses grounded')
   press('KeyQ');document.getElementById('kit5').click();step(2)
   check([...gym.npcs.values()].every(n=>!n.dead&&n.hp===100),'Reset restores after corpses')
   press('KeyT');press('KeyG');step(65)
   dispatchEvent(new KeyboardEvent('keyup',{code:'KeyG'}))
   check(gym.combat.hp===97,'Guard reduces opening jab')
   for(let i=0;i<20&&!gym.combat.bout?.result;i++){press('KeyK');step(16)}
   check(gym.combat.bout?.result?.includes('Three rounds'),'Finish Last Bell')
   check([...gym.npcs.values()].every(n=>!n.dead),'Sparring participants recover')
   tools(5);step(2)
   check(!gym.combat.bout&&gym.combat.hp===100,'Reset bout')
   return gym.stations.map(s=>s.id)
  })
  assert.deepEqual(errors,[])
  assert.equal(new Set(stations).size,15)
  console.log('Passed movement, camera, damage, reset, lift, prompts, corpses, dialogue safety and '+stations.length+' stations.')
 } finally {await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
