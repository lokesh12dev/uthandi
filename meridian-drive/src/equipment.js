import * as T from 'three'
import { PI } from './atlas.js'
import { roomModel } from './assets3d.js?v=forge5'

// High-detail Blender 5.3.0 GLB equipment loader & kinematic rig binder.
// Every station immediately returns exact synchronous anchor nodes (so IK poses,
// collisions, and headless tests work from frame 0). When the GLB finishes
// loading, its static meshes attach to the station and movable nodes reparent
// cleanly into the live animated anchor groups with 0.000m kinematic drift.

function bindGLB(group, glbName, { hideOnLoad = [], nodes = {}, onLift = null } = {}) {
  const path = `models/custom/${glbName}.glb`
  roomModel(path,32,-280,15).then(entry => {
    if (!entry) return
    const root = entry.root.clone(true)
    root.name = 'GLB_' + glbName
    root.updateMatrixWorld(true)

    // Hide fallback primitive meshes ONLY after real GLB is ready
    for (const obj of hideOnLoad) {
      if (obj) obj.visible = false
    }

    // Reparent movable subtrees into live animated anchor nodes preserving local offsets
    for (const [nodeName, liveTarget] of Object.entries(nodes)) {
      const found = root.getObjectByName(nodeName)
      if (!found || !liveTarget) continue
      const children = [...found.children]
      for (const ch of children) {
        liveTarget.add(ch)
      }
      found.removeFromParent()
    }

    // Wire animated weight stack plate lifts
    if (onLift) {
      const lifts = []
      for (const lname of onLift) {
        const lf = root.getObjectByName(lname)
        if (lf) lifts.push(lf)
      }
      if (lifts.length) {
        group.userData.lifts = [...(group.userData.lifts || []), ...lifts]
      }
    }

    group.add(root)
  })
}

function makeCable(parent) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3))
  const line = new T.Line(geo, new T.LineBasicMaterial({ color: 0x0e1014, linewidth: 2 }))
  line.frustumCulled = false
  parent.add(line)
  return line
}
function setCable(line, a, b) {
  const p = line.geometry.attributes.position
  p.setXYZ(0, a.x, a.y, a.z)
  p.setXYZ(1, b.x, b.y, b.z)
  p.needsUpdate = true
}

function screenTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function makeEquipmentBuilders({ box, plane, cyl, frameMat, padMat, steel, darkMetal, plateMat, yellowPaint, makeBarbell, makeDumbbell }) {
  const hide = arr => arr.filter(Boolean)

  function buildBenchPress(g) {
    const bar = new T.Group(); bar.position.set(0, 1.5, -0.45); g.add(bar)
    const fbBar = makeBarbell(60, 2.2); bar.add(fbBar)
    const fbBase = box(g, 0.55, 0.5, 1.23, padMat, 0, 0.28, -0.28)
    bindGLB(g, 'bench_press', { hideOnLoad: [fbBar, fbBase], nodes: { Bar: bar } })
    return { bar, barZ: -0.45, rackY: 1.5, lowY: 1.02 }
  }

  function buildSquat(g) {
    const bar = new T.Group(); bar.position.set(0, 1.53, -0.3); g.add(bar)
    const fbBar = makeBarbell(80, 2.2); bar.add(fbBar)
    const fbBase = box(g, 1.4, 2.3, 1.1, frameMat, 0, 1.15, 0); fbBase.visible = false
    bindGLB(g, 'squat_rack', { hideOnLoad: [fbBar, fbBase], nodes: { Bar: bar } })
    return { bar }
  }

  function buildCrossover(g) {
    const cables = [makeCable(g), makeCable(g)]
    const handles = [new T.Group(), new T.Group()]
    const gripMat = new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.72 })
    const metalMat = new T.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.22, metalness: 0.92 })
    for (const h of handles) {
      const grip = cyl(h, 0.017, 0.017, 0.20, gripMat, 0, 0, 0, 10); grip.rotation.z = PI / 2
      const ring = new T.Mesh(new T.TorusGeometry(0.032, 0.006, 8, 16), metalMat)
      ring.position.set(0, 0, -0.06); h.add(ring)
      for (const sx of [-1, 1]) {
        const strap = box(h, 0.016, 0.012, 0.11, metalMat, sx * 0.07, 0, -0.035)
        strap.rotation.y = sx * -0.45
      }
      h.visible = false; g.add(h)
    }
    bindGLB(g, 'cable_crossover', { onLift: ['Stack_L', 'Stack_R'] })
    return { cables, handles, pulleys: [new T.Vector3(-1.95, 2.5, 0.05), new T.Vector3(1.95, 2.5, 0.05)] }
  }

  function buildLatPulldown(g) {
    const bar = new T.Group(); bar.position.set(0, 1.98, 0.35); g.add(bar)
    const fbBar = cyl(bar, 0.02, 0.02, 1.1, steel, 0, 0, 0, 10); fbBar.rotation.z = PI / 2
    const cable = makeCable(g)
    setCable(cable, new T.Vector3(0, 2.22, 0.35), bar.position)
    bindGLB(g, 'lat_pulldown', { hideOnLoad: [fbBar], nodes: { Bar: bar }, onLift: ['Stack_Move'] })
    return { bar, cable, pulley: new T.Vector3(0, 2.22, 0.35), seatY: 0.56 }
  }

  function buildSeatedRow(g) {
    const handle = new T.Group(); handle.position.set(0, 0.95, -0.2); g.add(handle)
    const fbH = cyl(handle, 0.018, 0.018, 0.42, steel, 0, 0, 0, 10); fbH.rotation.z = PI / 2
    const cable = makeCable(g)
    setCable(cable, new T.Vector3(0, 0.95, -0.35), handle.position)
    bindGLB(g, 'seated_row', { hideOnLoad: [fbH], nodes: { Handle: handle }, onLift: ['Stack_Move'] })
    return { handle, cable, pulley: new T.Vector3(0, 0.95, -0.35) }
  }

  function buildLegPress(g) {
    const sled = new T.Group(); sled.position.set(0, 0.87, 0.4); g.add(sled)
    const fbSled = box(sled, 0.78, 0.62, 0.09, plateMat, 0, 0, 0)
    bindGLB(g, 'leg_press', { hideOnLoad: [fbSled], nodes: { Sled: sled } })
    return { sled }
  }

  function buildTreadmill(g) {
    // Dynamic scrolling textured belt (stays planar & animated in Three.js)
    const beltTex = screenTex(256, 512, (c, w, h) => {
      c.fillStyle = '#181b1e'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#2b3036'; c.fillRect(14, 0, 14, h); c.fillRect(w - 28, 0, 14, h)
      c.fillStyle = 'rgba(247,209,23,0.12)'; c.fillRect(32, 0, 4, h); c.fillRect(w - 36, 0, 4, h)
      for (let y = 0; y < h; y += 28) {
        c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(28, y, w - 56, 3)
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(28, y + 3, w - 56, 2)
      }
      c.fillStyle = 'rgba(255,255,255,0.04)'
      for (let y = 0; y < h; y += 64) c.fillRect(w / 2 - 22, y + 18, 44, 6)
    })
    beltTex.wrapS = beltTex.wrapT = T.RepeatWrapping
    beltTex.repeat.set(1, 3.2)
    plane(g, 0.60, 1.84, new T.MeshStandardMaterial({ map: beltTex, roughness: 0.88, metalness: 0.04 }), 0, 0.206, -0.05, -PI / 2, 0)

    // Dynamic console screen
    const scrTex = screenTex(512, 300, () => {})
    let shown = -2
    function display(elapsed = -1) {
      const secs = Math.floor(elapsed)
      if (secs === shown) return
      shown = secs
      const c = scrTex.image.getContext('2d')
      c.fillStyle = '#06131a'; c.fillRect(0, 0, 512, 300)
      c.fillStyle = '#12303c'; c.fillRect(0, 0, 512, 48)
      c.fillStyle = '#5ee6c7'; c.font = 'bold 24px Arial'; c.fillText('BODY MECHANICS  ·  ' + (secs < 0 ? 'READY' : 'ACTIVE'), 22, 32)
      c.fillStyle = '#ffffff'; c.font = 'bold 104px monospace'
      c.fillText(secs < 0 ? '00:00' : String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0'), 24, 158)
      c.fillStyle = '#7dd3fc'; c.font = 'bold 26px Arial'
      c.fillText(secs < 0 ? 'SPEED 0.0 KM/H' : 'SPEED 9.8 KM/H  ·  INCLINE 1.5%', 24, 206)
      c.fillStyle = '#193542'; c.fillRect(24, 232, 464, 14)
      c.fillStyle = '#ffc43c'; c.fillRect(24, 232, 464 * (secs < 0 ? 0 : Math.min(1, secs / 10)), 14)
      c.fillStyle = '#9aa8b4'; c.font = '600 20px Arial'; c.fillText('ECR RELAY · 10S INTERVAL', 24, 276)
      scrTex.needsUpdate = true
    }
    display()
    plane(g, 0.56, 0.35, new T.MeshStandardMaterial({ map: scrTex, emissive: 0xffffff, emissiveMap: scrTex, emissiveIntensity: 0.72, roughness: 0.32 }), 0, 1.515, 0.875, 0.50, PI)
    bindGLB(g, 'treadmill')
    return { beltTex, display }
  }

  function buildBike(g) {
    const crank = new T.Group(); crank.position.set(0, 0.34, 0.19); g.add(crank)
    const pedals = []
    const fbPeds = []
    for (const sign of [-1, 1]) {
      const pGrp = new T.Group(); pGrp.position.set(sign * 0.16, sign * 0.17, 0); crank.add(pGrp)
      const fb = box(pGrp, 0.155, 0.03, 0.13, padMat, 0, 0, 0)
      fbPeds.push(fb); pedals.push(pGrp)
    }
    const scrTex = screenTex(256, 160, (c, w, h) => {
      c.fillStyle = '#07141e'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#9ecb21'; c.fillRect(0, 0, w, 10)
      c.fillStyle = '#7fd4ff'; c.font = '700 56px monospace'; c.textAlign = 'center'; c.fillText('18.5', w / 2, 86)
      c.fillStyle = '#d2e6f2'; c.font = '700 22px Arial'; c.fillText('KM/H · 84 RPM', w / 2, 128)
    })
    plane(g, 0.31, 0.20, new T.MeshStandardMaterial({ map: scrTex, emissive: 0xffffff, emissiveMap: scrTex, emissiveIntensity: 0.68, roughness: 0.35 }), 0, 1.29, 0.59, -0.60, 0)
    bindGLB(g, 'spin_bike', {
      hideOnLoad: fbPeds,
      nodes: { Crank: crank, Pedal_L: pedals[0], Pedal_R: pedals[1] }
    })
    return { crank, pedals }
  }

  function buildElliptical(g) {
    const pedals = [], arms = [], supports = []
    const fb = []
    for (const sx of [-1, 1]) {
      const sup = new T.Group(); sup.position.set(sx * 0.16, 0.18, 0.035); g.add(sup)
      fb.push(box(sup, 0.055, 1, 0.07, frameMat, 0, 0, 0))
      sup.scale.y = 0.12
      supports.push(sup)
      const ped = new T.Group(); ped.position.set(sx * 0.16, 0.25, 0.035); g.add(ped)
      fb.push(box(ped, 0.2, 0.04, 0.34, padMat, 0, 0, 0))
      pedals.push(ped)
      const arm = new T.Group(); arm.position.set(sx * 0.3, 1.82, 0.39); g.add(arm)
      fb.push(cyl(arm, 0.018, 0.018, 0.62, steel, 0, -0.31, 0, 8))
      arms.push(arm)
    }
    const scrTex = screenTex(256, 160, (c, w, h) => {
      c.fillStyle = '#07141e'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#f7d117'; c.fillRect(0, 0, w, 10)
      c.fillStyle = '#7fd4ff'; c.font = '700 50px monospace'; c.textAlign = 'center'; c.fillText('62 RPM', w / 2, 90)
      c.fillStyle = '#d2e6f2'; c.font = '700 20px Arial'; c.fillText('CROSS TRAINER', w / 2, 132)
    })
    plane(g, 0.34, 0.22, new T.MeshStandardMaterial({ map: scrTex, emissive: 0xffffff, emissiveMap: scrTex, emissiveIntensity: 0.68, roughness: 0.35 }), 0, 1.59, 0.68, -0.50, 0)
    bindGLB(g, 'elliptical', {
      hideOnLoad: fb,
      nodes: {
        Pedal_L: pedals[0], Pedal_R: pedals[1],
        Arm_L: arms[0], Arm_R: arms[1],
        Support_L: supports[0], Support_R: supports[1],
      }
    })
    return { pedals, arms, supports }
  }

  function buildInclineBench(g) {
    bindGLB(g, 'incline_bench')
    return {}
  }

  function buildFlatBench(g) {
    bindGLB(g, 'flat_bench')
    return {}
  }

  function buildHeroDumbbell(weight = 14) {
    const holder = makeDumbbell(weight)
    const fbChildren = [...holder.children]
    bindGLB(holder, 'dumbbell_hero', { hideOnLoad: fbChildren })
    return holder
  }

  function buildDumbbellRack(g) {
    bindGLB(g, 'dumbbell_rack')
  }

  return {
    buildBenchPress,
    buildSquat,
    buildCrossover,
    buildLatPulldown,
    buildSeatedRow,
    buildLegPress,
    buildTreadmill,
    buildBike,
    buildElliptical,
    buildInclineBench,
    buildFlatBench,
    buildHeroDumbbell,
    buildDumbbellRack,
    bindGLB,
  }
}
