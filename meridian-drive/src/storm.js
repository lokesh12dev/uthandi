import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {ribbon} from './powers-fx.js?v=en17'
import {play} from './sfx.js?v=en17'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,PI}=Math

function forge(scene){
 const steel=new T.MeshStandardMaterial({color:0x8aa2ba,metalness:.90,roughness:.20})
 const dark=new T.MeshStandardMaterial({color:0x132334,metalness:.76,roughness:.30})
 const brass=new T.MeshStandardMaterial({color:0xf0ba58,metalness:.86,roughness:.22})
 const leather=new T.MeshStandardMaterial({color:0x4b261a,roughness:.85,metalness:.05})
 const ion=new T.MeshBasicMaterial({color:0x80f4ff,toneMapped:false})
 const hammer=new T.Group(),guard=new T.Group()
 function part(parent,geo,mat,x,y,z){
   const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 // Forged one-handed Mjolnir-inspired battle hammer with glowing ion rune bands
 function shaft(r,h,y,mat){return part(hammer,new T.CylinderGeometry(r,r,h,14),mat,0,y,0)}
 shaft(.0185,.40,.06,leather)
 for(let j=0;j<10;j++)shaft(.0205,.007,-.095+j*.025,j%3?dark:brass).rotation.z=.14
 shaft(.029,.032,-.135,brass)
 shaft(.022,.020,-.158,ion)
 shaft(.034,.044,.225,steel)
 shaft(.039,.016,.252,brass)
 function barrel(x,r,w,m){
   const b=part(hammer,new T.CylinderGeometry(r,r,w,8),m,x,.335,0)
   b.rotation.set(PI/8,0,PI/2);return b
 }
 barrel(0,.094,.16,dark)
 for(const side of [-1,1]){
   for(const [x,r,w,m] of [
     [.076,.097,.012,brass],
     [.091,.098,.014,ion],
     [.118,.104,.044,steel],
     [.144,.088,.014,brass],
     [.155,.076,.014,dark],
     [.164,.054,.008,ion]
   ])barrel(side*x,r,w,m)
   const gem=part(hammer,new T.OctahedronGeometry(.056),ion,0,.335,side*.086)
   gem.scale.z=.32
   part(hammer,new T.TorusGeometry(.061,.008,6,8),brass,0,.335,side*.092)
 }
 // Sleek forearm-mounted Dynamo Guard (0.30m radius, luminous turbine hub + 8 radial fins)
 const disc=part(guard,new T.CylinderGeometry(.28,.305,.034,12),dark,0,0,0)
 disc.rotation.x=PI/2
 for(const s of [-1,1]){
   for(const [r,w,m] of [[.296,.015,brass],[.252,.009,ion],[.118,.016,steel]]){
     part(guard,new T.TorusGeometry(r,w,8,16),m,0,0,s*.018)
   }
   for(let i=0;i<8;i++){
     const a=i*PI/4
     const fin=part(guard,new T.BoxGeometry(.105,.036,.012),steel,.182*cos(a),.182*sin(a),s*.023)
     fin.rotation.z=a+.35
   }
   part(guard,new T.OctahedronGeometry(.094),ion,0,0,s*.022).scale.z=.45
 }
 // Batch static meshes by material (5 draw calls per item)
 for(const group of [hammer,guard]){
   const batches=new Map()
   for(const p of group.children){
     p.updateMatrix()
     const g=p.geometry.index?p.geometry.toNonIndexed():p.geometry
     if(!batches.has(p.material))batches.set(p.material,[])
     batches.get(p.material).push(g.applyMatrix4(p.matrix))
   }
   group.clear()
   for(const [material,parts] of batches){
     const merged=mergeGeometries(parts)
     group.add(new T.Mesh(merged,material))
     for(const g of parts)g.dispose()
   }
 }
 hammer.name='Storm hammer';guard.name='Dynamo guard'
 hammer.visible=guard.visible=false;scene.add(hammer,guard)
 return {hammer,guard,ion}
}

// Single dynamic buffer holds camera-facing forked lightning bolts with white-hot core + electric blue/gold glow.
function lightning(scene){
 const MAX_BOLTS=48,SEGS=12,VERTS=MAX_BOLTS*SEGS*6
 const geo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(VERTS*3),3)
 xyz.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',xyz)
 const corners=[1,-1,2,2,-1,-2]
 geo.setAttribute('edge',new T.BufferAttribute(Float32Array.from({length:VERTS},(_,i)=>Math.sign(corners[i%6])),1))
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({
   vertexShader:`attribute float edge; varying float across;
     void main(){across=edge;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float across;
     void main(){
       float d=abs(across),core=1.-smoothstep(.02,.22,d),glow=(1.-d)*(1.-d);
       gl_FragColor=vec4(vec3(.08,.52,1.)*glow*1.25+vec3(.95,1.,1.)*core,1.);
     }`,
   forceSinglePass:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
 const bolts=Array.from({length:MAX_BOLTS},()=>({a:V(),b:V(),life:0,max:.24,scale:1}))
 let index=0
 const a=V(),b=V(),side=V(),eye=V(),mid=V(),branch=V()
 function strike(from,to,scale=1,dur=.24){
   const bolt=bolts[index++%MAX_BOLTS]
   bolt.a.copy(from);bolt.b.copy(to);bolt.life=dur;bolt.max=dur;bolt.scale=scale
 }
 function forked(from,to,scale=1){
   strike(from,to,scale,.26)
   for(let f=0;f<2;f++){
     mid.lerpVectors(from,to,.32+Math.random()*.38)
     branch.copy(to).sub(from).multiplyScalar(.34)
     branch.x+=(Math.random()-.5)*1.7;branch.y+=(Math.random()-.5)*1.3;branch.z+=(Math.random()-.5)*1.7
     branch.add(mid)
     strike(mid,branch,scale*.58,.16)
   }
 }
 function tick(dt,cam){
   let k=0
   for(const bolt of bolts){
     if(bolt.life<=0)continue
     bolt.life-=dt
     const ratio=Math.max(0,bolt.life/bolt.max)
     const width=(.032+.068*ratio)*bolt.scale
     const jitter=.30*bolt.scale
     a.copy(bolt.a)
     for(let i=1;i<=SEGS;i++){
       b.lerpVectors(bolt.a,bolt.b,i/SEGS)
       if(i!==SEGS){
         b.x+=jitter*(Math.random()-.5)
         b.y+=jitter*1.25*(Math.random()-.5)
         b.z+=jitter*(Math.random()-.5)
       }
       side.subVectors(b,a).cross(eye.subVectors(cam.position,a))
       const len=side.length()
       if(len>1e-5)side.multiplyScalar(width/len)
       else side.set(width,0,0)
       for(const j of corners){
         const p=Math.abs(j)===1?a:b,s=Math.sign(j)
         xyz.setXYZ(k++,p.x+s*side.x,p.y+s*side.y,p.z+s*side.z)
       }
       a.copy(b)
     }
   }
   mesh.visible=k>0
   if(k){geo.setDrawRange(0,k);xyz.clearUpdateRanges();xyz.addUpdateRange(0,k*3);xyz.needsUpdate=true}
 }
 return {strike,forked,tick,clear(){for(const bolt of bolts)bolt.life=0;mesh.visible=false}}
}

export function stormKit(scene,W,ctx,player,burst,ring){
 const {hammer,guard,ion}=forge(scene),arcs=lightning(scene),trail=ribbon(scene,0x8cf4ff,.092,.26)
 const w=ctx.game.walk,cam=ctx.camera
 const hand=V(),handMid=V(),center=V(),head=V(),target=V(),launch=V(),forward=V(),right=V()
 const chestV=V(),wristR=V(),wristL=V(),elbowL=V(),poleR=V(),poleL=V(),skyV=V(),sparkV=V()
 const struck=new Set(),zappedUnits=new Set()
 let phase='ready',elapsed=0,charge=0,powered=0,flash=0,pulse=0,sweep=0,hits=0

 function clear(){
   phase='ready';elapsed=charge=flash=hits=powered=0
   hammer.visible=guard.visible=false;arcs.clear();struck.clear();zappedUnits.clear();trail(head,cam,0,0)
 }
 function block(){
   charge=Math.min(3,charge+1);flash=.24
   play('parry')
   burst(guard.position,10,0x78f0ff,5)
   ring?.(guard.position,1.3,0x78f0ff,.30)
   arcs.forked(guard.position,head,.9)
 }
 function cast(){
   if(phase!=='ready'||(ctx.combat.bout&&!ctx.combat.bout.result))return
   phase='windup';elapsed=hits=0;powered=charge;charge=0;struck.clear();zappedUnits.clear()
   play('windup')
 }
 function pose(p,blocking){
   p.boneWorld('Chest',chestV)
   const f=forward.set(-sin(w.yaw),0,-cos(w.yaw)),r=right.set(cos(w.yaw),0,-sin(w.yaw))
   const wind=phase==='windup'?sin(PI*elapsed/.18):0
   const reach=phase==='orbit'?Math.max(0,1-elapsed*2.6):phase==='return'?.65:0
   wristR.copy(chestV).addScaledVector(r,.34).addScaledVector(f,.26-.36*wind+.38*reach)
   wristR.y+=-.14+.46*wind+.22*reach
   poleR.copy(r).setY(-.75)
   p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',wristR,poleR)

   wristL.copy(chestV).addScaledVector(r,blocking?-.10:-.38).addScaledVector(f,blocking?.48:.18)
   wristL.y+=blocking?.07:-.22
   poleL.copy(r).negate().setY(-1)
   p.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',wristL,poleL)

   if(phase==='ready'||phase==='windup'){
     for(const name of ['Index','Middle','Ring','Pinky'])for(let j=1;j<=3;j++){
       const bone=p.bones['mixamorigRightHand'+name+j]
       if(bone){bone.quaternion.copy(p.restQ.get(bone.name));bone.rotateZ(j===1?.95:1.25)}
     }
   }
 }
 function visible(a,b){
   const steps=Math.ceil(a.distanceTo(b)/.55)
   for(let i=1;i<steps;i++){
     const t=i/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t
     if(W.blocked(x,z,.04,y-W.floor(x,z)))return false
   }
   return true
 }
 function discharge(){
   const radius=powered?40+4*powered:34
   const r2=radius*radius
   // Wipe out police & active threats first, then chain lightning to all nearby targets!
   let count=0
   for(const priority of [true,false])for(const n of ctx.npcs.values()){
     if(n.dead||struck.has(n)||!n.person.group.visible||!!(n.isPolice||n.fight)!==priority)continue
     target.copy(n.person.group.position);target.y+=1.12
     if(target.distanceToSquared(center)>r2||!visible(center,target))continue
     arcs.forked(head,target,powered?1.3:1.1)
     burst(target,8,0x80f2ff,4.8)
     struck.add(n)
     ctx.hitNpc(n,true,false,6,{damage:260,silent:hits>0,electric:true})
     hits++;count++
     if(count<=2||n.isPolice){
       skyV.set(target.x+.6,target.y+9.5,target.z-.4)
       arcs.forked(skyV,target,1.35)
       if(count===1){
         ring?.(n.person.group.position,3.0,0x78f0ff,.40)
         play('thunder')
       }
     }
     if(count>=20)break
   }
   // Also obliterate nearby police cruisers with sky-to-car thunderbolts!
   const units=ctx.traffic?.patrol?.units
   if(units)for(const unit of units){
     if(unit.hp<=0||zappedUnits.has(unit))continue
     target.set(unit.x,W.floor(unit.x,unit.z)+1.0,unit.z)
     if(target.distanceToSquared(center)>r2)continue
     zappedUnits.add(unit)
     arcs.forked(head,target,1.4)
     skyV.set(target.x,target.y+10,target.z)
     arcs.forked(skyV,target,1.45)
     burst(target,12,0x80f2ff,6)
     ring?.(target,4.0,0x78f0ff,.48)
     ctx.traffic.patrol.damage(unit,powered?420:280)
     if(count===0)play('thunder')
   }
 }
 function update(dt,blocking){
   elapsed+=dt;flash=Math.max(0,flash-dt)
   guard.visible=hammer.visible=true
   forward.set(-sin(w.yaw),0,-cos(w.yaw))
   right.set(cos(w.yaw),0,-sin(w.yaw))

   player.boneWorld('Wrist.R',hand)
   player.boneWorld('Middle1.R',handMid)
   hand.lerp(handMid,.65)

   player.boneWorld('LowerArm.L',elbowL)
   player.boneWorld('Wrist.L',wristL)
   guard.position.lerpVectors(elbowL,wristL,.68)
   if(blocking){
     guard.position.addScaledVector(forward,.16).addScaledVector(right,.04)
     guard.rotation.set(0,w.yaw+PI,.08,'YXZ')
   }else{
     guard.position.addScaledVector(right,-.11).addScaledVector(forward,.03)
     guard.rotation.set(0,w.yaw+PI+1.22,.18,'YXZ')
   }

   ion.color.setHex(flash>0?0xffffff:charge||powered?0xffd266:0x78f4ff)

   if(phase==='ready'||phase==='windup'){
     hammer.position.copy(hand)
     hammer.rotation.set(phase==='windup'?sin(elapsed*PI/.18)*1.15:-.18,w.yaw,-.12,'YXZ')
     if(phase==='windup'&&elapsed>=.18){
       launch.copy(hand);center.copy(player.group.position);center.y+=1.26
       phase='orbit';elapsed=sweep=0;pulse=.06
       play('hurl')
       skyV.set(center.x,center.y+11,center.z)
       arcs.forked(skyV,launch,1.35)
       ring?.(player.group.position,3.8,powered?0xffd266:0x78f0ff,.42)
       burst(launch,10,0x80f2ff,4.5)
     }
   }
   if(phase==='orbit'){
     const t=Math.min(1,elapsed/1.55),angle=t*PI*5.0
     const radius=Math.min(1,t*6.5)*(powered?4.4:3.6)
     target.copy(center).addScaledVector(forward,(1.32+cos(angle))*radius).addScaledVector(right,sin(angle)*radius)
     target.y+=.60*sin(angle*2)+.46
     if(!visible(center,target))target.lerp(center,.75)
     hammer.position.lerpVectors(launch,target,Math.min(1,t*9.5))
     hammer.rotation.set(angle*2.8,w.yaw-angle,.55,'YXZ')
     if((pulse-=dt)<=0){
       head.set(0,.335,0).applyQuaternion(hammer.quaternion).add(hammer.position)
       discharge();pulse=.12
     }
     if((sweep-=dt)<=0){play('whirl');sweep=.26}
     if(t>=1){phase='return';elapsed=0;play('hurl')}
   }
   if(phase==='return'){
     const d=hammer.position.distanceTo(hand)
     hammer.position.lerp(hand,Math.min(1,dt*52/Math.max(.001,d)))
     hammer.rotateX(dt*26)
     if(d<.40||elapsed>1.2){
       hammer.position.copy(hand);phase='ready';elapsed=0
       play('catchHammer')
       burst(hand,10,powered?0xffd266:0x80f2ff,3.8)
       ring?.(player.group.position,powered?3.2:2.0,powered?0xffd266:0x78f0ff,.35)
       powered=0
       ctx.notice(hits?'⚡ Storm · '+hits+' down · ready':'⚡ Hammer ready')
     }
   }
   head.set(0,.335,0).applyQuaternion(hammer.quaternion).add(hammer.position)
   const moving=phase==='orbit'||phase==='return'
   if(moving&&Math.random()<.72){
     sparkV.copy(head).addScaledVector(right,(Math.random()-.5)*1.4).addScaledVector(forward,(Math.random()-.5)*1.4)
     sparkV.y+=(Math.random()-.5)*1.0
     arcs.strike(head,sparkV,.72,.13)
   }else if(Math.random()<(charge>0?.22:.07)){
     // Always-alive subtle electric crackle around the hammer head (brighter when charged)
     sparkV.copy(head)
     sparkV.x+=(Math.random()-.5)*.48;sparkV.y+=(Math.random()-.5)*.48;sparkV.z+=(Math.random()-.5)*.48
     arcs.strike(head,sparkV,charge>0?.52:.35,.10)
   }
   trail(head,cam,dt,moving?1:0)
   arcs.tick(dt,cam)
 }
 function skyStrike(pt,scale=1.55){skyV.set(pt.x+(Math.random()-.5)*1.4,pt.y+15,pt.z+(Math.random()-.5)*1.4);arcs.forked(skyV,pt,scale)}
 function zap(from,to,scale=1.0){arcs.forked(from,to,scale)}
 function tickArcs(dt){arcs.tick(dt,cam)}
 return {pose,update,cast,block,clear,skyStrike,zap,tickArcs,guard,hammer,get phase(){return phase},get hits(){return hits},get charge(){return charge}}
}
