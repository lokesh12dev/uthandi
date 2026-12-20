import { Color } from 'three'
import { Person } from './people.js?v=forge5'

// 24 unique outfits across 18 civilian faces (player Luca & officer Ryan excluded).
const MODELS = [
 'leo','noah','olivia','kenji','andre','marcus',
 'arjun','emma','priya','daniel','mei','sophia',
 'james','carlos','hannah','ethan','mia','aisha',
 'leoalt','noahalt','oliviaalt','kenjialt','andrealt','marcusalt'
]
const women=new Set(['emma','priya','mei','aisha','hannah','mia','sophia','olivia'])
const FIRST = [
  'Aarav', 'Vivaan', 'Aditya', 'Karthik', 'Pranav', 'Siddharth', 'Raghav', 'Nikhil', 'Surya', 'Vikash',
  'Dinesh', 'Bharath', 'Arjun', 'Rahul', 'Kiran', 'Harish', 'Deepak', 'Manoj', 'Sanjay', 'Varun',
  'Ananya', 'Divya', 'Priya', 'Sneha', 'Kavya', 'Meera', 'Lakshmi', 'Shruti', 'Riya', 'Pooja',
  'Nandini', 'Harini', 'Keerthi', 'Aishwarya', 'Bhavna', 'Tanvi', 'Zoya', 'Maya', 'Neha', 'Sonal',
]
const LAST = ['R.', 'K.', 'S.', 'M.', 'V.', 'P.', 'N.', 'B.', 'T.', 'D.', 'G.', 'C.']
const TOPS = [
  0xe54a24, 0x1e88e5, 0x00a896, 0xffb300, 0xd81b60, 0x43a047, 0x5e35b1, 0x263238,
  0xf4511e, 0x00acc1, 0x8e24aa, 0x6d4c41, 0x3949ab, 0xc0ca33, 0xec407a, 0x37474f,
]
// Purposeful district roles, routines, and temperaments
const ROLES = [
  { role: 'shopper',       routine: 'shop',    mood: 'calm',    temper: 'peaceful', speed: 1.22, dwell: 'Talk'  },
  { role: 'café regular',  routine: 'cafe',    mood: 'social',  temper: 'peaceful', speed: 1.18, dwell: 'Phone' },
  { role: 'athlete',       routine: 'sprint',  mood: 'focused', temper: 'brave',    speed: 3.15, dwell: 'Idle'  },
  { role: 'local',         routine: 'stroll',  mood: 'calm',    temper: 'brave',    speed: 1.26, dwell: 'Wave'  },
  { role: 'commuter',      routine: 'commute', mood: 'focused', temper: 'peaceful', speed: 1.54, dwell: 'Phone' },
  { role: 'gym member',    routine: 'gym',     mood: 'focused', temper: 'brave',    speed: 1.42, dwell: 'Wave'  },
  { role: 'bouncer/coach', routine: 'patrol',  mood: 'alert',   temper: 'angry',    speed: 1.48, dwell: 'Idle'  },
  { role: 'student',       routine: 'social',  mood: 'social',  temper: 'peaceful', speed: 1.32, dwell: 'Talk'  },
]

// Named district destination loops spanning the Gym, Coastal Café, Fit Mart & ECR sidewalks
const CAMPUS_LOOPS = [
  // 0: Café patio -> Gym forecourt -> Fit Mart -> road sidewalk -> return
  [{x:22.4,z:-306,act:'Phone',label:'Coastal Café',dwell:2.6},{x:21.5,z:-295,act:'Idle',label:'Promenade',dwell:0.3},{x:20.6,z:-280,act:'Wave',label:'Gym Entry',dwell:1.8},{x:21.4,z:-265,act:'Idle',label:'South Walk',dwell:0.3},{x:22.6,z:-254,act:'Talk',label:'Fit Mart',dwell:2.4},{x:16.2,z:-262,act:'Idle',label:'Roadside',dwell:0.2},{x:16.0,z:-298,act:'Idle',label:'North Curb',dwell:0.2}],
  // 1: Long athletic road-circuit run loop along East Coast Road frontage
  [{x:15.2,z:-338,act:'Idle',label:'North Turn',dwell:0.2},{x:15.2,z:-292,act:'Idle',label:'Sprint Straight',dwell:0},{x:15.2,z:-242,act:'Idle',label:'South Turn',dwell:0.2},{x:18.0,z:-246,act:'Idle',label:'Return Lane',dwell:0},{x:18.0,z:-334,act:'Idle',label:'Cooldown',dwell:0.3}],
  // 2: Fit Mart shopper loop visiting window displays & crossing promenade
  [{x:24.8,z:-254,act:'Talk',label:'Fit Mart Window',dwell:3.2},{x:21.2,z:-261,act:'Phone',label:'Bench Area',dwell:1.4},{x:20.2,z:-275,act:'Idle',label:'South Plaza',dwell:0.2},{x:17.2,z:-280,act:'Phone',label:'Curbside',dwell:1.6},{x:22.2,z:-246,act:'Idle',label:'South Corner',dwell:0.2}],
  // 3: Coastal Café social loop hanging near patio & talking
  [{x:25.6,z:-306,act:'Talk',label:'Café Patio',dwell:3.5},{x:23.0,z:-312,act:'Wave',label:'North Lamp',dwell:1.2},{x:17.5,z:-316,act:'Idle',label:'North Block',dwell:0.2},{x:17.5,z:-292,act:'Phone',label:'Promenade',dwell:1.8},{x:23.5,z:-298,act:'Idle',label:'Patio Entry',dwell:0.2}],
  // 4: Gym forecourt regular loop
  [{x:22.8,z:-280,act:'Wave',label:'Gym Steps',dwell:2.2},{x:19.0,z:-287,act:'Idle',label:'North Planter',dwell:0.4},{x:16.5,z:-272,act:'Phone',label:'South Planter',dwell:1.6},{x:22.0,z:-270,act:'Idle',label:'Lot Edge',dwell:0.2},{x:22.5,z:-290,act:'Talk',label:'Warm-up Walk',dwell:1.4}],
  // 5: Commuter long frontage sweep north-south
  [{x:16.2,z:-342,act:'Idle',label:'ECR North',dwell:0},{x:16.2,z:-238,act:'Phone',label:'ECR South',dwell:1.4},{x:19.2,z:-238,act:'Idle',label:'South Walk',dwell:0},{x:19.2,z:-342,act:'Idle',label:'North Walk',dwell:0}],
]

function hash(n) {
  let x = (n ^ 0x45d9f3b) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export const ROSTER_SIZE = 800
function makePersona(idx) {
  const r = k => hash(idx * 31 + k * 977)
  const look = idx < 24 ? (idx % 8) * 3 + Math.floor(idx / 8) : Math.floor(r(18) * MODELS.length)
  const base = MODELS[look].replace('alt', '')
  const style = ['daniel','james','kenji','marcus','sophia','aisha'].includes(base) ? 6 : Math.floor(r(19) * ROLES.length)
  const arch = ROLES[style % ROLES.length]
  const name = FIRST[Math.floor(r(1) * 20) + (women.has(base) ? 20 : 0)] + ' ' + LAST[Math.floor(r(2) * LAST.length)]
  const model = 'metro/' + MODELS[look] + '.glb'
  return {
    id: 'crowd_' + idx,
    idx,
    name,
    model,
    height: 0.93 + r(3) * 0.14,
    top: TOPS[Math.floor(r(5) * TOPS.length)],
    speed: arch.speed * (0.88 + r(8) * 0.24),
    routine: arch.routine,
    role: arch.role,
    mood: arch.mood,
    temper: arch.temper,
    dwellAct: arch.dwell,
    skill: arch.temper === 'angry' ? 0.72 + r(11) * 0.26 : arch.temper === 'brave' ? 0.55 + r(11) * 0.35 : r(11) * 0.6,
  }
}

function tintPersonMaterials(person, persona) {
  if (!person.model) return
  person.model.traverse(o => {
    if (!o.isMesh || !o.material) return
    const shadowShell = !/hair|shoes|skin/i.test(o.name)
    o.castShadow = shadowShell
    o.userData.shadowShell = shadowShell
    o.receiveShadow = false
    const m = o.material
    if (o.name === 'Trousers') m.color.setHex(0x314259)
    if (/Outfit_original|Top_tee/.test(o.name)) {
      m.userData.original ??= m.color.getHex()
      m.color.setHex(m.userData.original).multiply(new Color(persona.top).lerp(new Color(0xffffff), 0.43))
    }
  })
}

// Connected multi-waypoint district crowd with routines, emotions, social pauses, and gunfire reactions.
export function createStreetCrowd(scene, W, npcs, { activeCount = 24 } = {}) {
  const residents = [], active = [], pool = []
  const touch=matchMedia('(pointer:coarse)').matches
  let started = false, refresh = 0

  function addWaypointResident(waypoints, startIdx = 0) {
    const i = residents.length
    const persona = makePersona(i)
    const wp = waypoints[startIdx % waypoints.length]
    residents.push({
      persona,
      waypoints,
      wpIdx: startIdx % waypoints.length,
      x: wp.x, z: wp.z,
      px: wp.x, pz: wp.z,
      speed: persona.speed,
      dwellLeft: 0,
      hp: 100,
    })
  }

  // First 24 residents populate the entire Uthandi district with connected purposeful loops.
  // Keep same-face wardrobe variants separated cleanly (> 30m apart on spawn).
  for (let i = 0; i < 24; i++) {
    const loopId = i % CAMPUS_LOOPS.length
    const loop = CAMPUS_LOOPS[loopId]
    const look = (i % 8) * 3 + Math.floor(i / 8)
    // Spread base faces (0..5) north, mid faces (6..17) across campus, and alt outfits (18..23) far south (>75m separation!).
    let x, z
    if (look < 6) {
      x = [15.4, 18.2, 22.0][look % 3]
      z = -338 + look * 2.6
    } else if (look < 18) {
      x = [16.4, 19.6, 22.8, 25.0][(look - 6) % 4]
      z = -302 + (look - 6) * 4.2
    } else {
      x = [15.8, 18.8, 21.8][(look - 18) % 3]
      z = -246 + (look - 18) * 2.6
    }
    const startWp = (i * 2) % loop.length
    const waypoints = loop.map((pt, idx) => idx === 0 ? { x, z, act: pt.act, label: pt.label, dwell: 0.2 } : { ...pt })
    addWaypointResident(waypoints, 0)
    residents.at(-1).wpIdx = 0
    residents.at(-1).nextWp = startWp === 0 ? 1 : startWp
  }

  // Populate remaining 776 residents across all district avenues & side streets (4-point connected loops)
  const roads = W.roads
  for (let i = 0; residents.length < ROSTER_SIZE && i < 24000; i++) {
    const pts = roads[i % roads.length].pts
    const j = Math.floor(hash(i + 55) * (pts.length - 9))
    const [a, b, r] = pts[j], [c, d] = pts[j + 7]
    const len = Math.hypot(c - a, d - b)
    if (len < 6) continue
    const dx = (c - a) / len, dz = (d - b) / len
    const side = (hash(i + 39) < 0.5 ? 1 : -1) * (r + 1.65)
    const x = a + dz * side, z = b - dx * side
    if (Math.hypot(x - 20, z + 280) < 66) continue
    if ([0, 4, 8, 12, 16, 20].some(t => W.blocked(x + t * dx, z + t * dz, 0.42))) continue
    if (residents.some(o => Math.hypot(o.x - x, o.z - z) < 25)) continue
    const ex = x + dx * len, ez = z + dz * len
    const mx = (x + ex) * 0.5, mz = (z + ez) * 0.5
    addWaypointResident([
      { x, z, act: 'Idle', label: 'Block Start', dwell: 0.2 },
      { x: mx, z: mz, act: hash(i + 7) < 0.35 ? 'Phone' : 'Idle', label: 'Midblock', dwell: hash(i + 7) < 0.35 ? 1.8 : 0 },
      { x: ex, z: ez, act: hash(i + 13) < 0.4 ? 'Talk' : 'Wave', label: 'Corner', dwell: 1.5 },
      { x: mx, z: mz, act: 'Idle', label: 'Return', dwell: 0 },
    ], 0)
  }

  function init() {
    if (started) return
    started = true
    for (let i = 0; i < activeCount; i++) setTimeout(async () => {
      const p = new Person('Resident', 'metro/' + MODELS[i % MODELS.length] + '.glb')
      p.group.visible = false
      await p.load()
      if (p.loaded) { pool.push(p); refresh = 0 }
    }, 105 * i)
  }

  let backgroundTime=0
  function advanceOffscreen(r, dt) {
    if (!r.hp) return
    if (r.dwellLeft > 0) { r.dwellLeft -= dt; return }
    const nextIdx = r.nextWp ?? ((r.wpIdx + 1) % r.waypoints.length)
    const target = r.waypoints[nextIdx]
    const dx = target.x - r.px, dz = target.z - r.pz
    const d = Math.hypot(dx, dz)
    if (d < 0.6) {
      r.wpIdx = nextIdx
      r.nextWp = (nextIdx + 1) % r.waypoints.length
      r.dwellLeft = target.dwell || 0
    } else {
      const step = Math.min(d, dt * r.speed)
      r.px += dx * step / d
      r.pz += dz * step / d
    }
  }

  function stream(view) {
    for (let i = active.length - 1; i >= 0; i--) {
      const { npc, r } = active[i], p = npc.person, v = p.group.position
      if (Math.hypot(view.x - v.x, view.z - v.z) < 92 || npc.fall) continue
      r.hp = npc.hp; r.px = v.x; r.pz = v.z; r.live = false
      p.group.visible = false; p.group.removeFromParent(); pool.push(p); npcs.delete(npc.id); active.splice(i, 1)
    }
    const near = []
    for (const r of residents) {
      if (r.live || !r.hp) continue
      r.dist = Math.hypot(view.x - r.px, view.z - r.pz)
      if (r.dist < 76) near.push(r)
    }
    for (const r of near.sort((a, b) => a.dist - b.dist)) {
      const persona = r.persona
      const j = pool.findIndex(p => p.file === persona.model)
      if (j < 0 || W.blocked(r.px, r.pz, 0.3)) continue
      const p = pool.splice(j, 1)[0]
      scene.add(p.group)
      p.mixer.stopAllAction(); p.current = null; p.clearPose()
      p.name = persona.name; p.height = persona.height; p.group.scale.setScalar(p.height)
      tintPersonMaterials(p, persona)
      p.group.position.set(r.px, W.floor(r.px, r.pz), r.pz)
      const tgt = r.waypoints[r.nextWp ?? ((r.wpIdx + 1) % r.waypoints.length)]
      p.yaw = Math.atan2(tgt.x - r.px, tgt.z - r.pz)
      p.group.rotation.set(0, p.yaw, 0); p.group.visible = true
      const npc = {
        id: persona.id, isCrowd: true, persona, person: p,
        hp: r.hp, rng: Math.random, state: 'routine',
        mood: persona.mood, panic: 0, startle: 0, stun: 0, dead: false,
      }
      npcs.set(npc.id, npc); r.live = true
      const jog = r.speed > 2.2
      p.play(jog ? 'Run' : 'Walk', 0.08)
      if (p.current) p.current.time = hash(persona.idx + 571) * p.current.getClip().duration
      active.push({ npc, r, persona, pause: 0, pace: r.speed })
    }
  }

  function tick(dt, view, combatTick, playing) {
    init()
    if (!playing || dt <= 0) return
    // Distant schedules advance in world time without scanning 800 paths every frame.
    backgroundTime+=dt
    if(backgroundTime>=.12){
      for (const r of residents) if (!r.live && r.hp) advanceOffscreen(r, backgroundTime)
      backgroundTime=0
    }
    if ((refresh -= dt) <= 0) { stream(view); refresh = 0.30 }

    for (const e of active) {
      const { npc: n, r, persona } = e, p = n.person, v = p.group.position
      if (n.dead) { if (n.fall) p.update(dt); continue }
      if (n.stun > 0) n.stun = Math.max(0, n.stun - dt)
      else if (n.startle > 0) {
        n.startle = Math.max(0, n.startle - dt)
        p.yaw += Math.atan2(Math.sin(Math.atan2(view.x - v.x, view.z - v.z) - p.yaw), Math.cos(Math.atan2(view.x - v.x, view.z - v.z) - p.yaw)) * Math.min(1, dt * 12)
        p.group.rotation.y = p.yaw
      } else if (n.fight) {
        n.mood = 'angry'
        combatTick(n, dt, performance.now() / 1000, view)
      } else if (e.pause > 0 && !n.panic) {
        e.pause -= dt
        if (e.pause < 0.7) p.play('Idle')
      } else {
        const flee = n.panic > 0
        if (flee) {
          n.mood = 'scared'
          n.panic = Math.max(0, n.panic - dt)
          if (n.panic === 0) n.mood = persona.mood
        }
        const nextIdx = r.nextWp ?? ((r.wpIdx + 1) % r.waypoints.length)
        const wp = r.waypoints[nextIdx]
        let dx = flee ? v.x - view.x : wp.x - v.x
        let dz = flee ? v.z - view.z : wp.z - v.z
        const dist = Math.hypot(dx, dz) || 1
        dx /= dist; dz /= dist

        const targetSpeed = flee ? 4.1 : r.speed * Math.min(1, 0.42 + dist * 0.55)
        e.pace += (targetSpeed - e.pace) * (1 - Math.exp(-dt * 7))
        const speed = e.pace

        // Dynamic steering avoidance around player and other active pedestrians
        function avoid(q, radius) {
          const x = q.x - v.x, z = q.z - v.z
          const along = dx * x + dz * z, across = x * dz - z * dx
          if (along <= 0 || along > 2.5 || Math.abs(across) > radius) return
          const bias = (across > 0.05 ? -1 : 1) * (1 - Math.abs(across) / radius) * (2.6 - along)
          const ax = dx + bias * dz, az = dz - bias * dx, k = Math.hypot(ax, az) || 1
          dx = ax / k; dz = az / k
        }
        if (!flee) avoid(view, 1.2)
        for (const other of active) if (other !== e) avoid(other.npc.person.group.position, 1.05)

        const turn = Math.atan2(dx, dz) - p.yaw
        p.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10)
        p.group.rotation.y = p.yaw
        const step = Math.min(flee ? dt * speed : dist, dt * speed) * Math.max(0.15, Math.cos(turn))
        const nx = v.x + dx * step, nz = v.z + dz * step

        if (W.blocked(nx, nz, 0.3)) {
          if (flee) {
            // Slide along sidewalk when blocked while fleeing
            const altX = v.x - dz * dt * speed, altZ = v.z + dx * dt * speed
            if (!W.blocked(altX, altZ, 0.3)) { v.set(altX, W.floor(altX, altZ), altZ); p.play('Run') }
            else p.play('Idle')
          } else {
            r.nextWp = (nextIdx + 1) % r.waypoints.length
            p.play('Idle')
          }
        } else {
          v.set(nx, W.floor(nx, nz), nz)
          const run = speed > 2.15
          p.play(step < dt * 0.22 ? 'Idle' : run ? 'Run' : 'Walk')
          if (p.current && p.current !== p.actions.Idle) {
            const ref = run ? 3.62 : (p.walkRate || 1.35)
            p.current.timeScale = Math.max(0.55, Math.min(1.65, (step / dt) / (ref * p.height)))
          }
          if (!flee && dist < 0.72) {
            r.wpIdx = nextIdx
            r.nextWp = (nextIdx + 1) % r.waypoints.length
            if (wp.dwell > 0.45 && wp.act && wp.act !== 'Idle') {
              e.pause = wp.dwell + persona.skill * 0.8
              p.play(wp.act === 'Talk' && persona.mood === 'social' ? 'Talk' : wp.act)
            }
          }
        }
        r.px = v.x; r.pz = v.z
      }

      // Advance distant mixers at a reduced rate and limit sun-shadow casting to nearest residents.
      e.elapsed = (e.elapsed || 0) + dt
      const range = Math.hypot(v.x - view.x, v.z - view.z)
      const cast = range < 24
      if (e.cast !== cast) {
        e.cast = cast
        p.model?.traverse(o => { if (o.isMesh && o.userData.shadowShell) o.castShadow = cast })
      }
      if (n.fight || n.stun || n.startle > 0 || range < (touch?10:17) || e.elapsed >= (range < 18 ? .032 : range < 36 ? 0.067 : 0.125)) {
        p.update(e.elapsed); e.elapsed = 0
      }
    }
  }

  function reset() {
    for (const r of residents) {
      r.hp = 100
      r.dwellLeft = 0
      if (!r.live) { r.px = r.x; r.pz = r.z; r.wpIdx = 0; r.nextWp = 1 % r.waypoints.length }
    }
  }

  return { tick, init, active, residents, reset, rosterSize: residents.length }
}
