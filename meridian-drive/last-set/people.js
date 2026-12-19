import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {PI,sin,cos,abs,min,max,clamp,mix,angle} from './atlas.js'

// Human characters for Body Mechanics. Cast models are Quaternius CC0
// glTF (see docs/BODY_MECHANICS_ASSET_CREDITS.md), one shared skeleton:
// Root>Hips>Abdomen>Torso>Chest>Neck>Head, Shoulder/UpperArm/LowerArm/
// Wrist.L|R, UpperLeg/LowerLeg/Foot.L|R. Exercise posing uses analytic
// two-bone aiming (world-space), so no bone-axis assumptions are needed.

const loader=new GLTFLoader()
const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const _a=V3(),_b=V3(),_c=V3(),_q=new T.Quaternion(),_q2=new T.Quaternion(),_qp=new T.Quaternion()

export class Person{
 constructor(name,file,opts={}){
  this.name=name;this.file=file
  this.height=opts.height||1
  this.tintTop=opts.top||null;this.tintLegs=opts.legs||null;this.rotX=opts.rotX||0;if(opts.fwd)this.fwdLocal.set(opts.fwd[0],opts.fwd[1],opts.fwd[2])
  this.group=new T.Group();this.group.name='Person_'+name
  this.bones={};this.restQ=new Map();this.restFoot=new Map();this.segLen=new Map()
  this.mixer=null;this.actions={};this.current=null
  this.poseFn=null;this.loaded=false;this.loadError=null
  this.yaw=0;this.speedScale=1;this.fwdLocal=V3(0,0,1) // calibrated by QA screenshot
 }
 async load(){
  try{
   const url=new URL('../assets/people/'+this.file,import.meta.url).href
   const gltf=await loader.loadAsync(url)
   this.model=gltf.scene
   this.model.traverse(o=>{
     if(o.isMesh){o.castShadow=true;o.receiveShadow=false
       if(o.material){o.material=o.material.clone();o.material.roughness=.82
         const colours={
           You:{Skin:0xb87753,Purple:0xe54a24,LightBlue:0x192736},
           Aisha:{Skin:0xb87955,LimeGreen:0x154b46,Red:0x281c23,Brown:0x2e1e1c},
           Mira:{Skin:0x96583e,White:0xffb323,Orange:0x222539,Hair_Blond:0x201719},
           Dev:{Skin:0x99573d,White:0xffbe31,LightBlue:0x152331,Red_Dark:0x201819,Red:0x332222},
           Rohan:{Skin:0xcf8c61,Skin_Darker:0xa36146,Red_Dark:0x00867c,LightBlue:0x26334b},
           Kabir:{Skin:0xb5724e,LightBrown:0x304668,Red_Dark:0x364f71},
           Sana:{Skin:0xd69669,Pink:0x8a2d55,Grey:0x1f2634},
           Vikram:{Skin:0x885139,Purple:0x2a6970,LightBlue:0x1c2028}
         }
         const palette={Hair:0x241a1a,Hair_Brown:0x261a16,Eyebrows:0x241817,...colours[this.name.split(' ')[0]]}
         const color=palette[o.material.name]
         if(color!==undefined)o.material.color.setHex(color)
         if(this.name==='You'&&o.material.name==='Purple')(this.jerseys??=[]).push(o.material)
       }
     }
     if(o.isBone){this.bones[o.name]=o
       if(/[LR]$/.test(o.name))this.bones[o.name.slice(0,-1)+'.'+o.name.slice(-1)]=o}
   })
   this.group.add(this.model)
   if(this.rotX)this.model.rotation.x=this.rotX
   this.group.scale.setScalar(this.height)
   // animation clips: strip root/bob translation from locomotion for manual driving
   this.mixer=new T.AnimationMixer(this.model)
   const stripBody=name=>{
     const clip=T.AnimationClip.findByName(gltf.animations,name)
     if(!clip)return null
     clip.tracks=clip.tracks.filter(t=>{
       const [node,prop]=t.name.split('.')
       return !(prop==='position'&&(node==='Body'||node==='Root'))
     })
     return clip
   }
   for(const n of ['Idle','Idle_Neutral','Walk','Run','Wave','Interact','Death','Punch_Right','Kick_Right','Sword_Slash','Idle_Gun_Pointing','Gun_Shoot']){
     const clip=stripBody(n)
     if(clip)this.actions[n.replace('Idle_Neutral','Idle')]=this.mixer.clipAction(clip)
   }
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
   for(const name in this.bones)this.restQ.set(name,this.bones[name].quaternion.clone())
   this.group.position.set(0,0,0)
   {const hip=this.bones['Hips'];this.hipH=hip?hip.getWorldPosition(new T.Vector3()).y:0.98}
   this.loaded=true
  }catch(e){this.loadError=e;console.error('person load failed',this.name,e)}
 }
 play(name,fade=.18){
  if(!this.loaded)return
  const a=this.actions[name];if(!a||a===this.current)return
  if(this.current)this.current.fadeOut(fade)
  a.reset().fadeIn(fade).play();this.current=a
 }
 resetPose(){
  for(const [name,rest] of this.restFoot)this.bones[name].position.copy(rest.position)
  for(const [name,q] of this.restQ){const b=this.bones[name];if(b)b.quaternion.copy(q)}
 }
 boneWorld(name,out){
  const b=this.bones[name];if(!b)return out.set(0,0,0)
  this.group.updateMatrixWorld(true);return b.getWorldPosition(out)
 }
 // Rotate a bone (in world space) so its rest direction (bone->child joint)
 // points at target. Two-bone IK uses this twice.
 aimBone(name,childName,target){
  const bone=this.bones[name],child=this.bones[childName]
  if(!bone||!child)return
  this.group.updateMatrixWorld(true)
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
  const S=this.bones[rootName]?.getWorldPosition(V3()),E0=this.bones[midName]?.getWorldPosition(V3())
  if(!S||!E0)return
  this.group.updateMatrixWorld(true)
  this.bones[rootName].getWorldPosition(S);this.bones[midName].getWorldPosition(E0)
  const L1=this.segLen.get(rootName)||.3,L2=this.segLen.get(midName)||.28
  _a.copy(target).sub(S);let dist=_a.length();_a.normalize()
  dist=clamp(dist,abs(L1-L2)+.02,L1+L2-.015)
  const T=S.clone().addScaledVector(_a,dist)
  const cosA=clamp((L1*L1+dist*dist-L2*L2)/(2*L1*dist),-1,1)
  const h=L1*Math.sqrt(Math.max(0,1-cosA*cosA))
  _b.copy(poleDir).addScaledVector(_a,-poleDir.dot(_a))
  if(_b.lengthSq()<1e-6)_b.set(0,-1,0).addScaledVector(_a,-_a.y)
  _b.normalize()
  const E=S.clone().addScaledVector(_a,L1*cosA).addScaledVector(_b,h)
  this.aimBone(rootName,midName,E)
  const rest=this.restFoot.get(endName)
  if(!rest)this.aimBone(midName,endName,T)
  else{
    // These rigs export independent ankle controls alongside the body.
    const shin=this.bones[midName],foot=this.bones[endName]
    const current=shin.getWorldQuaternion(_q2)
    const axis=rest.axis.clone().applyQuaternion(current)
    const desired=T.clone().sub(shin.getWorldPosition(V3())).normalize()
    _q.setFromUnitVectors(axis,desired).multiply(current)
    shin.quaternion.copy(shin.parent.getWorldQuaternion(_qp).invert().multiply(_q))
    foot.position.copy(foot.parent.worldToLocal(T.clone()))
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

export const CAST=[
 {id:'player',name:'You',file:'men-hoodie.gltf',height:.98,top:null,legs:null},
 {id:'receptionist',name:'Aisha · Reception',file:'women-formal.gltf',height:.97,top:0x8a8f96,legs:0x555a60},
 {id:'trainerMira',name:'Mira · Trainer',file:'women-casual.gltf',height:1.01,top:null,legs:null},
 {id:'trainerDev',name:'Dev · Trainer',file:'men-punk.gltf',height:1,top:null,legs:null},
 {id:'memberRohan',name:'Rohan',file:'men-casual2.gltf',height:1,top:null,legs:null},
 {id:'memberKabir',name:'Kabir',file:'men-beach.gltf',height:1.01,top:0xb5523c,legs:0x2e3338},
 {id:'memberSana',name:'Sana',file:'women-punk.gltf',height:.96,top:0x7a4a8f,legs:0x2e3338},
 {id:'memberVikram',name:'Vikram',file:'men-hoodie.gltf',height:.99,top:0x51705a,legs:0x33383d},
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
   for(const c of cast){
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
   }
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
 function updatePlayer(dt){
   const g=ctx.game,walk=g.walk
   if(!player.loaded)return
   if(g.driving){player.group.visible=false;return}
   const show=thirdPerson||exerciseActive
   player.group.visible=show
   if(!show){prevWalk.init=false;return}
   if(!exerciseActive){
     const fy=W.floor(walk.x,walk.z)
     player.group.position.set(walk.x,fy+(walk.air||0),walk.z)
     let targetYaw
     if(prevWalk.init){
       const vx=walk.x-prevWalk.x,vz=walk.z-prevWalk.z,sp=Math.hypot(vx,vz)
       if(sp>0.002&&dt>0){targetYaw=Math.atan2(vx,vz);player._speed=sp/dt}
       else player._speed=0
     }
     if(targetYaw===undefined)targetYaw=walk.yaw+PI
     player.yaw+=angle(player.yaw,targetYaw)*min(1,dt*10)
     player.group.rotation.set(0,player.yaw,0)
     const sp=player._speed||0
     if(walk.action||walk.armed){player.play(walk.action||(sp>.25?'Walk':'Idle_Gun_Pointing'),.065);player.speedScale=1;player.group.rotation.y=walk.yaw+PI}
     else if(sp<.25){player.play('Idle');player.speedScale=1}
     else if(sp<3.6){player.play('Walk');player.speedScale=clamp(sp/1.35,.7,1.5)}
     else{player.play('Run');player.speedScale=clamp(sp/3.4,.75,1.5)}
     if(player.current)player.current.timeScale=player.speedScale
     prevWalk.x=walk.x;prevWalk.z=walk.z;prevWalk.init=true
   }
 }
 const camTarget=V3()
 function updateCamera(dt){
   if(exerciseActive)return // gym owns the camera during exercises
   const g=ctx.game
   if(g.driving||!thirdPerson||ctx.uiMode()==="intro")return
   const walk=g.walk
   const show=player.loaded&&player.group.visible
   camTarget.set(walk.x,W.floor(walk.x,walk.z)+1.43+(walk.air||0),walk.z)
   const yaw=walk.yaw,pitch=walk.pitch
   const fwd=_v.set(-sin(yaw),0,-cos(yaw))
   const dist=3.6
   const eye=_v2.copy(camTarget).addScaledVector(fwd,-dist*cos(pitch*.7))
   eye.y=camTarget.y+1.1-dist*sin(pitch*.7)*.9
   // pull in front of obstructions
   let d=0
   for(let s=1;s<=8;s++){
     const px=camTarget.x+(eye.x-camTarget.x)*s/8,pz=camTarget.z+(eye.z-camTarget.z)*s/8
     if(W.blocked(px,pz,.22,eye.y-W.floor(px,pz)))break
     d=s/8
   }
   const cam=ctx.camera
   if(d<.26){player.group.visible=false;cam.position.copy(camTarget);cam.position.y+=.17;cam.rotation.set(pitch,yaw,0,'YXZ');return}
   cam.position.lerpVectors(camTarget,eye,d)
   if(walk.x>26&&walk.x<54&&walk.z>-288&&walk.z<-272)cam.position.y=Math.min(6.72,cam.position.y)
   const fy=W.floor(cam.position.x,cam.position.z)+.3
   if(cam.position.y<fy)cam.position.y=fy
   cam.lookAt(camTarget.x+fwd.x*1.5,camTarget.y+.12+1.5*sin(pitch),camTarget.z+fwd.z*1.5)
   if(walk.armed){
     cam.position.copy(camTarget).addScaledVector(fwd,-1.45*d)
     cam.position.x+=cos(yaw)*.5*d;cam.position.z-=sin(yaw)*.5*d
     cam.position.y+=.18
     cam.rotation.set(pitch,yaw,0,'YXZ')
   }
   if(cam.fov!==55){cam.fov=55;cam.updateProjectionMatrix()}
 }
 function update(dt){
   if(player.jerseys&&player.selected!==ctx.settings?.jersey){
      player.selected=ctx.settings.jersey
      for(const material of player.jerseys)material.color.setHex([0xe54a24,0x244987,0xf0b422,0x20212b][player.selected]??0xe54a24)
   }
   updatePlayer(dt)
   for(const p of persons.values())p.update(dt)
   const air=ctx.game.walk.air||0
   if(air>0&&player.loaded&&player.group.visible&&!exerciseActive&&!ctx.game.walk.action){
     const tuck=clamp(air/.52)
     const pole=V3(0,.45,1).applyQuaternion(player.group.quaternion)
     for(const side of ['L','R']){
       const end='Foot.'+side
       const target=player.group.localToWorld(V3(side==='L'?.14:-.14,.14+tuck*(side==='L'?.3:.155),tuck*(side==='L'?.26:-.22)))
       const ankle=player.boneWorld(end,V3()).lerp(target,tuck)
       player.aimTwoBone('UpperLeg.'+side,'LowerLeg.'+side,end,ankle,pole)
     }
   }
   updateCamera(dt)
 }
 return {persons,player,ensureLoaded,update,setExerciseActive(v){exerciseActive=v},get thirdPerson(){return thirdPerson},get loaded(){return loaded},get exerciseActive(){return exerciseActive},setThirdPerson(v){thirdPerson=!!v}}
}
