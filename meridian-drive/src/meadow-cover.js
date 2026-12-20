import * as T from 'three'
import {field,rand,roadInfo,bend} from './atlas.js'
const mobile=matchMedia('(pointer:coarse)').matches

// Permanent sub-canopy. Place once in world coordinates, including the plots
// below the western skyline. All passes sample the same travelling wind.
function material(texture,u){
 const m=new T.MeshLambertMaterial({map:texture,side:T.DoubleSide,alphaToCoverage:true,alphaTest:.08})
 m.customProgramCacheKey=()=> 'northvale-field-2'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.vertexShader=`attribute vec4 tuft;
   varying vec3 stalk;
   varying float grassAlpha;
   uniform vec2 floraEye;
   uniform float floraTime,windPressure;
  `+s.vertexShader.replace('#include <beginnormal_vertex>',`
   vec3 objectNormal=vec3(0.,1.,0.);
  `).replace('#include <begin_vertex>',`
   float crop=step(0.,tuft.w),seed=abs(tuft.w);
   float yaw=seed*36.;
   mat2 local=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
   float r=length(tuft.xz-floraEye);
   float phase=dot(tuft.xz,vec2(.203,.094));
   float wave=floraTime*1.69-phase;
   float wind=windPressure*(.49+.69*sin(wave)+.33*sin(wave*1.77-tuft.x*.069));
   float crest=sin(tuft.x*.213+.81*cos(tuft.z*.22)+tuft.z*.084);
   float lift=uv.y;
   float height=(.46+.27*seed+.118*crest)*(.92+.19*crop);
   vec3 transformed=tuft.xyz;
   transformed.xz+=local*position.xz*(2.58+seed*.64)
     +vec2(wind,wind*.37+.21*windPressure*cos(floraTime*2.13-phase*.88))*.14*lift;
   transformed.y+=height*lift-.108;
   vMapUv.x=fract(seed*35.)>.5?1.-uv.x:uv.x;
   grassAlpha=(.18+.82*smoothstep(16.+seed*6.,48.+seed*9.,r))*
     (1.-smoothstep(${mobile?'99.+seed*22.,153.+seed*24.':'248.+seed*42.,378.+seed*48.'},r));
   vec3 green=vec3(.651,.694,.36);
   vec3 gold=vec3(.898,.816,.379);
   float tone=.48+.29*sin(phase*.28)+.15*crest;
   stalk=mix(green,gold,.47*crop+.49*tone)*(.79+.39*seed)*(.53+.73*lift);
  `)
  s.fragmentShader='varying vec3 stalk; varying float grassAlpha;\n'+s.fragmentShader
    .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
    .replace('#include <map_fragment>',`
      vec4 blade=texture2D(map,vMapUv,-.49);
      vec3 c=blade.rgb*stalk;
      float lum=dot(vec3(.23,.62,.15),c);
      diffuseColor.rgb=mix(vec3(lum),c,.66)/(1.+lum*.51)+vec3(.004,.005,.002);
      diffuseColor.a=smoothstep(.028,.60,blade.a)*grassAlpha;
    `).replace('#include <alphatest_fragment>','if(diffuseColor.a<.051)discard;')
 }
 return m
}

export function fieldCover(scene,world,texture,uniforms){
 const blades=material(texture,uniforms),r=rand(2172195)
 const shape=new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0,0,0,-.5,0,0,.5,0,1,.5,0,1,-.5],3)
 const uv=new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2)
 const indices=new T.Uint16BufferAttribute([0,1,2,0,2,3,4,5,6,4,6,7],1)
 const groups=[],tile=84
 let count=0
 for(let i=-16;i<16;i++)for(let j=-22;j<22;j++){
   const x=(i+.5)*tile,z=(j+.5)*tile
   const valley=x>-775&&x<bend(z)+130&&z>-335&&z<1555
   const nearRoad=roadInfo(x,z)<109
   if(!valley&&!nearRoad&&Math.abs(x)>980)continue
   if(mobile)groups.push({x,z,i,j,valley,steps:valley||nearRoad?32:16})
   else build(i,j,x,z,valley||nearRoad?40:18,r,valley)
 }
 // A separate deterministic seed per tile lets phones build only the
 // visible neighbourhood. No placement changes when revisiting a field.
 function build(i,j,x,z,steps,r,valley){
   const plots=[]
   let lo=Infinity,hi=-Infinity
   for(let u=0;u<steps;u++)for(let v=0;v<steps;v++){
     const a=(i+(u+.08+.84*r())/steps)*tile,b=(j+(v+.08+.84*r())/steps)*tile
     const seed=.01+.99*r()
     if(roadInfo(a,b)<1.38||!world.plant(a,b))continue
     if(!valley&&roadInfo(a,b)>63&&steps>=32&&seed<.64)continue
     const y=world.height(a,b)
     plots.push(a,y,b,field(a,b)?seed:-seed)
     lo=Math.min(y,lo);hi=Math.max(y,hi)
   }
   if(!plots.length)return null
   const g=new T.InstancedBufferGeometry()
   g.setIndex(indices);g.setAttribute('position',shape);g.setAttribute('uv',uv)
   g.setAttribute('tuft',new T.InstancedBufferAttribute(new Float32Array(plots),4))
   g.instanceCount=plots.length/4
   count+=g.instanceCount
   g.boundingSphere=new T.Sphere(new T.Vector3(x,(lo+hi)*.5,z),Math.hypot(tile*.708,(hi-lo)*.5)+3)
   const mesh=new T.Mesh(g,blades)
   mesh.name='Meadow / resident field'
   mesh.visible=false;mesh.receiveShadow=true
   mesh.matrixAutoUpdate=false
   if(!mobile)groups.push({x,z,mesh})
   return mesh
 }
 // Retire only entire tiles whose last fragment already has zero coverage.
 let lastX=Infinity,lastZ=Infinity
 function update(x,z){
   if((x-lastX)**2+(z-lastZ)**2<16)return
   lastX=x;lastZ=z
   for(const t of groups){
     const visible=(x-t.x)**2+(z-t.z)**2<(mobile?252:496)**2
     if(mobile&&visible&&t.mesh===undefined){
       const tileRng=rand(2172195+Math.imul(t.i,374761393)+Math.imul(t.j,668265263))
       t.mesh=build(t.i,t.j,t.x,t.z,t.steps,tileRng,t.valley)
     }
     if(!t.mesh)continue
     if(visible===t.mesh.visible)continue
     t.mesh.visible=visible
     if(visible)scene.add(t.mesh)
     else t.mesh.removeFromParent()
   }
 }
 return {update,get count(){return count},groups}
}
