// Run with Playwright installed and the game served on 127.0.0.1:8765.
// The simulation loads the actual game modules and actors without rendering the valley.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')

async function run() {
 const browser = await chromium.launch({headless:false,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist'], executablePath:process.env.CHROMIUM_PATH })
 try {
  const page = await browser.newPage()
  const errors = [];page.on('console',m=>{console.log(m.text().slice(0,180))})
  page.on('pageerror', e=>errors.push(e.message))
  await page.route('**/gym-test', route=>route.fulfill({
    contentType:'text/html',
    body:'<script type="importmap">{"imports":{"three":"/vendor/package/build/three.module.js","three/addons/":"/vendor/package/examples/jsm/"}}</script><body><div id="menu"></div></body>'
  }))
  await page.goto('http://127.0.0.1:8765/gym-test')
  const shots=await page.evaluate(async()=>{
    const T=await import('three'),{Person}=await import('/src/people.js')
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
    const s=new T.Scene(),cam=new T.PerspectiveCamera(35,1.65,.01,60)
    const renderer=new T.WebGLRenderer({antialias:true})
    renderer.setSize(825,500)
    s.background=new T.Color(0x8799ab)
    const key=new T.DirectionalLight(0xfff2dc,2.1);key.position.set(4,6,4)
    s.add(key,new T.HemisphereLight(0xfffaff,0x8999ae,1.8))
    const p=new Person('You','metro/andrealt.glb',{height:1.045,top:0xe54a24})
    await p.load();console.log('person',p.loaded);s.add(p.group)
    const {loadCruiser,uniform}=await import('/src/unit07.js')
    
    const car=new T.Group()
    const animate=await loadCruiser(car)
    console.log('car');animate(.1,.18,1)
    car.position.set(-5,0,0);s.add(car)
    const bones={}
    for(const k of ['Head','Neck','Chest','Torso','Hips','UpperArm.L','UpperArm.R'])bones[k]=p.bones[k]?.getWorldPosition(new T.Vector3()).toArray()
    const snap=(x,y,z,a,b)=>{cam.position.set(x,y,z);cam.lookAt(a,b,0);renderer.render(s,cam);return renderer.domElement.toDataURL('image/jpeg',.92)}
    const walkers=await Promise.all(['arjun','priya','carlos','emma'].map(async(name,i)=>{
      const r=new Person('Local','metro/'+name+'.glb')
      await r.load()
      s.add(r.group)
      r.group.position.set(-1.95+1.3*i,0,0)
      r.group.rotation.y=.99
      r.play(i===2?'Run':'Walk',0)
      r.update(.31+i*.27);return r
    }))
    const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.MeshStandardMaterial({color:0x697785}))
    floor.rotation.x=-Math.PI/2;s.add(floor)
    p.group.visible=false
    const walk=snap(.15,1.12,5.05,0,.97)
    walkers.forEach(w=>w.group.visible=false)
    p.group.visible=true
    p.group.rotation.y=1
    p.play('Punch_Left',0);p.update(.4)
    const strike=snap(.25,1.2,3.45,.2,.95)
    p.play('Kick_Right',0);p.update(.6)
    const kick=snap(.25,1.2,3.45,.2,.95)
    p.group.rotation.y=0;p.play('Idle',0);p.update(.3)
    return {bones,images:[walk,strike,kick,snap(.1,1.5,1.85,0,1.35),snap(.1,1.5,-1.85,0,1.35),(p.group.visible=false,snap(1.6,2.25,-4.1,-5,.82))]}
  })
  console.log(shots.bones,errors)
  shots.images.forEach((v,i)=>require('fs').writeFileSync('work/athlete'+i+'.jpg',Buffer.from(v.split(',')[1],'base64')))
 }finally{await browser.close()}
}
run().catch(console.error)
