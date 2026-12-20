import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const gltfLoader = new GLTFLoader()
const texLoader = new T.TextureLoader()
const glbCache = new Map()
// Avoid a burst of simultaneous texture decodes, geometry merges and GPU
// uploads while the hero and street are coming online on a small device.
const phone=matchMedia('(pointer:coarse)').matches
let slots=2
const pending=[]
async function scheduledModel(task){
  if(!phone)return task()
  if(slots>0)slots--
  else await new Promise(resolve=>pending.push(resolve))
  try{
    await new Promise(resolve=>setTimeout(resolve,16))
    return await task()
  }finally{
    if(pending.length)pending.shift()()
    else slots++
  }
}
// Queue indoor models by room. Start loading before the player reaches
// the door, giving visible fixtures priority over unrelated interiors.
const rooms=new Map()
export function roomModel(name,x,z,range){
  if(!phone)return loadRawModel(name)
  return new Promise(resolve=>{
    const key=x+','+z
    if(!rooms.has(key))rooms.set(key,{x,z,range,tasks:[]})
    rooms.get(key).tasks.push(()=>resolve(loadRawModel(name)))
  })
}
export function approachRooms(x,z){
  for(const [key,room] of rooms){
    if((room.x-x)**2+(room.z-z)**2>room.range**2)continue
    rooms.delete(key)
    for(const task of room.tasks)task()
  }
}
const pbrCache = new Map()

const ASSETS_ROOT = new URL('../assets/', import.meta.url).href

/**
 * Loads a 1K CC0 PBR texture set (diffuse, OpenGL normal, roughness) from assets/pbr/<slug>/
 * and returns a cached MeshStandardMaterial configured with proper color space and wrapping.
 */
export function loadPBRMaterial(slug, opts = {}) {
  const {
    rx = 1, ry = 1,
    color = 0xffffff,
    roughness = 1.0,
    metalness = 0.0,
    normalScale = 1.0,
    envMapIntensity = 1.0,
    doubleSide = false,
  } = opts
  const key = `${slug}:${rx}:${ry}:${color}:${roughness}:${metalness}:${normalScale}:${envMapIntensity}:${doubleSide}`
  if (pbrCache.has(key)) return pbrCache.get(key)

  const base = `${ASSETS_ROOT}pbr/${slug}/`
  const setup = (t, srgb) => {
    if (srgb) t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(rx, ry)
    t.anisotropy = phone?2:4
    return t
  }
  const map = setup(texLoader.load(base + 'diff.jpg'), true)
  const normalMap = phone?null:setup(texLoader.load(base + 'nor.jpg'), false)
  const roughnessMap = phone?null:setup(texLoader.load(base + 'rough.jpg'), false)

  const mat = new T.MeshStandardMaterial({
    color,
    map,
    normalMap,
    normalScale: new T.Vector2(normalScale, normalScale),
    roughnessMap,
    roughness,
    metalness,
    envMapIntensity,
    side: doubleSide ? T.DoubleSide : T.FrontSide,
  })
  pbrCache.set(key, mat)
  return mat
}

// Normalizes geometry attributes so BufferGeometryUtils.mergeGeometries succeeds consistently.
function prepGeoForMerge(mesh, invParent) {
  let g = mesh.geometry.clone()
  if (g.index) g = g.toNonIndexed()
  const mat4 = new T.Matrix4().multiplyMatrices(invParent, mesh.matrixWorld)
  g.applyMatrix4(mat4)
  // Keep only position / normal / uv to prevent mismatched vertex attributes breaking merge
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') g.deleteAttribute(attr)
  }
  if (!g.attributes.normal) g.computeVertexNormals()
  if (!g.attributes.uv) {
    const n = g.attributes.position.count
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2))
  }
  return g
}

/**
 * Merges all meshes directly belonging to `scope` (stopping at any named movable node in `skipNames`)
 * grouped by material UUID. Cuts draw calls by 5x–40x on multi-part Blender equipment GLBs!
 */
export function mergeNodeMeshesByMaterial(scope, skipNames = new Set()) {
  scope.updateMatrixWorld(true)
  const invScope = scope.matrixWorld.clone().invert()
  const buckets = new Map()
  const toRemove = []

  function walk(node, isRoot) {
    if (!isRoot && skipNames.has(node.name)) return
    if (node.isMesh && !Array.isArray(node.material) && node.geometry?.attributes?.position) {
      const m = node.material
      if (!buckets.has(m.uuid)) buckets.set(m.uuid, { mat: m, geos: [] })
      buckets.get(m.uuid).geos.push(prepGeoForMerge(node, invScope))
      toRemove.push(node)
    }
    for (const ch of [...node.children]) walk(ch, false)
  }
  walk(scope, true)

  if (toRemove.length <= buckets.size) {
    for (const b of buckets.values()) b.geos.forEach(g => g.dispose())
    return
  }

  for (const { mat, geos } of buckets.values()) {
    if (geos.length === 0) continue
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false)
    if (merged) {
      const mesh = new T.Mesh(merged, mat)
      mesh.castShadow = mat.name !== 'ClearGlass' && !mat.transparent
      mesh.receiveShadow = true
      scope.add(mesh)
    }
    if (geos.length > 1) geos.forEach(g => g.dispose())
  }
  for (const old of toRemove) old.removeFromParent()
}

// Known articulated movable node names across our custom Blender equipment GLBs
const MOVABLE_NODES = new Set([
  'Bar', 'Sled', 'Handle', 'Crank', 'Pedal_L', 'Pedal_R',
  'Arm_L', 'Arm_R', 'Support_L', 'Support_R', 'Stack_Move', 'Stack_L', 'Stack_R',
])

/**
 * Loads a glTF / GLB model once, optimizes materials & merges static meshes by material,
 * and caches the parsed scene + bounding metrics.
 */
export function loadRawModel(relPath) {
  if (!glbCache.has(relPath)) {
    const bust = (relPath.includes('korean_fire_extinguisher_01') || relPath.includes('russian_food_cans_01')) ? '?v=en3' : ''
    const url = ASSETS_ROOT + relPath + bust
    const isCustom = relPath.startsWith('models/custom/')
    const p = scheduledModel(()=>gltfLoader.loadAsync(url).then(gltf => {
      const root = gltf.scene
      root.traverse(o => {
        if (!o.isMesh) return
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of mats) {
          if (!m) continue
          if (m.map) m.map.anisotropy = 4
          if (m.normalMap) m.normalMap.anisotropy = 4
          if (m.roughnessMap) m.roughnessMap.anisotropy = 4
          if (m.name === 'ClearGlass') {
            m.transparent = true
            m.opacity = 0.16
            m.depthWrite = false
            m.roughness = 0.06
            m.side = T.DoubleSide
          }
          if (m.metalness > 0.7) m.envMapIntensity = 1.25
        }
      })

      // Merge static geometry inside every GLB by material ONCE at load time!
      root.updateMatrixWorld(true)
      const box = new T.Box3().setFromObject(root)
      const size = box.getSize(new T.Vector3())
      const center = box.getCenter(new T.Vector3())

      if (isCustom) {
        // Merge static frame meshes while preserving movable nodes as separate groups
        mergeNodeMeshesByMaterial(root, MOVABLE_NODES)
        // Also merge inside each movable node itself (e.g. barbell plates, crank arms, pedals, weight stack!)
        for (const name of MOVABLE_NODES) {
          const sub = root.getObjectByName(name)
          if (sub) {
            const innerSkip = name === 'Crank' ? new Set(['Pedal_L', 'Pedal_R']) : new Set()
            mergeNodeMeshesByMaterial(sub, innerSkip)
          }
        }
      } else {
        mergeNodeMeshesByMaterial(root)
      }

      return { root, box, size, center }
    })).catch(err => {
      console.warn('assets3d load failed:', relPath, err?.message || err)
      return null
    })
    glbCache.set(relPath, p)
  }
  return glbCache.get(relPath)
}

/**
 * Places a model instance into `parent` with bottom resting at `y`, optional uniform scale
 * (or target height auto-fit), and optional rotation. Shares cached materials/geometries!
 */
export function placeModel(parent, relPath, opts = {}) {
  const {
    x = 0, y = 0, z = 0,
    ry = 0, rx = 0, rz = 0,
    scale = null,
    fitHeight = null,
    fitMax = null,
    groundCenter = true,
    castShadow = true,
    receiveShadow = true,
    tint = null,
    onReady = null,
  } = opts

  const holder = new T.Group()
  holder.position.set(x, y, z)
  holder.rotation.set(rx, ry, rz)
  holder.name = 'Asset_' + relPath.split('/').pop().replace(/\.(glb|gltf)$/i, '')
  parent.add(holder)

  const shop=x>31&&Math.abs(z+280)>16
  const request=shop?roomModel(relPath,35,z< -280?-306:-254,25)
    :x>33&&y>3?roomModel(relPath,32,-280,15):loadRawModel(relPath)
  request.then(entry => {
    if (!entry) return
    const clone = entry.root.clone(true)
    let s = scale ?? 1
    if (fitHeight && entry.size.y > 1e-4) s = fitHeight / entry.size.y
    else if (fitMax) {
      const m = Math.max(entry.size.x, entry.size.y, entry.size.z)
      if (m > 1e-4) s = fitMax / m
    }
    clone.scale.setScalar(s)
    if (groundCenter) {
      clone.position.set(-entry.center.x * s, -entry.box.min.y * s, -entry.center.z * s)
    } else {
      clone.position.set(0, -entry.box.min.y * s, 0)
    }
    clone.traverse(o => {
      if (!o.isMesh) return
      o.castShadow = castShadow && !o.material?.transparent
      o.receiveShadow = receiveShadow
      if (tint !== null && o.material && !Array.isArray(o.material)) {
        o.material = o.material.clone()
        if (o.material.color) o.material.color.multiply(new T.Color(tint))
      }
    })
    // Set local transforms once for static interior props. Parent world
    // transforms still propagate if a room or fixture moves.
    if(!onReady)clone.traverse(o=>{
      o.updateMatrix()
      o.matrixAutoUpdate=false
    })
    holder.add(clone)
    if (onReady) onReady(clone, entry)
  })
  return holder
}

/** Helper for optimized Poly Haven glTF models in assets/models/ph_opt/<slug>.glb */
export function placePH(parent, slug, opts = {}) {
  return placeModel(parent, `models/ph_opt/${slug}.glb`, opts)
}

/** Helper for custom Blender-authored articulated GLB models in assets/models/custom/<name>.glb */
export function placeCustom(parent, name, opts = {}) {
  return placeModel(parent, `models/custom/${name}.glb`, {
    groundCenter: false,
    ...opts,
  })
}

export function waitAssetsReady() {
  for(const {x,z} of [...rooms.values()])approachRooms(x,z)
  return Promise.all([...glbCache.values()])
}
