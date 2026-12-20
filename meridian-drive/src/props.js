import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Weapons share a grip origin at (0,0,0) and face local -Z (+Y up).
// Firearms load normalized CC0-1.0 Quaternius GLBs with exact barrel/foregrip metadata.
const SLOT_FILES = { 1: 'pistol', 6: 'ak47', 7: 'smg', 8: 'carbine', 9: 'shotgun' }
const FALLBACK_META = {
  pistol:  { muzzle: [0, 0.044, -0.179], foreGrip: [0, 0.023, -0.057], eject: [0.026, 0.038, -0.05] },
  ak47:    { muzzle: [0, 0.062, -0.619], foreGrip: [0, 0.039, -0.317], eject: [0.028, 0.056, -0.155] },
  smg:     { muzzle: [0, 0.058, -0.360], foreGrip: [0, 0.027, -0.162], eject: [0.031, 0.052, -0.090] },
  carbine: { muzzle: [0, 0.072, -0.556], foreGrip: [0, 0.042, -0.296], eject: [0.039, 0.066, -0.139] },
  shotgun: { muzzle: [0, 0.036, -0.684], foreGrip: [0, 0.000, -0.326], eject: [0.033, 0.030, -0.171] },
}

export function loadout(scene){
 const root=new T.Group()
 root.name='Handheld kit'
 scene.add(root)
 const group=(parent=root)=>{const g=new T.Group();parent.add(g);return g}
 const items=Array.from({length:10},()=>group())
 const [,gun,bat,shoe,torch]=items
 const hand=group(),support=group(),boot=group()
 const material=(color,metalness=0,roughness=.62)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const alloy=material(0x637282,.72,.28),dark=material(0x141922,.35,.55),grip=material(0x1b2029,.08,.76)
 const rim=material(0xc7d2d9,.86,.22),gold=material(0xe6b548,.58,.32),red=material(0xd93524,.08,.52)
 const light=new T.MeshBasicMaterial({color:0xfff7c4})
 const skinMat=new T.MeshStandardMaterial({color:0xc99678,roughness:.64,metalness:.02})
 const sleeveMat=new T.MeshStandardMaterial({color:0xd84623,roughness:.76,metalness:.04})
 const gloveMat=new T.MeshStandardMaterial({color:0x1b2028,roughness:.72,metalness:.1})
 function mesh(g,geo,m,x,y,z){
   const o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);return o
 }
 const box=(g,m,x,y,z,w,h,d)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)
 const tube=(g,m,x,y,z,r,h,r2=r)=>mesh(g,new T.CylinderGeometry(r,r2,h,24),m,x,y,z)
 const disc=(g,m,y,z,r,d)=>{const o=tube(g,m,0,y,z,r,d);o.rotation.x=Math.PI/2;return o}
 function edge(g,m,points,d,side=false){
   const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
   const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2})
   geo.translate(0,0,-d/2)
   if(side)geo.rotateY(-Math.PI/2)
   return mesh(g,geo,m,0,0,0)
 }
 function cord(g,m,r,...pts){
   const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
   mesh(g,new T.TubeGeometry(path,20,r,8),m,0,0,0)
 }

 // Load normalized CC0-1.0 Quaternius firearm GLBs + manifest
 const meta={...FALLBACK_META}
 const loader=new GLTFLoader()
 const ready=(async()=>{
   try{
     const m=await fetch(new URL('../assets/weapons/manifest.json',import.meta.url)).then(r=>r.json())
     Object.assign(meta,m)
   }catch{}
   await Promise.all(Object.entries(SLOT_FILES).map(async([slot,name])=>{
     try{
       const gltf=await loader.loadAsync(new URL(`../assets/weapons/${name}.glb`,import.meta.url).href)
       const holder=items[Number(slot)]
       gltf.scene.traverse(o=>{
         if(!o.isMesh)return
         o.castShadow=true;o.receiveShadow=true
       })
       holder.add(gltf.scene)
     }catch(e){console.warn('weapon load failed',name,e)}
   }))
 })()

 // Dynamic muzzle flash + warm flare light + barrel smoke puff
 const flash=group()
 for(let i=0;i<6;i++){
   const o=mesh(flash,new T.OctahedronGeometry(.024),light,0,0,0)
   o.scale.set(i?0.55:0.7,i?0.55:0.7,i?2.2:4.6)
   o.rotation.set(i?Math.sin(i*1.047)*.72:0,i?Math.cos(i*1.047)*.72:0,0)
 }
 const glowTex=(()=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=64
   const c=canvas.getContext('2d'),grad=c.createRadialGradient(32,32,0,32,32,32)
   grad.addColorStop(0,'rgba(255,252,214,1)');grad.addColorStop(.25,'rgba(255,172,58,0.88)');grad.addColorStop(1,'rgba(255,86,0,0)')
   c.fillStyle=grad;c.fillRect(0,0,64,64);return new T.CanvasTexture(canvas)
 })()
 const glow=new T.Sprite(new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,depthWrite:false}))
 flash.add(glow)
 // Keep the light permanently in the scene graph with intensity 0 when idle:
 // toggling light visibility recompiles every lit shader mid-firefight.
 const flare=new T.PointLight(0xffa44a,0,6)
 scene.add(flare)
 flash.visible=true
 for(const o of flash.children)o.visible=false

 // Brass shell casing ejection pool + golden tracer beam pool
 const shellGeo=new T.CylinderGeometry(.0055,.0055,.024,10)
 const shellMat=new T.MeshStandardMaterial({color:0xe5be52,metalness:.88,roughness:.24})
 const shells=Array.from({length:18},()=>{
   const m=new T.Mesh(shellGeo,shellMat);m.visible=false;m.life=0;m.v=new T.Vector3();m.spin=new T.Vector3();scene.add(m);return m
 })
 const tracerGeo=new T.BoxGeometry(.018,.018,1)
 const tracerMat=new T.MeshBasicMaterial({color:0xffeb99,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending})
 const tracers=Array.from({length:16},()=>{
   const m=new T.Mesh(tracerGeo,tracerMat);m.visible=false;m.life=0;scene.add(m);return m
 })
 let shCursor=0,trCursor=0

 // Upgraded English Willow Cricket Bat (wood-grain canvas texture + spine + embossed sticker + diamond grip)
 const woodTex=(()=>{
   const c=document.createElement('canvas');c.width=256;c.height=512
   const g=c.getContext('2d');g.fillStyle='#e5bc82';g.fillRect(0,0,256,512)
   for(let x=0;x<256;x+=4){
     g.fillStyle=`rgba(155,102,48,${0.08+0.14*Math.sin(x*0.37)**2})`;g.fillRect(x,0,2,512)
   }
   g.fillStyle='#19222d';g.fillRect(22,198,212,148)
   g.fillStyle='#f0b422';g.fillRect(22,198,212,10);g.fillRect(22,336,212,10)
   g.fillStyle='#f7f4ec';g.textAlign='center';g.font='900 40px Arial';g.fillText('UTHANDI',128,256)
   g.fillStyle='#e54a24';g.font='900 58px Arial';g.fillText('09',128,314)
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
 })()
 const willow=material(0xe5bc82,.04,.46)
 tube(bat,grip,0,.045,0,.0185,.29)
 for(let i=0;i<18;i++)tube(bat,i%4?dark:red,0,i*.0155-.082,0,.0198,.006)
 edge(bat,willow,[[-.02,.18],[-.056,.23],[-.056,.765],[-.044,.79],[.044,.79],[.056,.765],[.056,.23],[.02,.18]],.038)
 // Raised sculpted spine ridge along back of blade
 edge(bat,willow,[[-.012,.22],[-.028,.27],[-.028,.72],[.028,.72],[.028,.27],[.012,.22]],.016).position.z=-.022
 // Crisp front embossed sticker plane so UTHANDI 09 always reads cleanly!
 const stickerMat=new T.MeshStandardMaterial({map:woodTex,roughness:.40,metalness:.06})
 const faceSticker=new T.Mesh(new T.PlaneGeometry(.096,.20),stickerMat)
 faceSticker.position.set(0,.42,.0225);bat.add(faceSticker)

 // Upgraded Leather Chappal (contoured dual-layer sole, cross-stitched straps, brass pin)
 const outline=[[-.042,-.04],[-.048,.03],[-.06,.145],[-.052,.19],[-.03,.21],[.025,.214],[.051,.2],[.062,.165],[.055,.095],[.039,.018],[.04,-.043],[.019,-.064],[-.018,-.065]]
 edge(shoe,dark,outline,.022)
 edge(shoe,material(0x9a6437,.04,.62),outline,.005).position.z=.013
 for(const k of [-1,1]){
   cord(shoe,red,.011,[k*.049,.061,.014],[k*.033,.114,.047],[.008,.161,.046],[.008,.166,.016])
   cord(shoe,gold,.0035,[k*.045,.075,.022],[k*.028,.122,.052],[.009,.156,.05])
 }
 for(let i=0;i<13;i++)box(shoe,grip,0,-.038+i*.018,-.014,.068,.008,.004)

 // Upgraded Anodized Aluminum Tactical Torch (knurled grip, cooling fins, chrome bezel, parabolic lens)
 disc(torch,dark,0,-.035,.031,.235);disc(torch,alloy,0,-.142,.048,.082)
 for(let i=0;i<14;i++)disc(torch,grip,0,.072-i*.011,.0335,.005)
 for(let i=0;i<4;i++)disc(torch,i===3?gold:rim,0,-.116-i*.018,.049,.0055)
 disc(torch,rim,0,-.176,.043,.014);disc(torch,light,0,-.184,.037,.004)
 box(torch,red,0,.034,-.074,.022,.01,.029)

 // First-person right grip hand: muscular skin forearm + matte watch cuff + snug fingerless glove + trigger finger!
 const rArmPath=new T.CatmullRomCurve3([new T.Vector3(.11,-.17,.36),new T.Vector3(.048,-.075,.16),new T.Vector3(.006,-.018,.045)])
 mesh(hand,new T.TubeGeometry(rArmPath,18,.038,14),skinMat,0,0,0)
 const cuffR=tube(hand,dark,0,0,0,.040,.032);cuffR.position.set(.009,-.021,.056);cuffR.rotation.set(Math.PI/2+.38,0,.26)
 mesh(hand,new T.SphereGeometry(.044,16,10),gloveMat,.022,-.008,.012).scale.set(.78,.92,.96)
 // Middle, Ring, Pinky tightly wrapped around pistol grip
 for(let i=1;i<4;i++){
   cord(hand,skinMat,.0105,[.032,.010-i*.020,-.006],[.015,.008-i*.020,-.036],[-.019,.008-i*.020,-.028],[-.023,.008-i*.020,-.002])
 }
 // Articulated Index TRIGGER FINGER (pivots sharply backward on shot!)
 const triggerFinger=group(hand)
 triggerFinger.position.set(.030,.016,-.010)
 cord(triggerFinger,skinMat,.010,[0,0,0],[-.002,.002,-.038],[-.021,.001,-.052])
 // Wrapped Thumb resting along frame side
 cord(hand,skinMat,.0118,[-.004,.020,.038],[-.026,.024,.012],[-.028,.028,-.024])
 // Tactical watch bezel on right wrist
 box(hand,gold,.016,-.010,.068,.024,.007,.014)

 // First-person left SUPPORT hand: connected skin forearm + cuff + fingerless glove wrapping foregrip!
 const supArm=group(support)
 cord(supArm,skinMat,.037,[-.29,-.21,.34],[-.16,-.105,.17],[-.055,-.038,.055],[-.018,-.014,.012])
 const cuffL=tube(support,dark,0,0,0,.039,.030);cuffL.position.set(-.038,-.027,.036);cuffL.rotation.set(Math.PI/2+.42,-.58,.24)
 mesh(support,new T.SphereGeometry(.043,16,10),gloveMat,-.018,-.012,0).scale.set(.86,.72,1.12)
 for(let i=0;i<4;i++){
   cord(support,skinMat,.0105,[-.035,-.018,.028-i*.019],[.018,-.016,.028-i*.019],[.030,.014,.028-i*.019])
 }
 cord(support,skinMat,.0115,[-.040,.004,.020],[-.040,.034,-.008],[-.032,.044,-.042])

 // Raised sneaker for kick animation
 tube(boot,grip,0,-.2,.07,.066,.39).rotation.x=-.5
 box(boot,dark,0,.005,0,.117,.105,.225)
 box(boot,rim,0,-.05,0,.122,.023,.244)
 for(let i=0;i<4;i++)box(boot,red,0,.061,-.022-i*.019,.089,.012,.009)

 for(const g of [bat,shoe,torch,boot]){
   const batches=new Map()
   for(const m of g.children)if(m.isMesh){
     if(!batches.has(m.material))batches.set(m.material,[])
     batches.get(m.material).push(m)
   }
   for(const [mat,list] of batches){
     if(list.length<2)continue
     const parts=list.map(o=>{o.updateMatrix();const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry;return geo.applyMatrix4(o.matrix)})
     mesh(g,mergeGeometries(parts),mat,0,0,0);g.remove(...list)
     parts.forEach(p=>p.dispose())
   }
 }
 root.visible=false
 const activeMeta=tool=>meta[SLOT_FILES[tool]]||FALLBACK_META.pistol
 const muzzleWorld=out=>{
   const m=activeMeta(lastTool).muzzle
   return out.set(m[0],m[1],m[2]).applyMatrix4(root.matrixWorld)
 }
 let lastTool=0
 const _shRight=new T.Vector3(),_shUp=new T.Vector3()
 function spawnShell(tool){
   const key=SLOT_FILES[tool]
   if(!key)return
   const e=meta[key].eject
   const s=shells[shCursor++%shells.length]
   s.visible=true;s.life=1.2;s.bounced=false
   s.position.set(e[0],e[1],e[2]).applyMatrix4(root.matrixWorld)
   _shRight.set(1,0,0).applyQuaternion(root.quaternion)
   _shUp.set(0,1,0).applyQuaternion(root.quaternion)
   s.v.copy(_shRight).multiplyScalar(1.9+Math.random()*.9).addScaledVector(_shUp,1.8+Math.random()*.7)
   s.spin.set(12+Math.random()*8,10,8)
 }
 function spawnTracer(from,to){
   const tr=tracers[trCursor++%tracers.length]
   const d=to.distanceTo(from)
   if(d<.4)return
   tr.visible=true;tr.life=.095
   tr.position.lerpVectors(from,to,.5)
   tr.scale.set(1,1,Math.min(d,180))
   tr.lookAt(to)
 }
 function tickFx(dt,groundY){
   for(const s of shells)if(s.visible){
     s.life-=dt;s.v.y-=9.8*dt;s.position.addScaledVector(s.v,dt)
     s.rotation.x+=s.spin.x*dt;s.rotation.y+=s.spin.y*dt
     const fy=groundY(s.position.x,s.position.z)+.008
     if(s.position.y<fy){s.position.y=fy;s.v.y*=-.34;s.v.x*=.45;s.v.z*=.45}
     if(s.life<=0)s.visible=false
   }
   for(const tr of tracers)if(tr.visible){
     tr.life-=dt;tr.material.opacity=Math.max(0,tr.life/.095);if(tr.life<=0)tr.visible=false
   }
 }
 return {
   root,shoe,ready,muzzleWorld,spawnShell,spawnTracer,tickFx,
   syncLight(){if(!root.visible)flare.intensity=0;else if(flare.intensity)flash.getWorldPosition(flare.position)},
   clearEffects(){flare.intensity=0;for(const fx of shells){fx.visible=false;fx.life=0}for(const fx of tracers){fx.visible=false;fx.life=0}},
   update(tool,first,kick,recoil,fire,released){
     lastTool=tool
     items.forEach((g,i)=>g.visible=tool===i&&!kick&&!released)
     const isGun=Boolean(SLOT_FILES[tool])
     const info=activeMeta(tool)
     // Position left support hand on exact weapon foregrip (or cupping pistol grip base!)
     support.visible=first&&!kick&&isGun
     if(support.visible){
       if(tool>=6){
         support.position.set(info.foreGrip[0],info.foreGrip[1]-0.015,info.foreGrip[2])
         support.rotation.set(0,0,0)
       }else{
         // Crisp two-hand thumbs-forward pistol support cup
         support.position.set(-0.022,-0.018,-0.012)
         support.rotation.set(0.08,0.12,0.28)
       }
     }
     hand.visible=first&&!kick
     boot.visible=first&&kick
     // Trigger finger curls cleanly backward when firing!
     triggerFinger.rotation.y=isGun?(0.06+0.42*recoil):0.18
     flash.position.set(info.muzzle[0],info.muzzle[1],info.muzzle[2])
     const lit=fire&&isGun
     for(const o of flash.children)o.visible=lit
     flare.intensity=lit?6.2:0
     if(lit){
       glow.scale.setScalar((tool===9?.62:.34)*(.82+.36*Math.random()))
       flash.rotation.z=Math.random()*Math.PI*2
     }
   }
 }
}
