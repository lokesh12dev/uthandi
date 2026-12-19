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
    p.group.visible=false
    const images=[]
    for(const name of ['arjun','ethan','james','leo','noah','marcus','luca','daniel','carlos']){
      const q=new Person('You','metro/'+name+'alt.glb',{height:1.045,top:0x244987})
      await q.load();s.add(q.group);q.play('Idle',0);q.update(.26)
      renderer.setSize(280,300)
      images.push(snap(.22,1.55,1.26,0,1.49))
      q.group.visible=false
    }
    return {bones,images}
  })
  console.log(shots.bones,errors)
  shots.images.forEach((v,i)=>require('fs').writeFileSync('work/candidate'+i+'.jpg',Buffer.from(v.split(',')[1],'base64')))
 }finally{await browser.close()}
}
run().catch(console.error)
