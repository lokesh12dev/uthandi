import {cruiserDamage} from './cruiser-damage.js?v=forge5'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {roadInfo} from './atlas.js'
import {Person,warmCast} from './people.js?v=forge5'
import {loadCruiser,uniform} from './unit07.js?v=forge5'
import {play as sfx} from './sfx.js?v=forge5'

// Rotating roster of distinct uniformed ECR Police officers (Rocketbox faces, zero crowd repeats).
const SQUAD = [
  { name: 'Inspector Ravi',   file: 'metro/ryan.glb',   height: 1.02, role: 'melee' },
  { name: 'SI Karthik',       file: 'metro/leo.glb',    height: 1.01, role: 'armed' },
  { name: 'Constable Vikram', file: 'metro/marcus.glb', height: 1.03, role: 'melee' },
  { name: 'Officer Noah',     file: 'metro/noah.glb',   height: 1.00, role: 'armed' },
  { name: 'Officer Daniel',   file: 'metro/daniel.glb', height: 1.02, role: 'melee' },
  { name: 'Officer Arjun',    file: 'metro/arjun.glb',  height: 1.01, role: 'armed' },
]

export function createPatrol(scene, world, trafficBlocked = () => false) {
  // Primary cruiser (Unit 07) + backup interceptor (Unit 11) spawned at high wanted level
  const units = [0, 1, 2].map(idx => {
    const trim = new T.Group()
    trim.visible = false
    scene.add(trim)
    return {
      idx,
      trim,
      unit: { x: 0, z: 0, yaw: 0, roll: 0, steer: 0, brake: 0 },
      speed: 0, stalled: 0, reverse: 0, escapeSide: idx ? -1 : 1,
      trail: [], previous: null, awaySpeed: 0, animate: null,
    }
  })

  if(location.hostname==='game.local')warmCast(SQUAD.slice(0,2))
  // Load on dispatch or explicit preload. Never collide with a pending mesh.
  let loading, retryAt=0
  function prepare(){
    return loading??=Promise.all(units.map(async u=>{
      if(!u.animate)u.animate=await loadCruiser(u.trim,['07','11','15'][u.idx])
    })).catch(error=>{
      loading=null
      retryAt=performance.now()+4000
      throw error
    })
  }

  // --- Police gear & ranged combat FX (all pooled, zero per-shot allocation) ---
  const gearLoader = new GLTFLoader()
  let pistolTemplate = null,carbineTemplate=null
  gearLoader.loadAsync(new URL('../assets/weapons/carbine.glb',import.meta.url).href)
    .then(g=>{carbineTemplate=g.scene}).catch(()=>{})
  gearLoader.loadAsync(new URL('../assets/weapons/pistol.glb', import.meta.url).href)
    .then(g => { pistolTemplate = g.scene }).catch(() => {})
  const tracerMat = new T.MeshBasicMaterial({ color: 0xffd06a, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending })
  const tracers = Array.from({ length: 12 }, () => {
    const m = new T.Mesh(new T.BoxGeometry(.012, .012, 1), tracerMat)
    m.name='PatrolFX tracer';m.visible = false; m.life = 0; scene.add(m); return m
  })
  let tracerNext = 0
  const flashTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 1, 32, 32, 31)
    gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.3, 'rgba(255,190,80,.9)'); gr.addColorStop(1, 'rgba(255,90,20,0)')
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c)
  })()
  const flashes = Array.from({ length: 8 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: flashTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true }))
    s.name='PatrolFX flash';s.visible = false; s.life = 0; scene.add(s); return s
  })
  let flashNext = 0
  function spawnTracer(from, to) {
    const tr = tracers[tracerNext++ % tracers.length]
    const d = to.distanceTo(from)
    if (d < .3) return
    tr.visible = true; tr.life = .07
    tr.position.lerpVectors(from, to, .5)
    tr.scale.set(1, 1, Math.min(d, 12))
    tr.lookAt(to)
  }
  function spawnFlash(at) {
    const s = flashes[flashNext++ % flashes.length]
    s.position.copy(at); s.visible = true; s.life = .055
    s.scale.setScalar(.5 + Math.random() * .35)
  }
  // Alternating red/blue bounce on the street as additive glow, not real
  // lights: extra PointLights cost several FPS across every lit shader.
  const softTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 1, 32, 32, 31)
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c)
  })()
  const beacons = units.map(() => {
    const ground = new T.Mesh(new T.PlaneGeometry(7, 7), new T.MeshBasicMaterial({ map: softTex, color: 0xff2233, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }))
    ground.rotation.x = -Math.PI / 2; ground.visible = false; scene.add(ground)
    const lamp = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0xff2233, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }))
    lamp.scale.setScalar(1.6); lamp.visible = false; scene.add(lamp)
    ground.name='PatrolFX ground';lamp.name='PatrolFX beacon'
    return { ground, lamp }
  })

  const hull=cruiserDamage(units,beacons,softTex,report)
  let time = 0, level = 0, roster = null, nextRosterIdx = 0, spawnCount = 0
  const officers = []       // live & fallen deployed officers tracked for backup replacement
  let backupTimer = 0       // countdown before spawning replacement when an officer goes down
  // Fairness: only 1-2 officers may fire at once. The rest flank or reposition.
  const firing = new Set()
  const tokenLimit = () => level>=4?2:level>=2?1:0
  const lastKnown={x:0,z:0}
  let lost=0,scan=0,seen=true
  const duration=()=>6+level*1.2
  const heatState=()=>!level?'clear':lost<.5?'spotted':lost<3?'searching':'evading'
  const targetCount=()=>level
  function hasSight(pos,target,air){
    const d=Math.hypot(pos.x-target.x,pos.z-target.z)
    if(d>110||air>35)return false
    const y=world.floor(pos.x,pos.z)+1.5,end=world.floor(target.x,target.z)+1.3+air
    for(let l=.7;l<d-.35;l+=.65){
      const f=l/d,x=pos.x+(target.x-pos.x)*f,z=pos.z+(target.z-pos.z)*f
      if(world.blocked(x,z,.05,y+(end-y)*f-world.floor(x,z)))return false
    }
    return true
  }
  function reset() {
    level = time = backupTimer = lost = scan = 0;seen=true
    firing.clear()
    for (const b of beacons) b.lamp.visible = b.ground.visible = false
    for (const fx of [...tracers,...flashes]) { fx.visible = false; fx.life = 0 }
    for (const u of units) {
      hull.reset(u)
      u.trim.visible = false
      u.speed = u.stalled = u.reverse = u.passSide = 0
      u.trail.length = 0; u.previous = null; u.awaySpeed = 0
    }
    for (const o of officers) {
      o.person.group.visible = false
      o.person.group.removeFromParent()
      if(o.gunRoot){
        o.gunRoot.visible=false
        o.gunRoot.removeFromParent()
        o.glint?.material.dispose()
      }
      roster?.delete(o.id)
    }
    officers.length = 0
    nextRosterIdx = 0
    spawnCount = 0
  }

  function spawnOfficerRecord(primaryId = null) {
    const template = SQUAD[nextRosterIdx++ % SQUAD.length]
    const id = primaryId || ('patrol_u' + (++spawnCount))
    const p = new Person(template.name, template.file, { height: template.height })
    const rec = {
      id,
      isCrowd: true,
      isPolice: true,
      role: officers.length?'armed':template.role,
      tactical: level>=4&&officers.length>=3,
      persona: { skill: 0.92, temper: 'angry' },
      person: p,
      rng: Math.random,
      loaded: false,
      dead: false,
      fall: false,
      landing: null,
      corpseY: null,
      stun: 0,
      panic: 0,
      fight: null,
      hp: 100,
      deployed: false,
      reinforceQueued: false,
      flankSign: officers.length % 2 ? -1 : 1,
      aimT: 0, burst: 0, fireT: 0, cool: 0, strafe: spawnCount % 2 ? 1 : -1,
      gunRoot: null, baton: null,
    }
    officers.push(rec)
    p.load().then(() => {
      if (!p.loaded || !officers.includes(rec)) return
      uniform(p)
      p.group.visible = false
      scene.add(p.group)
      rec.loaded = true
      if (rec.role === 'melee') attachBaton(rec)
    })
    return rec
  }

  function attachBaton(rec) {
    if (rec.baton || !rec.person.loaded) return
    const g = new T.Group()
    const black = new T.MeshStandardMaterial({ color: 0x11151a, roughness: .52, metalness: .35 })
    const grip = new T.MeshStandardMaterial({ color: 0x1b2027, roughness: .82 })
    const shaft = new T.Mesh(new T.CylinderGeometry(.016, .019, .52, 10), black)
    shaft.position.y = .26; g.add(shaft)
    const handle = new T.Mesh(new T.CylinderGeometry(.021, .021, .14, 10), grip)
    g.add(handle)
    const cap = new T.Mesh(new T.SphereGeometry(.026, 10, 8), black)
    cap.position.y = .51; g.add(cap)
    g.rotation.x = Math.PI / 2
    rec.person.attachToBone('Wrist.R', g)
    rec.baton = g
  }
  function attachGun(rec) {
    if (rec.gunRoot || !pistolTemplate) return
    const root = new T.Group()
    rec.longGun=!!(rec.tactical&&carbineTemplate)
    const inner = (rec.longGun?carbineTemplate:pistolTemplate).clone(true)
    // Weapons are authored grip-origin facing -Z; lookAt orients +Z.
    inner.rotation.y = Math.PI
    root.add(inner)
    // Red aim glint during the telegraph, hidden while firing.
    const glint = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: 0xff2a2a, transparent: true, opacity: .95, depthWrite: false, blending: T.AdditiveBlending }))
    glint.scale.setScalar(.22); glint.position.set(0,rec.longGun?.0721:.0439,rec.longGun?.556:.1792); glint.visible = false
    root.add(glint)
    rec.glint = glint
    scene.add(root)
    rec.gunRoot = root
  }

  function report(gun,police=false) {
    lost=scan=0;seen=true
    level=Math.min(5,Math.max(police?3:gun?2:1,level+1))
    time = 30 + level * 10
    if (!officers.length) sfx('siren')
    if (!officers.some(o => o.id === 'patrol07')) spawnOfficerRecord('patrol07')
    const alive = officers.filter(o => !o.dead).length
    for (let k = alive; k < targetCount(); k++) spawnOfficerRecord()
  }

  function placeUnitOnRoad(u, target, minD) {
    let best = Infinity, bx = 0, bz = 0
    for (const road of world.roads) {
      for (const [x, z] of road.pts) {
        const d = Math.hypot(target.x - x, target.z - z)
        if (d < minD || d >= best || world.blocked(x, z, 1) || trafficBlocked(x, z, 2.1)) continue
        if (units.some(o => o !== u && o.trim.visible && Math.hypot(o.unit.x - x, o.unit.z - z) < 18)) continue
        // Prefer a road behind a moving target. An oncoming spawn remains
        // available where the map has no usable approach from the rear.
        const ahead=Number.isFinite(target.yaw)&&Number.isFinite(target.speed)&&target.engine&&
          (target.x-x)*Math.sin(target.yaw)+(target.z-z)*Math.cos(target.yaw)>0
        const score=d+(ahead?85:0)
        if(score<best){best=score;bx=x;bz=z}
      }
    }
    if (!isFinite(best)) return false
    u.unit.x = bx; u.unit.z = bz
    u.unit.yaw = Math.atan2(bx - target.x, bz - target.z)
    u.trim.visible = true
    return true
  }

  function tickUnit(u, dt, game, target, deployedGuard, ctx) {
    const unit = u.unit
    const distance = Math.hypot(unit.x - target.x, unit.z - target.z)
    if (game.driving && u.previous && distance > 0) {
      const dx = target.x - u.previous.x, dz = target.z - u.previous.z
      const radial = ((target.x - unit.x) * dx + (target.z - unit.z) * dz) / (distance * dt)
      u.awaySpeed = T.MathUtils.damp(u.awaySpeed, Math.hypot(dx, dz) < dt * 85 ? Math.max(0, radial) : 0, 7, dt)
    } else u.awaySpeed = 0
    u.previous = game.driving ? { x: target.x, z: target.z } : null

    const last = u.trail.at(-1)
    if (game.driving && (!last || Math.hypot(last.x - target.x, last.z - target.z) > 4)) {
      u.trail.push({ x: target.x, z: target.z })
      if (u.trail.length > 100) u.trail.shift()
    }
    if (!game.driving) u.trail.length = 0
    while (u.trail.length && Math.hypot(u.trail[0].x - unit.x, u.trail[0].z - unit.z) < 5) u.trail.shift()

    if (!deployedGuard) {
      for (let i = u.trail.length - 1; i > 0; i--) {
        if (Math.hypot(u.trail[i].x - unit.x, u.trail[i].z - unit.z) < 6) { u.trail.splice(0, i + 1); break }
      }
      let goal=u.trail[0]||target
      if(game.driving&&u.trail.length>1){
        // Follow a point ahead of the nearest breadcrumb, avoiding steering
        // oscillation as the lead car crosses a lane line.
        const b=u.trail[1],mix=Math.min(.85,u.speed/32)
        goal={x:goal.x+(b.x-goal.x)*mix,z:goal.z+(b.z-goal.z)*mix}
      }
      // Meet an oncoming player in an adjacent lane. Hold the offset
      // until the BMW has passed so the cruiser cannot cut across its nose.
      if(game.driving&&seen&&Number.isFinite(game.car.yaw)){
        const s=Math.sin(game.car.yaw),c=Math.cos(game.car.yaw)
        const dx=unit.x-target.x,dz=unit.z-target.z
        const ahead=-dx*s-dz*c,lateral=dx*c-dz*s
        if(ahead>0&&ahead<46&&Math.abs(lateral)<7&&Math.cos(unit.yaw-game.car.yaw)<-.35){
          u.passSide ||= Math.abs(lateral)>.45?Math.sign(lateral):(u.idx%2?1:-1)
        }
        if(ahead< -5||distance>55)u.passSide=0
        if(u.passSide){
          const offset=u.passSide*4.6
          goal={x:target.x+c*offset+s*9,z:target.z-s*offset+c*9}
          u.trail.length=0
        }
      }else u.passSide=0
      const delta = Math.atan2(unit.x - goal.x, unit.z - goal.z) - unit.yaw
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
      const curb = !game.driving && distance < 17 && roadInfo(unit.x, unit.z) > -2.45 && roadInfo(target.x, target.z) > 0
      const stop = u.passSide?2:game.driving ? (u.idx ? 9.5 : 5.3) : curb ? distance : (u.idx ? 6.8 : 4.3)
      const gap = distance - stop - u.awaySpeed * 0.54
      const closing = gap > 0 ? Math.sqrt(gap * 25) : gap * 2
      const next = u.trail[1] || target
      const bend = next === goal ? 0 : Math.atan2(goal.x - next.x, goal.z - next.z) - unit.yaw
      const corner = u.trail.length > 1 ? Math.sqrt(64 + 24 * Math.max(0, Math.hypot(goal.x - unit.x, goal.z - unit.z) - 5)) + 26 * Math.max(0, Math.cos(bend)) ** 4 : 36
      let desired = Math.min(17 + level * 6 - u.idx * 1.5, Math.max(0, u.awaySpeed + closing), 6 + 29 * Math.max(0, Math.cos(turn)) ** 3, corner)
      const clear = (yaw, length) => {
        for (let l = 1; l <= length; l += 0.7) {
          const x = unit.x - Math.sin(yaw) * l, z = unit.z - Math.cos(yaw) * l
          if (world.blocked(x, z, 1.03) || trafficBlocked(x, z, 1)) return false
          if (units.some(o => o !== u && o.trim.visible && Math.hypot(o.unit.x - x, o.unit.z - z) < 4.5)) return false
        }
        return true
      }
      // Look through a bend and slow before the stopping distance exceeds visibility.
      const look = 3 + u.speed*.23 + u.speed*u.speed/44
      if(u.unit.hp<120)desired=Math.min(desired,12)
      let aim = T.MathUtils.clamp(turn, -0.55, 0.55)
      if (!clear(unit.yaw + aim, look)) {
        const free = [0.42, -0.42, 0.8, -0.8, 1.2, -1.2].filter(a => clear(unit.yaw + a, look))
          .sort((a, b) => Math.abs(a - turn) - Math.abs(b - turn))[0]
        desired = Math.min(desired, free === undefined ? 3 : 9)
        if (free !== undefined) aim = free
      }
      if (u.stalled > 0.85 && game.driving) {
        u.reverse = 0.82; u.stalled = 0; u.escapeSide = Math.abs(turn) < 0.2 ? -u.escapeSide : Math.sign(turn)
      }
      if (u.reverse > 0) {
        u.reverse -= dt
        if (clear(unit.yaw + Math.PI, 2.9)) {
          unit.x += Math.sin(unit.yaw) * dt * 3; unit.z += Math.cos(unit.yaw) * dt * 3
          unit.roll -= dt * 3 / 0.37
        }
        aim = 0.5 * u.escapeSide; desired = 0
      }
      unit.steer = T.MathUtils.damp(unit.steer, aim, 9, dt)
      if (distance > stop) unit.yaw += unit.steer * dt * 3.25
      u.speed += T.MathUtils.clamp(desired - u.speed, -22 * dt, 7 * dt)
      const step = u.reverse > 0 ? 0 : Math.min(dt * u.speed, Math.max(0, distance - stop))
      if (step > 0 && clear(unit.yaw, 2.1 + step)) {
        unit.x -= Math.sin(unit.yaw) * step; unit.z -= Math.cos(unit.yaw) * step
        unit.roll += step / 0.37; u.stalled = 0
      } else { u.speed = 0; if (distance > stop + 1 && u.reverse <= 0) u.stalled += dt }
      unit.brake = Number(u.speed > desired || u.speed === 0)
      const { x, z, yaw } = unit, cs = Math.cos(yaw), sn = Math.sin(yaw)
      const surface = (ox, oz) => world.floor(x + ox * cs + oz * sn, z - ox * sn + oz * cs)
      const front = surface(0, -1.42), back = surface(0, 1.26)
      u.trim.position.set(x, (front + back) / 2 + 0.008, z)
      u.trim.rotation.set(Math.atan((front - back) / 2.68), yaw, Math.atan((surface(0.94, 0) - surface(-0.94, 0)) / 1.88), 'YXZ')
    }
    u.animate?.(unit.roll, unit.steer, time + u.idx * 0.37)
    // Alternating red/blue street bounce as additive glow.
    const beacon = beacons[u.idx]
    if (u.trim.visible) {
      const gy = world.floor(unit.x, unit.z) + .03
      const col = Math.floor((time + u.idx * .5) * 5) % 2 ? 0xff2233 : 0x2a6bff
      const pulse = .55 + .45 * Math.abs(Math.sin(time * 9 + u.idx))
      beacon.ground.visible = beacon.lamp.visible = true
      beacon.ground.position.set(unit.x, gy, unit.z)
      beacon.lamp.position.set(unit.x, gy + 1.35, unit.z)
      beacon.ground.material.color.setHex(col); beacon.ground.material.opacity = .38 * pulse
      beacon.lamp.material.color.setHex(col); beacon.lamp.material.opacity = .8 * pulse
      beacon.lamp.scale.setScalar(1.4 + .3 * pulse)
    } else { beacon.ground.visible = beacon.lamp.visible = false }
  }

  function tick(dt, game, npcs, ctx) {
    tickFx(dt)
    if (!level || dt <= 0 || ctx.uiMode() !== 'play') return
    roster = npcs
    if (ctx.combat.down > 0) { reset(); return }
    const target = game.driving ? game.car : game.walk
    if(seen&&scan===0){lastKnown.x=target.x;lastKnown.z=target.z}

    if(!units[0].animate){
      if(!loading&&performance.now()>=retryAt)prepare().catch(e=>console.warn('Cruiser unavailable',e))
      if((time-=dt)<=0)reset()
      return
    }
    if (seen && !units[0].trim.visible && placeUnitOnRoad(units[0], target, 38)) {
      ctx.notice('ECR Police · Unit 07 responding')
    }
    if (seen && units[1].animate && level >= 3 && !units[1].trim.visible && placeUnitOnRoad(units[1], target, 46)) {
      ctx.notice('ECR Police · Unit 11 backup dispatched')
    }

    if(seen&&units[2].animate&&level===5&&!units[2].trim.visible)placeUnitOnRoad(units[2],target,58)
    scan-=dt
    if(scan<=0){
      scan=.18
      const air=game.driving?0:game.walk.air||0
      seen=units.some(u=>u.trim.visible&&u.unit.hp>0&&hasSight(u.unit,target,air))||
        officers.some(o=>o.deployed&&!o.dead&&hasSight(o.person.group.position,target,air))
    }
    if(ctx.powers?.invisible)seen=false
    if(seen){lastKnown.x=target.x;lastKnown.z=target.z}
    lost=seen?0:lost+dt
    time-=dt
    if(lost>=duration()){reset();ctx.notice('Pursuit cleared');sfx('uiOpen');return}

    // Monitor fallen officers and dispatch live replacements automatically!
    let liveCount = 0
    for (const o of officers) {
      if (o.dead) {
        if (!o.reinforceQueued) {
          o.reinforceQueued = true
          backupTimer = Math.max(backupTimer, 4.5)
          ctx.notice('ECR Dispatch · Officer down — backup unit en route')
        }
      } else liveCount++
    }
    if (liveCount < targetCount()) {
      backupTimer -= dt
      if (backupTimer <= 0) {
        const rep = spawnOfficerRecord()
        backupTimer = 4.5
        ctx.notice(`ECR Dispatch · ${rep.person.name} joining pursuit`)
      }
    }

    const live=units.filter(u=>u.trim.visible&&u.unit.hp>0)
    const hostOf=i=>live[i%live.length]||units[0]
    for(const u of units)if(u.trim.visible){
      hull.update(u,dt,time)
      if(!u.unit.hp)continue
      const parked=officers.some((o,i)=>hostOf(i)===u&&!o.dead&&npcs.has(o.id))
      tickUnit(u,dt,game,lastKnown,parked,ctx)
    }

    // Deploy, return, and coordinate every active officer
    officers.forEach((officer, idx) => {
      if (!officer.loaded) return
      const p = officer.person
      const host = hostOf(idx)
      const u = host.unit
      const sideSign = idx % 2 === 0 ? 1 : -1
      const offset = 1.45 + Math.floor(idx / 2) * 1.15
      let doorX = u.x + sideSign * offset * Math.cos(u.yaw)
      let doorZ = u.z - sideSign * offset * Math.sin(u.yaw)
      const distToHost = Math.hypot(u.x - target.x, u.z - target.z)
      const deployed = npcs.has(officer.id)

      if (seen && u.hp>0 && !officer.dead && !deployed && host.trim.visible && distToHost < 26 && host.speed < 1.0 && !game.driving) {
        // If one door is against a curb or wall, try the other side, then the
        // nose and tail, so an armed officer is never stuck in the cruiser.
        if (world.blocked(doorX, doorZ, 0.35)) {
          for (const [ox, oz] of [[-sideSign * offset, 0], [0, 2.9], [0, -3.0], [sideSign * 2.2, 1.5], [-sideSign * 2.2, 1.5], [sideSign * 3.4, 0], [-sideSign * 3.4, 0], [0, 4.1], [0, -4.2]]) {
            const cx = u.x + ox * Math.cos(u.yaw) - oz * Math.sin(u.yaw)
            const cz = u.z - ox * Math.sin(u.yaw) - oz * Math.cos(u.yaw)
            if (!world.blocked(cx, cz, 0.35)) { doorX = cx; doorZ = cz; break }
          }
        }
        if (!world.blocked(doorX, doorZ, 0.35)) {
          p.mixer.stopAllAction(); p.current = null; p.clearPose()
          p.group.position.set(doorX, world.floor(doorX, doorZ), doorZ)
          p.yaw = u.yaw + Math.PI
          p.group.rotation.set(0, p.yaw, 0); p.group.visible = true
          // Alternate flanks among officers already on foot, not spawn order.
          officer.flankSign = officers.filter(o => o.deployed && !o.dead).length % 2 ? -1 : 1
          Object.assign(officer, { hp: 100, dead: false, fall: false, landing: null, corpseY: null, stun: 0, panic: 0, fight: null, deployed: true })
          npcs.set(officer.id, officer)
        }
      }
      if (officer.gunRoot && (!p.group.visible || game.driving || officer.dead)) officer.gunRoot.visible=false
      if (!p.group.visible) return

      if (officer.dead||game.driving||officer.stun>0||!officer.fight){
        firing.delete(officer);officer.aimT=officer.burst=0
      }
      if (!officer.dead && game.driving) {
        officer.fight = null
        const pos = p.group.position, dx = doorX - pos.x, dz = doorZ - pos.z, d = Math.hypot(dx, dz)
        if (d < 0.55) {
          p.group.visible = false; npcs.delete(officer.id); officer.deployed = false
          return
        }
        p.yaw = Math.atan2(dx, dz); p.group.rotation.y = p.yaw
        const x = pos.x + dx * dt * 3.6 / d, z = pos.z + dz * dt * 3.6 / d
        if (!world.blocked(x, z, 0.29)) { pos.set(x, world.floor(x, z), z); p.play('Run') }
        else p.play('Idle')
        p.update(dt)
        return
      }

      if (!officer.dead) {
        const pos = p.group.position
        const playerInside = !game.driving && !game.walk.flying && game.walk.x<54 && game.walk.x > 25.8 && game.walk.z > -288.2 && game.walk.z < -271.8
        if(!seen){
          officer.fight=null;officer.aimT=officer.burst=0;firing.delete(officer)
          p.play('Idle')
        }else if (officer.stun > 0) officer.stun -= dt
        else if (playerInside) {
          officer.fight = null
          const hx = 24.4 - (idx % 2) * 0.9, hz = Math.max(-282.5, Math.min(-277.5, game.walk.z)) + (idx - 0.5) * 0.9
          const ddx = hx - pos.x, ddz = hz - pos.z, dd = Math.hypot(ddx, ddz)
          if (dd > 0.45) {
            p.yaw = Math.atan2(ddx, ddz); p.group.rotation.y = p.yaw
            const nx = pos.x + ddx * dt * 2.4 / dd, nz = pos.z + ddz * dt * 2.4 / dd
            if (!world.blocked(nx, nz, 0.29)) { pos.set(nx, world.floor(nx, nz), nz); p.play('Walk') }
          } else {
            p.yaw = Math.atan2(game.walk.x - pos.x, game.walk.z - pos.z); p.group.rotation.y = p.yaw
            p.play('Idle')
          }
        } else {
          if (!game.driving && !officer.fight) ctx.alertNpc(officer, true)
          if (officer.fight) {
            const handled = officer.role === 'armed' && rangedTick(officer, dt, game, ctx)
            if (!handled) ctx.patrolCombat(officer, dt, performance.now() / 1000, game.walk)
          }
          if (pos.x > 25.2 && pos.x < 54 && pos.z > -288.4 && pos.z < -271.6) { pos.x = 25.2; pos.y = world.floor(pos.x, pos.z) }
        }
      }
      if (!officer.dead || officer.fall) p.update(dt)
      if(level && ctx.combat.down<=0)placeGun(officer, game.walk)
    })
  }

  function tickFx(dt) {
    for (const tr of tracers) if (tr.visible) {
      tr.life -= dt; tr.material.opacity = Math.max(0, tr.life / .07)
      if (tr.life <= 0) tr.visible = false
    }
    for (const s of flashes) if (s.visible) {
      s.life -= dt; s.scale.multiplyScalar(1 + dt * 8)
      if (s.life <= 0) s.visible = false
    }
  }
  const _wrist = new T.Vector3(), _look = new T.Vector3()
  function placeGun(o, player) {
    const p = o.person
    if (!o.gunRoot && o.role === 'armed') attachGun(o)
    if (!o.gunRoot) return
    if (o.dead || !p.group.visible) { o.gunRoot.visible = false; return }
    o.gunRoot.visible = true
    p.boneWorld('Wrist.R', _wrist)
    o.gunRoot.position.copy(_wrist)
    if (o.fight) _look.set(player.x,world.floor(player.x,player.z)+1.35+(player.air||0),player.z)
    else _look.set(_wrist.x - Math.sin(p.yaw) * 3, _wrist.y, _wrist.z - Math.cos(p.yaw) * 3)
    o.gunRoot.lookAt(_look)
    if (o.glint) o.glint.visible = !o.dead && !!o.fight && o.aimT > 0 && o.burst <= 0
  }
  // Armed officers hold a standoff distance, strafe a flank arc, telegraph an
  // aim, then fire a short burst. Fair: visible windup, bounded accuracy.
  function rangedTick(o, dt, game, ctx) {
    const p = o.person, pos = p.group.position, pl = game.walk
    const dx = pl.x - pos.x, dz = pl.z - pos.z, d = Math.hypot(dx, dz)
    if (d > 24) {firing.delete(o);o.aimT=o.burst=0;return false}
    if (o.stun > 0) { o.stun -= dt; p.play('HitRecieve', .06); return true }
    p.yaw = Math.atan2(dx, dz); p.group.rotation.y = p.yaw
    if(d<.01)return true
    const push = (d - 8.5) * .5, perpX = -dz / d, perpZ = dx / d
    const mx = dx / d * push + perpX * o.strafe * .9, mz = dz / d * push + perpZ * o.strafe * .9
    const ml = Math.hypot(mx, mz)
    if (ml > 1e-3) {
      const nx = pos.x + mx / ml * dt * 2.3, nz = pos.z + mz / ml * dt * 2.3
      if (!world.blocked(nx, nz, .29) && Math.abs(world.floor(nx, nz) - pos.y) < .3) pos.set(nx, world.floor(nx, nz), nz)
      else o.strafe = -o.strafe
    }
    o.cool -= dt
    if (o.burst > 0) {
      o.fireT -= dt
      if (o.fireT <= 0) {
        o.fireT = .19; o.burst--
        policeShot(o, ctx, pl)
        if (o.burst <= 0) firing.delete(o)
      }
    } else {
      if(o.cool<=0&&firing.size<tokenLimit()&&d>=3.4){
        if(!o.aimT)sfx('draw')
        o.aimT+=dt
      }else o.aimT=0
      p.play(o.longGun?'Idle_Rifle_Aim':'Idle_Gun_Pointing', .12)
      if (o.glint) o.glint.visible = o.aimT > 0
      // Long, readable telegraph and a hard firing budget.
      if (o.cool <= 0 && o.aimT >= [0,0,.95,.85,.78,.72][level] && firing.size < tokenLimit()) {
        firing.add(o)
        o.burst = 2 + (Math.random() < .5 ? 1 : 0)
        o.fireT = .12; o.aimT = 0; o.cool = 1.5 + Math.random() * 1.1
        if (o.glint) o.glint.visible = false
      }
    }
    return true
  }
  const _shotMuzzle = new T.Vector3(), _shotChest = new T.Vector3(), _shotBack = new T.Vector3(), _shotPoint = new T.Vector3()
  function policeShot(o, ctx, pl) {
    const p = o.person
    const muzzle = o.glint ? o.glint.getWorldPosition(_shotMuzzle) : p.boneWorld('Wrist.R', _shotMuzzle)
    const chest = _shotChest.set(pl.x, world.floor(pl.x, pl.z) + 1.35 + (pl.air || 0), pl.z)
    const d = muzzle.distanceTo(chest)
    let clear = true
    for (let l = .4; l < d - .2; l += .3) {
      const f = l / d
      const px = muzzle.x + (chest.x - muzzle.x) * f, pz = muzzle.z + (chest.z - muzzle.z) * f
      const py = muzzle.y + (chest.y - muzzle.y) * f
      const height=py-world.floor(px,pz)
      if(world.blocked(px,pz,.05,height)||height<1.28&&blocked(px,pz,.02)){clear=false;chest.set(px,py,pz);break}
    }
    // Vibranium & Dynamo guard: bullets inside the forward cone ricochet back into the officer.
    if (clear && ctx.powers?.shieldBlocks?.(o)) {
      _shotBack.set(o.person.group.position.x, o.person.group.position.y + 1.2, o.person.group.position.z)
      const guard = ctx.powers.shieldMesh.position
      spawnTracer(muzzle, guard)
      spawnTracer(guard, _shotBack)
      spawnFlash(guard)
      sfx(o.longGun ? 'carbine' : 'pistol')
      ctx.powers.onDeflect()
      o.stun = Math.max(o.stun || 0, 1.1)
      p.play('HitRecieve', .05)
      ctx.hitNpc?.(o, true, false, 6, { damage: 180, silent: true })
      return
    }
    // Dynamic accuracy: movement, altitude and range all matter.
    const speed = Math.abs(pl.speed || 0), alt = Math.max(0, pl.air || 0)
    let acc = .26+.02*level
    acc *= speed > 5.1 ? .15 : speed > 3 ? .28 : speed > 1 ? .5 : speed > .2 ? .72 : 1
    if (alt > 2) acc *= alt > 14 ? .12 : .3
    acc *= Math.max(.55, Math.min(1.1, 1.2 - d / 34))
    const hit = clear && Math.random() < acc
    const point = _shotPoint.copy(chest)
    if (clear&&!hit) {
      point.x += (Math.random() - .5) * 1.6
      point.y += (Math.random() - .5) * .9
      point.z += (Math.random() - .5) * 1.6
    }
    spawnTracer(muzzle, point)
    spawnFlash(muzzle)
    sfx(o.longGun?'carbine':'pistol')
    p.play(o.longGun?'Rifle_Shoot':'Gun_Shoot', .04)
    if (p.current) p.current.reset().setLoop(T.LoopOnce, 1).play()
    if (hit) ctx.hurtPlayer?.(5)
  }

  // A cruiser arriving beside a parked BMW can already overlap its three
  // collision probes. Separate along the shortest free axis, including on
  // the first throttle frame when there is no impact speed yet.
  function makeRoom(x,z,yaw,speed){
    let moved=false
    for(const u of units){
      if(!u.trim.visible)continue
      const v=u.unit,s=Math.sin(v.yaw),c=Math.cos(v.yaw)
      const dx=v.x-x,dz=v.z-z
      if(dx*dx+dz*dz>36)continue
      const side=dx*c-dz*s,end=dx*s+dz*c
      const sx=2.08+1.55*Math.abs(Math.sin(yaw-v.yaw))-Math.abs(side)
      const sz=3.35+1.55*Math.abs(Math.cos(yaw-v.yaw))-Math.abs(end)
      if(sx<=0||sz<=0)continue
      const a=Math.sign(side||1),b=Math.sign(end||1)
      const margin=.12+Math.min(.35,speed*.015)
      const axes=[[a*c,-a*s,sx],[b*s,b*c,sz]]
      if(sz<sx)axes.reverse()
      for(const [nx,nz,amount] of axes){
        if(amount>Math.min(sx,sz)+.5)break
        const shift=Math.min(.45,amount+margin)
        const X=v.x+nx*shift,Z=v.z+nz*shift
        if([-1.45,0,1.45].some(l=>world.blocked(X+s*l,Z+c*l,1.03)||trafficBlocked(X+s*l,Z+c*l,1)))continue
        if(units.some(o=>o!==u&&o.trim.visible&&Math.hypot(o.unit.x-X,o.unit.z-Z)<2.2))continue
        v.x=X;v.z=Z;u.trim.position.x=X;u.trim.position.z=Z
        u.speed=0;u.reverse=.36;u.stalled=0;moved=true
        break
      }
    }
    return moved
  }

  function blocked(x, z, r = 0.35) {
    for (const u of units) {
      if (!u.trim.visible) continue
      const dx = x - u.unit.x, dz = z - u.unit.z, s = Math.sin(u.unit.yaw), c = Math.cos(u.unit.yaw)
      if (Math.abs(dx * c - dz * s) < 1.05 + r && Math.abs(dx * s + dz * c) < 2.32 + r) return true
    }
    return false
  }

  return {
    blocked, makeRoom, get preview(){return units[0].trim}, get ready(){return prepare()}, tick, report, reset, trace:hull.trace, damage:hull.damage,
    get vehicle() { return units.find(u=>u.trim.visible&&u.unit.hp>0)?.unit||null },
    get level() { return level },
    get stars() { return level },
    get heatState(){return heatState()},
    get cooldownProgress(){return level?Math.max(0,1-lost/duration()):0},
    get firingCount(){return firing.size},
    get activeOfficers() { return officers.filter(o => !o.dead) },
    get units() { return units.filter(u => u.trim.visible).map(u => u.unit) },
  }
}
