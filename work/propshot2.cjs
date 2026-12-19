const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.HS,args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:760,height:430}});p.on('pageerror',e=>console.log('ERR',e.message))
await p.route('**/review',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/vendor/package/build/three.module.js","three/addons/":"/vendor/package/examples/jsm/"}}</script><body style="margin:0;background:#222"></body>'}))
await p.goto('http://127.0.0.1:8765/review')
const out=await p.evaluate(async()=>{
 const T=await import('three'),{loadout}=await import('/src/props.js')
 const scene=new T.Scene(),c=new T.PerspectiveCamera(38,760/430,.01,100)
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(760,430);document.body.append(r.domElement)
 scene.background=new T.Color(0x46525e);scene.add(new T.HemisphereLight(0xffffff,0x776655,2.4))
 const sun=new T.DirectionalLight(0xfff2dd,2.6);sun.position.set(1.5,2,2.5);scene.add(sun)
 const kit=loadout(scene);kit.root.visible=true
 const shots=[]
 const grab=(tool,ry,cz,cy)=>{
   kit.update(tool,false,false,0,false);kit.root.rotation.set(0,ry,0);kit.root.position.set(0,0,0)
   c.position.set(0,cy,cz);c.lookAt(0,0,0);r.render(scene,c);shots.push(r.domElement.toDataURL('image/jpeg',.92))
 }
 grab(1,Math.PI/2,1.0,.12)   // gun profile (its -Z length -> camera)
 grab(1,0,1.0,.12)           // gun muzzle-on
 grab(2,0,1.3,.35)           // bat front
 grab(3,Math.PI/2,1.0,.05)   // chappal profile-ish
 grab(4,Math.PI/2,1.0,.05)   // torch profile
 return shots
})
const names=['gun-profile','gun-front','bat','chappal','torch']
out.forEach((s,i)=>require('fs').writeFileSync('work/prop-'+names[i]+'.jpg',Buffer.from(s.split(',')[1],'base64')))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
