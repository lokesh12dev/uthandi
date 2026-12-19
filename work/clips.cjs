const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.HS,args:['--enable-unsafe-swiftshader']})
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message))
await p.route('**/review',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/vendor/package/build/three.module.js","three/addons/":"/vendor/package/examples/jsm/"}}</script><body style="margin:0"></body>'}))
await p.goto('http://127.0.0.1:8765/review')
const files=['survivalist.glb','tf.glb','survivalchar.glb','woman.glb','asian.glb','basemale.glb','hoodie.glb','men-hoodie.gltf','women-formal.gltf','women-casual.gltf','men-punk.gltf','men-casual2.gltf','men-beach.gltf','women-punk.gltf']
const out=await p.evaluate(async(files)=>{
 const T=await import('three'),{Person}=await import('/src/people.js')
 const res=[]
 for(const f of files){
   try{ const x=new Person('t',f); await x.load()
     res.push([f,x.loaded?'OK':'FAIL',Object.keys(x.actions).join(','), x.model?x.model.children.map(o=>o.name).join('|'):''])
   }catch(e){res.push([f,'EXC',e.message,''])}
 }
 return res
},files)
for(const r of out) console.log(r.join(' :: '))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
