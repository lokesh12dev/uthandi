// Same dependencies as phone-cruiser.mjs. Reuse the full car's loaded materials.
import {NodeIO} from '@gltf-transform/core'
import {joinPrimitives,prune,simplifyPrimitive,transformPrimitive} from '@gltf-transform/functions'
import {MeshoptSimplifier} from 'meshoptimizer'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
const prefix='meridian-drive/assets/stream/m8-'
const io=new NodeIO()
const doc=await io.readBinary(gunzipSync(readFileSync(prefix+'v2.bin')))
const root=doc.getRoot(),scene=root.getDefaultScene()||root.listScenes()[0]
await MeshoptSimplifier.ready
const groups=new Map(),old=scene.listChildren()
for(const node of root.listNodes()){
 const mesh=node.getMesh()
 if(!mesh)continue
 const id=Number(node.getName().slice(7))
 for(const p of mesh.listPrimitives()){
  if(p.getMode()!==4||[12,33,34,46,56].includes(id))continue
  p.setAttribute('TANGENT',null)
  if(p.getIndices().getCount()>850){
    const ratio=id>=48?.12:id>=39&&id<=45?.6:.22
    simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio,error:.006,lockBorder:false})
  }
  transformPrimitive(p,node.getWorldMatrix())
  const key=p.getMaterial().getName()+'_'+p.listSemantics().sort().join()
  p.setMaterial(null)
  if(!groups.has(key))groups.set(key,{id,list:[]})
  groups.get(key).list.push(p)
 }
}
for(const n of old)scene.removeChild(n)
let tris=0
for(const {list,id} of groups.values()){
 const p=list.length>1?joinPrimitives(list):list[0]
 tris+=p.getIndices().getCount()/3
 scene.addChild(doc.createNode('Park'+id).setMesh(doc.createMesh().addPrimitive(p)))
}
await doc.transform(prune({keepAttributes:true}))
console.log({calls:groups.size,tris})
writeFileSync(prefix+'park.bin',gzipSync(await io.writeBinary(doc)))
