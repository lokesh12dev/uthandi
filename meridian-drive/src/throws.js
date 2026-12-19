import * as T from 'three'

// Reuse the in-hand geometry. Small substeps keep fast throws from skipping
// a thin wall during a slow frame. A deflected shoe cannot deal a second hit.
export function sandals(scene,model,W,npcs,onImpact){
 const pool=Array.from({length:10},()=>{
   const mesh=model.clone()
   mesh.name='Thrown chappal';mesh.visible=false;scene.add(mesh)
   return {mesh,v:new T.Vector3(),last:new T.Vector3()}
 })
 let cursor=0
 function launch(origin,rotation,cam){
   const p=pool[cursor++%pool.length]
   p.mesh.visible=true;p.mesh.position.copy(origin);p.mesh.quaternion.copy(rotation)
   p.life=5;p.live=true;p.settled=false;p.bounces=0
   const ray=cam.getWorldDirection(new T.Vector3())
   const aim=cam.position.clone().addScaledVector(ray,9)
   // Converge on the centre of the view at short distances too.
   let distance=12
   for(const n of npcs.values()){
     if(n.dead)continue
     const mid=n.person.group.position.clone();mid.y+=1.05
     const d=mid.clone().sub(cam.position).dot(ray)
     if(d<.2||d>distance)continue
     const candidate=cam.position.clone().addScaledVector(ray,d)
     if(Math.hypot(candidate.x-mid.x,candidate.z-mid.z)>.39||Math.abs(candidate.y-mid.y)>.71)continue
     distance=d;aim.copy(candidate)
   }
   p.v.subVectors(aim,origin)
   const time=Math.max(.05,p.v.length()/14)
   p.v.multiplyScalar(1/time);p.v.y+=4.905*time
 }
 function update(dt){
   if(dt<=0)return
   const steps=Math.ceil(dt*160),h=dt/steps
   for(const p of pool){
     if(!p.mesh.visible)continue
     if((p.life-=dt)<=0){p.mesh.visible=false;continue}
     const pos=p.mesh.position
     for(let j=0;j<steps&&!p.settled;j++){
       p.last.copy(pos);p.v.y-=9.81*h;pos.addScaledVector(p.v,h)
       p.mesh.rotateX(14*h);p.mesh.rotateZ(5*h)
       const ground=W.floor(pos.x,pos.z)
       if(W.blocked(pos.x,pos.z,.06,Math.max(0,pos.y-ground))||ground>pos.y+.3){
         pos.copy(p.last);p.v.x*=-.24;p.v.z*=-.24;p.live=false
       }
       if(p.live)for(const n of npcs.values()){
         const a=n.person.group.position
         if(n.dead||pos.y<a.y+.08||pos.y>a.y+1.84||Math.hypot(pos.x-a.x,pos.z-a.z)>.38)continue
         p.live=false;p.v.multiplyScalar(-.18);p.v.y=.72
         onImpact(n);break
       }
       const floor=W.floor(pos.x,pos.z)+.025
       if(pos.y<=floor&&p.v.y<=0){
         pos.y=floor;p.v.y*=-.29;p.v.x*=.46;p.v.z*=.46;p.live=false
         if(++p.bounces>=3||p.v.y<.42){
           p.mesh.rotation.set(-Math.PI/2,0,Math.atan2(p.v.x,p.v.z));p.settled=true
         }
       }
     }
   }
 }
 return {launch,update,clear(){for(const p of pool)p.mesh.visible=false}}
}
