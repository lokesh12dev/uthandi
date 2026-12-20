// Run from meridian-drive with the original gzip GLBs in assets/stream.
// Keep every triangle and the existing index order used for the animated parts.
const fs=require('node:fs'),z=require('node:zlib')
for(const name of ['m8','traffic/interceptor']){
 const path='assets/stream/'+name
 const source=fs.readFileSync(path+'.bin')
 const b=z.gunzipSync(source),end=20+b.readUInt32LE(12)
 const j=JSON.parse(b.toString('utf8',20,end)),bin=b.subarray(end+8)
 const done=new Set()
 for(const mesh of j.meshes)for(const prim of mesh.primitives){
   for(const [key,id] of Object.entries(prim.attributes)){
     if(done.has(id))continue
     done.add(id)
     const a=j.accessors[id],v=j.bufferViews[a.bufferView],size=Number(a.type[3])
     if(a.componentType!==5126||!size||v.byteStride&&v.byteStride!==4*size)throw Error(key)
     const data=new Float32Array(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*size)
     const k=key==='NORMAL'||key==='TANGENT'?2048:16384
     for(let i=0;i<data.length;i++)data[i]=Math.round(data[i]*k)/k
     for(const attr of ['min','max'])if(a[attr])a[attr]=a[attr].map(x=>Math.round(x*k)/k)
   }
 }
 const json=Buffer.from(JSON.stringify(j)),len=Math.ceil(json.length/4)*4
 const out=Buffer.alloc(20+len+8+bin.length,32)
 b.copy(out,0,0,20);out.writeUInt32LE(out.length,8);out.writeUInt32LE(len,12)
 json.copy(out,20);b.copy(out,20+len,end)
 const packed=z.gzipSync(out,{level:9})
 if(packed.length>=source.length)throw Error('Expected original source model')
 fs.writeFileSync(path+'-v2.bin',packed)
 console.log(name,source.length,packed.length)
}
