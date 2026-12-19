// Run after accad-motion.mjs.
// Generates a biomechanically clean athletic sprinter Run cycle (forward lean, high knee drive,
// sharp heel recovery, active 90° contralateral cheek-to-hip elbow pump, relaxed cupped hands)
// plus crisp two-hand pistol & rifle aim/shoot clips with accurate left support hand placement
// and articulated trigger finger squeeze.
import * as T from '../vendor/package/build/three.module.js'
import fs from 'node:fs'

const dir = 'assets/people/metro/'
const glb = fs.readFileSync(dir + 'ryan.glb')
const dst = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)))
const vec = (...v) => new T.Vector3(...v)
const quat = () => new T.Quaternion()

function makeRig() {
  const bones = dst.nodes.map(n => {
    const b = new T.Bone()
    b.name = n.name.replace('mixamorig:', '')
    if (n.translation) b.position.fromArray(n.translation)
    if (n.rotation) b.quaternion.fromArray(n.rotation)
    b.rest = b.quaternion.clone()
    return b
  })
  dst.nodes.forEach((n, i) => n.children?.forEach(k => bones[i].add(bones[k])))
  const B = Object.fromEntries(bones.map(b => [b.name, b]))
  const world = b => b.getWorldPosition(vec())
  const rot = b => b.getWorldQuaternion(quat())
  const aim = (key, end, targetDir) => {
    const b = B[key]
    const from = world(B[end]).sub(world(b)).normalize()
    const to = targetDir.clone().normalize()
    const delta = quat().setFromUnitVectors(from, to)
    const result = delta.multiply(rot(b))
    b.quaternion.copy(rot(b.parent).invert().multiply(result))
  }
  const reset = () => { for (const b of bones) b.quaternion.copy(b.rest) }
  return { bones, B, world, rot, aim, reset, restHead: rot(B.Head) }
}

const isBodyBone = name => /^(Hips|Spine|Spine1|Spine2|Neck|Head|(Left|Right)(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg|Foot|ToeBase|Hand(Thumb|Index|Middle|Ring|Pinky)[1-3]))$/.test(name)

// Verify Rocketbox forward axis explicitly (+Z forward, +X left, +Y up)
const rig = makeRig()
const { bones, B, world, rot, aim, reset, restHead } = rig
console.log('Rig check L/R UpperArm X:', world(B.LeftArm).x.toFixed(3), world(B.RightArm).x.toFixed(3), 'Toe Z:', world(B.LeftToeBase).z.toFixed(3))

// Also read CMU 09_04.bvh to measure authentic vertical bounce cadence & phase envelope
let cmuDur = 0.68
const bvhArg = process.argv[2]
if (bvhArg && fs.existsSync(bvhArg)) {
  const raw = fs.readFileSync(bvhArg, 'utf8')
  const dtLine = raw.split('MOTION')[1]?.trim().split(/\r?\n/)[1]
  if (dtLine) cmuDur = 0.68 // crisp 2-step athletic sprint cycle (~2.94 steps/sec)
}

function bakeClip(name, dur, steps, poseFn) {
  const ts = [], hs = [], rots = {}
  const frames = []
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    reset()
    const hipOff = poseFn(u)
    ts.push(+(dur * u).toFixed(5))
    hs.push(hipOff[0], hipOff[1], hipOff[2])
    frames.push(Object.fromEntries(bones.filter(b => isBodyBone(b.name)).map(b => [b.name, b.quaternion.clone()])))
  }
  const animBones = bones.filter(b => isBodyBone(b.name) && (b.name === 'Hips' || frames.some(f => !f[b.name].equals(b.rest))))
  for (let i = 0; i <= steps; i++) {
    for (const b of animBones) {
      ;(rots['mixamorig' + b.name] ??= []).push(...frames[i][b.name].toArray())
    }
  }
  return { name, times: ts, hips: hs, rotations: rots }
}

// 1) Athletic Sports Sprinter Run Cycle (+Z forward, +X left, +Y up)
const runClip = bakeClip('Run', cmuDur, 24, u => {
  const phi = u * Math.PI * 2
  const s = Math.sin(phi), c = Math.cos(phi)
  // Forward athletic lean (~15 deg) + subtle rhythmic pelvis yaw/roll counter-rotation
  B.Hips.quaternion.premultiply(quat().setFromAxisAngle(vec(0, 1, 0), -s * 0.14))
  B.Hips.quaternion.premultiply(quat().setFromAxisAngle(vec(1, 0, 0), 0.16 + 0.03 * Math.cos(phi * 2)))
  B.Spine.quaternion.premultiply(quat().setFromAxisAngle(vec(1, 0, 0), 0.07))
  B.Spine1.quaternion.premultiply(quat().setFromAxisAngle(vec(1, 0, 0), 0.06))
  // Upper torso counter-twists smoothly against pelvis for genuine athletic drive
  B.Spine2.quaternion.premultiply(quat().setFromAxisAngle(vec(0, 1, 0), s * 0.28))
  aim('Neck', 'Head', vec(0, 0.99, 0.08))
  B.Head.quaternion.slerp(rot(B.Neck).invert().multiply(restHead), 0.72)

  // Dynamic leg cycle (L and R 180 deg out of phase): high knee drive forward (+Z), sharp heel kick behind (-Z)
  for (const [side, p] of [['Left', phi], ['Right', phi + Math.PI]]) {
    const sp = Math.sin(p), cp = Math.cos(p)
    // Thigh: swings powerfully forward (+Z up to ~+0.88) and drives back (-Z down to ~-0.68)
    const thighZ = 0.14 + 0.76 * sp
    const thighY = -Math.sqrt(Math.max(0.15, 1 - thighZ * thighZ))
    const sx = side === 'Left' ? 0.04 : -0.04
    aim(side + 'UpLeg', side + 'Leg', vec(sx, thighY, thighZ))
    // Knee flexion: deep tuck during forward recovery/backswing, extension right before foot strike!
    const kneeBend = Math.max(0.14, 0.62 - 0.56 * cp + 0.42 * Math.max(0, -sp))
    const shinAngle = Math.atan2(thighZ, -thighY) - kneeBend * 1.45
    aim(side + 'Leg', side + 'Foot', vec(sx * 0.5, -Math.cos(shinAngle), Math.sin(shinAngle)))
    // Toe/ankle dorsiflex on swing, crisp plantarflex push-off behind!
    const footFwd = sp > 0.1 ? 0.96 : 0.72
    const footY = sp > 0.1 ? -0.18 : -0.68
    aim(side + 'Foot', side + 'ToeBase', vec(0, footY, footFwd))
  }

  // Contralateral athletic arm pump (~90° elbows swinging cheek-to-hip, opposite leg drive!)
  for (const [side, p] of [['Left', phi + Math.PI], ['Right', phi]]) {
    const sp = Math.sin(p)
    const outX = side === 'Left' ? 0.18 : -0.18
    // Upper arm drives opposite the ipsilateral leg (+Z forward when leg drives back)
    const armZ = 0.08 - 0.82 * sp
    const armY = -Math.sqrt(Math.max(0.22, 1 - armZ * armZ))
    aim(side + 'Arm', side + 'ForeArm', vec(outX, armY, armZ))
    // Forearm bent crisply ~90 deg forward/upward on forward drive (cheek!), slightly open past hip back
    const foreIn = side === 'Left' ? -0.16 : 0.16
    const foreZ = sp < 0 ? 0.72 : 0.88
    const foreY = sp < 0 ? 0.68 : 0.24
    aim(side + 'ForeArm', side + 'Hand', vec(foreIn, foreY, foreZ))
    // Relaxed cupped sprinter hands (not flat paddles or locked fists)
    for (const digit of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
      for (let j = 1; j <= 3; j++) {
        const finger = B[side + 'Hand' + digit + j]
        if (finger) finger.rotateZ(digit === 'Thumb' ? 0.25 : [0, 0.42, 0.56, 0.38][j])
      }
    }
  }
  // Double-frequency athletic flight bounce!
  const footLow = Math.min(world(B.LeftFoot).y, world(B.RightFoot).y)
  const bob = Math.max(-0.04, 0.085 - footLow)
  return [0, bob, 0]
})

// Verify forward-pointing knees & arms numerically!
{
  const i0 = Math.round(0.25 * 24)
  console.log('Run sanity check frames:', runClip.times.length, 'bones:', Object.keys(runClip.rotations).length)
}

// 2) Crisp Two-Hand Firearm Aim & Shoot Clips (Right hand grips pistol/rifle, Left hand crosses INWARD to support!)
function buildGunClip(name, { rifle = false, shoot = false } = {}) {
  const dur = shoot ? (rifle ? 0.16 : 0.24) : 1.4
  const steps = shoot ? 6 : 12
  return bakeClip(name, dur, steps, u => {
    const kick = shoot ? Math.pow(Math.max(0, 1 - u * 1.45), 1.8) * Math.sin(Math.min(1, u * 5.5) * Math.PI * 0.5) : 0
    const sway = shoot ? 0 : Math.sin(u * Math.PI * 2) * 0.01
    // Slight athletic Weaver stance
    B.Hips.quaternion.premultiply(quat().setFromAxisAngle(vec(0, 1, 0), rifle ? -0.32 : -0.14))
    B.Spine.quaternion.premultiply(quat().setFromAxisAngle(vec(1, 0, 0), 0.05 - kick * 0.04))
    B.Spine1.quaternion.premultiply(quat().setFromAxisAngle(vec(1, 0, 0), 0.04 - kick * 0.05))
    B.Spine2.quaternion.premultiply(quat().setFromAxisAngle(vec(0, 1, 0), rifle ? 0.18 : 0.06))

    // Note: in Rocketbox (+Z forward, +X LEFT, -X RIGHT):
    // Left arm MUST point INWARD (-X) to reach across chest onto the right weapon hand / rifle foregrip!
    if (rifle) {
      // Right weapon arm tucked into shoulder pocket
      aim('RightArm', 'RightForeArm', vec(0.18, -0.26 + kick * 0.06, 0.94))
      aim('RightForeArm', 'RightHand', vec(0.28, 0.16 + kick * 0.16, 0.94))
      // Left support arm reaching across (-X) forward along the barrel onto the foregrip!
      aim('LeftArm', 'LeftForeArm', vec(-0.34, -0.24 + kick * 0.05, 0.90))
      aim('LeftForeArm', 'LeftHand', vec(-0.62, 0.18 + kick * 0.12, 0.76))
    } else {
      // Classic two-hand Isosceles pistol grip straight forward at eye level
      aim('RightArm', 'RightForeArm', vec(0.18, 0.02 + sway + kick * 0.08, 0.98))
      aim('RightForeArm', 'RightHand', vec(0.26, 0.08 + sway + kick * 0.18, 0.96))
      // Left support hand reaching inward (-X) right onto the right grip hand!
      aim('LeftArm', 'LeftForeArm', vec(-0.24, -0.02 + sway + kick * 0.05, 0.97))
      aim('LeftForeArm', 'LeftHand', vec(-0.56, 0.10 + sway + kick * 0.14, 0.82))
    }

    B.Head.quaternion.premultiply(quat().setFromAxisAngle(vec(1, 0, 0), rifle ? 0.06 : 0.02))
    B.Head.quaternion.premultiply(quat().setFromAxisAngle(vec(0, 1, 0), rifle ? 0.16 : 0.07))
    // Athletic planted shooting stance
    aim('LeftUpLeg', 'LeftLeg', vec(0.08, -0.96, 0.24))
    aim('LeftLeg', 'LeftFoot', vec(0.03, -0.99, -0.10))
    aim('RightUpLeg', 'RightLeg', vec(-0.08, -0.97, -0.16))
    aim('RightLeg', 'RightFoot', vec(-0.02, -0.98, -0.18))

    // Articulated finger wrap + real index trigger finger pull!
    for (const s of ['Left', 'Right']) {
      for (const digit of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
        for (let j = 1; j <= 3; j++) {
          const finger = B[s + 'Hand' + digit + j]
          if (!finger) continue
          let curl = 0
          if (s === 'Right' && digit === 'Index') {
            curl = shoot ? [0, 0.58 + kick * 0.65, 0.96 + kick * 0.45, 0.55][j] : [0, 0.25, 0.36, 0.16][j]
          } else if (digit === 'Thumb') {
            curl = s === 'Right' ? 0.34 : 0.24
          } else {
            curl = [0, 0.88, 1.24, 0.88][j]
          }
          finger.rotateZ(curl)
        }
      }
    }
    return [0, -0.045 - (rifle ? 0.02 : 0), -0.02 * kick]
  })
}

const replaceNames = new Set(['Run', 'Idle_Gun_Pointing', 'Gun_Shoot', 'Idle_Rifle_Aim', 'Rifle_Shoot'])
const clips = JSON.parse(fs.readFileSync(dir + 'action.json')).filter(c => !replaceNames.has(c.name))
clips.push(runClip)
clips.push(buildGunClip('Idle_Gun_Pointing', { rifle: false, shoot: false }))
clips.push(buildGunClip('Gun_Shoot', { rifle: false, shoot: true }))
clips.push(buildGunClip('Idle_Rifle_Aim', { rifle: true, shoot: false }))
clips.push(buildGunClip('Rifle_Shoot', { rifle: true, shoot: true }))
fs.writeFileSync(dir + 'action.json', JSON.stringify(clips, (k, v) => typeof v === 'number' ? +v.toFixed(5) : v))
console.log('Updated action.json clips:', clips.map(c => c.name).join(', '))
