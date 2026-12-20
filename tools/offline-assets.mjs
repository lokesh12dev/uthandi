// Keep the optimized mesh, wheel groups and compressed animation tracks.
// Reassemble the offline models with original texture maps and store raw
// GLB data so first use avoids running a gzip decoder on the render thread.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

function glb(path){
 const file=readFileSync(path)
 const bytes=file[0]===31?gunzipSync(file):file
 if(bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(8)!==bytes.length)throw Error(path)
 const end=20+bytes.readUInt32LE(12)
 const json=JSON.parse(bytes.toString('utf8',20,end))
 const view=v=>bytes.subarray(end+8+(v.byteOffset||0),end+8+(v.byteOffset||0)+v.byteLength)
 return {json,view}
}
function uint(n){
 const b=Buffer.alloc(4)
 b.writeUInt32LE(n)
 return b
}
function pad(b,value=0){
 return Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,value)])
}
function restoreMaps(file,source,selected){
 const base=glb(file),orig=glb(source),j=base.json
 const replacements=new Map()
 for(const [i,image] of j.images.entries()){
   if(!selected(i))continue
   const other=orig.json.images[i]
   if(!other||other.name!==image.name)throw Error('Different image order in '+file)
   image.mimeType=other.mimeType
   replacements.set(image.bufferView,orig.view(orig.json.bufferViews[other.bufferView]))
 }
 let length=0
 const chunks=j.bufferViews.map((view,i)=>{
   const bytes=replacements.get(i)||base.view(view)
   view.byteOffset=length
   view.byteLength=bytes.length
   const block=pad(bytes)
   length+=block.length
   return block
 })
 j.buffers[0].byteLength=length
 const meta=pad(Buffer.from(JSON.stringify(j)),32)
 writeFileSync(file,Buffer.concat([Buffer.from('glTF'),uint(2),uint(28+meta.length+length),
   uint(meta.length),Buffer.from('JSON'),meta,uint(length),Buffer.from('BIN\0'),...chunks]))
}
export function offlineAssets(output,mac){
 const stream=output+'/assets/stream'
 const original='meridian-drive/assets'
 // Reserve the 4K rim map for desktop GPUs. A single 4K RGBA chain would
 // otherwise consume over 80 MiB by itself on a phone.
 restoreMaps(stream+'/m8-v2.bin',original+'/bmw/m8.bin',i=>mac||i!==21)
 for(const file of readdirSync(stream+'/metro')){
   if(!file.endsWith('.glb.bin'))continue
   restoreMaps(stream+'/metro/'+file,original+'/people/metro/'+file.slice(0,-4),()=>true)
 }
 const entry=output+'/index.html'
 writeFileSync(entry,readFileSync(entry,'utf8').replace('<html lang="en">','<html lang="en" data-offline="full">'))
}
