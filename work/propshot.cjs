const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.HS,args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1000,height:520}});p.on('pageerror',e=>console.log('ERR',e.message))
await p.route('**/review',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/vendor/package/build/three.module.js","three/addons/":"/vendor/package/examples/jsm/"}}</script><body style="margin:0;background:#222"></body>'}))
await p.goto('http://127.0.0.1:8765/review')
const img=await p.evaluate(async()=>{
 const T=await import('three'),{loadout}=await import('/src/props.js'),{Person}=await import('/src/people.js')
 const scene=new T.Scene(),c=new T.PerspectiveCamera(40,1000/520,.01,100)
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1000,520);document.body.append(r.domElement)
 scene.background=new T.Color(0x3a4652);scene.add(new T.HemisphereLight(0xffffff,0x887766,2.2))
 const sun=new T.DirectionalLight(0xfff2dd,2.5);sun.position.set(1,2,2);scene.add(sun)
 const kit=loadout(scene);kit.root.visible=true
 // place each tool side-on in a row, camera looks -Z... tools face -Z, so view from side (+X) and front-left
 const spots=[[-1.05,0],[-.55,0],[0,0],[.55,0],[1.05,0]]
 // render per-tool closeups compositing: easiest - move root per tool and render 5 tiles into one canvas pass sequentially using setViewport/scissor
 r.setScissorTest(true)
 const infos=[]
 for(let i=0;i<5;i++){
   kit.update(i,true,false,0,false)
   kit.root.position.set(spots[i][0],0,0);kit.root.rotation.set(0,0,0)
   infos.push([i,kit.root.children.length])
   // position gun so slide visible from front-right: keep identity, camera orbit below
 }
 c.position.set(0,.55,1.15);c.lookAt(0,.05,0)
 r.render(scene,c)
 return r.domElement.toDataURL('image/jpeg',.92)
})
require('fs').writeFileSync('work/props-row.jpg',Buffer.from(img.split(',')[1],'base64'))
// woman orientation tiles
const img2=await p.evaluate(async()=>{
 const T=await import('three'),{Person}=await import('/src/people.js')
 const scene=new T.Scene(),c=new T.PerspectiveCamera(35,1000/520,.01,100)
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1000,520);document.body.append(r.domElement)
 scene.background=new T.Color(0x607080);scene.add(new T.HemisphereLight(0xffffff,0xc1bed0,1.8))
 const sun=new T.DirectionalLight(0xfff7eb,2);sun.position.set(2,5,3);scene.add(sun)
 const rots=[0,Math.PI/2,Math.PI,-Math.PI/2]
 for(let i=0;i<4;i++){const x=new Person('w','woman.glb');await x.load();scene.add(x.group);x.group.position.x=(i-1.5)*1.05;x.model.rotation.y=rots[i];x.play('Walk');x.update(1.2);x.group.updateMatrixWorld(true)}
 c.position.set(0,1.3,4.4);c.lookAt(0,1,0);r.render(scene,c)
 return r.domElement.toDataURL('image/jpeg',.92)
})
require('fs').writeFileSync('work/woman-rots.jpg',Buffer.from(img2.split(',')[1],'base64'))
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
