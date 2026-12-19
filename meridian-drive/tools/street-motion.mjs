// Bake skeletal rotations from the project's Quaternius action rig into Rocketbox space.
import * as T from '../vendor/package/build/three.module.js'
import fs from 'node:fs'
const dir='assets/people/'
const src=JSON.parse(fs.readFileSync(dir+'men-suit.gltf'))
const buf=Buffer.from(src.buffers[0].uri.split(',')[1],'base64')
const glb=fs.readFileSync(dir+'metro/ryan.glb')
const dst=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
function rig(d){
 const list=d.nodes.map(n=>{
   const b=new T.Bone()
   b.name=n.name.replace(/[:.]/g,'')
   if(n.translation)b.position.fromArray(n.translation)
   if(n.rotation)b.quaternion.fromArray(n.rotation)
   return b
 })
 const root=new T.Group()
 d.nodes.forEach((n,i)=>n.children?.forEach(k=>list[i].add(list[k])))
 list.filter(b=>!b.parent).forEach(b=>root.add(b));root.updateMatrixWorld()
 return {list,root,get:k=>root.getObjectByName(k)}
}
function data(i){
 const a=src.accessors[i],v=src.bufferViews[a.bufferView]
 return new Float32Array(buf.buffer,buf.byteOffset+(a.byteOffset||0)+(v.byteOffset||0),a.count*({VEC3:3,VEC4:4,SCALAR:1}[a.type]))
}
const names={Hips:'Hips',Spine:'Abdomen',Spine1:'Torso',Spine2:'Chest',Neck:'Neck',Head:'Head'}
for(const side of ['Left','Right'])for(const [a,b] of Object.entries({Shoulder:'Shoulder',Arm:'UpperArm',ForeArm:'LowerArm',Hand:'Wrist',UpLeg:'UpperLeg',Leg:'LowerLeg',Foot:'Foot'}))names[side+a]=b+side[0]
const world=b=>b.getWorldQuaternion(new T.Quaternion())
const pos=b=>b.getWorldPosition(new T.Vector3())
const clips=[]
for(const a of src.animations){
 if(!/^(Run|Death|Gun_Shoot|Idle_Gun_Pointing|Sword_Slash|Punch_.*|Kick_.*|HitRecieve.*)$/.test(a.name))continue
 const s=rig(src),d=rig(dst)
 const bindings=Object.entries(names).map(([k,v])=>{
   const from=s.get(v),to=d.get('mixamorig'+k)
   const correction=world(from).invert().multiply(world(to))
   const next=Object.keys(names).find(key=>s.get(names[key]).parent===from&&d.get('mixamorig'+key).parent===to)
   const align=next&&/Arm|Leg/.test(k)?new T.Quaternion().setFromUnitVectors(
     pos(d.get('mixamorig'+next)).sub(pos(to)).normalize(),
     pos(s.get(names[next])).sub(pos(from)).normalize()
   ):new T.Quaternion()
   correction.copy(world(from).invert().multiply(align).multiply(world(to)))
   return {from,to,correction,values:[]}
 })
 const tracks=a.channels.map(c=>{
   const m=a.samplers[c.sampler],key=c.target.path
   const Track=key==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
   return new Track(s.list[c.target.node].name+'.'+(key==='rotation'?'quaternion':key==='translation'?'position':'scale'),data(m.input),data(m.output))
 })
 const clip=new T.AnimationClip(a.name,-1,tracks),mixer=new T.AnimationMixer(s.root)
 mixer.clipAction(clip).setLoop(T.LoopOnce,1).play().clampWhenFinished=true
 const times=[],hips=[],start=pos(s.get('Hips')),N=Math.ceil(30*clip.duration)
 for(let i=0;i<=N;i++){
   const t=clip.duration*i/N;times.push(t);mixer.setTime(t)
   const shift=pos(s.get('Hips')).sub(start)
   if(a.name!=='Death')shift.x=shift.z=0
   hips.push(...shift.toArray())
   for(const {from,to,correction,values} of bindings){
     to.quaternion.copy(world(to.parent).invert().multiply(world(from)).multiply(correction))
     values.push(...to.quaternion.toArray())
   }
 }
 clips.push({name:a.name,times,hips,rotations:Object.fromEntries(bindings.map(b=>[b.to.name,b.values]))})
}
fs.writeFileSync(dir+'metro/action.json',JSON.stringify(clips,(k,v)=>typeof v==='number'?+v.toFixed(5):v))
