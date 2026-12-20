import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {ribbon} from './powers-fx.js?v=forge5'
import {play} from './sfx.js?v=forge5'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,PI}=Math

function forge(scene){
 const steel=new T.MeshStandardMaterial({color:0xe5e4df,metalness:.74,roughness:.29})
 const dark=new T.MeshStandardMaterial({color:0x132334,metalness:.76,roughness:.30})

 const leather=new T.MeshStandardMaterial({color:0x4b261a,roughness:.85,metalness:.05})
 const ion=new T.MeshBasicMaterial({color:0x80f4ff,toneMapped:false})
 const hammer=new T.Group()
 function part(parent,geo,mat,x,y,z){
   const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 // A forged head with clipped corners, recessed seams and a leather loop.
 function shaft(r,h,y,mat){return part(hammer,new T.CylinderGeometry(r,r,h,20),mat,0,y,0)}
 shaft(.021,.396,.045,leather)
 for(let j=0;j<7;j++)shaft(.022,.007,-.116+j*.051,steel).rotation.z=.11
 shaft(.032,.05,-.15,steel)
 shaft(.036,.018,-.174,dark)
 shaft(.039,.036,.211,steel)
 const strap=new T.CatmullRomCurve3([V(0,-.165,0),V(.054,-.227,.01),V(.063,-.339,.018),V(.009,-.397,.017),V(-.025,-.312,.005),V(0,-.165,0)])
 part(hammer,new T.TubeGeometry(strap,28,.008,6),leather,0,0,0)
 function billet(x,w,h,mat,bevel){
   const face=new T.Shape()
   const r=h*.79,c=.024
   const points=[[-r+c,-h],[r-c,-h],[r,-h+c],[r,h-c],[r-c,h],[-r+c,h],[-r,h-c],[-r,-h+c]]
   points.forEach(([a,b],i)=>i?face.lineTo(a,b):face.moveTo(a,b))
   face.closePath()
   const g=new T.ExtrudeGeometry(face,{depth:w,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2})
   g.translate(0,0,-w/2);g.rotateY(PI/2)
   part(hammer,g,mat,x,.335,0)
 }
 billet(0,.24,.105,steel,.007)
 for(const side of [-1,1]){
   billet(.133*side,.012,.105,dark,.002)
   billet(.162*side,.035,.104,steel,.009)
   for(let i=-3;i<=3;i++){
     const mark=part(hammer,new T.BoxGeometry(.014,.025,.002),dark,side*.157,.335+i*.024,side*.091)
     mark.rotation.z=i%2?.56:-.56
   }
   const path=[[-.113,.055],[-.052,.055],[-.034,.031],[.034,.031],[.052,.055],[.113,.055]]
   for(let i=1;i<path.length;i++){
     const [x,y]=path[i-1],[a,b]=path[i]
     const seam=part(hammer,new T.BoxGeometry(Math.hypot(a-x,b-y),.005,.002),dark,(a+x)/2,.335+(b+y)/2,side*.090)
     seam.rotation.z=Math.atan2(b-y,a-x)
   }
   part(hammer,new T.BoxGeometry(.063,.0025,.002),ion,0,.366,side*.091)
 }
 // Batch the four finishes once, leaving no secondary arm prop.
 for(const group of [hammer]){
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
 hammer.name='Storm hammer'
 hammer.visible=false;scene.add(hammer)
 return {hammer,ion}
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
 return {mesh,strike,forked,tick,clear(){for(const bolt of bolts)bolt.life=0;mesh.visible=false}}
}

export function stormKit(scene,W,ctx,player,burst,ring){
 const {hammer,ion}=forge(scene),arcs=lightning(scene),trail=ribbon(scene,0x8cf4ff,.092,.26)
 const w=ctx.game.walk,cam=ctx.camera
 const hand=V(),handMid=V(),center=V(),head=V(),target=V(),launch=V(),forward=V(),right=V()
 const chestV=V(),wristR=V(),wristL=V(),elbowL=V(),poleR=V(),poleL=V(),skyV=V(),sparkV=V()
 const struck=new Set(),zappedUnits=new Set()
 const windTime=.6,orbitTime=1.45,returnTime=.28,recoilTime=.26
 const back=V(),backQ=new T.Quaternion(),holdEuler=new T.Euler(0,0,0,'YXZ')
 const up=V(0,1,0),twist=new T.Quaternion(),pitch=new T.Quaternion(),parentQ=new T.Quaternion()
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 let recoil=0,spin=0
 let phase='ready',elapsed=0,charge=0,powered=0,flash=0,pulse=0,sweep=0,hits=0

 function clear(){
   phase='ready';elapsed=charge=flash=hits=powered=recoil=spin=0
   hammer.visible=false;arcs.clear();struck.clear();zappedUnits.clear();trail(head,cam,0,0)
 }
 function block(){
   charge=Math.min(3,charge+1);flash=.24
   play('parry')
   burst(head,10,0x78f0ff,5)
   ring?.(head,1.3,0x78f0ff,.30)
   arcs.forked(hand,head,.9)
 }
 function cast(){
   if(phase!=='ready'||(ctx.combat.bout&&!ctx.combat.bout.result))return
   phase='windup';elapsed=hits=recoil=spin=0;powered=charge;charge=0;struck.clear();zappedUnits.clear()
   play('windup')
 }
 function pose(p,blocking){
   const winding=phase==='windup',out=phase==='orbit',returning=phase==='return'
   const t=winding?Math.min(1,elapsed/windTime):0
   // Two revolutions about the grip. The wrist follows the handle in a small
   // ellipse while the fingers roll it, without twisting the forearm twice.
   spin=4*PI*t*(.68+.32*t)
   const drive=smooth((t-.72)/.28)
   const load=smooth(t/.36)*(1-drive),circle=sin(PI*t)
   const follow=out?1-smooth(elapsed/.42):drive
   const cross=out?sin(PI*Math.min(1,elapsed/.42)):0
   const receive=returning?smooth(elapsed/returnTime):recoil/recoilTime
   const kick=sin(PI*recoil/recoilTime)
   const guard=blocking&&phase==='ready'
   const f=forward.set(-sin(w.yaw),0,-cos(w.yaw)),r=right.set(cos(w.yaw),0,-sin(w.yaw))
   const chest=p.bones.Chest
   if(chest){
     // Chest joint axes differ across rigs. Twist about world up, then
     // lean into the throw about the character's right axis.
     chest.parent.getWorldQuaternion(parentQ)
     twist.setFromAxisAngle(up,-.54*load+.53*follow+.19*cross-.15*kick+.14*receive)
     pitch.setFromAxisAngle(r,-.17*follow+.09*load)
     twist.premultiply(pitch).multiply(parentQ).premultiply(parentQ.invert())
     chest.quaternion.multiplyQuaternions(twist,p.restQ.get('Chest'))
   }
   p.boneWorld('Chest',chestV)
   wristR.copy(chestV).addScaledVector(r,.34+.24*load-.17*follow-.24*cross+.1*kick)
     .addScaledVector(f,.26-.44*load+.40*follow+.3*receive-.21*kick+.1*sin(spin)*circle)
   wristR.y+=-.14+.46*load+.29*follow+.29*receive+.10*cos(spin)*circle-.16*cross+.1*kick
   if(guard)wristR.addScaledVector(r,-.18).addScaledVector(f,.25).y+=.26
   poleR.copy(r).multiplyScalar(.4+.6*load).setY(-1+.85*load).addScaledVector(f,-.55)
   p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',wristR,poleR)
   const wrist=p.bones['Wrist.R']
   if(wrist){
     wrist.quaternion.copy(p.restQ.get('Wrist.R'))
     wrist.rotateX(.28*sin(spin)*circle-.23*follow+.17*kick)
     wrist.rotateZ(.22*cos(spin)*circle-.13*receive)
   }
   wristL.copy(chestV).addScaledVector(r,guard?-.10:-.38+.22*load-.1*follow)
     .addScaledVector(f,guard?.48:.18+.34*load-.37*follow)
   wristL.y+=guard?.07:-.22+.4*load+.17*follow+.12*receive
   poleL.copy(r).multiplyScalar(-.35).setY(-1).addScaledVector(f,-.6)
   p.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',wristL,poleL)

   const grip=out?.12:returning?.12+.88*smooth((elapsed/returnTime-.72)/.28):1-.2*circle
   for(const name of ['Index','Middle','Ring','Pinky'])for(let j=1;j<=3;j++){
     const bone=p.bones['mixamorigRightHand'+name+j]
     if(bone){bone.quaternion.copy(p.restQ.get(bone.name));bone.rotateZ(grip*(j===1?.95:1.25))}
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
   // Limit each pulse to three fresh targets so one cast can chain across a crowd.
   let count=0
   for(const priority of [true,false])for(const n of ctx.npcs.values()){
     if(count>=3)break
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
       if(count===1&&hits===1){
         ring?.(n.person.group.position,3.0,0x78f0ff,.40)
         play('thunder')
       }
     }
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
     if(count===0&&zappedUnits.size===1)play('thunder')
   }
 }
 function update(dt,blocking){
   flash=Math.max(0,flash-dt)
   hammer.visible=true
   forward.set(-sin(w.yaw),0,-cos(w.yaw))
   right.set(cos(w.yaw),0,-sin(w.yaw))

   player.boneWorld('Wrist.R',hand)
   player.boneWorld('Middle1.R',handMid)
   hand.lerp(handMid,.65)

   ion.color.setHex(flash>0?0xffffff:charge||powered?0xffd266:0x78f4ff)

   if(phase==='ready'||phase==='windup'){
     hammer.position.copy(hand)
     const winding=phase==='windup'
     const tilt=winding?.26*sin(PI*Math.min(1,elapsed/windTime)):0
     hammer.rotation.set(-.18-spin-.34*sin(PI*recoil/recoilTime),w.yaw,
       !winding&&blocking?.82:-.12-tilt,'YXZ')
     if(winding&&elapsed>=windTime){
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
     const t=Math.min(1,elapsed/orbitTime),angle=t*PI*5.0
     const radius=Math.min(1,t*6.5)*(powered?4.4:3.6)
     target.copy(center).addScaledVector(forward,(1.32+cos(angle))*radius).addScaledVector(right,sin(angle)*radius)
     target.y+=.60*sin(angle*2)+.46
     if(!visible(center,target))target.lerp(center,.75)
     hammer.position.lerpVectors(launch,target,Math.min(1,t*9.5))
     const bank=smooth(elapsed/.18)
     hammer.rotation.set(-.18-angle*2.8,w.yaw-angle,-.12+.67*bank,'YXZ')
     if((pulse-=dt)<=0){
       head.set(0,.335,0).applyQuaternion(hammer.quaternion).add(hammer.position)
       discharge();pulse=.055
     }
     if((sweep-=dt)<=0){play('whirl');sweep=.26}
     if(t>=1){
       back.copy(hammer.position);backQ.copy(hammer.quaternion)
       phase='return';elapsed=0;play('hurl')
     }
   }
   if(phase==='return'){
     const t=Math.min(1,elapsed/returnTime),ease=smooth(t)
     hammer.position.lerpVectors(back,hand,ease)
     hammer.position.y+=.43*sin(t*PI)
     holdEuler.set(-.18,w.yaw,-.12)
     hammer.quaternion.setFromEuler(holdEuler).slerp(backQ,1-ease)
     hammer.rotateX(-2*PI*ease)
     if(t>=1){
       recoil=recoilTime;spin=0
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
   const winding=phase==='windup'
   trail(head,cam,dt,moving||winding?1:0)
   if(winding&&elapsed<windTime*.57&&elapsed+dt>=windTime*.57)play('whirl')
   // Advance after sampling so the arm solver and the hammer share one clock.
   elapsed+=dt
   recoil=Math.max(0,recoil-dt)
   arcs.tick(dt,cam)
 }
 function skyStrike(pt,scale=1.55){skyV.set(pt.x+(Math.random()-.5)*1.4,pt.y+15,pt.z+(Math.random()-.5)*1.4);arcs.forked(skyV,pt,scale)}
 function zap(from,to,scale=1.0){arcs.forked(from,to,scale)}
 function tickArcs(dt){arcs.tick(dt,cam)}
 return {effects:[hammer,arcs.mesh,trail.mesh],pose,update,cast,block,clear,skyStrike,zap,tickArcs,hammer,get phase(){return phase},get hits(){return hits},get charge(){return charge}}
}
