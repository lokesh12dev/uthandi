// Run from the repo root with @gltf-transform/core and functions 4.5.1,
// meshoptimizer 1.3.0. Preserve four independent wheel pivots while batching.
import {NodeIO} from '@gltf-transform/core'
import {joinPrimitives,prune,simplifyPrimitive,transformPrimitive} from '@gltf-transform/functions'
import {MeshoptSimplifier} from 'meshoptimizer'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
const prefix='meridian-drive/assets/stream/traffic/interceptor-'
const io=new NodeIO()
const doc=await io.readBinary(gunzipSync(readFileSync(prefix+'v2.bin')))
const root=doc.getRoot(),scene=root.getDefaultScene()||root.listScenes()[0]
await MeshoptSimplifier.ready
for(const mat of root.listMaterials()){
 mat.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null)
}
const groups=new Map(),old=scene.listChildren()
for(const node of root.listNodes()){
 const mesh=node.getMesh()
 if(!mesh)continue
 let hub=node
 while(hub&&!/^Wheel(Front|Rear)[LR]$/.test(hub.getName()))hub=hub.getParentNode()
 const id=hub?.getName()||'Shell'
 const origin=hub?.getWorldTranslation()||[0,0,0]
 const matrix=node.getWorldMatrix()
 for(let i=0;i<3;i++)matrix[12+i]-=origin[i]
 if(!groups.has(id))groups.set(id,{parts:new Map(),origin})
 const {parts}=groups.get(id)
 for(const p of mesh.listPrimitives()){
  const m=p.getMaterial()
  p.setAttribute('TANGENT',null).setAttribute('TEXCOORD_1',null)
  if(!m?.getBaseColorTexture()&&!m?.getEmissiveTexture())p.setAttribute('TEXCOORD_0',null)
  if(p.getIndices().getCount()>420){
   simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:hub?.16:.23,error:hub?.018:.007,lockBorder:false})
  }
  transformPrimitive(p,matrix)
  if(!parts.has(m))parts.set(m,[])
  parts.get(m).push(p)
 }
}
if(groups.size!==5)throw Error('Wheel layout changed')
for(const n of old)scene.removeChild(n)
let calls=0,tris=0
for(const [name,{parts,origin}] of groups){
 const mesh=doc.createMesh()
 for(const list of parts.values()){
  const p=list.length>1?joinPrimitives(list):list[0]
  mesh.addPrimitive(p)
  calls++;tris+=p.getIndices().getCount()/3
 }
 scene.addChild(doc.createNode(name).setTranslation(origin).setMesh(mesh))
}
await doc.transform(prune({keepAttributes:true}))
console.log({calls,tris})
writeFileSync(prefix+'mobile.bin',gzipSync(await io.writeBinary(doc)))
