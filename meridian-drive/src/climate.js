import {recoverAsset} from './model-data.js'
import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {makeSky} from './sky.js?v=en3'
import {E} from './ground.js?v=forge5'
import {PI,rand} from './atlas.js'

export const skies=[
 {name:'After Rain',file:0,wind:1.04,rain:0,wet:.81,night:0,sun:2.39,sky:.391,env:.511,fill:1.77,tone:1.05,light:0xfff2d9,fog:0x9ca8b7,density:.000691,angle:2.53},
 {name:'Clear',file:1,wind:.48,rain:0,wet:.09,night:0,sun:4.75,sky:.62,env:.57,fill:1.22,tone:1.035,light:0xffdeb1,fog:0xabc8d9,density:.00049,angle:1.97},
 {name:'Sunset',file:2,wind:.62,rain:0,wet:.39,night:.23,sun:3.2,sky:.573,env:.41,fill:1.18,tone:1.13,light:0xffb264,fog:0xe7b098,density:.00092,angle:2.47},
 {name:'Downpour',file:0,wind:1.54,rain:1,wet:1,night:.24,sun:.62,sky:.243,env:.35,fill:1.15,tone:.93,light:0xd1e0ff,fog:0x8996a5,density:.0037,angle:1.92},
 {name:'Fog',file:0,wind:.39,rain:0,wet:.71,night:.08,sun:.73,sky:.32,env:.38,fill:1.73,tone:1,light:0xffecda,fog:0xc7cac9,density:.0094,angle:1},
 {name:'Blue Hour',file:2,wind:.7,rain:0,wet:.88,night:1,sun:.36,sky:.135,env:.19,fill:.52,tone:1.04,light:0xb5caff,fog:0x435571,density:.00188,angle:3.16}
]
function rainfall(scene){
 const r=rand(2273),n=3100,p=new Float32Array(n*6)
 for(let i=0;i<n;i++){
   let x=r()*52-26,y=r()*22-9,z=r()*52-26
   p.set([x,y,z,x,y,z],i*6)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(p,3))
 const mat=new T.LineBasicMaterial({color:0xbacedd,transparent:true,opacity:.31,depthWrite:false})
 const clock={value:0}
 mat.onBeforeCompile=s=>{
   s.uniforms.tRain=clock
   s.vertexShader='uniform float tRain;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float seed=float(gl_VertexID/2);
    transformed+=vec3(1.93,-15.3,-1.4)*tRain;
    vec3 base=vec3(52.,22.,52.);
    vec3 wrap=mod(transformed-cameraPosition+base*.5,base)-base*.5;
    if(length(wrap.xz)>1.55)wrap+=float(gl_VertexID%2)*vec3(.048,-.3-.17*fract(seed*.7371),-.036);
    transformed=wrap+cameraPosition;
   `)
 }
 const rain=new T.LineSegments(geo,mat)
 rain.name='Rain';rain.frustumCulled=false
 scene.add(rain)
 return {rain,clock}
}
export async function climate(scene,renderer,initial=0){
 const files=['kloofendal_overcast_puresky','sky','qwantani_dusk_2_puresky']
 const pending=[],maps=[]
 function panorama(id){
   return pending[id]??=recoverAsset(()=>new HDRLoader().loadAsync(E(files[id]+'.hdr'))).then(texture=>{
     texture.mapping=T.EquirectangularReflectionMapping
     maps[id]=texture
     return texture
   })
 }
 const first=await panorama(skies[initial].file)
 const sun=new T.DirectionalLight(),fill=new T.HemisphereLight(0xe5f0ff,0x918779)
 const fog=new T.FogExp2(),dome=makeSky(scene,maps)
 const {rain,clock}=rainfall(scene)
 scene.add(sun,sun.target,fill);scene.fog=fog
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:2048)
 Object.assign(sun.shadow.camera,{left:-51,right:51,top:51,bottom:-51,near:.2,far:349})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.03;sun.shadow.bias=-.00009;sun.shadow.radius=2
 const vector=new T.Vector3(-52,84,37)
 let current=-1,params=skies[0]
 // Ultra uses the original 2K panorama for the sky and vehicle reflections.
 // Keep the smaller prefiltered lighting source to bound GPU memory.
 let ultra=false,detail=null,detailId=-1,revision=0
 function refreshSky(){
   const id=ultra?params.file:-1
   if(id===detailId){
     if(detail)dome.setPanorama(detail)
     return
   }
   const request=++revision
   detailId=id
   dome.setPanorama(maps[params.file])
   detail?.dispose();detail=null
   if(id<0)return
   const url=new URL('../assets/env/'+files[id]+'.hdr',import.meta.url)
   new HDRLoader().loadAsync(url.href).then(texture=>{
     if(request!==revision){texture.dispose();return}
     detail=texture
     dome.setPanorama(detail)
   }).catch(e=>console.warn('Using standard panorama',e))
 }
 function select(i){
   if(i===current)return
   current=i
   params=skies[i]
   const p=params
   if(!maps[p.file]){
     maps[p.file]=first
     panorama(p.file).then(texture=>{
       if(params.file===p.file){scene.environment=texture;dome.select(params,current);refreshSky()}
     }).catch(error=>{pending[p.file]=maps[p.file]=null;console.warn('Weather panorama unavailable',error)})
   }
   scene.environment=maps[p.file]
   scene.environmentRotation.y=p.angle
   scene.backgroundIntensity=p.sky;scene.environmentIntensity=p.env
   fog.color.set(p.fog);fog.density=p.density
   sun.color.setHex(p.light);sun.intensity=p.sun;fill.intensity=p.fill
   fill.color.setHex(i===5?0x96c2ff:i===2?0xe8dbf9:0xe5f0ff)
   fill.groundColor.setHex(i===5?0x8194bc:0x928777)
   vector.copy(dome.select(p,i)).multiplyScalar(193)
   refreshSky()
   rain.visible=p.rain>0
   return p
 }
 select(initial)
 const right=new T.Vector3(),up=new T.Vector3(),focus=new T.Vector3()
 function setQuality(q,isMob){
  ultra=q===3;refreshSky()
  // Focus the phone shadow budget on the visible street immediately ahead.
  const radius=isMob?33:51
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius})
  sun.shadow.camera.updateProjectionMatrix()
  const sz=q>=3?(isMob?1024:2048):q===2?(isMob?1024:2048):q===1?(isMob?768:1024):512
  if(sun.shadow.mapSize.x!==sz){
    sun.shadow.mapSize.setScalar(sz)
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
    sun.shadow.needsUpdate=true
  }
 }
 return {select,sun,setQuality,get index(){return current},update(pos,t,ev,camera){
  dome.update(t)
  // Stabilise the shadow map in light space. Subpixel camera motion
  // should not drag shadow edges across the asphalt or canopy.
  const unit=2*sun.shadow.camera.right/sun.shadow.mapSize.x
  camera.getWorldDirection(focus)
  focus.y=0;focus.multiplyScalar(14).add(pos)
  right.set(vector.z,0,-vector.x).normalize()
  up.crossVectors(vector,right).normalize()
  for(const axis of [right,up]){
    const d=focus.dot(axis)
    focus.addScaledVector(axis,Math.round(d/unit)*unit-d)
  }
  sun.position.copy(focus).add(vector);sun.target.position.copy(focus)
  clock.value=t
  renderer.toneMappingExposure=params.tone*ev
 }}
}
export function makeProbe(renderer,scene,bmw,arch,ground){
 const target=new T.WebGLCubeRenderTarget(matchMedia('(pointer:coarse)').matches?128:256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const probe=new T.CubeCamera(.27,295,target)
 probe.coordinateSystem=renderer.coordinateSystem;probe.updateCoordinateSystem()
 bmw.setReflection(target.texture)
 // Exclude the BMW body from its reflection without removing the headlight.
 // A changing light count otherwise builds a second family of scene shaders.
 const body=[]
 // Auto-updating wheel LODs can re-enable individual meshes mid-pass,
 // creating a sampler feedback loop. Hide the parent LOD as well.
 bmw.root.traverse(o=>{if(o.isLOD||o.isMesh||o.isSprite||o.isLine)body.push(o)})
 let remaining=6,face=0,last=-99,lastX=0,lastZ=0
 const hidden=[]
 function sample(full,time,quality){
   const pt=bmw.root.position
   const change=(pt.x-lastX)**2+(pt.z-lastZ)**2
   if(!full&&!remaining&&time-last<(change<.0001?(quality>=3?.09:quality===2?.14:.65):quality>=3?.045:quality===2?.065:.26))return
   last=time;lastX=pt.x;lastZ=pt.z
   probe.position.copy(pt);probe.position.y+=1.05
   probe.updateMatrixWorld(true)
   for(const o of body)if(o.visible){hidden.push(o);o.visible=false}
   arch.setProbe(null,probe.position)
   ground.mirrorOn.value=0
   for(const o of scene.children){
     if(!o.visible)continue
     if(o.name.startsWith("Person_")||/Meadow|Clipped privet|ambient occlusion|street detail|^Rain$|\/ leaves|\/ trunk/.test(o.name)){
       hidden.push(o);o.visible=false
     }
   }
   const n=full?6:quality>=2&&target.width>128?2:1
   for(let i=0;i<n;i++){
     target.texture.generateMipmaps=(i===n-1)
     renderer.setRenderTarget(target,face)
     renderer.render(scene,probe.children[face])
     face=(face+1)%6
   }
   remaining=Math.max(0,remaining-n)
   renderer.setRenderTarget(null)
   for(const o of hidden)o.visible=true
   hidden.length=0;bmw.root.visible=true
      arch.setProbe(target.texture,probe.position)
 }
 return {sample,enable(on){bmw.setReflection(on?target.texture:null);if(!on)arch.setProbe(null,probe.position)},get warming(){return remaining>0}}
}
