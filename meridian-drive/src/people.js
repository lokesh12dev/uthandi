import {modelData,offline} from './model-data.js'
import {printJersey} from './jersey.js?v=forge5'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {PI,sin,cos,abs,min,max,clamp,mix,angle,drift,smooth} from './atlas.js'

// Rocketbox actors use aliases for the original Quaternius CC0
// glTF (see docs/BODY_MECHANICS_ASSET_CREDITS.md), one shared skeleton:
// Root>Hips>Abdomen>Torso>Chest>Neck>Head, Shoulder/UpperArm/LowerArm/
// Wrist.L|R, UpperLeg/LowerLeg/Foot.L|R. Exercise posing uses analytic
// two-bone aiming (world-space), so no bone-axis assumptions are needed.

const loader=new GLTFLoader()
const phone=matchMedia('(pointer:coarse)').matches
// Keep the hero's full material set. Other actors occupy a small area of
// the phone display, so skip decoding their separate surface detail maps.
const streetLoader=new GLTFLoader().register(parser=>({
 name:'StreetMaterials',
 beforeRoot(){
   for(const m of parser.json.materials||[]){
     delete m.normalTexture
     if(m.pbrMetallicRoughness)delete m.pbrMetallicRoughness.metallicRoughnessTexture
   }
 }
}))
// Share immutable glTF geometry and animation data. Each instance needs
// its own skeleton because a regular Object3D clone retains bone links.
const streetAssets=new Map()
async function decodeActor(url){
 if(!url.includes('/metro/'))return loader.loadAsync(url)
 const data=await modelData(url.replace('/people/','/stream/')+'.bin',{
   gzip:!offline,background:!url.endsWith('/lucaalt.glb')
 })
 return (phone&&!url.endsWith('/lucaalt.glb')?streetLoader:loader).parseAsync(data,'')
}
let moves
async function streetClips(hips){
 moves??=modelData(new URL('../assets/people/metro/action.json?v=forge5',import.meta.url))
   .then(data=>JSON.parse(new TextDecoder().decode(data)))
   .catch(error=>{moves=null;throw error})
 return (await moves).map(({name,times,hips:offsets,rotations})=>{
   const tracks=Object.entries(rotations).map(([key,values])=>new T.QuaternionKeyframeTrack(key+'.quaternion',times,values))
   const base=hips.position.toArray()
   tracks.push(new T.VectorKeyframeTrack(hips.name+'.position',times,offsets.map((v,i)=>v+base[i%3])))
   return new T.AnimationClip(name,-1,tracks)
 })
}
// Reuse the decoded hero across startup and gameplay. Begin loading the
// remaining cast before furniture and shop imagery start their downloads.
export function warmCast(cast){
 for(const person of cast){
   const url=new URL('../assets/people/'+person.file,import.meta.url).href
   if(streetAssets.has(url))continue
   const asset=decodeActor(url)
   streetAssets.set(url,asset)
   asset.catch(()=>streetAssets.delete(url))
 }
}
async function loadPerson(url){
 if(!url.endsWith('.gltf')&&!url.includes('/metro/'))return loader.loadAsync(url)
 if(!streetAssets.has(url)){
   streetAssets.set(url,decodeActor(url).catch(e=>{streetAssets.delete(url);throw e}))
 }
 const asset=await streetAssets.get(url)
 const scene=asset.scene.clone(true),copies=new Map()
 function index(src,dst){
   copies.set(src,dst)
   src.children.forEach((child,i)=>index(child,dst.children[i]))
 }
 index(asset.scene,scene)
 // Preserve the source skin sharing inside each actor. A separate skeleton per
 // garment would multiply matrix updates and bone texture uploads every frame.
 const skins=new Map()
 for(const [src,dst] of copies)if(src.isSkinnedMesh){
   if(!skins.has(src.skeleton)){
     const skin=src.skeleton.clone()
     skin.bones=src.skeleton.bones.map(bone=>copies.get(bone))
     skins.set(src.skeleton,skin)
   }
   dst.bind(skins.get(src.skeleton),src.bindMatrix)
 }
 return {scene,animations:asset.animations}
}
const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const _a=V3(),_b=V3(),_c=V3(),_ikS=V3(),_ikE0=V3(),_ikT=V3(),_ikE=V3(),_ikAx=V3(),_ikDes=V3(),_ikSh=V3(),_ikLoc=V3()
const _q=new T.Quaternion(),_q2=new T.Quaternion(),_qp=new T.Quaternion()

// Sculpt an athletic V-taper silhouette around each limb's bind-pose axis.
// Uses soft envelopes so delts/biceps/lats stay smooth and the collar stays flat.
function fitAthlete(mesh){
 if(!mesh.isSkinnedMesh||mesh.name==='Body'||mesh.name==='Hair')return
 const geo=mesh.geometry=mesh.geometry.clone()
 const {position,skinIndex,skinWeight}=geo.attributes
 const segments=mesh.skeleton.bones.map(b=>{
   const k=b.name.replace('mixamorig','')
   const kind=/^(Left|Right)Arm$/.test(k)?'arm':/ForeArm/.test(k)?'fore':/UpLeg/.test(k)?'thigh':/Leg/.test(k)?'calf':null
   if(!kind||!b.children.length)return null
   const a=b.getWorldPosition(V3()),dir=b.children[0].getWorldPosition(V3()).sub(a)
   return {a,dir,kind,lenSq:dir.lengthSq()||1e-6}
 })
 const point=V3(),delta=V3(),radial=V3()
 for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i);delta.set(0,0,0)
   for(let j=0;j<4;j++){
     const seg=segments[skinIndex.getComponent(i,j)]
     if(!seg)continue
     const w=skinWeight.getComponent(i,j)
     if(w<1e-4)continue
     radial.subVectors(point,seg.a)
     const t=clamp(radial.dot(seg.dir)/seg.lenSq)
     radial.addScaledVector(seg.dir,-t)
     // Cap radial displacement so seam vertices never balloon into square creases
     const rLen=radial.length()
     if(rLen>1e-4){
       let gain=0
       if(seg.kind==='arm'){
         // Fuller deltoid cap (t~0.18) + smooth biceps/triceps belly (t~0.52), tapering cleanly at elbow
         const delt=Math.exp(-(((t-0.16)/0.22)**2))
         const peak=Math.exp(-(((t-0.52)/0.27)**2))
         gain=0.14*delt+0.28*peak
       }else if(seg.kind==='fore'){
         gain=0.18*Math.exp(-(((t-0.32)/0.34)**2))
       }else if(seg.kind==='thigh'){
         gain=0.16*(0.35+0.65*Math.sin(Math.PI*t))
       }else if(seg.kind==='calf'){
         gain=0.11*Math.exp(-(((t-0.34)/0.30)**2))
       }
       // Soft ceiling keeps sleeves natural even at thick mesh regions
       const maxR=seg.kind==='arm'?0.072:seg.kind==='fore'?0.052:0.12
       const effR=Math.min(rLen,maxR)
       delta.addScaledVector(radial,(effR/rLen)*gain*w)
     }
   }
   // Smooth V-taper torso that fades cleanly below the shirt collar (y < 1.47)
   const collarMask=1-clamp((point.y-1.43)/0.055)
   const chest=Math.exp(-(((point.y-1.33)/0.16)**2))*collarMask
   const lats=Math.exp(-(((point.y-1.37)/0.15)**2))*collarMask
   const waist=Math.exp(-(((point.y-1.08)/0.11)**2))
   const ax=Math.abs(point.x)
   const torsoMask=1-clamp((ax-0.21)/0.08)
   const collarPinch=clamp((ax-0.075)/0.08)
   point.x+=Math.sign(point.x)*Math.min(ax,0.22)*(0.15*lats*collarPinch-0.045*waist*torsoMask)
   point.z*=1+0.16*chest*torsoMask
   if(mesh.name==='Top_tee'&&point.z>0){
     const pec=Math.exp(-(((point.y-1.325)/0.072)**2+((ax-0.095)/0.076)**2))*collarMask
     point.z+=0.014*pec
   }
   point.add(delta)
   // Subtle broad-shoulder lift on outer deltoid cap without touching neckline
   if(point.y>1.41&&ax>0.18&&ax<0.29){
     point.y+=0.008*Math.exp(-(((ax-0.23)/0.05)**2))*clamp((point.y-1.41)/0.05)
   }
   position.setXYZ(i,point.x,point.y,point.z)
 }
 geo.computeVertexNormals()
}

// Hidden actors keep their schedules. Skip the whole rig during the
// automatic render pass until visible. IK can still force an update.
class ActorGroup extends T.Group {
 updateMatrixWorld(force){
   if(this.visible||force||!phone)super.updateMatrixWorld(force)
 }
}
export class Person{
 constructor(name,file,opts={}){
  this.name=name;this.file=file
  this.height=opts.height||1
  this.tintTop=opts.top||null;this.tintLegs=opts.legs||null;this.rotX=opts.rotX||0
  this.group=new ActorGroup();this.group.name='Person_'+name
  this.bones={};this.restQ=new Map();this.restFoot=new Map();this.segLen=new Map()
  this.mixer=null;this.actions={};this.current=null
  this.poseFn=null;this.loaded=false;this.loadError=null
  this.yaw=0;this.speedScale=1;this.fwdLocal=opts.fwd?V3(...opts.fwd):V3(0,0,1) // calibrated by QA screenshot
 }
 async load(){
  try{
   const url=new URL('../assets/people/'+this.file,import.meta.url).href
   const gltf=await loadPerson(url)
   this.model=gltf.scene;this.model.updateMatrixWorld(true)
   this.model.getObjectByName('Pistol')?.removeFromParent()
   this.model.traverse(o=>{
     if(o.isMesh){o.castShadow=true;o.receiveShadow=false
       if(o.material){o.material=o.material.clone();o.material.roughness=.82
         if(phone)o.material.forceSinglePass=true
         if(this.file.endsWith('.glb')){
           if(this.file.startsWith('metro/'))return // Tint separate garments below.
           if(this.tintTop!==null&&/body/i.test(o.name))o.material.color.multiply(new T.Color(this.tintTop))
           if(this.tintLegs!==null&&/legs/i.test(o.name))o.material.color.multiply(new T.Color(this.tintLegs))
         }else{
         const colours={
           You:{Skin:0xb87753,Purple:0xe54a24,LightBlue:0x192736},
           Aisha:{Skin:0xb87955,LimeGreen:0x154b46,Red:0x281c23,Brown:0x2e1e1c},
           Mira:{Skin:0x96583e,White:0xffb323,Orange:0x222539,Hair_Blond:0x201719},
           Dev:{Skin:0x99573d,White:0xffbe31,LightBlue:0x152331,Red_Dark:0x201819,Red:0x332222},
           Rohan:{Skin:0xcf8c61,Skin_Darker:0xa36146,Red_Dark:0x00867c,LightBlue:0x26334b},
           Kabir:{Skin:0xb5724e,LightBrown:0x304668,Red_Dark:0x364f71},
           Sana:{Skin:0xd69669,Pink:0x8a2d55,Grey:0x1f2634},
           Arun:{Skin:0x995d40,Skin_Darker:0x73432d,Red_Dark:0xed6127,LightBlue:0x253144},
           Nila:{Skin:0xbc7356,White:0x068c85,Orange:0x1c2330,Hair_Blond:0x36252a},
           Isha:{Skin:0x995638,Pink:0x445dde,Grey:0x20252c,Hair:0x372328},
           Vikram:{Skin:0x885139,Purple:0x2a6970,LightBlue:0x1c2028}
         }
         const palette={Hair:0x241a1a,Hair_Brown:0x261a16,Eyebrows:0x241817,...colours[this.name.split(' ')[0]]}
         const color=palette[o.material.name]
         if(color!==undefined)o.material.color.setHex(color)
         if(this.name==='You'&&o.material.name==='Purple')(this.jerseys??=[]).push(o.material)
         }
       }
     }
     if(o.isBone){this.bones[o.name]=o
       if(/[LR]$/.test(o.name))this.bones[o.name.slice(0,-1)+'.'+o.name.slice(-1)]=o}
   })
   if(this.file.startsWith('metro/')){
     for(const side of ['Left','Right']){
       for(const [alias,bone] of Object.entries({Shoulder:'Shoulder',UpperArm:'Arm',LowerArm:'ForeArm',Wrist:'Hand',UpperLeg:'UpLeg',LowerLeg:'Leg',Foot:'Foot',Middle1:'HandMiddle1'})){
         this.bones[alias+'.'+side[0]]=this.bones['mixamorig'+side+bone]
       }
     }
     for(const [alias,bone] of Object.entries({Hips:'Hips',Abdomen:'Spine',Chest:'Spine2',Torso:'Spine1',Head:'Head',Neck:'Neck'}))this.bones[alias]=this.bones['mixamorig'+bone]
     if(this.name==='You'){
       // Luca bind mesh measured near (±.033, 1.663, .119) metres.
       this.eyeAnchors=[-.032,.032].map(x=>{
         const anchor=new T.Object3D()
         anchor.name=x>0?'eyeL':'eyeR'
         anchor.position.copy(this.bones.Head.worldToLocal(V3(x,1.681,.122)))
         this.bones.Head.add(anchor)
         return anchor
       })
     }
     gltf.animations=[...gltf.animations,...await streetClips(this.bones.Hips)]
     this.model.traverse(o=>{
       if(!o.isMesh)return
       // Object-space bounds cover all walk, strike and fall poses.
       o.boundingSphere=new T.Sphere(V3(0,.85,0),2.35)
       o.frustumCulled=true
       if(o.name==='Top_tee'&&this.tintTop){
         o.material.color.setHex(this.tintTop)
         if(this.name==='You'){printJersey(o.material);(this.jerseys??=[]).push(o.material)}
       }
       if(o.name==='Trousers')o.material.color.setHex(0x172235)
       if(this.name==='You'){
         fitAthlete(o)
         if(o.name==='Body'||o.name==='Skin_tee'){
           o.material.color.multiply(new T.Color(0.86,0.78,0.72))
           o.material.roughness=0.66
         }
         if(/hair/i.test(o.name))o.material.color.multiply(new T.Color(0.68,0.62,0.58))
       }
       // Only primary body/garment shells need dynamic sun shadows; hair/shoes/skin sub-parts use contact shadows
       if(/hair|shoes|skin/i.test(o.name))o.castShadow=false
       if(/hair/i.test(o.name)){o.material.alphaTest=.48;o.material.side=T.DoubleSide;o.material.forceSinglePass=true}
     })
   }
   this.group.add(this.model)
   if(this.rotX)this.model.rotation.x=this.rotX
   this.group.scale.setScalar(this.height)
   // animation clips: strip root/bob translation from locomotion for manual driving
   this.mixer=new T.AnimationMixer(this.model)
   const stripBody=name=>{
     const clip=T.AnimationClip.findByName(gltf.animations,name)?.clone()
     if(!clip)return null
     if(name==='Walk'&&this.file.startsWith('metro/')){
       // Preserve the captured sway and bob. Route movement owns the travel.
       const root=clip.tracks.find(t=>t.name==='mixamorigHips.position')
       if(root){
         const v=root.values,last=v.length-3
         this.walkRate=Math.abs(v[last+2]-v[2])/clip.duration
         for(const axis of [0,2]){
           const start=v[axis],travel=v[last+axis]-start
           for(let i=0;i<root.times.length;i++)v[i*3+axis]-=start+travel*root.times[i]/clip.duration
         }
       }
     }
     clip.tracks=clip.tracks.filter(t=>{
       const [node,prop]=t.name.split('.')
       // Death needs its vertical root motion so the hips reach the floor.
       return name==='Death'||!(prop==='position'&&(node==='Body'||node==='Root'))
     })
     return clip
   }
   for(const n of ['Idle','Idle_Neutral','Phone','Talk','Walk','Run','Wave','Interact','HitRecieve','HitRecieve_2','Death','Punch_Left','Kick_Left','Punch_Right','Kick_Right','Sword_Slash','Idle_Gun_Pointing','Gun_Shoot','Idle_Rifle_Aim','Rifle_Shoot']){
     const clip=stripBody(n)
     if(clip)this.actions[n.replace('Idle_Neutral','Idle')]=this.mixer.clipAction(clip)
   }
   if(this.actions.Talk)this.actions.Interact=this.actions.Talk
   if(this.actions.Idle)this.actions.Idle.play()
   this.current=this.actions.Idle||null
   // rest measurements (exported pose, group at origin unrotated)
   this.group.position.set(0,-50,0);this.group.rotation.set(0,0,0);this.group.updateMatrixWorld(true)
   const pairs=[['Shoulder.L','UpperArm.L'],['UpperArm.L','LowerArm.L'],['LowerArm.L','Wrist.L'],
     ['Shoulder.R','UpperArm.R'],['UpperArm.R','LowerArm.R'],['LowerArm.R','Wrist.R'],
     ['Hips','Abdomen'],['Abdomen','Torso'],['Torso','Chest'],['Chest','Neck'],['Neck','Head'],
     ['UpperLeg.L','LowerLeg.L'],['LowerLeg.L','Foot.L'],['UpperLeg.R','LowerLeg.R'],['LowerLeg.R','Foot.R'],
     ['Wrist.L','Index1.L'],['Wrist.R','Index1.R']]
   for(const [a,b] of pairs){
     const ba=this.bones[a],bb=this.bones[b];if(!ba||!bb)continue
     ba.getWorldPosition(_a);bb.getWorldPosition(_b)
     const dir=_b.clone().sub(_a);const len=dir.length()
     this.segLen.set(a,len)
   }
   for(const side of ['L','R']){
     const foot=this.bones['Foot.'+side],shin=this.bones['LowerLeg.'+side]
     if(foot&&shin&&foot.parent!==shin){
       const axis=shin.worldToLocal(foot.getWorldPosition(V3())).normalize()
       this.restFoot.set('Foot.'+side,{axis,position:foot.position.clone()})
     }
   }
   this.restHip=this.bones.Hips?.position.clone()
   for(const name in this.bones)this.restQ.set(name,this.bones[name].quaternion.clone())
   this.group.position.set(0,0,0)
   {const hip=this.bones['Hips'];this.hipH=hip?hip.getWorldPosition(new T.Vector3()).y:0.98}
   this.loaded=true
  }catch(e){this.loadError=e;console.error('person load failed',this.name,e)}
 }
 // Fade support for camera occlusion. Avoid flipping transparent/needsUpdate on every frame
 // (shader recompilation causes multi-hundred-ms hitches when walking past NPCs).
 setOpacity(v){
   if(Math.abs((this._opacity??1)-v)<.01)return
   this._opacity=v
   if(!this._mats){
     this._mats=[]
     this.group.traverse(o=>{if(o.isMesh&&o.material){for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(!this._mats.includes(m))this._mats.push(m)}})
   }
   const wantTrans=v<.99
   for(const m of this._mats){
     const changed=m.transparent!==wantTrans
     m.transparent=wantTrans;m.opacity=v;m.depthWrite=v>.8
     if(changed)m.needsUpdate=true
   }
 }
 play(name,fade=.18){
  if(!this.loaded)return
  const a=this.actions[name]||this.actions.Idle;if(!a||a===this.current)return
  if(this.current)this.current.fadeOut(fade)
  a.reset().fadeIn(fade).play();this.current=a
 }
 resetPose(){
  if(this.restHip)this.bones.Hips.position.copy(this.restHip)
  for(const [name,rest] of this.restFoot)this.bones[name].position.copy(rest.position)
  for(const [name,q] of this.restQ){const b=this.bones[name];if(b)b.quaternion.copy(q)}
 }
 boneWorld(name,out){
  const b=this.bones[name];if(!b)return out.set(0,0,0)
  return b.getWorldPosition(out)
 }
 // Rotate a bone (in world space) so its rest direction (bone->child joint)
 // points at target. Two-bone IK uses this twice.
 aimBone(name,childName,target){
  const bone=this.bones[name],child=this.bones[childName]
  if(!bone||!child)return
  bone.getWorldPosition(_a);child.getWorldPosition(_b)
  _b.sub(_a).normalize() // current world direction of this bone segment
  _c.copy(target).sub(_a).normalize()
  _q.setFromUnitVectors(_b,_c)
  bone.getWorldQuaternion(_q2)
  _q.multiply(_q2) // desired world quaternion (frame-correct)
  const parent=bone.parent
  if(parent){parent.getWorldQuaternion(_qp);_qp.invert();_qp.multiply(_q);bone.quaternion.copy(_qp)}
  else bone.quaternion.copy(_q)
 }
 aimTwoBone(rootName,midName,endName,target,poleDir){
  const rb=this.bones[rootName],mb=this.bones[midName]
  if(!rb||!mb)return
  rb.getWorldPosition(_ikS);mb.getWorldPosition(_ikE0)
  const L1=this.segLen.get(rootName)||.3,L2=this.segLen.get(midName)||.28
  _a.copy(target).sub(_ikS);let dist=_a.length();_a.normalize()
  dist=clamp(dist,abs(L1-L2)+.02,L1+L2-.015)
  _ikT.copy(_ikS).addScaledVector(_a,dist)
  const cosA=clamp((L1*L1+dist*dist-L2*L2)/(2*L1*dist),-1,1)
  const h=L1*Math.sqrt(Math.max(0,1-cosA*cosA))
  _b.copy(poleDir).addScaledVector(_a,-poleDir.dot(_a))
  if(_b.lengthSq()<1e-6)_b.set(0,-1,0).addScaledVector(_a,-_a.y)
  _b.normalize()
  _ikE.copy(_ikS).addScaledVector(_a,L1*cosA).addScaledVector(_b,h)
  this.aimBone(rootName,midName,_ikE)
  const rest=this.restFoot.get(endName)
  if(!rest)this.aimBone(midName,endName,_ikT)
  else{
    // These rigs export independent ankle controls alongside the body.
    const shin=this.bones[midName],foot=this.bones[endName]
    const current=shin.getWorldQuaternion(_q2)
    _ikAx.copy(rest.axis).applyQuaternion(current)
    _ikDes.copy(_ikT).sub(shin.getWorldPosition(_ikSh)).normalize()
    _q.setFromUnitVectors(_ikAx,_ikDes).multiply(current)
    shin.quaternion.copy(shin.parent.getWorldQuaternion(_qp).invert().multiply(_q))
    foot.position.copy(foot.parent.worldToLocal(_ikLoc.copy(_ikT)))
  }
 }
 // person facing direction in world space (from group yaw + calibrated local forward)
 facing(out=new T.Vector3()){
  return out.copy(this.fwdLocal).applyQuaternion(this.group.quaternion)
 }
 right(out=new T.Vector3()){
  return out.set(1,0,0).applyQuaternion(this.group.quaternion)
 }
 update(dt){
  if(!this.loaded)return
  if(this.poseFn){
    if(this.poseMode==='rootOnly'){
      this.mixer.update(dt)
      this.poseFn(this)
    }else{
      if(this.current&&this.current.isRunning())this.current.fadeOut(.1)
      this.resetPose()
      this.poseFn(this)
    }
    this.group.updateMatrixWorld(true)
  }else{
    this.mixer.update(dt)
    // Upper-body overlay runs after the mixer so the legs keep their real
    // locomotion clip while the torso and arms stay locked on the aim line.
    if(this.overlay){this.overlay(this);this.group.updateMatrixWorld(true)}
  }
 }
 setPose(fn,mode='reset'){this.poseFn=fn;this.poseMode=mode;if(fn&&mode!=='rootOnly'&&this.current){this.current.fadeOut(.08);this.current=null}}
 clearPose(){this.poseFn=null;this.resetPose();this.play('Idle',.15)}
 attachToBone(name,obj){
  const b=this.bones[name];if(!b)return
  obj.position.set(0,.09,0);obj.rotation.set(0,0,0);b.add(obj)
 }
 detachAll(){
  for(const n of ['Wrist.L','Wrist.R']){
    const b=this.bones[n];if(!b)continue
    for(let i=b.children.length-1;i>=0;i--){const c=b.children[i];if(c.isMesh||c.isGroup){b.remove(c)}}
  }
 }
}

// Dumbbell prop (handle along local X; plate discs at ends)
export function makeDumbbell(weight=10,parent=null){
 const g=new T.Group();g.name='Dumbbell'
 const bar=new T.Mesh(new T.CylinderGeometry(.018,.018,.34,10),new T.MeshStandardMaterial({color:0x8f979c,roughness:.3,metalness:.9}))
 bar.rotation.z=PI/2;bar.castShadow=true;g.add(bar)
 const r=clamp(.055+weight*.004,.06,.11)
 for(const sx of [-1,1])for(let i=0;i<2;i++){
   const disc=new T.Mesh(new T.CylinderGeometry(r-i*.012,r-i*.012,.035,18),new T.MeshStandardMaterial({color:0x1c1e20,roughness:.55,metalness:.3}))
   disc.rotation.z=PI/2;disc.position.x=sx*(.13+i*.045);disc.castShadow=true;g.add(disc)
   const band=new T.Mesh(new T.TorusGeometry(r-i*.012+.002,.006,6,20),new T.MeshStandardMaterial({color:0xf7d117,roughness:.5}))
   band.rotation.y=PI/2;band.position.x=sx*(.13+i*.045)+.02;g.add(band)
 }
 if(parent)parent.add(g)
 return g
}
export function makeBarbell(kg=20,len=2.2,parent=null){
 const g=new T.Group();g.name='Barbell'
 const bar=new T.Mesh(new T.CylinderGeometry(.015,.015,len,10),new T.MeshStandardMaterial({color:0x9aa2a8,roughness:.25,metalness:.95}))
 bar.rotation.z=PI/2;bar.castShadow=true;g.add(bar)
 const plate=(x,r)=>{const p=new T.Mesh(new T.CylinderGeometry(r,r,.04,24),new T.MeshStandardMaterial({color:0x17191b,roughness:.5,metalness:.35}));p.rotation.z=PI/2;p.position.x=x;p.castShadow=true;g.add(p)
   const ring=new T.Mesh(new T.TorusGeometry(r*.55,.008,6,24),new T.MeshStandardMaterial({color:0xf7d117,roughness:.5}));ring.rotation.y=PI/2;ring.position.x=x+(x>0?.022:-.022);g.add(ring)}
 plate(len/2-.18,.21);plate(len/2-.24,.21);plate(-len/2+.18,.21);plate(-len/2+.24,.21)
 if(kg>40){plate(len/2-.3,.16);plate(-len/2+.3,.16)}
 if(parent)g.add(parent)
 return g
}

export function makeAccessory(kind){
 const g=new T.Group();g.name='Accessory_'+kind
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.7,metalness:.05})
 if(kind==='cap'){
   const dome=new T.Mesh(new T.SphereGeometry(.125,16,10,0,Math.PI*2,0,Math.PI*.55),mat(0x1d2126))
   dome.position.y=.045;dome.scale.set(1,.82,1.08);g.add(dome)
   const brim=new T.Mesh(new T.CylinderGeometry(.115,.13,.015,16,1,false,-.7,1.4),mat(0x1d2126))
   brim.position.set(0,.045,.1);brim.scale.set(1,1,1.25);g.add(brim)
 }else if(kind==='headphones'){
   const band=new T.Mesh(new T.TorusGeometry(.115,.016,8,20,Math.PI),mat(0x17191c))
   band.rotation.z=0;band.rotation.y=0;band.position.y=.03;g.add(band)
   for(const sx of [-1,1]){
     const cup=new T.Mesh(new T.CylinderGeometry(.045,.05,.035,14),mat(0x22262b))
     cup.rotation.z=PI/2;cup.position.set(sx*.115,.02,0);g.add(cup)
     const pad=new T.Mesh(new T.TorusGeometry(.032,.012,8,16),mat(0xf7d117))
     pad.rotation.y=PI/2;pad.position.set(sx*.1,.02,0);g.add(pad)
   }
 }else if(kind==='towel'){
   const t=new T.Mesh(new T.BoxGeometry(.3,.36,.035),mat(0xe8e6da))
   t.position.set(.05,-.1,.02);t.rotation.z=.15;g.add(t)
   const stripe=new T.Mesh(new T.BoxGeometry(.3,.06,.04),mat(0xf7d117))
   stripe.position.set(.05,-.22,.02);stripe.rotation.z=.15;g.add(stripe)
 }
 g.traverse(o=>{if(o.isMesh)o.castShadow=true})
 return g
}

// Local previews for character artists. Keep this roster editable independently.
export const CAST=[
 {id:'player',name:'You',file:'survivalist.glb',height:1,top:null,legs:null},
 {id:'receptionist',name:'Aisha · Reception',file:'tf.glb',height:1.08,top:null,legs:null},
 {id:'trainerMira',name:'Mira · Trainer',file:'tf.glb',height:1.16,top:null,legs:null},
 {id:'trainerDev',name:'Dev · Trainer',file:'survivalist.glb',height:1.04,top:null,legs:null},
 {id:'memberRohan',name:'Rohan',file:'survivalchar.glb',height:1,top:null,legs:null},
 {id:'memberKabir',name:'Kabir',file:'survivalchar.glb',height:.94,top:null,legs:null},
 // woman.glb re-exported 2026-12-19 (T->A rigid arm deform, donor-facing
 // aligned): bind/Idle/Walk verified in Blender renders. Studio preview only
 // until animation parity (14 clips) is complete; main cast stays .gltf.
 {id:'memberSana',name:'Sana',file:'woman.glb',height:.98,top:null,legs:null},
 {id:'memberVikram',name:'Vikram',file:'survivalist.glb',height:.97,top:null,legs:null},
 {id:'memberArun',name:'Arun',file:'survivalchar.glb',height:.95,top:null,legs:null},
 {id:'memberNila',name:'Nila',file:'tf.glb',height:1.12,top:null,legs:null},
 {id:'memberIsha',name:'Isha',file:'woman.glb',height:.94,top:null,legs:null},
]

export function createPeople(scene,W,ctx){
 const cast=ctx.cast||CAST
 const persons=new Map();let loadPromise=null,loaded=false
 const player=new Person('player',cast[0].file,{height:cast[0].height,top:cast[0].top,legs:cast[0].legs,rotX:cast[0].rotX||0,fwd:cast[0].fwd||null})
 persons.set('player',player);scene.add(player.group);player.group.visible=false
 let thirdPerson=true,exerciseActive=false
 const prevWalk={x:0,z:0,init:false}
 function ensureLoaded(){
  if(loadPromise)return loadPromise
  loadPromise=(async()=>{
   await Promise.all(cast.map(async c=>{
     let p=persons.get(c.id)
     if(!p){p=new Person(c.id,c.file,{height:c.height,top:c.top,legs:c.legs,rotX:c.rotX||0,fwd:c.fwd||null});persons.set(c.id,p);scene.add(p.group)}
     p.name=c.name
     await p.load()
     if(c.acc&&p.loaded){
       const acc=makeAccessory(c.acc)
       acc.position.set(0,.1,0)
       if(c.acc==='towel'){acc.position.set(.16,-.05,.1);acc.rotation.set(.2,.3,.5)}
       p.bones['Head']?.add(acc)
     }
     p.group.visible=false
   }))
   loaded=true
  })()
  return loadPromise
 }
 window.addEventListener('keydown',e=>{
   if(!e.repeat&&e.code==='KeyV'&&!ctx.game.driving&&!exerciseActive&&ctx.uiMode()==='play'){
     thirdPerson=!thirdPerson
     ctx.notice(thirdPerson?'Third-person camera':'First-person camera')
   }
 })
 const _v=V3(),_v2=V3()
 // Locomotion state with hysteresis. Speed comes from the controller's
 // already-smoothed walk.speed, never a raw per-frame position delta, so a
 // dt spike or wall brush cannot flip Walk<->Run<->Sprint or jump timeScale.
 let loco='Idle',locoScale=1
 function locoStep(sp){
  if(loco==='Idle'&&sp>.3)loco='Walk'
  else if(loco==='Walk'&&sp>3.0)loco='Run'
  else if(loco==='Run'&&sp<2.4)loco='Walk'
  else if(loco==='Run'&&sp>5.1)loco='Sprint'
  else if(loco==='Sprint'&&sp<4.5)loco='Run'
  else if((loco==='Walk'||loco==='Run'||loco==='Sprint')&&sp<.18)loco='Idle'
  return loco
 }
 const _aoFwd=V3(),_aoRight=V3(),_aoChest=V3(),_aoDir=V3(),_aoTgt=V3(),_aoPole=V3(),_aoWrist=V3(),_aoSup=V3()
 function aimOverlay(p){
  const walk=ctx.game.walk
  _aoFwd.set(-sin(walk.yaw),0,-cos(walk.yaw));_aoRight.set(cos(walk.yaw),0,-sin(walk.yaw))
  p.boneWorld('Chest',_aoChest)
  const elevation=walk.pitch+(walk.recoil||0)*1.5
  _aoDir.copy(_aoFwd).multiplyScalar(cos(elevation)).setY(sin(elevation))
  _aoTgt.copy(_aoChest).addScaledVector(_aoDir,14).addScaledVector(_aoRight,.08)
  _aoPole.copy(_aoRight).multiplyScalar(.75);_aoPole.y-=1
  p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',_aoTgt,_aoPole)
  p.boneWorld('Wrist.R',_aoWrist)
  _aoSup.copy(_aoWrist).addScaledVector(_aoFwd,.24).addScaledVector(_aoRight,-.04);_aoSup.y-=.015
  _aoPole.copy(_aoRight).multiplyScalar(-.75);_aoPole.y-=1
  p.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',_aoSup,_aoPole)
 }
 let breath=0,lean=0,turn=0,corrected=false
 const chestBase=new T.Quaternion(),neckBase=new T.Quaternion()
 function athleticMotion(p){
   // Small corrections on top of the locomotion clip, always relative to
   // mixer output. Keep the eyes up as the chest leans into acceleration.
   const torso=p.bones.Torso,neck=p.bones.Neck
   if(!torso||!neck)return
   chestBase.copy(torso.quaternion);neckBase.copy(neck.quaternion);corrected=true
   torso.rotateX(lean+.009*Math.sin(breath))
   torso.rotateZ(turn)
   neck.rotateX(-lean*.7)
 }
 function airborneAim(p){p.poseOverride(p);aimOverlay(p)}
 function updatePlayer(dt){
  const g=ctx.game,walk=g.walk
  if(!player.loaded)return
  // Three skips writes on constant tracks. Undo our previous offsets so
  // the breathing correction cannot accumulate over long idle periods.
  if(corrected){
    player.bones.Torso.quaternion.copy(chestBase)
    player.bones.Neck.quaternion.copy(neckBase)
    corrected=false
  }
  if(g.driving){player.group.visible=false;prevWalk.init=false;return}
  const show=thirdPerson||exerciseActive
  player.group.visible=show
  if(!show){prevWalk.init=false;return}
  if(exerciseActive)return
  const fy=W.floor(walk.x,walk.z)
  player.group.position.set(walk.x,fy+(walk.air||0),walk.z)
  let targetYaw
  if(prevWalk.init){
   const vx=walk.x-prevWalk.x,vz=walk.z-prevWalk.z
   if(Math.hypot(vx,vz)>0.002&&dt>0)targetYaw=Math.atan2(vx,vz)
  }
  const facingAim=walk.armed||walk.beaming||walk.hammerEquipped
  if(targetYaw===undefined||walk.flying||facingAim)targetYaw=walk.yaw+PI
  player.yaw=facingAim?targetYaw:player.yaw+angle(player.yaw,targetYaw)*min(1,dt*10)
  player.group.rotation.set(0,player.yaw,0)
  prevWalk.x=walk.x;prevWalk.z=walk.z;prevWalk.init=true
  const sp=max(0,walk.speed||0),state=locoStep(sp)
  breath+=dt*(1.7+sp*.35)
  lean=drift(lean,.115*clamp((sp-2)/4.4),7,dt)
  turn=drift(turn,clamp(angle(player.yaw,targetYaw),-.28,.28)*clamp(sp/5)*.47,7,dt)
  const armed=!!walk.armed,rifle=walk.weaponKind==='rifle'
  const strike=walk.action&&player.actions[walk.action]
  if(strike&&!(armed&&walk.action==='Gun_Shoot'&&state!=='Idle')){
   // Moving shots keep the leg cycle. Standing shots retain the recoil clip.
   player.overlay=armed&&walk.action==='Gun_Shoot'?aimOverlay:null
   player.play(walk.action==='Gun_Shoot'&&rifle?'Rifle_Shoot':walk.action,.07)
   player.speedScale=1
  }else if(armed){
   player.group.rotation.y=walk.yaw+PI
   if(state==='Idle'){
    player.overlay=aimOverlay
    player.play(rifle?'Idle_Rifle_Aim':'Idle_Gun_Pointing',.16)
    player.speedScale=1
   }else{
    // Legs keep real locomotion; torso/arms stay on the aim line.
    player.play(state==='Walk'?'Walk':'Run',.2)
    const natural=state==='Walk'?(player.walkRate||1.35)*player.height:3.62*player.height
    locoScale=drift(locoScale,clamp(sp/natural,.65,state==='Walk'?1.3:1.45),6,dt)
    player.speedScale=locoScale
    player.overlay=aimOverlay
   }
  }else{
   player.overlay=null
   if(state==='Idle'){player.play('Idle',.2);player.speedScale=1;locoScale=1}
   else{
    player.play(state==='Walk'?'Walk':'Run',.19)
    const natural=state==='Walk'?(player.walkRate||1.35)*player.height:3.62*player.height
    const maxScale=walk.flash?2.85:state==='Sprint'?1.45:1.15
    locoScale=drift(locoScale,clamp(sp/natural,.75,maxScale),walk.flash?12:6,dt)
    player.speedScale=locoScale
   }
  }
  if(strike&&walk.actionDuration&&player.lastStrike!==walk.strikeId){
   player.current.reset().setLoop(T.LoopOnce,1).play()
   player.current.clampWhenFinished=true
   player.lastStrike=walk.strikeId
   player.speedScale=player.current.getClip().duration/walk.actionDuration
  }
  if(player.current)player.current.timeScale=player.speedScale
  // Superpowers own the full pose while active (flight, shield, laser...).
  if(player.poseOverride)player.overlay=walk.armed&&walk.flying?airborneAim:player.poseOverride
  else if(!armed&&!strike&&(!walk.air||walk.roof))player.overlay=athleticMotion
 }
 const camTarget=V3(),camGoal=V3()
 let camPull=1,camDist=3.6,camFov=55,camInit=false,armedPull=1,aimBlend=0
 function updateCamera(dt){
  if(exerciseActive)return // gym owns the camera during exercises
  const g=ctx.game
  if(g.driving||!thirdPerson||ctx.uiMode()==="intro")return
  const walk=g.walk
  const slamming=ctx.powers?.punchingGround&&!walk.armed
  camGoal.set(walk.x,W.floor(walk.x,walk.z)+(slamming?.84:1.43)+(walk.air||0),walk.z)
  if(!camInit||camTarget.distanceToSquared(camGoal)>100){camTarget.copy(camGoal);camInit=true}
  camTarget.lerp(camGoal,1-Math.exp(-16*dt))
  // Hold C while unarmed for a close front view. Leave movement and aim untouched.
  const portrait=g.keys?.has('KeyC')&&!walk.flying&&!walk.armed&&!walk.action
  const yaw=walk.yaw+(portrait?PI:0),pitch=walk.pitch+(walk.recoil||0)
  const fwd=_v.set(-sin(yaw),0,-cos(yaw))
  // Wide smooth entrance bulge instead of the old hard x=23 distance snap.
  const entry=Math.exp(-(((walk.x-18)/12)**2)-(((walk.z+280)/14)**2))
  const fly=walk.flying?clamp((walk.speed||0)/24):0
  const tossing=ctx.powers?.mode==='storm'&&ctx.powers.storm.phase!=='ready'
  const wantDist=portrait?1.46:tossing?5.3:slamming?4.6:walk.ads?1.08:walk.flying?4.3+1.5*fly:(document.documentElement.classList.contains('touch-play')?4.45:3.6)+.55*entry
  camDist=drift(camDist,wantDist,walk.ads?14:walk.flying?3.2:4.2,dt)
  const dist=camDist
  const eye=_v2.copy(camTarget).addScaledVector(fwd,-dist*cos(pitch*.7))
  eye.y=camTarget.y+(portrait?.14:walk.ads?.2:1.1)-dist*sin(pitch*.7)*.9
  // Pull in front of obstructions with a dense march and damped return.
  let d=0
  const N=14
  for(let s=1;s<=N;s++){
   const f=s/N
   const px=camTarget.x+(eye.x-camTarget.x)*f,pz=camTarget.z+(eye.z-camTarget.z)*f
   const py=camTarget.y+(eye.y-camTarget.y)*f
   if(W.blocked(px,pz,.22,py-W.floor(px,pz)))break
   d=f
  }
  if(d<camPull||d-camPull>.06)camPull=drift(camPull,d,d<camPull?18:4,dt)
  const cam=ctx.camera
  if(camPull<.14&&!walk.flying){player.group.visible=false;cam.position.copy(camTarget);cam.position.y+=.17;cam.rotation.set(pitch,yaw,0,'YXZ');return}
  cam.position.lerpVectors(camTarget,eye,camPull)
  if(!walk.air&&!walk.flying&&walk.x>26&&walk.x<54&&walk.z>-288&&walk.z<-272){
   const ceil=6.72
   if(cam.position.y>ceil)cam.position.y=drift(cam.position.y,ceil,12,dt)
  }
  const fy=W.floor(cam.position.x,cam.position.z)+.3
  if(cam.position.y<fy)cam.position.y=fy
  cam.lookAt(camTarget.x+fwd.x*1.5,camTarget.y+.12+1.5*sin(pitch),camTarget.z+fwd.z*1.5)
  if(portrait)cam.lookAt(camTarget.x,camTarget.y-.065,camTarget.z)
  aimBlend=drift(aimBlend,walk.ads?1:0,17,dt)
  if(walk.armed||walk.beaming){
   // Shoulder camera with real wall collision, damped boom, no clipping.
   _aoRight.set(cos(yaw),0,-sin(yaw))
   const shoulder=1.45-.53*aimBlend,side=.5-.12*aimBlend
   _aoTgt.set(camTarget.x-fwd.x*shoulder+_aoRight.x*side,
     camTarget.y+.18-.04*aimBlend,camTarget.z-fwd.z*shoulder+_aoRight.z*side)
   let f=1
   for(let s=1;s<=12;s++){
    const t=s/12
    const px=camTarget.x+(_aoTgt.x-camTarget.x)*t,pz=camTarget.z+(_aoTgt.z-camTarget.z)*t
    const py=camTarget.y+(_aoTgt.y-camTarget.y)*t
    if(W.blocked(px,pz,.2,py-W.floor(px,pz))){f=(s-1)/12;break}
   }
   armedPull=f<armedPull?f:drift(armedPull,f,5,dt)
   cam.position.lerpVectors(camTarget,_aoTgt,armedPull)
   cam.rotation.set(pitch+(walk.recoil||0)*(walk.ads?.6:1),yaw,0,'YXZ')
  }
  const flashBoost=walk.flash?clamp((walk.speed||0)/24,0,1)*16:0
  const wantFov=walk.ads?(walk.weaponKind==='rifle'?32:39):portrait?48:tossing?64:walk.flying?55+14*fly:walk.flash?58+flashBoost:loco==='Sprint'?62:loco==='Run'?58:55
  camFov=drift(camFov,wantFov,walk.flying?4.5:10,dt)
  if(Math.abs(cam.fov-camFov)>.05){cam.fov=camFov;cam.updateProjectionMatrix()}
 }
 function update(dt,worldDt=dt){
   if(player.jerseys&&player.selected!==ctx.settings?.jersey){
      player.selected=ctx.settings.jersey
      for(const material of player.jerseys)material.color.setHex([0xe54a24,0x244987,0xf0b422,0x20212b][player.selected]??0xe54a24)
   }
   updatePlayer(dt)
   const view=ctx.game.driving?ctx.game.car:ctx.game.walk
   for(const p of persons.values()){
     const pos=p.group.position
     p.elapsed=(p.elapsed||0)+(p===player?dt:worldDt)
     const distant=p!==player&&(!p.group.visible||view.roof||view.air>9||Math.hypot(pos.x-view.x,pos.z-view.z)>26)
     if(distant&&p.elapsed<(phone?.2:.12))continue
     if(phone&&p!==player&&p.elapsed<.048&&!exerciseActive&&
        (view.x-pos.x)**2+(view.z-pos.z)**2>100)continue
     p.update(p.elapsed)
     p.elapsed=0
   }
   const air=(ctx.game.walk.air||0)-(ctx.game.walk.roof||0)
   if(air>0&&!ctx.game.walk.flying&&player.loaded&&player.group.visible&&!exerciseActive&&!ctx.game.walk.action){
     const tuck=clamp(air/.52)
     _aoPole.set(0,.45,1).applyQuaternion(player.group.quaternion)
     for(const side of ['L','R']){
       const end='Foot.'+side
       _aoTgt.set(side==='L'?.14:-.14,.14+tuck*(side==='L'?.3:.155),tuck*(side==='L'?.26:-.22))
       player.group.localToWorld(_aoTgt)
       player.boneWorld(end,_aoWrist).lerp(_aoTgt,tuck)
       player.aimTwoBone('UpperLeg.'+side,'LowerLeg.'+side,end,_aoWrist,_aoPole)
     }
   }
   updateCamera(dt)
 }
 return {persons,player,ensureLoaded,update,setExerciseActive(v){exerciseActive=v},get thirdPerson(){return thirdPerson},get loaded(){return loaded},get exerciseActive(){return exerciseActive},setThirdPerson(v){thirdPerson=!!v}}
}
