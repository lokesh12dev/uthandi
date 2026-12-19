import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {roadInfo} from './atlas.js'
import {Person} from './people.js?v=en6'
import {loadCruiser,uniform} from './unit07.js?v=en6'
import {play as sfx} from './sfx.js'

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
  const units = [0, 1].map(idx => {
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

  const ready = Promise.all(units.map(u => loadCruiser(u.trim).then(fn => { u.animate = fn })))

  // --- Police gear & ranged combat FX (all pooled, zero per-shot allocation) ---
  const gearLoader = new GLTFLoader()
  let pistolTemplate = null
  gearLoader.loadAsync(new URL('../assets/weapons/pistol.glb', import.meta.url).href)
    .then(g => { pistolTemplate = g.scene }).catch(() => {})
  const tracerMat = new T.MeshBasicMaterial({ color: 0xffd06a, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending })
  const tracers = Array.from({ length: 12 }, () => {
    const m = new T.Mesh(new T.BoxGeometry(.012, .012, 1), tracerMat)
    m.visible = false; m.life = 0; scene.add(m); return m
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
    s.visible = false; s.life = 0; scene.add(s); return s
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
    return { ground, lamp }
  })

  let time = 0, level = 0, roster = null, nextRosterIdx = 0, spawnCount = 0
  const officers = []       // live & fallen deployed officers tracked for backup replacement
  let backupTimer = 0       // countdown before spawning replacement when an officer goes down

  function targetCount() {
    return level <= 0 ? 0 : level === 1 ? 1 : level === 2 ? 2 : 4
  }

  function reset() {
    level = time = backupTimer = 0
    for (const u of units) {
      u.trim.visible = false
      u.speed = u.stalled = u.reverse = 0
      u.trail.length = 0; u.previous = null; u.awaySpeed = 0
    }
    for (const o of officers) {
      o.person.group.visible = false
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
      role: template.role,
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
      if (template.role === 'melee') attachBaton(rec)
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
    const inner = pistolTemplate.clone(true)
    // Weapons are authored grip-origin facing -Z; lookAt orients +Z.
    inner.rotation.y = Math.PI
    root.add(inner)
    scene.add(root)
    rec.gunRoot = root
  }

  function report(gun) {
    level = Math.min(3, level + (gun ? 2 : 1))
    time = 30 + level * 10
    if (level === 1) sfx('siren')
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
        best = d; bx = x; bz = z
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
      const goal = u.trail[0] || target
      const delta = Math.atan2(unit.x - goal.x, unit.z - goal.z) - unit.yaw
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
      const curb = !game.driving && distance < 17 && roadInfo(unit.x, unit.z) > -2.45 && roadInfo(target.x, target.z) > 0
      const stop = game.driving ? (u.idx ? 9.5 : 5.3) : curb ? distance : (u.idx ? 6.8 : 4.3)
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
      const look = 3 + u.speed * 0.46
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

    // Spawn Unit 07 immediately, and Unit 11 backup cruiser at wanted level 3!
    if (!units[0].trim.visible && placeUnitOnRoad(units[0], target, 38)) {
      ctx.notice('ECR Police · Unit 07 responding')
    }
    if (level >= 3 && !units[1].trim.visible && placeUnitOnRoad(units[1], target, 46)) {
      ctx.notice('ECR Police · Unit 11 backup dispatched')
    }

    const primaryDist = units[0].trim.visible ? Math.hypot(units[0].unit.x - target.x, units[0].unit.z - target.z) : Infinity
    time = primaryDist < 45 ? Math.max(12, time - dt) : time - dt * (primaryDist > 105 ? 4 : 1)
    if (time <= 0) { reset(); return }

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

    // Update cruisers: Unit 07 holds stationary while primary officer (patrol07) is on foot
    const primaryOfficer = officers.find(o => o.id === 'patrol07' && !o.dead)
    const primaryDeployed = primaryOfficer && npcs.has(primaryOfficer.id)
    tickUnit(units[0], dt, game, target, primaryDeployed, ctx)
    if (units[1].trim.visible) {
      // Only Unit 11's own crew stops Unit 11; Unit 07's officers must not park it.
      const anyBackupOut = officers.some(o => officers.indexOf(o) % 2 === 1 && !o.dead && npcs.has(o.id))
      tickUnit(units[1], dt, game, target, anyBackupOut && !game.driving, ctx)
    }

    // Deploy, return, and coordinate every active officer
    officers.forEach((officer, idx) => {
      if (!officer.loaded) return
      const p = officer.person
      const host = units[idx % 2].trim.visible ? units[idx % 2] : units[0]
      const u = host.unit
      const sideSign = idx % 2 === 0 ? 1 : -1
      const offset = 1.45 + Math.floor(idx / 2) * 1.15
      let doorX = u.x + sideSign * offset * Math.cos(u.yaw)
      let doorZ = u.z - sideSign * offset * Math.sin(u.yaw)
      const distToHost = Math.hypot(u.x - target.x, u.z - target.z)
      const deployed = npcs.has(officer.id)

      if (!officer.dead && !deployed && host.trim.visible && distToHost < 26 && host.speed < 1.0 && !game.driving) {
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
      if (!p.group.visible) return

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
        const playerInside = !game.driving && game.walk.x > 25.8 && game.walk.z > -288.2 && game.walk.z < -271.8
        if (officer.stun > 0) officer.stun -= dt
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
          if (pos.x > 25.2 && pos.z > -288.4 && pos.z < -271.6) { pos.x = 25.2; pos.y = world.floor(pos.x, pos.z) }
        }
      }
      if (!officer.dead || officer.fall) p.update(dt)
      placeGun(officer, game.walk)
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
    if (o.fight) _look.set(player.x, _wrist.y + .12, player.z)
    else _look.set(_wrist.x - Math.sin(p.yaw) * 3, _wrist.y, _wrist.z - Math.cos(p.yaw) * 3)
    o.gunRoot.lookAt(_look)
  }
  // Armed officers hold a standoff distance, strafe a flank arc, telegraph an
  // aim, then fire a short burst. Fair: visible windup, bounded accuracy.
  function rangedTick(o, dt, game, ctx) {
    const p = o.person, pos = p.group.position, pl = game.walk
    const dx = pl.x - pos.x, dz = pl.z - pos.z, d = Math.hypot(dx, dz)
    if (d < 3.4 || d > 24) return false
    if (o.stun > 0) { o.stun -= dt; p.play('HitRecieve', .06); return true }
    p.yaw = Math.atan2(dx, dz); p.group.rotation.y = p.yaw
    const push = (8.5 - d) * .5, perpX = -dz / d, perpZ = dx / d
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
      if (o.fireT <= 0) { o.fireT = .17; o.burst--; policeShot(o, ctx, pl) }
    } else {
      o.aimT += dt
      p.play('Idle_Gun_Pointing', .12)
      if (o.cool <= 0 && o.aimT > .5) { o.burst = 2 + (Math.random() < .5 ? 1 : 0); o.fireT = .12; o.aimT = 0; o.cool = 1.15 + Math.random() * .9 }
    }
    return true
  }
  function policeShot(o, ctx, pl) {
    const p = o.person
    const muzzle = p.boneWorld('Wrist.R', new T.Vector3())
    muzzle.y += .06
    const chest = new T.Vector3(pl.x, world.floor(pl.x, pl.z) + 1.35, pl.z)
    const d = muzzle.distanceTo(chest)
    let clear = true
    for (let l = .4; l < d - .2; l += .3) {
      const f = l / d
      const px = muzzle.x + (chest.x - muzzle.x) * f, pz = muzzle.z + (chest.z - muzzle.z) * f
      const py = muzzle.y + (chest.y - muzzle.y) * f
      if (world.blocked(px, pz, .05, py - world.floor(px, pz))) { clear = false; break }
    }
    const hit = clear && Math.random() < .62
    const point = chest.clone()
    if (!hit) {
      point.x += (Math.random() - .5) * 1.6
      point.y += (Math.random() - .5) * .9
      point.z += (Math.random() - .5) * 1.6
    }
    spawnTracer(muzzle, point)
    spawnFlash(muzzle)
    sfx('pistol')
    p.play('Gun_Shoot', .04)
    if (p.current) p.current.reset().setLoop(T.LoopOnce, 1).play()
    if (hit) ctx.hurtPlayer?.(7)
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
    blocked, ready, tick, report, reset,
    get vehicle() { return units[0].trim.visible ? units[0].unit : null },
    get level() { return level },
    get activeOfficers() { return officers.filter(o => !o.dead) },
    get units() { return units.filter(u => u.trim.visible).map(u => u.unit) },
  }
}
