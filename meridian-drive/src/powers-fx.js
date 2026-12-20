import * as T from 'three'

// Camera-facing strip with a fixed vertex budget. History is sampled in
// simulation time so the wake keeps its length on slower displays.
export function ribbon(scene,color,width,duration){
 const count=18,history=Array.from({length:count},()=>new T.Vector3())
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*6),3)
 pos.setUsage(T.DynamicDrawUsage)
 const colors=[],indices=[]
 for(let i=0;i<count;i++){
   const k=1-i/(count-1)
   for(let j=0;j<2;j++)colors.push(k,k,k)
   const a=2*i
   if(i)indices.push(a-2,a-1,a,a,a-1,a+1)
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending}))
 mesh.visible=false;mesh.frustumCulled=false;scene.add(mesh)
 const side=new T.Vector3(),view=new T.Vector3()
 let elapsed=0
 return Object.assign(update,{mesh})
 function update(point,cam,dt,strength){
   if(!strength){mesh.visible=false;return}
   if(!mesh.visible||point.distanceToSquared(history[0])>16){
     for(const v of history)v.copy(point)
     elapsed=0
   }
   mesh.visible=true;mesh.material.opacity=.55*strength
   elapsed+=dt
   const step=duration/count
   if(elapsed>=step){
     const n=Math.min(count-1,Math.floor(elapsed/step))
     for(let i=count-1;i>n;i--)history[i].copy(history[i-n])
     for(let i=1;i<=n;i++)history[i].lerpVectors(point,history[0],i/n)
     elapsed%=step
   }
   history[0].copy(point)
   for(let i=0;i<count;i++){
     const p=history[i]
     side.subVectors(history[Math.min(count-1,i+1)],history[Math.max(0,i-1)]).cross(view.subVectors(cam.position,p)).normalize().multiplyScalar(width*(1-i/count))
     pos.setXYZ(i*2,p.x+side.x,p.y+side.y,p.z+side.z)
     pos.setXYZ(i*2+1,p.x-side.x,p.y-side.y,p.z-side.z)
   }
   pos.needsUpdate=true
 }
}
