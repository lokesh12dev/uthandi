// Retargets Blender-verified real human Vicon mocap joint positions (CMU 35_17 / 09_04)
// straight into Rocketbox action.json for genuine athletic running motion.
import * as T from '../vendor/package/build/three.module.js'
import fs from 'node:fs'

const dir = 'assets/people/metro/'
const mocapPath = process.argv[2] || '/tmp/cmu_35_17.json'
const data = JSON.parse(fs.readFileSync(mocapPath, 'utf8'))
const frames = data.frames.map(f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, new T.Vector3(...v)])))
const dt = 1 / data.fps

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
    const result = quat().setFromUnitVectors(from, to).multiply(rot(b))
    b.quaternion.copy(rot(b.parent).invert().multiply(result))
  }
  const reset = () => { for (const b of bones) b.quaternion.copy(b.rest) }
  return { bones, B, world, rot, aim, reset, restHead: rot(B.Head) }
}

const isBodyBone = name => /^(Hips|Spine|Spine1|Spine2|Neck|Head|(Left|Right)(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg|Foot|ToeBase|Hand(Thumb|Index|Middle|Ring|Pinky)[1-3]))$/.test(name)

// Search for the smoothest seamless 1-stride loop (~0.55s .. ~0.85s) inside the real Vicon capture
const sig = f => ['LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg', 'LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm'].map(k => f[k].clone().sub(f.Hips))
const sigs = frames.map(sig)
const minL = Math.round(0.55 / dt), maxL = Math.round(0.86 / dt)
let best = { start: 6, end: Math.min(frames.length - 1, 6 + Math.round(0.68 / dt)), err: Infinity }
for (let s = 2; s < frames.length - minL - 1; s++) {
  for (let len = minL; len <= maxL && s + len < frames.length; len++) {
    let err = 0
    for (let k = 0; k < sigs[s].length; k++) err += sigs[s][k].distanceToSquared(sigs[s + len][k])
    // Ensure foot separation velocity sign matches cleanly across loop wrap
    const d0 = (frames[s + 1].LeftFoot.z - frames[s + 1].RightFoot.z) - (frames[s].LeftFoot.z - frames[s].RightFoot.z)
    const d1 = (frames[s + len].LeftFoot.z - frames[s + len].RightFoot.z) - (frames[s + len - 1].LeftFoot.z - frames[s + len - 1].RightFoot.z)
    if (d0 * d1 <= 0) continue
    if (err < best.err) best = { start: s, end: s + len, err }
  }
}
const count = best.end - best.start
const dur = count * dt
const dist = Math.hypot(frames[best.end].Hips.x - frames[best.start].Hips.x, frames[best.end].Hips.z - frames[best.start].Hips.z)
console.log('Real Vicon loop:', mocapPath, best, 'dur:', dur.toFixed(3), 's  dist:', dist.toFixed(2), 'm  speed:', (dist / dur).toFixed(2), 'm/s  err:', best.err.toFixed(4))

const { bones, B, world, rot, aim, reset, restHead } = makeRig()
const rawFrames = []
let minFootY = Infinity

// Align overall run heading cleanly along +Z
const heading = frames[best.end].Hips.clone().sub(frames[best.start].Hips); heading.y = 0
const facing = quat().setFromAxisAngle(vec(0, 1, 0), -Math.atan2(heading.x, heading.z))

for (let i = 0; i <= count; i++) {
  const f = frames[best.start + i]
  reset()
  const dir = (a, b) => f[b].clone().sub(f[a]).applyQuaternion(facing).normalize()
  // Right-handed pelvis basis matching Rocketbox (+X left, +Y up, +Z forward).
  // Derive "up" from the hip joints, not Hips->Spine1: the spine already leans
  // forward in a run, and using it as the pelvis up-axis pitched the whole
  // torso (and both arms) ~15 degrees forward.
  const hipMid = f.LeftUpLeg.clone().add(f.RightUpLeg).multiplyScalar(.5).applyQuaternion(facing)
  const up = f.Hips.clone().applyQuaternion(facing).sub(hipMid).normalize()
  const left = dir('RightUpLeg', 'LeftUpLeg')
  const forward = left.clone().cross(up).normalize()
  const orthoLeft = up.clone().cross(forward).normalize()
  // Verify sign: forward.z must be positive!
  if (i === 0) console.log('Frame0 pelvis forward:', forward.toArray().map(n => +n.toFixed(2)), 'left:', orthoLeft.toArray().map(n => +n.toFixed(2)), 'up:', up.toArray().map(n => +n.toFixed(2)))
  const basis = new T.Matrix4().makeBasis(orthoLeft, up, forward)
  B.Hips.quaternion.premultiply(quat().setFromRotationMatrix(basis))

  // One aim per real spine segment. The old code aimed the whole torso with
  // the full Hips->Spine1 lean twice (Spine1 is coincident with Neck in CMU),
  // which double-pitched the chest and shoved both elbows in front of the belly.
  aim('Spine', 'Spine1', dir('Hips', 'Spine'))
  aim('Spine1', 'Spine2', dir('Spine', 'Spine1'))
  aim('Spine2', 'Neck', dir('Neck', 'Head'))
  aim('Neck', 'Head', dir('Neck', 'Head'))
  // Stabilize gaze smoothly forward
  B.Head.quaternion.slerp(rot(B.Neck).invert().multiply(restHead), 0.65)

  for (const s of ['Left', 'Right']) {
    aim(s + 'UpLeg', s + 'Leg', dir(s + 'UpLeg', s + 'Leg'))
    aim(s + 'Leg', s + 'Foot', dir(s + 'Leg', s + 'Foot'))
    aim(s + 'Foot', s + 'ToeBase', dir(s + 'Foot', s + 'ToeBase'))
    aim(s + 'Arm', s + 'ForeArm', dir(s + 'Arm', s + 'ForeArm'))
    aim(s + 'ForeArm', s + 'Hand', dir(s + 'ForeArm', s + 'Hand'))
    // Natural relaxed cupped running fingers
    for (const digit of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
      for (let j = 1; j <= 3; j++) {
        const finger = B[s + 'Hand' + digit + j]
        if (finger) finger.rotateZ(digit === 'Thumb' ? 0.28 : [0, 0.45, 0.62, 0.42][j])
      }
    }
  }
  const footY = Math.min(world(B.LeftFoot).y, world(B.RightFoot).y)
  minFootY = Math.min(minFootY, footY)
  rawFrames.push({
    hipY: f.Hips.y,
    footY,
    quats: Object.fromEntries(bones.filter(b => isBodyBone(b.name)).map(b => [b.name, b.quaternion.clone()]))
  })
}

// Blend last 3 frames smoothly into frame 0 for seamless looping with zero pop
const q0Map = rawFrames[0].quats
for (const k of Object.keys(q0Map)) {
  for (let m = 1; m <= 3; m++) rawFrames[count - 3 + m].quats[k].slerp(q0Map[k], m / 3)
  rawFrames[count].quats[k].copy(q0Map[k])
}
const baseHipY = Math.min(...rawFrames.map(r => r.hipY))
rawFrames[count].hipY = rawFrames[0].hipY

// Emit only animated body bones with consistent frame counts
const animBones = bones.filter(b => isBodyBone(b.name) && (b.name === 'Hips' || rawFrames.some(f => !f.quats[b.name].equals(b.rest))))
// Real mocap vertical hip bounce, then shift the whole cycle so the lowest
// planted shoe sole rests on the floor instead of hovering above it.
reset()
const restAnkleY = Math.min(world(B.LeftFoot).y, world(B.RightFoot).y)
const bobs = rawFrames.map(r => Math.max(-0.04, Math.min(0.11, (r.hipY - baseHipY) - 0.03)))
const low = Math.min(...rawFrames.map((r, i) => r.footY + bobs[i]))
const groundShift = restAnkleY - low
const times = [], hips = [], rotations = {}
for (let i = 0; i <= count; i++) {
  times.push(+(dur * i / count).toFixed(5))
  const bob = bobs[i] + groundShift
  hips.push(0, bob, 0)
  for (const b of animBones) {
    ;(rotations['mixamorig' + b.name] ??= []).push(...rawFrames[i].quats[b.name].toArray())
  }
}

const runSpeed = +(dist / dur).toFixed(3)
const clips = JSON.parse(fs.readFileSync(dir + 'action.json')).filter(c => c.name !== 'Run')
clips.push({ name: 'Run', times, hips, rotations })
fs.writeFileSync(dir + 'action.json', JSON.stringify(clips, (k, v) => typeof v === 'number' ? +v.toFixed(5) : v))
console.log('Saved REAL Vicon Run clip! frames:', times.length, 'bones:', animBones.length, 'runSpeed:', runSpeed, 'm/s')
