import * as T from 'three'
import {play} from './sfx.js?v=forge4'

// Two local hulls keep shots above the bonnet and beside the cabin clear.
const boxes=[
 new T.Box3(new T.Vector3(-1,.13,-2.25),new T.Vector3(1,.77,2.25)),
 new T.Box3(new T.Vector3(-.84,.77,-.94),new T.Vector3(.84,1.22,1.24))
]
const inverse=new T.Matrix4(),local=new T.Ray(),point=new T.Vector3()
export function cruiserDamage(units,beacons,texture,report){
 for(const u of units){
   u.unit.hp=320
   u.fx=Array.from({length:26},(_,i)=>{
     const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,
       blending:i<10?T.NormalBlending:T.AdditiveBlending,toneMapped:false}))
     sprite.visible=false
     u.trim.add(sprite)
     return sprite
   })
 }
 function trace(ray,limit){
   let hit=null
   for(const u of units){
     if(!u.trim.visible)continue
     u.trim.updateWorldMatrix(true,false)
     local.copy(ray).applyMatrix4(inverse.copy(u.trim.matrixWorld).invert())
     for(const box of boxes){
       if(!local.intersectBox(box,point))continue
       const distance=point.distanceTo(local.origin)
       if(distance<limit){limit=distance;hit={unit:u.unit,distance}}
     }
   }
   return hit
 }
 function damage(unit,amount){
   const u=units.find(v=>v.unit===unit)
   if(!u?.trim.visible||unit.hp<=0||!(amount>0))return
   if(unit.hp===320)report(true,true)
   unit.hp=Math.max(0,unit.hp-amount)
   if(unit.hp===0){
     u.speed=u.reverse=0
     u.trail.length=0
     u.wreckTime=0
     const b=beacons[u.idx]
     b.ground.visible=b.lamp.visible=false
     play('boom')
   }
 }
 function update(u,dt,time){
   const hp=u.unit.hp
   if(hp>190)return
   const dead=hp===0
   if(dead){
     u.wreckTime+=dt
     u.animate?.(u.unit.roll,0,time,true)
     u.trim.rotation.z=-.045
   }
   const age=dead?u.wreckTime:0
   for(let i=0;i<u.fx.length;i++){
     const s=u.fx[i],smoke=i<10,spark=i>=18
     s.visible=smoke?age<10:dead&&age<(spark?.72:4)
     if(!s.visible)continue
     const a=i*2.4,t=(time*(smoke?.58:1.6)+i*.317)%1
     if(spark){
       s.position.set(Math.cos(a)*age*4,.65+age*(4+i%4)-8*age*age,-1.3+Math.sin(a)*age*4)
       s.scale.setScalar(.14);s.material.color.setHex(0xffcb61);s.material.opacity=1-age/.72
     }else{
       const radius=smoke?.32+t*.45:.54
       s.position.set(Math.cos(a+t)*radius+.35*t,.9+t*(smoke?(dead?4.4:1.65):2.05),-1.35+Math.sin(a)*radius)
       s.scale.setScalar(smoke?1.7+t*(dead?3.7:1):1.65+3.5*Math.max(0,1-age*2))
       s.material.color.setHex(smoke?0x171619:t<.25?0xffcb4a:0xff3906)
       s.material.opacity=(1-t)*(smoke?.78:1)*Math.min(1,(smoke?10:4)-age)
     }
   }
 }
 function reset(u){
   u.unit.hp=320;u.wreckTime=0
   for(const s of u.fx)s.visible=false
   u.animate?.(0,0,0,false)
 }
 return {damage,trace,update,reset}
}
