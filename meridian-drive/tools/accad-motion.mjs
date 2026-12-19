// Run after street-motion.mjs with the OSU Male2_bvh.zip archive as argument.
import * as T from '../vendor/package/build/three.module.js'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const dir='assets/people/metro/'
const glb=fs.readFileSync(dir+'ryan.glb')
const dst=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
const vec=(...v)=>new T.Vector3(...v)
const quat=()=>new T.Quaternion()
function read(file){
 const raw=execFileSync('unzip',['-p',process.argv[2],file],{encoding:'utf8'})
 const [head,body]=raw.split('MOTION')
 const stack=[],bones=[]
 let name
 for(const l of head.split(/\r?\n/)){
   const [cmd,...args]=l.trim().split(/\s+/)
   if(cmd==='ROOT'||cmd==='JOINT')name=args[0]
   if(cmd==='End')name=null
   if(cmd==='{'){
     const bone={name,parent:stack.at(-1)}
     if(name)bones.push(bone)
     stack.push(bone)
   }
   if(cmd==='OFFSET')stack.at(-1).offset=vec(...args.map(Number))
   if(cmd==='}')stack.pop()
 }
 return body.trim().split(/\r?\n/).slice(2).map(row=>{
   const a=row.trim().split(/\s+/).map(Number),p={},q={}
   bones.forEach(({name,parent,offset},i)=>{
     const j=3+3*i
     const rot=quat().setFromEuler(new T.Euler(...[a[j+1],a[j+2],a[j]].map(x=>x*Math.PI/180),'ZXY'))
     p[name]=parent?offset.clone().applyQuaternion(q[parent.name]).add(p[parent.name]):vec(...a.slice(0,3))
     q[name]=parent?q[parent.name].clone().multiply(rot):rot
   })
   return p
 })
}
const source={Punch_Left:'E1_JabLeft',Punch_Right:'E4_CrossRight',Kick_Left:'G17_PushKickLeft',Kick_Right:'G18_PushKickRight'}
const clips=JSON.parse(fs.readFileSync(dir+'action.json')).filter(c=>!(c.name in source))
for(const [name,id] of Object.entries(source)){
 const frames=read('Male2_'+id+'.bvh')
 const side=name.split('_')[1],kick=name.startsWith('Kick')
 const strikes=frames.map(p=>p[side+(kick?'Foot':'Hand')].clone().sub(p[kick?'Hips':'Neck']))
 const extension=strikes.map(v=>Math.hypot(v.x,v.z))
 const hit=extension.indexOf(Math.max(...extension)),axis=strikes[hit]
 const facing=quat().setFromAxisAngle(vec(0,1,0),-Math.atan2(axis.x,axis.z))
 const radius=Math.min(kick?18:12,hit,frames.length-hit-1)
 console.log(name,frames.length,hit,radius,axis.toArray())
 const bones=dst.nodes.map(n=>{
   const b=new T.Bone();b.name=n.name.replace('mixamorig:','')
   if(n.translation)b.position.fromArray(n.translation)
   if(n.rotation)b.quaternion.fromArray(n.rotation)
   b.rest=b.quaternion.clone();return b
 })
 dst.nodes.forEach((n,i)=>n.children?.forEach(k=>bones[i].add(bones[k])))
 const B=Object.fromEntries(bones.map(b=>[b.name,b]))
 const world=b=>b.getWorldPosition(vec())
 const rot=b=>b.getWorldQuaternion(quat())
 const restHead=rot(B.Head)
 const times=[],hips=[],rotations={}
 const start=frames[hit-radius].Hips
 for(let i=0;i<=2*radius;i++){
   const p=frames[hit-radius+i]
   for(const b of bones)b.quaternion.copy(b.rest)
   const direction=(a,b)=>p[b].clone().sub(p[a]).applyQuaternion(facing).normalize()
   function aim(key,end,dir){
     const b=B[key]
     const from=world(B[end]).sub(world(b)).normalize()
     const result=quat().setFromUnitVectors(from,dir).multiply(rot(b))
     b.quaternion.copy(rot(b.parent).invert().multiply(result))
   }
   const up=direction('Hips','Spine1'),across=direction('RightUpLeg','LeftUpLeg')
   const forward=across.clone().cross(up).normalize()
   const alignment=quat().setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(forward),up,forward))
   B.Hips.quaternion.premultiply(alignment)
   aim('Spine','Spine1',direction('Spine','Neck'))
   aim('Spine1','Spine2',direction('Spine1','Neck'))
   const clavicle=world(B.LeftArm).sub(world(B.RightArm)).normalize()
   const twist=quat().setFromUnitVectors(clavicle,direction('RightArm','LeftArm'))
   B.Spine2.quaternion.copy(rot(B.Spine1).invert().multiply(twist).multiply(rot(B.Spine2)))
   aim('Neck','Head',direction('Neck','Head'))
   // Leave some head motion, counter-rotate the shoulders to track the opponent.
   B.Head.quaternion.slerp(rot(B.Neck).invert().multiply(restHead),.78)
   for(const s of ['Left','Right']){
     for(const digit of ['Index','Middle','Ring','Pinky','Thumb']){
       for(let j=1;j<=3;j++){
         const finger=B[s+'Hand'+digit+j]
         finger.rotateZ((digit==='Thumb'?.41:[0,.94,1.34,1.04][j]))
       }
     }
     for(const [a,b] of [['UpLeg','Leg'],['Leg','Foot'],['Foot','ToeBase'],['Arm','ForeArm'],['ForeArm','Hand']])aim(s+a,s+b,direction(s+a,s+b))
   }
   const offset=p.Hips.clone().sub(start).applyQuaternion(facing).multiplyScalar(.009)
   offset.y=.085-Math.min(world(B.LeftFoot).y,world(B.RightFoot).y)
   hips.push(...offset.toArray());times.push(i/30)
   for(const b of bones)if(!b.quaternion.equals(b.rest)||b.name==='Hips'){
     const key='mixamorig'+b.name
     ;(rotations[key]??=[]).push(...b.quaternion.toArray())
   }
 }
 if(!radius||Object.values(rotations).some(v=>v.length!==times.length*4))throw Error(name)
 clips.push({name,times,hips,rotations})
}
fs.writeFileSync(dir+'action.json',JSON.stringify(clips,(k,v)=>typeof v==='number'?+v.toFixed(5):v))
