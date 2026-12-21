import {stockShelves} from './retail.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadPBRMaterial, placePH, placeCustom } from './assets3d.js?v=forge5'

// Full 3-building campus dressing & flagship interior architecture:
//   1. Body Mechanics Gym (lobby + upper training floor)
//   2. Coastal Café (z = -306, walnut slat hero bar, neon sign, menu triptych,
//      live looping Food snaps reels, gallery wall, rattan pendants, lounges, candles)
//   3. Fit Mart (z = -254, electric cyan fascia, hex ceiling LEDs, hero athlete mural,
//      protein/supplement/apparel bays, live protein & energy reels, branded mat, island)
//   4. Unified coastal promenade connecting all three buildings
//
// Collision invariants preserved for tests/gym.cjs:
//   - Shop central aisles (x = 29..42 at z = -306 and z = -254) stay 100% clear!
//   - Shop counters remain at x = 43.26, depth 1.1, span z ± 3.8.
//   - Exterior doorways, driveway gap, stairs, and lift remain 100% clear.

const texLoader = new T.TextureLoader()
const ASSETS_URL = new URL('../assets/', import.meta.url).href

export function dressClub(g, { box, plane, cyl, canvasTex, printMaterial, trimYellow, darkMetal, timber, glassMat, W }) {
  const ink = '#10252b', mint = '#58e3c4', gold = '#ffc14e', cream = '#fff2d8', cyan = '#1ee6ff'
  const paint = (color, glow = 0, rough = 0.65, metal = 0.05) =>
    new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: rough, metalness: metal })
  const teal = paint(0x115f5a, 0, 0.48, 0.15)
  const clay = paint(0x9e452b, 0, 0.62, 0.05)
  const sand = paint(0xc49a70, 0, 0.56, 0.04)
  const lamp = paint(0xffd788, 1.45, 0.3, 0)
  const lampSoft = paint(0xffe7bd, 1.25, 0.3, 0)
  const lampCool = paint(0xe8faff, 1.25, 0.3, 0)
  const neonCyan = paint(0x1ee6ff, 1.75, 0.2, 0)
  const neonAmber = paint(0xffb84d, 1.6, 0.2, 0)
  const espresso = paint(0x28170e, 0, 0.58, 0.06)
  const obsidian = paint(0x0c1117, 0, 0.5, 0.14)
  const steelMat = paint(0x181e24, 0, 0.36, 0.72)
  const shelfMat = paint(0x1b222a, 0, 0.88, 0.14)

  // Real Poly Haven 1K CC0 PBR materials for all 3 buildings
  const matTerrazzoCafe = loadPBRMaterial('terrazzo_tiles', { rx: 6, ry: 4.5, color: 0xe6d6c3, roughness: 0.48, metalness: 0.04, envMapIntensity: 0.9 })
  const matTerrazzoMart = loadPBRMaterial('terrazzo_tiles', { rx: 6, ry: 4.5, color: 0x3b444d, roughness: 0.46, metalness: 0.06, envMapIntensity: 0.95 })
  const matClayWall = loadPBRMaterial('clay_plaster', { rx: 3, ry: 1.8, color: 0x703923, roughness: 0.9 })
  const matGreyWall = loadPBRMaterial('plaster_grey_04', { rx: 4, ry: 1.6, color: 0x222933, roughness: 0.86 })
  const matWalnut = loadPBRMaterial('american_walnut_veneer', { rx: 2, ry: 2, color: 0x8e6240, roughness: 0.54 })
  const matWalnutDark = loadPBRMaterial('american_walnut_veneer', { rx: 1, ry: 3, color: 0x52341f, roughness: 0.62 })
  const matMarble = loadPBRMaterial('marble_01', { rx: 3, ry: 1, color: 0xf7f5f0, roughness: 0.28, metalness: 0.04, envMapIntensity: 1.1 })
  const matGranite = loadPBRMaterial('granite_tile', { rx: 2.5, ry: 24, color: 0xd4d0c8, roughness: 0.85 })
  const matRubberZone = loadPBRMaterial('rubber_tiles', { rx: 4, ry: 3, color: 0x2c3238, roughness: 0.92, normalScale: 0.9 })
  const matTrackZone = loadPBRMaterial('rubberized_track', { rx: 1.5, ry: 7, color: 0x1e5c5c, roughness: 0.88, normalScale: 0.8 })
  const matStucco = loadPBRMaterial('white_stucco', { rx: 4, ry: 2, color: 0xe6dfd3, roughness: 0.86 })
  const matStuccoDark = loadPBRMaterial('white_stucco', { rx: 4, ry: 2, color: 0x1d2630, roughness: 0.84 })

  // Non-shadow decor group (merged by material at end so slats/frames/LEDs cost ~1 draw call each & 0 shadow cost!)
  const decor = new T.Group()
  decor.name = 'ShopDecorNoShadow'
  g.add(decor)
  const dbox = (w, h, d, mat, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    if (rx || ry || rz) m.rotation.set(rx, ry, rz)
    m.castShadow = false
    m.receiveShadow = false
    decor.add(m)
    return m
  }
  const dplane = (w, h, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, rz)
    m.castShadow = false
    m.receiveShadow = false
    decor.add(m)
    return m
  }

  // Distance-gated looping VideoTexture registry (0 decoding when player > 24 m away!)
  const mediaScreens = []
  function addVideoScreen(relMp4, relPoster, w, h, x, y, z, yaw = 0, centerZ = -306, bezelMat = steelMat, trimMat = neonAmber, floorPole = true) {
    const posterTex = texLoader.load(ASSETS_URL + relPoster)
    posterTex.colorSpace = T.SRGBColorSpace
    posterTex.anisotropy = 4
    const mat = new T.MeshBasicMaterial({ map: posterTex, toneMapped: false })
    const video = document.createElement('video')
    video.loop = true
    video.defaultMuted = video.muted = true
    video.volume = 0
    video.playsInline = true
    video.preload = 'none'
    video.crossOrigin = 'anonymous'
    const vtex = new T.VideoTexture(video)
    vtex.colorSpace = T.SRGBColorSpace
    let swapped = false
    video.addEventListener('loadeddata', () => {
      if (!swapped) {
        swapped = true
        mat.map = vtex
        mat.needsUpdate = true
      }
    })
    const dx = Math.sin(yaw), dz = Math.cos(yaw)
    // Sleek floor-to-header pedestal rail for window totems (skipped for suspended ceiling menu screens!)
    if (floorPole) dbox(0.08, 3.35, 0.08, bezelMat, x - dx * 0.08, 1.98, z - dz * 0.08, yaw)
    dbox(w + 0.12, h + 0.12, 0.08, bezelMat, x - dx * 0.045, y, z - dz * 0.045, yaw)
    dbox(w + 0.04, 0.024, 0.028, trimMat, x - dx * 0.004, y + h / 2 + 0.048, z - dz * 0.004, yaw)
    dbox(w + 0.04, 0.024, 0.028, trimMat, x - dx * 0.004, y - h / 2 - 0.048, z - dz * 0.004, yaw)
    const screen = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    screen.position.set(x, y, z)
    screen.rotation.y = yaw
    screen.name = 'VideoReel / ' + relMp4
    g.add(screen)
    mediaScreens.push({
      video, src: ASSETS_URL + relMp4, shopZ: centerZ, x, z, dx, dz,
      loaded: false, playing: false,
    })
  }

  function loadArtMat(relPath, emit = 0.42, rough = 0.58) {
    const tex = texLoader.load(ASSETS_URL + relPath)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: emit,
      roughness: rough,
      metalness: 0.04,
      toneMapped: false,
    })
  }

  // Framed backlit art poster / lightbox helper (respects exact image aspect ratio)
  function artLightbox(relPath, w, h, x, y, z, yaw = 0, { frameMat = steelMat, glowMat = null, emit = 0.5, depth = 0.09, backPlate = false } = {}) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw)
    dbox(w + 0.10, h + 0.10, depth, frameMat, x - dx * (depth * 0.52), y, z - dz * (depth * 0.52), yaw)
    if (glowMat) {
      dbox(w + 0.06, 0.026, 0.026, glowMat, x, y + h / 2 + 0.055, z, yaw)
      dbox(w + 0.06, 0.026, 0.026, glowMat, x, y - h / 2 - 0.055, z, yaw)
    }
    const m = new T.Mesh(new T.PlaneGeometry(w, h), loadArtMat(relPath, emit))
    m.position.set(x, y, z)
    m.rotation.y = yaw
    m.name = 'ArtLightbox / ' + relPath
    g.add(m)
    if (backPlate) {
      dplane(w, h, obsidian, x - dx * (depth + 0.01), y, z - dz * (depth + 0.01), 0, yaw + Math.PI)
    }
    return m
  }

  const text = (c, label, x, y, size, max, color = cream, italic = false) => {
    c.font = (italic ? 'italic ' : '') + '900 ' + size + 'px Arial'
    c.fillStyle = color
    c.fillText(label, x, y, max)
  }
  function panel(w, h, x, y, z, yaw, draw, res = 1536, emit = 0.25) {
    const map = canvasTex(res, Math.round(res * h / w), draw)
    const mat = new T.MeshStandardMaterial({ map, roughness: 0.72, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: emit })
    const m = plane(g, w, h, mat, x, y, z, 0, yaw)
    return { map, mesh: m, mat }
  }
  function panelAlpha(w, h, x, y, z, yaw, draw, res = 1024) {
    const map = canvasTex(res, Math.round(res * h / w), draw)
    const mat = new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false })
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    m.position.set(x, y, z)
    m.rotation.y = yaw
    g.add(m)
    return { map, mesh: m }
  }
  function stripes(c, x, y, h, color, n = 7) {
    c.save(); c.translate(x, y); c.transform(1, 0, -0.36, 1, 0, 0); c.fillStyle = color
    for (let i = 0; i < n; i++) c.fillRect(36 * i, 0, 18, h)
    c.restore()
  }
  function paintSea(c, w, h) {
    const bg = c.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#0b242c'); bg.addColorStop(1, '#185854')
    c.fillStyle = bg; c.fillRect(0, 0, w, h)
    c.fillStyle = gold; c.beginPath(); c.arc(w * 0.82, h * 0.59, h * 0.39, 0, Math.PI * 2); c.fill()
    for (let i = 0; i < 16; i++) {
      const y = h * (0.56 + i * 0.035)
      c.strokeStyle = i % 3 ? '#117573' : '#46b99d'; c.lineWidth = h * 0.023; c.beginPath()
      c.moveTo(0, y + h * 0.45); c.bezierCurveTo(w * 0.63, y + h * 0.6, w * 0.59, y - h * 0.13, w, y + 0.1 * h); c.stroke()
    }
  }

  // Hexagonal ceiling LED ring builder (Fit Mart concept!)
  function hexLed(cx, cy, cz, radius = 0.92, mat = lampSoft) {
    const sides = 6
    const sideLen = 2 * radius * Math.sin(Math.PI / sides) + 0.045
    for (let i = 0; i < sides; i++) {
      const a = (i + 0.5) * (Math.PI * 2 / sides)
      const px = cx + Math.cos(a) * radius * Math.cos(Math.PI / sides)
      const pz = cz + Math.sin(a) * radius * Math.cos(Math.PI / sides)
      dbox(0.055, 0.045, sideLen, mat, px, cy, pz, -a)
    }
  }

  // ============================================================================
  // 1. BODY MECHANICS GYM — RECEPTION, UPPER FLOOR PBR ZONES & REAL 3D PROPS
  // ============================================================================
  // Luxury Equinox-caliber Body Mechanics Reception Hero Wall (replaces flat teal sea-sun banner!)
  box(g, 7.6, 3.52, 0.085, obsidian, 30, 1.79, -272.24)
  for (let i = 0; i < 47; i++) dbox(0.085, 3.45, 0.08, i % 3 ? matWalnutDark : steelMat, 26.29 + i * 0.16, 1.79, -272.33)
  artLightbox('gym_signs/reception-hero.jpg', 4.56, 2.02, 28.78, 2.24, -272.49, Math.PI, { frameMat: obsidian, glowMat: neonAmber, emit: 0.72, depth: 0.10 })
  for (let i = 0; i < 13; i++) dbox(0.055, 3.54, 0.065, matWalnutDark, 33.775, 1.78, -280.95 + i * 0.17)

  // Stairwell luxury champagne-gold illuminated rail + Nano Banana LEVEL 01 / TRAINING FLOOR wayfinding sign!
  for (let i = 0; i < 3; i++) {
    const bar = box(g, 7.84, 0.052, 0.042, i === 1 ? neonAmber : steelMat, 37.44, 3.30 + i * 0.125, -287.74)
    bar.rotation.z = Math.atan2(3.6, 13)
  }
  artLightbox('gym_signs/stair-wayfinding.jpg', 3.48, 1.14, 37.8, 5.05, -287.69, 0, { frameMat: obsidian, glowMat: neonAmber, emit: 0.74, depth: 0.08 })

  // Watermark-free Luxury Gold/Obsidian Lobby & Upper Floor Lightboxes!
  function lightbox(file, ratio, height, x, y, z, yaw = 0) {
    const w = height * ratio, dx = Math.sin(yaw), dz = Math.cos(yaw)
    dbox(w + 0.10, height + 0.10, 0.08, obsidian, x - dx * 0.047, y, z - dz * 0.047, yaw)
    dbox(w * 0.90, 0.020, 0.024, neonAmber, x, y + height / 2 + 0.036, z, yaw)
    dbox(w * 0.90, 0.020, 0.024, neonAmber, x, y - height / 2 - 0.036, z, yaw)
    const art = plane(g, w, height, printMaterial(file), x, y, z, 0, yaw)
    art.name = 'Club print / ' + file
  }
  lightbox('dynamic.jpg', 1, 1.94, 33.66, 1.94, -276.54, -Math.PI / 2)
  lightbox('lift.jpg', 736 / 1307, 1.94, 33.66, 1.94, -274.74, -Math.PI / 2)
  lightbox('squat.jpg', 600 / 900, 2.28, 28.0, 4.45, -287.71)
  lightbox('classic.jpg', 736 / 1307, 2.48, 42.84, 5.02, -287.65)
  lightbox('last-rep.jpg', 736 / 1258, 2.48, 44.54, 5.02, -287.65)

  // Warm-up marks along the edge of the training mat, clear of the racks.
  panel(5.9, .40, 43.2, 3.656, -274.35, 0, (c,w,h)=>{
    c.fillStyle='#161d21';c.fillRect(0,0,w,h)
    c.textAlign='center';c.textBaseline='middle'
    for(let i=0;i<3;i++){
      text(c,['01   MOBILITY','02   ACTIVATE','03   LIFT'][i],(i+.5)*w/3,h*.52,46,w*.27,'#ffce76')
    }
  },1536,.14).mesh.rotation.x=-Math.PI/2
  // Architectural column collars + ceiling beam uplights
  for (const z of [-284, -276]) for (const x of [40, 48]) {
    const accent = x === 40 ? trimYellow : teal
    box(g, 0.52, 0.14, 0.52, accent, x, 5.62, z)
    box(g, 0.51, 0.045, 0.51, lamp, x, 6.56, z)
  }

  // Real PBR gym zone mats
  const upY = 3.62
  plane(g, 11.4, 7.6, matRubberZone, 43.2, upY + 0.015, -278.5, -Math.PI / 2, 0)
  plane(g, 3.0, 14.2, matTrackZone, 52.5, upY + 0.016, -279.5, -Math.PI / 2, 0)
  for (let i = 0; i < 5; i++) {
    const z = -285.4 + i * 2.95
    for (const side of [-1, 1]) box(g, 2.25, 0.011, 0.027, teal, 52.58, 3.639, z + side * 1.02)
    const { mesh } = panel(0.85, 0.36, 51.72, 3.648, z, 0, (c, w, h) => {
      c.fillStyle = ink; c.fillRect(0, 0, w, h); text(c, '0' + (i + 1), 27, h * 0.82, 171, 240, mint, true); stripes(c, 274, 0, h, gold, 12)
    }, 512)
    mesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2)
  }
  // Keep the live window lanes board in the clear left sightline above treadmills 01–02.
  const {map: lanesBoard}=panel(4.65,1.32,53.78,6.32,-283.4,-Math.PI/2,()=>{},1024,.55)
  artLightbox('gym_signs/cardio-banner.jpg', 4.65, 1.32, 53.78, 6.32, -276.6, -Math.PI / 2, { frameMat: obsidian, glowMat: neonAmber, emit: 0.78, depth: 0.08 })

  // Luxury brushed-obsidian & champagne-gold live station occupancy display!
  const { map: screen } = panel(2.98, 1.27, 33.69, 2.04, -279.08, -Math.PI / 2, () => {}, 1024, 0.72)
  let previous = ''
  // A glass clock used to trigger a full transmission pass at the door.
  // Keep time on a small opaque display and upload just once per minute.
  const {map:clock}=panel(1.16,.36,43.69,6.75,-287.72,0,()=>{},384,.7)
  let lastMinute=-1
  function updateBoard(stations) {
    const minute=Math.floor(Date.now()/60000)
    if(minute!==lastMinute){
      lastMinute=minute
      const ist=new Date((minute+330)*60000).toISOString().slice(11,16)
      const c=clock.image.getContext('2d')
      c.fillStyle='#101416';c.fillRect(0,0,384,120)
      c.textAlign='center';c.textBaseline='middle'
      c.fillStyle='#ffe6b5';c.font='bold 83px monospace';c.fillText(ist,151,61)
      c.fillStyle='#efbd67';c.font='bold 28px sans-serif';c.fillText('IST',333,61)
      clock.needsUpdate=true
    }
    const count = stations.filter(s => !s.occupiedBy).length
    const lanes = stations.filter(s => s.type === 'treadmill' && !s.occupiedBy).length
    const cardio = ['elliptical','tread0','tread1','tread2','bike'].map(id=>stations.find(s=>s.id===id))
    const value = count + ' / ' + cardio.map(s=>Number(!!s?.occupiedBy)).join('')
    if (value === previous) return
    previous = value
    const lane=lanesBoard.image.getContext('2d')
    lane.fillStyle='#0d1117';lane.fillRect(0,0,1024,292)
    lane.fillStyle='#ecc780';lane.fillRect(0,0,1024,6);lane.fillRect(0,285,1024,6)
    lane.textAlign='center'
    text(lane,'WINDOW LANES    /    LIVE',512,70,44,945,'#fff4dc',true)
    cardio.forEach((station,i)=>{
      const x=108+i*202,color=station?.occupiedBy?'#edbc70':'#6ae0c6'
      text(lane,'0'+(i+1),x,173,82,175,'#ffffff')
      text(lane,station?.occupiedBy?'IN USE':'OPEN',x,235,33,180,color)
    })
    lanesBoard.needsUpdate=true
    const c = screen.image.getContext('2d')
    c.fillStyle = '#0b0e12'; c.fillRect(0, 0, 1024, 440)
    c.fillStyle = '#e8c676'; c.fillRect(0, 0, 1024, 8); c.fillRect(0, 432, 1024, 8)
    c.strokeStyle = 'rgba(232,198,118,0.22)'; c.lineWidth = 2; c.strokeRect(20, 20, 984, 400)
    text(c, 'LIVE   ·   TRAINING FLOOR', 52, 78, 38, 880, '#f0cc75')
    text(c, count + ' / ' + stations.length, 48, 250, 148, 485, '#ffffff', true)
    text(c, lanes + ' / 3', 596, 250, 148, 365, '#f0cc75', true)
    text(c, 'FREE STATIONS', 54, 334, 38, 468, '#b8c0c6')
    text(c, 'FREE TREADMILLS', 600, 334, 38, 376, '#b8c0c6')
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(52, 384, 920, 10)
    c.fillStyle = '#f0cc75'; c.fillRect(52, 384, 920 * count / stations.length, 10); screen.needsUpdate = true
  }

  // Custom Blender Gym Hero Props (indoor props use batched contact shadows to keep shadow passes fast)
  // Flank the dumbbell rack. Keep the landing open up to the crossover.
  for (const x of [37.75, 50.25]) {
    placeCustom(g, 'plate_tree', { x, y: upY, z: -273.1, ry: 0, castShadow: false })
    W.block(x, -273.1, 0.82, 0.8, 0, 1.5)
  }
  placeCustom(g, 'kettlebell_rack', { x: 34.7, y: upY, z: -273.3, ry: Math.PI / 2, castShadow: false })
  W.block(34.7, -273.3, 0.55, 1.65, 0, 1.0)
  placeCustom(g, 'locker_bank', { x: 28.0, y: 0.02, z: -287.42, ry: 0, castShadow: false })
  W.block(28.0, -287.42, 2.4, 0.56, 0, 2.1)

  placePH(g, 'potted_plant_01', { x: 30.8, y: 1.18, z: -274.8, fitHeight: 0.56, castShadow: false })
  placePH(g, 'potted_plant_01', { x: 26.4, y: 1.18, z: -274.8, fitHeight: 0.48, castShadow: false })
  placePH(g, 'potted_plant_04', { x: 53.0, y: upY, z: -272.7, fitHeight: 0.72, castShadow: false })
  placePH(g, 'modern_arm_chair_01', { x: 27.2, y: 0.02, z: -284.5, ry: Math.PI * 0.35, fitHeight: 0.86, castShadow: false })
  placePH(g, 'modern_coffee_table_01', { x: 28.4, y: 0.02, z: -284.6, fitHeight: 0.44, castShadow: false })
  placePH(g, 'ceramic_vase_01', { x: 28.4, y: 0.46, z: -284.6, fitHeight: 0.28, castShadow: false })

  const ductMat = paint(0x6c757c, 0, 0.36, 0.78)
  for (const x of [38.2, 46.2]) {
    box(g, 0.58, 0.32, 14.8, ductMat, x, 6.56, -280.0).castShadow = false
    for (const z of [-285.5, -280.0, -274.5]) {
      box(g, 0.64, 0.38, 0.06, darkMetal, x, 6.56, z).castShadow = false
      box(g, 0.04, 0.24, 0.04, darkMetal, x - 0.31, 6.82, z).castShadow = false
      box(g, 0.04, 0.24, 0.04, darkMetal, x + 0.31, 6.82, z).castShadow = false
    }
  }
  placePH(g, 'korean_fire_extinguisher_01', { x: 34.6, y: 0.02, z: -272.7, fitHeight: 0.62, castShadow: false })
  placePH(g, 'korean_fire_extinguisher_01', { x: 50.8, y: upY, z: -272.6, fitHeight: 0.62, castShadow: false })
  placePH(g, 'WetFloorSign_01', { x: 27.1, y: 0.02, z: -282.6, ry: 0.55, fitHeight: 0.62, castShadow: false })
  placePH(g, 'security_camera_01', { x: 26.5, y: 3.18, z: -272.6, ry: -Math.PI * 0.72, fitHeight: 0.26, castShadow: false })
  placePH(g, 'security_camera_01', { x: 53.6, y: 6.55, z: -287.3, ry: -Math.PI * 0.25, fitHeight: 0.26, castShadow: false })
  placePH(g, 'metal_trash_can', { x: 32.7, y: 0.02, z: -273.0, fitHeight: 0.68, castShadow: false })
  placePH(g, 'metal_trash_can', { x: 50.9, y: upY, z: -287.1, fitHeight: 0.68, castShadow: false })
  placePH(g, 'boombox', { x: 35.1, y: upY, z: -274.2, ry: Math.PI / 2, fitHeight: 0.34, castShadow: false })
  for (const x of [37.5, 43.5, 49.5]) {
    placePH(g, 'industrial_wall_sconce', { x, y: upY + 2.35, z: -287.80, ry: 0, fitHeight: 0.36, castShadow: false })
  }

  // ============================================================================
  // 2. COASTAL CAFÉ (z = -306) — 10/10 BLOG-LEVEL FLAGSHIP OVERHAUL!
  // ============================================================================
  {
    const z = -306
    // Architectural shell — warm polished terrazzo floor, rich espresso walls, dark timber ceiling
    box(g, 15, 0.14, 11, matTerrazzoCafe, 39, -0.052, z)
    box(g, 15, 0.24, 11.55, espresso, 39, 4.98, z)
    box(g, 0.25, 5, 11, matClayWall, 46.4, 2.5, z)

    // Subtle baked warm amber interior floor glow (0 extra dynamic PointLights = 0 shader stall & zero hotspot glare!)
    const cafeFloorGlow = canvasTex(512, 512, (c, w, h) => {
      const grad = c.createRadialGradient(w * 0.62, h * 0.5, 20, w * 0.62, h * 0.5, w * 0.48)
      grad.addColorStop(0, 'rgba(255,186,98,0.28)')
      grad.addColorStop(0.55, 'rgba(255,168,72,0.12)')
      grad.addColorStop(1, 'rgba(255,160,60,0)')
      c.fillStyle = grad; c.fillRect(0, 0, w, h)
    })
    const cafeGlowDecal = new T.Mesh(
      new T.PlaneGeometry(13.5, 9.8),
      new T.MeshBasicMaterial({ map: cafeFloorGlow, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    )
    cafeGlowDecal.rotation.x = -Math.PI / 2
    cafeGlowDecal.position.set(39, 0.022, z)
    g.add(cafeGlowDecal)

    // Dark walnut slatted ceiling louver beams + recessed warm linear LEDs
    for (let i = 0; i < 16; i++) {
      const bz = z - 4.95 + i * 0.66
      dbox(14.5, 0.14, 0.14, matWalnutDark, 39, 4.78, bz)
    }
    for (const lx of [34.0, 38.6, 43.2]) {
      for (const lz of [z - 2.6, z + 2.6]) {
        dbox(0.08, 0.032, 3.4, lampSoft, lx, 4.69, lz)
      }
    }

    // Full-width ribbed walnut slat back wall (x = 46.22) + warm cove glow top & bottom
    dbox(0.08, 4.86, 10.64, espresso, 46.26, 2.44, z)
    for (let i = 0; i < 66; i++) {
      const sz = z - 5.18 + i * 0.159
      dbox(0.06, 4.78, 0.075, i % 3 === 0 ? matWalnutDark : matWalnut, 46.20, 2.44, sz)
    }
    dbox(0.05, 0.045, 10.5, neonAmber, 46.16, 4.72, z)
    dbox(0.05, 0.038, 10.5, neonAmber, 46.16, 1.22, z)

    // Glowing hero neon sign directly on the walnut slats: coffee-cup icon + COASTAL CAFÉ + Good Food · Good Mood
    panelAlpha(6.4, 2.05, 46.12, 2.48, z, -Math.PI / 2, (c, w, h) => {
      c.clearRect(0, 0, w, h)
      // Subtle dark glass vignette halo behind letters for high contrast against walnut slats
      const rad = c.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.46)
      rad.addColorStop(0, 'rgba(30,14,6,0.55)'); rad.addColorStop(1, 'rgba(30,14,6,0)')
      c.fillStyle = rad; c.fillRect(0, 0, w, h)

      // Neon coffee cup icon with steam wisps
      c.save()
      c.translate(w * 0.5, 106)
      c.strokeStyle = '#ffdf9a'; c.shadowColor = '#ff9c33'; c.shadowBlur = 24; c.lineWidth = 7; c.lineCap = 'round'
      c.beginPath(); c.moveTo(-42, -16); c.lineTo(-34, 28); c.quadraticCurveTo(0, 44, 34, 28); c.lineTo(42, -16); c.closePath(); c.stroke()
      c.beginPath(); c.arc(44, 6, 14, -Math.PI * 0.45, Math.PI * 0.45); c.stroke()
      c.beginPath(); c.moveTo(-54, 40); c.lineTo(54, 40); c.stroke()
      for (const sx of [-18, 0, 18]) {
        c.beginPath(); c.moveTo(sx, -28); c.bezierCurveTo(sx - 8, -42, sx + 8, -54, sx, -68); c.stroke()
      }
      c.restore()

      // Main neon wordmark
      c.save()
      c.textAlign = 'center'
      c.font = '900 128px Arial'
      c.fillStyle = '#fff9ec'
      c.shadowColor = '#ffa43d'
      c.shadowBlur = 30
      c.fillText('COASTAL CAFÉ', w * 0.5, 290)
      c.font = 'italic 700 44px Georgia, serif'
      c.fillStyle = '#ffe1a6'
      c.shadowBlur = 18
      c.fillText('—  Good Food  ·  Good Mood  —', w * 0.5, 355)
      c.restore()
    }, 1408)

    // Side structural walls + wide daylight windows + warm trim
    for (const k of [-1, 1]) {
      const wall = z + k * 5.4
      for (const [x, w] of [[31.93, 0.86], [43.4, 6.2]]) box(g, w, 5, 0.22, matStucco, x, 2.5, wall)
      box(g, 7.94, 0.65, 0.22, matWalnutDark, 36.33, 0.325, wall)
      box(g, 7.94, 1.31, 0.22, matStucco, 36.33, 4.345, wall)
      box(g, 7.94, 3.04, 0.05, glassMat, 36.33, 2.17, wall)
      for (let j = 0; j < 5; j++) box(g, 0.082, 3.12, 0.21, espresso, 32.37 + j * 1.98, 2.17, wall)

      // Storefront framing & glazing
      for (let i = 0; i < 2; i++) box(g, 0.22, 3.15, 0.07, clay, 31.33, 1.58, z + k * (1.97 + i * 1.72))
      box(g, 0.15, 3.12, 4.24, glassMat, 31.56, 1.56, z + k * 3.24)
      box(g, 0.22, 3.14, 0.16, espresso, 31.45, 1.57, z + k * 1.09)
      for (let i = 0; i < 5; i++) box(g, 0.26, 4.84, 0.09, clay, 31.3, 2.45, z + k * (4.6 + i * 0.18))
      for (let i = 0; i < 2; i++) box(g, 0.13, 3, 0.08, espresso, 31.42, 1.5, z + k * (2.35 + i * 1.26))

      // Densely curated back-wall walnut display shelves — grouped clusters with zero awkward gaps!
      const shelfZ = z + k * 4.96
      const yawIn = k < 0 ? 0 : Math.PI
      dbox(4.9, 1.0, 0.59, matWalnutDark, 43.08, 0.515, shelfZ)
      W.block(43.08, shelfZ, 4.9, 0.68, 0, 1.6)
      for (let j = 0; j < 3; j++) {
        const h = 1.05 + j * 0.52
        dbox(4.96, 0.06, 0.64, matWalnut, 43.08, h, shelfZ)
        dbox(4.84, 0.022, 0.032, neonAmber, 43.08, h - 0.038, shelfZ - k * 0.28)
        // Tight curated merchandise cadence (every 0.56 m — 8 grouped items per shelf, zero awkward gaps!)
        for (let sx = -2.0; sx <= 2.02; sx += 0.56) {
          const idx = Math.round((sx + 2.0) / 0.56)
          const gx = 43.08 + sx
          const gz = shelfZ + (idx % 2 === 0 ? -0.06 : 0.06)
          if (k < 0) {
            // North/Left bay = COFFEE & TEA goods (jars, tins, thermos pitchers, tea sets)
            const pick = (j * 2 + idx) % 4
            if (pick === 0) placePH(g, 'russian_food_cans_01', { x: gx, y: h + 0.03, z: gz, fitHeight: 0.22, castShadow: false })
            else if (pick === 1) placePH(g, 'modified_thermos', { x: gx, y: h + 0.03, z: gz, fitHeight: 0.26, castShadow: false })
            else if (pick === 2) placePH(g, 'ceramic_vase_01', { x: gx, y: h + 0.03, z: gz, fitHeight: 0.24, tint: idx % 3 ? 0xc27b4e : 0xe6d6c3, castShadow: false })
            else placePH(g, 'vintage_electric_kettle', { x: gx, y: h + 0.03, z: gz, ry: yawIn, fitHeight: 0.22, castShadow: false })
          } else {
            // South/Right bay = BAKERY & TREATS (artisan croissants, cakes, tea sets, ceramic jars!)
            const pick = (j + idx) % 4
            if (pick === 0) placePH(g, 'croissant', { x: gx, y: h + 0.03, z: gz, ry: idx * 0.6, fitHeight: 0.10, castShadow: false })
            else if (pick === 1) placePH(g, 'carrot_cake', { x: gx, y: h + 0.03, z: gz, fitHeight: 0.15, castShadow: false })
            else if (pick === 2) placePH(g, 'strawberry_chocolate_cake', { x: gx, y: h + 0.03, z: gz, fitHeight: 0.15, castShadow: false })
            else placePH(g, 'tea_set_01', { x: gx, y: h + 0.03, z: gz, fitHeight: 0.20, castShadow: false })
          }
        }
      }
      // Lush small potted plants grounded cleanly ON the top shelf ledge (zero floating mid-air pots!)
      for (const sx of [-1.95, 1.95]) {
        placePH(g, 'potted_plant_01', { x: 43.08 + sx, y: 2.12, z: shelfZ, fitHeight: 0.42, castShadow: false })
      }
      panel(4.88, 0.52, 43.08, 2.98, z + k * 5.23, yawIn, (c, w, h) => {
        c.fillStyle = '#24140d'; c.fillRect(0, 0, w, h)
        c.strokeStyle = '#ffbf5e'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16)
        c.textAlign = 'center'; c.textBaseline = 'middle'
        text(c, k < 0 ? 'COFFEE   ·   TEA   ·   BREW BAR' : 'ARTISAN BAKERY   ·   FRESH BAKES', w * 0.5, h * 0.52, 46, w - 64, '#ffe3a8')
      }, 1024, 0.72)

      // Upper gallery wall above windows (x = 34..40, y = 4.18) with Food snaps & editorial coffee photos
      const galleryFiles = k < 0
        ? [['cafe/gallery-filter-coffee.jpg', 0.62, 0.92, 34.9], ['cafe/snap-iced-coffee.jpg', 0.62, 0.92, 36.6], ['cafe/gallery-bakery.jpg', 0.62, 0.92, 38.3]]
        : [['cafe/snap-pizza-fries.jpg', 0.54, 0.94, 34.9], ['cafe/snap-cafe-art.jpg', 0.68, 0.90, 36.6], ['cafe/gallery-bakery.jpg', 0.62, 0.92, 38.3]]
      for (const [file, pw, ph, px] of galleryFiles) {
        artLightbox(file, pw, ph, px, 4.28, z + k * 5.24, yawIn, { frameMat: espresso, emit: 0.36, depth: 0.05 })
      }

      // Interior seating rows: flanking round wooden tables with woven rattan pendants + glowing amber candles!
      for (let i = 0; i < 3; i++) {
        const x = 33.4 + i * 3.05
        const tz = z + k * 3.12
        if (i === 0) {
          // Corner lounge sofa tinted rich charcoal-slate (matches warm walnut café interior!)
          placeCustom(g, 'lounge_sofa', {
            x: 33.35, y: 0.02, z: z + k * 4.12, ry: k < 0 ? 0 : Math.PI, scale: 0.96,
            onReady: h => h.traverse(o => { if (o.isMesh && o.material?.name === 'SlateFabric') { o.material = o.material.clone(); o.material.color.setHex(0x252c36) } })
          })
          placePH(g, 'round_wooden_table_01', { x: 33.35, y: 0.02, z: z + k * 2.86, fitHeight: 0.62 })
          placeCustom(g, 'table_candle', { x: 33.35, y: 0.64, z: z + k * 2.86, scale: 1.05, castShadow: false })
          W.block(33.35, z + k * 3.5, 2.05, 1.85, 0, 0.90)
        } else {
          placePH(g, 'round_wooden_table_01', { x, y: 0.02, z: tz, fitHeight: 0.76 })
          for (const side of [-1, 1]) {
            placePH(g, 'dining_chair_02', { x: x + side * 0.74, y: 0.02, z: tz, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, fitHeight: 0.86 })
          }
          placeCustom(g, 'table_candle', { x: x + 0.14, y: 0.78, z: tz + 0.08, scale: 1.05, castShadow: false })
          placePH(g, i === 1 ? 'tea_set_01' : 'croissant', { x: x - 0.15, y: 0.78, z: tz - 0.05, fitHeight: i === 1 ? 0.19 : 0.09, castShadow: false })
          W.block(x, tz, 2.30, 1.35, 0, 0.94)
        }
        // Signature woven rattan dome pendant lamp suspended on sleek rod over every table!
        const lampZ = i === 0 ? z + k * 2.86 : tz
        dbox(0.022, 1.48, 0.022, espresso, x, 4.02, lampZ)
        placeCustom(g, 'woven_pendant', { x, y: 2.75, z: lampZ, scale: 1.05, castShadow: false })
      }
    }

    // LEFT ENTRANCE WALL (North, z - 5.14): Full-height "Life Better with Coffee" lightbox + vertical live coffee reel!
    artLightbox('cafe/life-better-coffee.jpg', 1.62, 2.43, 33.15, 1.88, z - 5.08, 0, { frameMat: espresso, glowMat: neonAmber, emit: 0.62, backPlate: true })
    addVideoScreen('cafe/reel-coffee.mp4', 'cafe/reel-coffee-poster.jpg', 0.92, 1.64, 39.25, 1.85, z - 5.18, 0, z, espresso, neonAmber)

    // RIGHT ENTRANCE WALL (South, z + 5.14): Full-height "Good Vibes Only" sunset lightbox + glowing neon food icon strip + live pizza reel!
    artLightbox('cafe/good-vibes-only.jpg', 1.62, 2.43, 33.15, 1.88, z + 5.08, Math.PI, { frameMat: espresso, glowMat: neonAmber, emit: 0.68, backPlate: true })
    addVideoScreen('cafe/reel-pizza.mp4', 'cafe/reel-pizza-poster.jpg', 0.92, 1.64, 39.25, 1.85, z + 5.18, Math.PI, z, espresso, neonAmber)

    // Glowing amber neon food-icon vertical totem flanking "Good Vibes Only" (matches Concept B right strip!)
    panelAlpha(0.76, 2.48, 34.48, 1.88, z + 5.08, Math.PI, (c, w, h) => {
      c.fillStyle = '#1b0f08'; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffbe66'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24)
      c.strokeStyle = '#ffe2a6'; c.shadowColor = '#ff9824'; c.shadowBlur = 22; c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round'
      const cx = w * 0.5
      // 1. Coffee cup icon
      c.save(); c.translate(cx, h * 0.14)
      c.beginPath(); c.moveTo(-40, -16); c.lineTo(-32, 34); c.lineTo(32, 34); c.lineTo(40, -16); c.closePath(); c.stroke()
      c.beginPath(); c.arc(44, 10, 14, -1.2, 1.2); c.stroke()
      c.beginPath(); c.moveTo(-14, -30); c.lineTo(-8, -50); c.moveTo(12, -30); c.lineTo(18, -50); c.stroke()
      c.restore()
      // 2. Burger icon
      c.save(); c.translate(cx, h * 0.38)
      c.beginPath(); c.arc(0, -4, 48, Math.PI, 0); c.closePath(); c.stroke()
      c.beginPath(); c.moveTo(-54, 12); c.lineTo(54, 12); c.moveTo(-48, 28); c.lineTo(48, 28); c.stroke()
      c.beginPath(); c.moveTo(-48, 28); c.quadraticCurveTo(0, 46, 48, 28); c.stroke()
      c.restore()
      // 3. Pizza slice icon
      c.save(); c.translate(cx, h * 0.62)
      c.beginPath(); c.moveTo(0, -48); c.lineTo(46, 38); c.lineTo(-46, 38); c.closePath(); c.stroke()
      c.beginPath(); c.arc(-8, 12, 7, 0, 7); c.stroke()
      c.beginPath(); c.arc(14, 2, 7, 0, 7); c.stroke()
      c.restore()
      // 4. Iced drink + straw icon
      c.save(); c.translate(cx, h * 0.86)
      c.beginPath(); c.moveTo(-34, -22); c.lineTo(-26, 44); c.lineTo(26, 44); c.lineTo(34, -22); c.closePath(); c.stroke()
      c.beginPath(); c.moveTo(-40, -22); c.lineTo(40, -22); c.moveTo(8, -22); c.lineTo(26, -54); c.stroke()
      c.restore()
    }, 320)

    // Back-wall flanking editorial posters next to the main neon wordmark (matches Concept B!)
    artLightbox('cafe/gallery-filter-coffee.jpg', 0.92, 1.38, 46.12, 2.38, z - 4.02, -Math.PI / 2, { frameMat: espresso, emit: 0.42 })
    artLightbox('cafe/snap-pizza-fries.jpg', 0.84, 1.48, 46.12, 2.38, z + 4.02, -Math.PI / 2, { frameMat: espresso, emit: 0.46 })

    // Suspended overhead MENU TRIPTYCH centered high above counter (COFFEE | LIVE FOOD REEL | SNACKS)
    // Steel hanger rods connect cleanly behind the top bezel edges — ZERO overlap across menu text!
    const menuX = 42.65, menuY = 3.58
    for (const tz of [z - 2.68, z - 1.42, z - 0.36, z + 0.36, z + 1.42, z + 2.68]) {
      dbox(0.025, 0.50, 0.025, espresso, menuX + 0.06, 4.58, tz)
    }
    artLightbox('cafe/menu-coffee.jpg', 2.02, 1.51, menuX, menuY, z - 2.05, -Math.PI / 2, { frameMat: espresso, glowMat: neonAmber, emit: 0.72, depth: 0.10, backPlate: true })
    addVideoScreen('cafe/reel-food.mp4', 'cafe/reel-food-poster.jpg', 0.88, 1.56, menuX, menuY, z, -Math.PI / 2, z, espresso, neonAmber, false)
    artLightbox('cafe/menu-snacks.jpg', 2.02, 1.51, menuX, menuY, z + 2.05, -Math.PI / 2, { frameMat: espresso, glowMat: neonAmber, emit: 0.72, depth: 0.10, backPlate: true })

    // Grounded potted plants beside counter corners (removed floating ceiling vine pots!)
    for (const [vx, vz] of [[34.2, z - 4.75], [34.2, z + 4.75]]) {
      placePH(g, 'potted_plant_04', { x: vx, y: 0.02, z: vz, fitHeight: 0.86, castShadow: false })
    }

    // Shopfront header & awning canopy
    box(g, 0.55, 1.84, 10.9, espresso, 31.61, 4, z)
    box(g, 1.86, 0.17, 11.6, clay, 30.76, 3.1, z)
    dbox(0.07, 0.044, 11.56, neonAmber, 29.82, 3.06, z)

    // Main service counter (honed Carrara marble top + fluted walnut slats + glowing warm LED lip!)
    box(g, 1.1, 1.07, 7.6, matWalnutDark, 43.26, 0.53, z); W.block(43.26, z, 1.1, 7.6, 0, 1.1)
    box(g, 1.24, 0.075, 7.8, matMarble, 43.26, 1.1, z)
    for (let i = 0; i < 48; i++) dbox(0.036, 0.94, 0.062, i % 2 ? sand : matWalnut, 42.69, 0.57, z - 3.69 + i * 0.157)
    dbox(0.04, 0.028, 7.74, neonAmber, 42.64, 1.045, z)
    dbox(0.04, 0.028, 7.74, neonAmber, 42.64, 0.06, z)

    // Order and pickup markers on the guest-facing side of the registers.
    for(const side of [-1,1]){
      panel(.49,.31,43.205,1.38,z+side*1.15,-Math.PI/2,(c,w,h)=>{
        c.fillStyle='#132922';c.fillRect(0,0,w,h)
        c.textAlign='center'
        text(c,'COASTAL  /  CAFÉ',w/2,80,33,435,'#e5b581')
        text(c,side<0?'ORDER':'PICK UP',w/2,203,85,449,'#fff4dc')
        c.fillStyle='#e5b581';c.fillRect(110,252,292,4)
      },512,.5)
    }
    // Countertop POS register terminals
    for (const k of [-1, 1]) {
      dbox(0.25, 0.13, 0.33, steelMat, 43.24, 1.19, z + k * 1.15)
      dbox(0.06, 0.35, 0.52, steelMat, 43.24, 1.38, z + k * 1.15)
    }

    // Hero Blender espresso bar + curved glass pastry case stocked with real scanned cakes & croissants!
    placeCustom(g, 'espresso_bar', { x: 43.18, y: 1.14, z: z - 2.65, ry: -Math.PI / 2, scale: 1.05 })
    // Grounded walnut serving tray anchoring the kettle and porcelain tea service
    dbox(0.88, 0.025, 1.54, matWalnutDark, 43.18, 1.152, z + 0.48)
    dbox(0.90, 0.018, 0.03, neonAmber, 43.18, 1.168, z - 0.29)
    dbox(0.90, 0.018, 0.03, neonAmber, 43.18, 1.168, z + 1.25)
    placePH(g, 'vintage_electric_kettle', { x: 43.14, y: 1.165, z: z + 0.04, ry: -Math.PI / 2, fitHeight: 0.28, castShadow: false })
    placePH(g, 'tea_set_01', { x: 43.22, y: 1.165, z: z + 0.72, fitHeight: 0.21, castShadow: false })
    placeCustom(g, 'pastry_case', { x: 43.08, y: 1.14, z: z + 2.55, ry: -Math.PI / 2, scale: 1.0, castShadow: false })
    placePH(g, 'carrot_cake', { x: 43.08, y: 1.32, z: z + 2.25, fitHeight: 0.14, castShadow: false })
    placePH(g, 'strawberry_chocolate_cake', { x: 43.08, y: 1.32, z: z + 2.85, fitHeight: 0.14, castShadow: false })
    placePH(g, 'croissant', { x: 43.08, y: 1.54, z: z + 2.15, fitHeight: 0.09, castShadow: false })
    placePH(g, 'croissant', { x: 43.08, y: 1.54, z: z + 2.55, ry: 0.7, fitHeight: 0.09, castShadow: false })
    placePH(g, 'croissant', { x: 43.08, y: 1.54, z: z + 2.95, ry: 1.4, fitHeight: 0.09, castShadow: false })
    for (const k of [-1, 1]) placePH(g, 'bar_chair_round_01', { x: 41.95, y: 0.02, z: z + k * 2.1, fitHeight: 0.72, castShadow: false })

    // Lush potted ceramic palms (Blender custom planter_palm.glb — visible white ceramic pots, zero bare roots!)
    placeCustom(g, 'planter_palm', { x: 32.15, y: 0.02, z: z - 4.45, scale: 1.25, castShadow: false })
    placeCustom(g, 'planter_palm', { x: 32.15, y: 0.02, z: z + 4.45, scale: 1.25, castShadow: false })
    placeCustom(g, 'planter_palm', { x: 45.2, y: 0.02, z: z + 4.15, scale: 1.15, castShadow: false })
    placeCustom(g, 'planter_palm', { x: 45.2, y: 0.02, z: z - 4.15, scale: 1.15, castShadow: false })
    placePH(g, 'metal_trash_can', { x: 40.35, y: 0.02, z: z - 4.55, fitHeight: 0.62, castShadow: false })

    // Exterior Café entrance: standalone custom walnut A-frame chalkboard with "Welcome to Coastal Café" + CoffeeCart + patio terrace!
    const cboard = new T.Group()
    cboard.position.set(29.85, 0.02, z + 2.55)
    cboard.rotation.y = -Math.PI / 2 + 0.22
    const cwood = new T.Mesh(new T.BoxGeometry(0.72, 1.14, 0.06), matWalnutDark)
    cwood.position.set(0, 0.58, 0.14); cwood.rotation.x = -0.14; cwood.castShadow = true; cboard.add(cwood)
    const cback = new T.Mesh(new T.BoxGeometry(0.72, 1.14, 0.06), matWalnutDark)
    cback.position.set(0, 0.58, -0.14); cback.rotation.x = 0.14; cback.castShadow = true; cboard.add(cback)
    const cface = new T.Mesh(new T.PlaneGeometry(0.62, 0.94), loadArtMat('cafe/chalkboard-welcome.jpg', 0.42))
    cface.position.set(0, 0.60, 0.175); cface.rotation.x = -0.14; cboard.add(cface)
    const cfaceB = new T.Mesh(new T.PlaneGeometry(0.62, 0.94), loadArtMat('cafe/chalkboard-welcome.jpg', 0.42))
    cfaceB.position.set(0, 0.60, -0.175); cfaceB.rotation.set(0.14, Math.PI, 0); cboard.add(cfaceB)
    g.add(cboard)
    placePH(g, 'CoffeeCart_01', { x: 28.6, y: 0.02, z: z - 4.6, ry: -Math.PI / 2, fitHeight: 1.18 })
    for (const pz of [z - 1.85, z + 1.85]) {
      placePH(g, 'outdoor_table_chair_set_01', { x: 26.8, y: 0.02, z: pz, ry: Math.PI / 2, fitHeight: 0.88 })
    }

    // Storefront awning downlights & glowing exterior fascia
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) cyl(g, 0.09, 0.09, 0.028, lampSoft, 30.5, 3, z + side * (0.65 + i * 1.1), 12)
    }
    panel(10.34, 1.58, 31.29, 4, z, -Math.PI / 2, (c, w, h) => {
      c.fillStyle = '#2d160e'; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffbf5e'; c.lineWidth = 8; c.strokeRect(16, 16, w - 32, h - 32)
      c.textBaseline = 'middle'; c.textAlign = 'left'
      text(c, 'COASTAL CAFÉ', 164, h * 0.52, 124, 724, '#fff7e6')
      text(c, 'GOOD FOOD · GOOD MOOD / ECR', 938, h * 0.52, 26, 435, gold)
    }, 1536, 0.62)
  }

  // ============================================================================
  // 3. FIT MART (z = -254) — 10/10 ELECTRIC CYAN FLAGSHIP STORE OVERHAUL!
  // ============================================================================
  {
    const z = -254
    // Architectural shell — polished dark slate terrazzo floor, deep obsidian interior walls
    box(g, 15, 0.14, 11, matTerrazzoMart, 39, -0.052, z)
    box(g, 15, 0.24, 11.55, obsidian, 39, 4.98, z)
    box(g, 0.25, 5, 11, matGreyWall, 46.4, 2.5, z)

    // Subtle baked electric cyan interior floor glow (0 extra dynamic PointLights = blazing 60 FPS!)
    const fmFloorGlow = canvasTex(512, 512, (c, w, h) => {
      const grad = c.createRadialGradient(w * 0.66, h * 0.5, 16, w * 0.66, h * 0.5, w * 0.46)
      grad.addColorStop(0, 'rgba(30,230,255,0.24)')
      grad.addColorStop(0.55, 'rgba(20,180,220,0.10)')
      grad.addColorStop(1, 'rgba(20,180,220,0)')
      c.fillStyle = grad; c.fillRect(0, 0, w, h)
    })
    const fmGlowDecal = new T.Mesh(
      new T.PlaneGeometry(13.5, 9.8),
      new T.MeshBasicMaterial({ map: fmFloorGlow, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    )
    fmGlowDecal.rotation.x = -Math.PI / 2
    fmGlowDecal.position.set(39, 0.022, z)
    g.add(fmGlowDecal)

    // Matte obsidian ribbed ceiling + signature glowing HEXAGONAL LED rings + linear strips
    for (let i = 0; i < 16; i++) {
      dbox(14.5, 0.10, 0.12, steelMat, 39, 4.78, z - 4.95 + i * 0.66)
    }
    hexLed(42.2, 4.65, z - 1.15, 0.92, lampSoft)
    hexLed(42.2, 4.65, z + 1.15, 0.92, lampSoft)
    hexLed(38.4, 4.65, z, 0.96, neonCyan)
    for (const lx of [34.2, 37.5, 44.2]) {
      for (const lz of [z - 3.3, z + 3.3]) {
        dbox(2.1, 0.036, 0.06, lampSoft, lx, 4.68, lz)
      }
    }
    // Industrial matte-black bowl pendants above service counter (raised high to keep mural & benefits text clear!)
    for (const lz of [z - 2.3, z, z + 2.3]) {
      dbox(0.025, 0.65, 0.025, steelMat, 42.9, 4.44, lz)
      placePH(g, 'hanging_industrial_lamp', { x: 42.9, y: 3.68, z: lz, fitHeight: 0.48, castShadow: false })
    }

    // Hero widescreen athlete mural behind counter + glowing flexing emblem & FIT MART / STRONGER YOU overlay!
    artLightbox('fitmart/hero-mural.jpg', 6.8, 3.82, 46.21, 2.74, z - 1.35, -Math.PI / 2, { frameMat: obsidian, emit: 0.56, depth: 0.05 })
    panelAlpha(4.8, 1.95, 46.12, 2.98, z - 0.15, -Math.PI / 2, (c, w, h) => {
      c.clearRect(0, 0, w, h)
      // Glowing cyan flexing bicep/athlete silhouette emblem centered cleanly above FIT MART
      c.save(); c.translate(w * 0.5, 92)
      c.fillStyle = '#1ee6ff'; c.shadowColor = '#1ee6ff'; c.shadowBlur = 24
      // Head + broad torso + double flexing arms
      c.beginPath(); c.arc(0, -34, 18, 0, Math.PI * 2); c.fill()
      c.beginPath(); c.moveTo(-42, 42); c.lineTo(-34, -8); c.lineTo(34, -8); c.lineTo(42, 42); c.closePath(); c.fill()
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(s * 30, -2); c.lineTo(s * 68, -4); c.lineTo(s * 84, -44); c.lineTo(s * 62, -52); c.lineTo(s * 48, -18); c.lineTo(s * 26, -12); c.closePath(); c.fill()
        c.beginPath(); c.arc(s * 62, -54, 13, 0, Math.PI * 2); c.fill()
      }
      c.restore()
      c.textAlign = 'center'
      c.font = 'italic 900 148px Arial'
      c.fillStyle = '#f5fcff'
      c.shadowColor = '#1ee6ff'; c.shadowBlur = 28
      c.fillText('FIT MART', w * 0.5, 250)
      c.font = '800 54px Arial'
      c.fillStyle = '#3ef0ff'
      c.shadowBlur = 20
      c.fillText('—  STRONGER YOU  —', w * 0.5, 326)
    }, 1024)

    // Right-side backlit cyan neon benefits board positioned cleanly ABOVE beverage chiller (all 4 rows visible!)
    panel(2.42, 2.52, 46.16, 3.28, z + 3.25, -Math.PI / 2, (c, w, h) => {
      c.fillStyle = '#09121a'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#1ee6ff'; c.fillRect(0, 0, 10, h); c.fillRect(w - 10, 0, 10, h)
      const items = [
        ['Build Muscle', 'db'],
        ['Boost Energy', 'bolt'],
        ['Stay Healthy', 'heart'],
        ['Be Fit', 'run'],
      ]
      items.forEach(([label, kind], i) => {
        const y = h * (0.14 + i * 0.24)
        c.save()
        c.translate(96, y)
        c.strokeStyle = '#2cf2ff'; c.fillStyle = '#2cf2ff'; c.shadowColor = '#1ee6ff'; c.shadowBlur = 16; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round'
        if (kind === 'db') {
          c.beginPath(); c.moveTo(-30, 0); c.lineTo(30, 0); c.stroke()
          c.fillRect(-40, -20, 14, 40); c.fillRect(26, -20, 14, 40)
        } else if (kind === 'bolt') {
          c.beginPath(); c.moveTo(8, -28); c.lineTo(-18, 4); c.lineTo(2, 4); c.lineTo(-8, 30); c.lineTo(22, -4); c.lineTo(2, -4); c.closePath(); c.fill()
        } else if (kind === 'heart') {
          c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(-36, 0, -36, -28, 0, -8); c.bezierCurveTo(36, -28, 36, 0, 0, 22); c.stroke()
        } else {
          c.beginPath(); c.arc(8, -20, 8, 0, Math.PI * 2); c.fill()
          c.beginPath(); c.moveTo(6, -10); c.lineTo(-6, 8); c.lineTo(12, 24); c.moveTo(-6, 8); c.lineTo(-22, 22); c.moveTo(-2, -2); c.lineTo(22, -2); c.stroke()
        }
        c.restore()
        c.fillStyle = '#f2fbff'; c.shadowBlur = 0; c.textBaseline = 'middle'; c.font = '800 50px Arial'
        c.fillText(label, 174, y, w - 196)
        if (i < 3) { c.fillStyle = 'rgba(30,230,255,0.22)'; c.fillRect(42, y + 66, w - 84, 3) }
      })
    }, 640, 0.85)

    // Side structural walls + wide windows + illuminated retail bays!
    for (const k of [-1, 1]) {
      const wall = z + k * 5.4
      const yawIn = k < 0 ? 0 : Math.PI
      for (const [x, w] of [[31.93, 0.86], [43.4, 6.2]]) box(g, w, 5, 0.22, matStuccoDark, x, 2.5, wall)
      box(g, 7.94, 0.65, 0.22, obsidian, 36.33, 0.325, wall)
      box(g, 7.94, 1.31, 0.22, matStuccoDark, 36.33, 4.345, wall)
      box(g, 7.94, 3.04, 0.05, glassMat, 36.33, 2.17, wall)
      for (let j = 0; j < 5; j++) box(g, 0.082, 3.12, 0.21, steelMat, 32.37 + j * 1.98, 2.17, wall)

      // Storefront framing & glazing
      for (let i = 0; i < 2; i++) box(g, 0.22, 3.15, 0.07, teal, 31.33, 1.58, z + k * (1.97 + i * 1.72))
      box(g, 0.15, 3.12, 4.24, glassMat, 31.56, 1.56, z + k * 3.24)
      box(g, 0.22, 3.14, 0.16, steelMat, 31.45, 1.57, z + k * 1.09)
      for (let i = 0; i < 5; i++) box(g, 0.26, 4.84, 0.09, teal, 31.3, 2.45, z + k * (4.6 + i * 0.18))
      for (let i = 0; i < 2; i++) box(g, 0.13, 3, 0.08, steelMat, 31.42, 1.5, z + k * (2.35 + i * 1.26))

      const shelfZ = z + k * 4.96
      dbox(4.9, 1.0, 0.59, obsidian, 43.08, 0.515, shelfZ)
      W.block(43.08, shelfZ, 4.9, 0.68, 0, 1.6)
      // Vertical glowing cyan edge strips framing each retail bay
      dbox(0.05, 3.1, 0.06, neonCyan, 40.62, 1.65, shelfZ - k * 0.28)
      dbox(0.05, 3.1, 0.06, neonCyan, 45.54, 1.65, shelfZ - k * 0.28)

      if (k < 0) {
        // NORTH (LEFT) BAY: Illuminated PROTEIN wall full of stacked Blender supplement tubs!
        for (let j = 0; j < 3; j++) {
          const h = 1.05 + j * 0.52
          dbox(4.94, 0.06, 0.64, shelfMat, 43.08, h, shelfZ)
          dbox(4.86, 0.024, 0.036, lampSoft, 43.08, h - 0.038, shelfZ - k * 0.29)

        }
        panel(4.88, 0.54, 43.08, 2.98, z + k * 5.23, yawIn, (c, w, h) => {
          c.fillStyle = '#081b24'; c.fillRect(0, 0, w, h)
          c.fillStyle = '#1ee6ff'; c.fillRect(0, h - 8, w, 8)
          c.textAlign = 'center'; c.textBaseline = 'middle'
          text(c, 'PROTEIN   ·   WHEY   ·   CREATINE', w * 0.5, h * 0.48, 48, w - 64, '#f4fcff')
        }, 1024, 0.85)
      } else {
        // SOUTH (RIGHT) BAY: Split SUPPLEMENTS shelves (East) + FITNESS GEAR hanging apparel rack (West)!
        dbox(2.15, 0.06, 0.64, shelfMat, 44.45, 1.05, shelfZ)
        dbox(2.15, 0.06, 0.64, shelfMat, 44.45, 1.57, shelfZ)
        dbox(2.15, 0.06, 0.64, shelfMat, 44.45, 2.09, shelfZ)
        for (const h of [1.05, 1.57, 2.09]) {
          dbox(2.08, 0.022, 0.032, neonCyan, 44.45, h - 0.038, shelfZ - k * 0.29)

        }
        // Lower gear ledge + Blender custom APPAREL RACK with 3 draped athletic t-shirts!
        dbox(2.65, 0.06, 0.64, shelfMat, 41.95, 1.05, shelfZ)
        dbox(2.58, 0.024, 0.032, lampSoft, 41.95, 2.48, shelfZ - k * 0.28)
        placeCustom(g, 'apparel_rack', { x: 41.95, y: 1.42, z: shelfZ, ry: Math.PI, scale: 1.02, castShadow: false })
        for (const gx of [41.1, 41.9, 42.7]) {
          placePH(g, gx === 41.9 ? 'modified_thermos' : 'plastic_bottle_gallon', { x: gx, y: 1.08, z: shelfZ, fitHeight: 0.30, castShadow: false })
        }
        panel(4.88, 0.54, 43.08, 2.98, z + k * 5.23, yawIn, (c, w, h) => {
          c.fillStyle = '#081b24'; c.fillRect(0, 0, w, h)
          c.fillStyle = '#1ee6ff'; c.fillRect(0, h - 8, w, 8)
          c.textAlign = 'center'; c.textBaseline = 'middle'
          text(c, 'FITNESS GEAR', w * 0.27, h * 0.48, 46, 460, '#f4fcff')
          c.fillStyle = '#1ee6ff'; c.fillRect(w * 0.53, 18, 4, h - 38)
          text(c, 'SUPPLEMENTS', w * 0.76, h * 0.48, 46, 440, '#6ff2ff')
        }, 1024, 0.85)
      }
    }

    // LEFT & RIGHT ENTRANCE BACKLIT ATHLETE LIGHTBOXES (match Fit Mart mockup!)
    artLightbox('fitmart/no-excuses.jpg', 1.68, 2.52, 33.15, 1.88, z - 5.08, 0, { frameMat: obsidian, glowMat: neonCyan, emit: 0.72, backPlate: true })
    artLightbox('fitmart/train-harder.jpg', 1.68, 2.52, 33.15, 1.88, z + 5.08, Math.PI, { frameMat: obsidian, glowMat: neonCyan, emit: 0.72, backPlate: true })

    // Live vertical 3D motion-graphics video totems (rotating 3D dumbbell + Nano Banana product drops!)
    addVideoScreen('fitmart/reel-3d-gym.mp4', 'fitmart/reel-3d-gym-poster.jpg', 0.94, 1.67, 38.65, 1.88, z - 5.18, 0, z, obsidian, neonCyan)
    addVideoScreen('fitmart/reel-products.mp4', 'fitmart/reel-products-poster.jpg', 0.94, 1.67, 38.65, 1.88, z + 5.18, Math.PI, z, obsidian, neonCyan)

    // Suspended overhead neon fascia positioned cleanly inside entrance sightline (ZERO pillar clipping!)
    for (const fz of [z - 2.6, z + 2.6]) dbox(0.03, 0.44, 0.03, steelMat, 36.8, 4.66, fz)
    panel(6.6, 0.80, 36.8, 4.18, z, -Math.PI / 2, (c, w, h) => {
      c.fillStyle = '#07131e'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#1ee6ff'; c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8)
      c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h)
      c.save(); c.translate(128, h * 0.5)
      c.fillStyle = '#1ee6ff'; c.shadowColor = '#1ee6ff'; c.shadowBlur = 18
      c.fillRect(-52, -9, 104, 18)
      c.fillRect(-62, -38, 22, 76); c.fillRect(-34, -26, 15, 52)
      c.fillRect(40, -38, 22, 76); c.fillRect(19, -26, 15, 52)
      c.restore()
      c.textBaseline = 'middle'; c.textAlign = 'left'
      text(c, 'FIT MART', 228, h * 0.53, 118, 560, '#f5fcff', true)
      text(c, 'SPORT  |  NUTRITION  |  FITNESS', 835, h * 0.52, 42, 650, '#3beeff')
    }, 1536, 0.92)

    // Branded floor runner mat (flush, ZERO collision, central aisle 100% clear!)
    const matTex = canvasTex(1024, 512, (c, w, h) => {
      c.fillStyle = '#161c24'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#232c37'; c.fillRect(16, 16, w - 32, h - 32)
      c.fillStyle = '#1ee6ff'; c.fillRect(60, h * 0.5 + 48, 200, 12); c.fillRect(w - 260, h * 0.5 + 48, 200, 12)
      c.textAlign = 'center'
      c.font = 'italic 900 154px Arial'; c.fillStyle = '#e8f4f8'; c.fillText('FIT MART', w * 0.5, h * 0.48)
      c.font = '800 50px Arial'; c.fillStyle = '#3ef0ff'; c.fillText('STRONGER YOU', w * 0.5, h * 0.68)
    })
    const matFloor = new T.Mesh(
      new T.PlaneGeometry(4.4, 2.2),
      new T.MeshStandardMaterial({ map: matTex, roughness: 0.95, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1 })
    )
    matFloor.rotation.set(-Math.PI / 2, 0, -Math.PI / 2)
    matFloor.position.set(37.2, 0.025, z)
    matFloor.receiveShadow = true
    g.add(matFloor)

    // Off-aisle "FUEL YOUR GOALS" display island (North/left zone z = -256.85, visible from entrance, aisle 100% clear!)
    const ix = 36.2, iz = z - 2.85
    box(g, 1.95, 0.96, 1.05, obsidian, ix, 0.49, iz)
    dbox(1.98, 0.04, 1.08, neonCyan, ix, 0.06, iz)
    dbox(1.98, 0.05, 1.08, steelMat, ix, 0.99, iz)
    panel(1.02, 0.84, ix - 0.985, 0.50, iz, -Math.PI / 2, (c, w, h) => {
      c.fillStyle = '#090e14'; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#1ee6ff'; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24)
      c.textAlign = 'center'; c.textBaseline = 'middle'
      text(c, 'FUEL YOUR', w * 0.5, h * 0.34, 72, w - 40, '#ffffff')
      text(c, 'GOALS', w * 0.5, h * 0.68, 108, w - 40, '#28efff')
    }, 512, 0.9)
    placeCustom(g, 'supplement_tubs', { x: ix - 0.42, y: 1.02, z: iz, scale: 0.84, castShadow: false })
    placeCustom(g, 'supplement_tubs', { x: ix + 0.42, y: 1.02, z: iz, scale: 0.84, castShadow: false })
    W.block(ix, iz, 2.05, 1.15, 0, 1.15)

    // One stocked steel retail rack beside the island on North side (x = 38.9, z - 3.25)
    placePH(g, 'steel_frame_shelves_01', { x: 38.9, y: 0.02, z: z - 3.25, ry: 0, fitHeight: 1.85 })
    placeCustom(g, 'supplement_tubs', { x: 38.62, y: 0.56, z: z - 3.25, scale: 0.68, castShadow: false })
    placeCustom(g, 'supplement_tubs', { x: 39.18, y: 0.56, z: z - 3.25, scale: 0.68, castShadow: false })
    placePH(g, 'plastic_bottle_gallon', { x: 38.64, y: 1.04, z: z - 3.25, fitHeight: 0.32, castShadow: false })
    placePH(g, 'modified_thermos', { x: 39.16, y: 1.04, z: z - 3.25, fitHeight: 0.26, castShadow: false })
    placePH(g, 'russian_food_cans_01', { x: 38.9, y: 1.52, z: z - 3.25, fitHeight: 0.22, castShadow: false })
    W.block(38.9, z - 3.25, 2.25, 0.85, 0, 1.85)

    // South/right side lounge café corner (2 compact round tables + chairs, matching Fit Mart mockup!)
    for (const tx of [35.3, 38.35]) {
      const tz = z + 3.25
      placePH(g, 'round_wooden_table_01', { x: tx, y: 0.02, z: tz, fitHeight: 0.74 })
      for (const side of [-1, 1]) {
        placePH(g, 'dining_chair_02', { x: tx + side * 0.70, y: 0.02, z: tz, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, fitHeight: 0.84 })
      }
      placePH(g, 'ceramic_vase_01', { x: tx, y: 0.76, z: tz, fitHeight: 0.22, tint: 0x3b8ea5, castShadow: false })
      W.block(tx, tz, 2.15, 1.25, 0, 0.9)
    }

    stockShelves(g,canvasTex,z)
    // Shopfront header & awning canopy
    box(g, 0.55, 1.84, 10.9, obsidian, 31.61, 4, z)
    box(g, 1.86, 0.17, 11.6, teal, 30.76, 3.1, z)
    dbox(0.07, 0.048, 11.56, neonCyan, 29.82, 3.06, z)

    // Main service counter (honed white marble top + glowing cyan vertical slat lightbars!)
    box(g, 1.1, 1.07, 7.6, obsidian, 43.26, 0.53, z); W.block(43.26, z, 1.1, 7.6, 0, 1.1)
    box(g, 1.24, 0.075, 7.8, matMarble, 43.26, 1.1, z)
    for (let i = 0; i < 48; i++) {
      dbox(0.036, 0.92, 0.056, i % 2 === 0 ? neonCyan : steelMat, 42.69, 0.56, z - 3.69 + i * 0.157)
    }
    dbox(0.04, 0.028, 7.74, neonCyan, 42.64, 1.045, z)

    // Countertop POS terminals & supplement hero stacks
    for (const k of [-1, 1]) {
      dbox(0.25, 0.13, 0.33, steelMat, 43.24, 1.19, z + k * 1.15)
      dbox(0.06, 0.35, 0.52, steelMat, 43.24, 1.38, z + k * 1.15)
    }
    placeCustom(g, 'supplement_tubs', { x: 43.1, y: 1.14, z: z - 2.55, ry: -Math.PI / 2, scale: 1.05, castShadow: false })
    placeCustom(g, 'supplement_tubs', { x: 43.1, y: 1.14, z: z + 2.55, ry: -Math.PI / 2, scale: 1.05, castShadow: false })

    // Illuminated double-door glass beverage chillers tucked low along back flanks (clear below mural!)
    placeCustom(g, 'beverage_chiller', { x: 45.65, y: 0.02, z: z - 3.55, ry: -Math.PI / 2, scale: 0.92, castShadow: false })
    placeCustom(g, 'beverage_chiller', { x: 45.65, y: 0.02, z: z + 3.55, ry: -Math.PI / 2, scale: 0.92, castShadow: false })

    // Compact fresh produce baskets flanking counter edges (off central aisle!)
    for (const k of [-1, 1]) {
      const zz = z + 2.65 * k
      placePH(g, 'wooden_crate_01', { x: 41.45, y: 0.02, z: zz - 0.32, fitHeight: 0.36, castShadow: false })
      placePH(g, 'wicker_basket_01', { x: 41.45, y: 0.02, z: zz + 0.36, fitHeight: 0.32, castShadow: false })
      for (const [ox, oz, ry] of [[-0.10, -0.38, 0.2], [0.09, -0.24, 1.6], [0.01, -0.32, 2.9]]) {
        placePH(g, k > 0 ? 'bananas' : 'food_pomegranate_01', { x: 41.45 + ox, y: 0.36, z: zz + oz, ry, fitHeight: k > 0 ? 0.14 : 0.11, castShadow: false })
      }
      for (const [ox, oz, ry] of [[-0.08, 0.30, 0.4], [0.09, 0.35, 1.8], [0.0, 0.44, 2.5]]) {
        placePH(g, k > 0 ? 'food_apple_01' : 'food_lime_01', { x: 41.45 + ox, y: 0.32, z: zz + oz, ry, fitHeight: 0.10, castShadow: false })
      }
      W.block(41.45, zz, 0.85, 1.45, 0, 0.56)
    }

    artLightbox('fitmart/no-excuses.jpg', 1.38, 2.08, 31.14, 1.56, z - 3.36, -Math.PI / 2, { frameMat: obsidian, glowMat: neonCyan, emit: 0.78, depth: 0.05 })
    artLightbox('fitmart/train-harder.jpg', 1.38, 2.08, 31.14, 1.56, z + 3.36, -Math.PI / 2, { frameMat: obsidian, glowMat: neonCyan, emit: 0.78, depth: 0.05 })

    // Glowing cyan-bordered exterior entrance doormat ("FIT MART — STRONGER YOU")
    const extMatTex = canvasTex(1024, 512, (c, w, h) => {
      c.fillStyle = '#090e14'; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#1ee6ff'; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20)
      // Mini flexing emblem
      c.save(); c.translate(w * 0.5, 118); c.scale(0.9, 0.9)
      c.fillStyle = '#1ee6ff'; c.beginPath(); c.arc(0, -34, 18, 0, Math.PI * 2); c.fill()
      c.beginPath(); c.moveTo(-40, 38); c.lineTo(-32, -8); c.lineTo(32, -8); c.lineTo(40, 38); c.closePath(); c.fill()
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(s * 28, -2); c.lineTo(s * 66, -4); c.lineTo(s * 82, -44); c.lineTo(s * 60, -52); c.lineTo(s * 46, -18); c.lineTo(s * 24, -12); c.closePath(); c.fill()
        c.beginPath(); c.arc(s * 60, -52, 12, 0, Math.PI * 2); c.fill()
      }
      c.restore()
      c.textAlign = 'center'
      c.font = 'italic 900 132px Arial'; c.fillStyle = '#f5fcff'; c.fillText('FIT MART', w * 0.5, 312)
      c.font = '800 46px Arial'; c.fillStyle = '#2cf0ff'; c.fillText('—  STRONGER YOU  —', w * 0.5, 396)
    })
    const extMat = new T.Mesh(
      new T.PlaneGeometry(3.2, 1.65),
      new T.MeshStandardMaterial({ map: extMatTex, emissiveMap: extMatTex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1 })
    )
    extMat.rotation.set(-Math.PI / 2, 0, -Math.PI / 2)
    extMat.position.set(29.75, 0.019, z)
    g.add(extMat)

    // Custom double-sided Fit Mart sidewalk A-frame chalkboard ("JOIN THE FITNESS FAMILY")
    const fmboard = new T.Group()
    fmboard.position.set(29.35, 0.02, z - 4.75)
    fmboard.rotation.y = -Math.PI / 2 - 0.22
    const fmwood = new T.Mesh(new T.BoxGeometry(0.72, 1.16, 0.06), obsidian)
    fmwood.position.set(0, 0.59, 0.14); fmwood.rotation.x = -0.14; fmwood.castShadow = true; fmboard.add(fmwood)
    const fmback = new T.Mesh(new T.BoxGeometry(0.72, 1.16, 0.06), obsidian)
    fmback.position.set(0, 0.59, -0.14); fmback.rotation.x = 0.14; fmback.castShadow = true; fmboard.add(fmback)
    const fmface = new T.Mesh(new T.PlaneGeometry(0.64, 0.98), loadArtMat('fitmart/chalkboard-welcome.jpg', 0.65))
    fmface.position.set(0, 0.60, 0.175); fmface.rotation.x = -0.14; fmboard.add(fmface)
    const fmfaceB = new T.Mesh(new T.PlaneGeometry(0.64, 0.98), loadArtMat('fitmart/chalkboard-welcome.jpg', 0.65))
    fmfaceB.position.set(0, 0.60, -0.175); fmfaceB.rotation.set(0.14, Math.PI, 0); fmboard.add(fmfaceB)
    g.add(fmboard)

    // Grounded potted palms (no floating ceiling vine pots!)
    placeCustom(g, 'planter_palm', { x: 32.15, y: 0.02, z: z - 4.45, scale: 1.25, castShadow: false })
    placeCustom(g, 'planter_palm', { x: 32.15, y: 0.02, z: z + 4.45, scale: 1.25, castShadow: false })
    placeCustom(g, 'planter_palm', { x: 40.3, y: 0.02, z: z + 4.55, scale: 1.0, castShadow: false })
    placeCustom(g, 'planter_palm', { x: 30.2, y: 0.02, z: z + 4.75, scale: 1.05, castShadow: false })
    placePH(g, 'korean_fire_extinguisher_01', { x: 45.6, y: 0.02, z: z - 4.55, fitHeight: 0.62, castShadow: false })
    placePH(g, 'security_camera_01', { x: 32.2, y: 3.1, z: z + 4.6, ry: -Math.PI * 0.75, fitHeight: 0.26, castShadow: false })
    placePH(g, 'metal_trash_can', { x: 40.35, y: 0.02, z: z + 4.55, fitHeight: 0.62, castShadow: false })

    // Exterior awning downlights & glowing cyan Fit Mart fascia WITH flexing athlete emblem!
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) cyl(g, 0.09, 0.09, 0.028, lampCool, 30.5, 3, z + side * (0.65 + i * 1.1), 12)
    }
    panel(10.34, 1.58, 31.29, 4, z, -Math.PI / 2, (c, w, h) => {
      c.fillStyle = '#07131e'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#1ee6ff'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 12, w, 12)
      c.save(); c.translate(232, h * 0.56); c.scale(1.1, 1.1)
      c.fillStyle = '#1ee6ff'; c.shadowColor = '#1ee6ff'; c.shadowBlur = 22
      c.beginPath(); c.arc(0, -34, 18, 0, Math.PI * 2); c.fill()
      c.beginPath(); c.moveTo(-40, 38); c.lineTo(-32, -8); c.lineTo(32, -8); c.lineTo(40, 38); c.closePath(); c.fill()
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(s * 28, -2); c.lineTo(s * 66, -4); c.lineTo(s * 82, -44); c.lineTo(s * 60, -52); c.lineTo(s * 46, -18); c.lineTo(s * 24, -12); c.closePath(); c.fill()
        c.beginPath(); c.arc(s * 60, -52, 12, 0, Math.PI * 2); c.fill()
      }
      c.restore()
      c.textBaseline = 'middle'; c.textAlign = 'left'
      text(c, 'FIT MART', 356, h * 0.52, 148, 580, '#f5fcff', true)
      text(c, 'SPORT  |  NUTRITION  |  FITNESS', 982, h * 0.52, 27, 391, cyan)
    }, 1536, 0.90)
  }

  // Merge non-shadow decor group by material (cuts hundreds of slats/LED bars down to ~6 draw calls!)
  decor.updateMatrixWorld(true)
  const dbuckets = new Map()
  for (const m of [...decor.children]) {
    if (!m.isMesh || !m.geometry?.attributes?.position) continue
    const mat = m.material
    if (!dbuckets.has(mat.uuid)) dbuckets.set(mat.uuid, { mat, geos: [] })
    let geo = m.geometry.clone()
    if (geo.index) geo = geo.toNonIndexed()
    geo.applyMatrix4(m.matrix)
    for (const k of Object.keys(geo.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k)
    }
    if (!geo.attributes.normal) geo.computeVertexNormals()
    if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2))
    dbuckets.get(mat.uuid).geos.push(geo)
    decor.remove(m)
  }
  for (const { mat, geos } of dbuckets.values()) {
    if (!geos.length) continue
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false)
    if (merged) {
      const batch = new T.Mesh(merged, mat)
      batch.castShadow = false
      batch.receiveShadow = false
      decor.add(batch)
    }
    if (geos.length > 1) geos.forEach(gg => gg.dispose())
  }

  // ============================================================================
  // 4. UNIFIED CAMPUS PROMENADE (strictly OUTSIDE all 3 buildings — ZERO Z-fighting!)
  // ============================================================================
  for (const [zc, len] of [[-300.75, 24.5], [-259.25, 24.5]]) {
    box(g, 2.4, 0.05, len, matGranite, 24.6, -0.015, zc).castShadow = false
  }
  for (const z of [-306, -254]) {
    box(g, 7.85, 0.05, 13.5, matGranite, 27.425, -0.015, z).castShadow = false
    // Chamfered dark slate perimeter curb & low side planter beds grounding patio pads into the lawn
    dbox(8.09, 0.095, 0.16, matStuccoDark, 27.425, 0.008, z - 6.81)
    dbox(8.09, 0.095, 0.16, matStuccoDark, 27.425, 0.008, z + 6.81)
    dbox(0.16, 0.095, 13.78, matStuccoDark, 23.43, 0.008, z)
    // Low stone corner planters framing the approach without blocking signage
    for (const side of [-1, 1]) {
      dbox(1.55, 0.34, 0.56, matStuccoDark, 24.45, 0.17, z + side * 6.45)
      dbox(1.41, 0.05, 0.42, paint(0x3a2a1d, 0, 0.96, 0), 24.45, 0.34, z + side * 6.45)
      placePH(g, 'potted_plant_04', { x: 24.45, y: 0.35, z: z + side * 6.45, fitHeight: 0.62, castShadow: false })
    }
  }
  for (const z of [-311, -296, -264, -249]) {
    placePH(g, 'street_lamp_01', { x: 24.4, y: 0.02, z, fitHeight: 4.1, castShadow: false })
  }
  for (const z of [-295, -265]) {
    placePH(g, 'modular_street_seating', { x: 28.6, y: 0.02, z, ry: Math.PI / 2, fitHeight: 0.85 })
    W.block(28.6, z, 0.9, 2.2, 0, 0.85)
  }

  // Distance-gated playback controller for all Coastal Café & Fit Mart video reels!
  const mobileScreens = matchMedia('(pointer:coarse)').matches
  updateBoard.tickMedia = (px, pz, active, camera) => {
    // Keep the poster or the last frame on peripheral screens. On phones
    // prefer the visible panel facing the camera, with a small switching bias.
    let focus=null, best=-Infinity
    if(active&&mobileScreens&&camera){
      const {x,z}=camera.position,axis=camera.matrixWorld.elements
      for(const s of mediaScreens){
        if((px-39)**2+(pz-s.shopZ)**2>=256)continue
        const dx=x-s.x,dz=z-s.z,d=Math.max(.1,Math.hypot(dx,dz))
        const view=(dx*axis[8]+dz*axis[10])/d
        if(dx*s.dx+dz*s.dz<=0||view<.32)continue
        const score=view-.022*d+(s.playing?.16:0)
        if(score>best){best=score;focus=s}
      }
    }
    for (const s of mediaScreens) {
      const near = active && (mobileScreens&&camera ? focus===s : Math.hypot(px - 39, pz - s.shopZ) < 16)
      if (near && !s.playing) {
        s.playing = true
        if (!s.loaded) { s.loaded = true; s.video.src = s.src }
        s.video.play().catch(() => {})
      } else if (!near && s.playing) {
        s.playing = false
        s.video.pause()
      }
    }
  }

  return updateBoard
}
