import {offline} from './model-data.js'
import {viewport} from './screen.js'
import {warmCast} from './people.js?v=forge5'
import {ATHLETES} from './relay-cast.js'
import {direct} from './tour.js'
import * as T from 'three'
import {installTouch} from './touch.js?v=forge5'
const controls=new URLSearchParams(location.search).get('controls')
const mobile=controls==='mobile'||matchMedia('(pointer:coarse), (hover:none) and (any-pointer:coarse)').matches
import {makeWorld,clamp} from './atlas.js'
import {createArchitecture} from './architecture.js?v=forge5'
import {createGround} from './ground.js?v=forge5'
import {roadsides} from './streets.js?v=forge5'
import {climate,makeProbe,skies} from './climate.js?v=forge5'
import {createBMW} from './bmw.js?v=forge5'
import {createTraffic} from './traffic.js?v=forge5'
import {createFlora} from './flora.js?v=forge5'
import {Soundscape} from './sound.js?v=forge5'
import {controller} from './control.js?v=forge5'
import {makeExhaust} from './exhaust.js?v=en3'
import {makeBrakes} from './brakes.js?v=en3'
import {makeWake} from './wake.js'
import {primeMap} from './prime.js'
import {finish} from './finish.js?v=en7'
import {hud} from './ui.js?v=forge223'
import {createGym,registerSite} from './gym.js?v=forge223'

export async function start(qa){
 const settings={weather:1,quality:mobile?(offline?1:0):controls==='desktop'?3:1,blur:0,volume:.63,ev:1,sensitivity:1,showFps:false,playerName:'',jersey:0,speech:true}
 if(!qa){try{const v=JSON.parse(localStorage.getItem('lastSet2'));for(let k in settings)if(v&&typeof v[k]===typeof settings[k])settings[k]=v[k]}catch{}}
 for(const [key,lo,hi] of [['blur',0,1],['ev',.6,1.65],['volume',0,1],['sensitivity',.15,1.9],['quality',0,3],['weather',0,skies.length-1]]){
    const n=clamp(settings[key],lo,hi)
    settings[key]=(key==='quality'||key==='weather')?Math.round(n):n
 }
 // Migrate legacy phones that were forced to Ultra. Future selections persist.
 if(mobile&&!qa){
   try{
     const v=JSON.parse(localStorage.getItem('lastSet2'))
     if(v&&v.mobileGraphics!==2)settings.quality=0
   }catch{}
   settings.mobileGraphics=2
 }
 // Keep storefront lettering, posters and wayfinding at source resolution
 // offline. Large surface sets retain the lighter normal and roughness maps.
 T.DefaultLoadingManager.setURLModifier(url=>{
   if(offline&&(/\/assets\/(gym_signs|cafe|fitmart|club)\/.+\.(jpg|png|webp)(\?.*)?$/i.test(url)||
       ((!mobile||settings.quality>=2)&&/\/assets\/pbr\/[^/]+\/diff\.jpg/.test(url))))return url
   return url.replace(/\/assets\/(pbr|club|gym_signs|flora|cafe|fitmart)\/(.+\.(?:png|webp|jpg))(\?.*)?$/i,'/assets/stream/$1/$2$3')
    .replace(/\/assets\/(models\/(?:custom|ph_opt)|weapons)\/(.+\.glb)(\?.*)?$/i,'/assets/stream/$1/$2$3')
    .replace('/assets/env/concrete.jpg','/assets/stream/concrete.jpg.webp')
 })
 const canvas=document.getElementById('world')
 canvas.addEventListener('webglcontextlost',event=>{
   event.preventDefault()
   const recovery=document.getElementById('graphicsRecovery')
   recovery.hidden=false
   window.meridianApi?.ui?.pause()
 })
 canvas.addEventListener('webglcontextrestored',()=>{
   document.getElementById('graphicsRecovery').hidden=true
   window.meridianApi?.refresh()
 })
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!qa})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.shadowMap.enabled=!mobile;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.155,6200)
 // The world origin is fixed. Let Three propagate only dirty branches.
 scene.matrixAutoUpdate=false
 const launchTips=[
   'COASTAL CAFÉ   /   BODY MECHANICS   /   FIT MART',
   'OPEN POWERS · SLIDE TO SELECT · RELEASE IN THE CENTER TO CANCEL',
   'PRESS N FOR COAST RADIO  ·  MUSIC STARTS INSIDE THE GYM',
   'WALK THE STRIP · TRAIN AT BODY MECHANICS · TAKE THE WHEEL'
 ]
 const stage=(text,count)=>{
   const el=document.getElementById('stage')
   if(!el)return
   el.textContent=text
   if(count!=null){
     const frac=Math.max(0,Math.min(1,count/8))
     const wrap=document.getElementById('launch')
     if(wrap)wrap.style.setProperty('--ready',frac)
     const pct=document.getElementById('ready')
     if(pct)pct.textContent=Math.round(frac*100)+'%'
     const tip=document.getElementById('tip')
     if(tip)tip.textContent=launchTips[Math.min(launchTips.length-1,Math.floor(count/2))]
   }
 }
 // Older Android GPUs may expose WebGL 2 without half-float render targets.
 const canGrade=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const audio=new Soundscape(),compose=mobile?null:finish(renderer)
 let scale=1,slow=0,fast=0,skyRef=null,previousQuality=-1,pressure=0
 const resize=()=>{
   const q=settings.quality
   if(q!==previousQuality){scale=1;slow=fast=pressure=0;previousQuality=q}
   renderer.shadowMap.enabled=!mobile||q===3
   if(skyRef&&skyRef.setQuality)skyRef.setQuality(q,mobile)
   const {w,h}=viewport()
   const dprCap=mobile?[1.1,1.38,1.6,2.0][q]:[.88,1.05,1.45,2.0][q]
   const pxBudget=mobile?[.4e6,.68e6,1.0e6,1.45e6][q]:[1.1e6,2.1e6,3.8e6,5.2e6][q]
   const ratio=Math.min(window.devicePixelRatio,dprCap,Math.sqrt(pxBudget/Math.max(1,innerWidth*innerHeight)))
   renderer.setDrawingBufferSize(w,h,ratio*scale)
   camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 const normalCast=new URLSearchParams(location.search).get('cast')!=='studio'
 if(normalCast)warmCast(ATHLETES.slice(0,1))
 stage('Building East Coast Road',0)
 let complete=0
 const world=makeWorld();registerSite(world);const street=roadsides(scene,world)
 const [ground,arch,sky,car,flora,traffic]=await Promise.all([createGround(scene,world),createArchitecture(scene,world),climate(scene,renderer,settings.weather),createBMW(scene),createFlora(scene,world),createTraffic(scene,world)].map(async task=>{
   const result=await task
   stage('Loading ECR · '+(++complete)+' / 6',complete)
   return result
 }))
 if(normalCast)warmCast(ATHLETES.slice(1))
 // Parse the shared interceptor during the load screen, away from the first hit.
 if(mobile)traffic.patrol.ready.then(()=>{
   const trim=traffic.patrol.preview
   const maps=new Set()
   trim.traverse(o=>{
     if(!o.material)return
     for(const v of Object.values(o.material))if(v?.isTexture)maps.add(v)
   })
   for(const tex of maps)renderer.initTexture(tex)
   return renderer.compileAsync(trim,camera,scene)
 }).catch(e=>console.warn('Patrol preload',e))
 const wake=makeWake(scene),exhaust=makeExhaust(scene,car,audio),brakes=makeBrakes(scene,car,world)
 skyRef=sky;resize()
 const probe=makeProbe(renderer,scene,car,arch,ground)
 const reflections=()=>canGrade&&settings.quality>=(mobile?3:1)
 probe.enable(reflections())
 stage('Setting up lighting',7)
 let ui,weather=-1,t=0,full=true,frame=0,last=performance.now(),mark=last,ticks=0,fps=0
 const game=controller({world,bmw:car,traffic,camera,audio,settings,notice:s=>ui.notice(s)})
 const gym=createGym(scene,world,{game,traffic,audio,settings,camera,renderer,notice:s=>ui.notice(s),uiMode:()=>ui.mode,ui:()=>ui})
 // A two-pass transparent draw invalidates Three's material program twice per
 // frame. Flat glazing and vegetation have no back layer to sort on mobile.
 if(mobile){
   scene.traverse(o=>{
     const m=o.material
     if(m?.transparent&&m.side===T.DoubleSide&&!m.transmission)m.forceSinglePass=true
   })
 }
 // On phones skip complete rigs outside the camera frustum.
 // Restore gameplay visibility immediately after the render (including attacks).
 // Three normally traverses invisible subtrees to propagate transforms.
 // Recompute on re-entry instead for parked equipment and indoor fixtures.
 if(mobile){
   for(const object of [...scene.children,...gym.group.children]){
     if(!object.children.length||object===car.root||object===gym.group||object.isLight||object.isSkinnedMesh)continue
     if(object.updateMatrixWorld!==T.Object3D.prototype.updateMatrixWorld)continue
     object.updateMatrixWorld=function(force){
       if(this.visible||force)T.Object3D.prototype.updateMatrixWorld.call(this,force)
       else this.matrixWorldNeedsUpdate=true
     }
   }
 }
 const clip=new T.Frustum(),vp=new T.Matrix4(),actorSphere=new T.Sphere(),culled=[]
 function cullActors(){
   camera.updateMatrixWorld()
   clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(const n of gym.npcs.values()){
     const root=n.person.group
     if(!root.visible)continue
     actorSphere.center.copy(root.position);actorSphere.center.y+=.95
     actorSphere.radius=n.dead?2.7:1.95
     if(!clip.intersectsSphere(actorSphere)){culled.push(root);root.visible=false}
   }
 }
 let wasInside=false
 function draw(dt=0,force=false){
   t+=dt;frame++
   const p=skies[settings.weather]
   if(weather!==settings.weather){weather=settings.weather;sky.select(weather);ground.wet.value=p.wet;full=true}
   if(ui.mode==='play'){ui.stepLook(dt);game.tick(dt,t)}
   game.pose(dt,t,p,ui.mode==='intro')
   gym.update(dt,t,game.position)
   wake.update(dt,game.car,world,p)
   exhaust.update(dt,game.car,p)
   brakes.update(dt,game.car,p)
   if(ui.mode==='intro')direct(api)
   const pos=camera.position
   traffic.update(dt*(gym.powers?.timeScale??1),game.position,game.car,p.night)
   // Remove distant geometry from matrix traversal. District lights stay
   // attached to the scene so the shader light count remains constant.
   const showGym=Math.hypot(pos.x-36,pos.z+280)<210
   if(showGym!==gym.group.visible){
     gym.group.visible=showGym
     if(showGym)scene.add(gym.group)
     else gym.group.removeFromParent()
   }
   const inside=!game.driving&&pos.y<7&&pos.x>26.2&&pos.x<53.9&&pos.z>-287.9&&pos.z< -272.1
   if(inside!==wasInside){wasInside=inside}
   // Keep traffic simulation continuous. Refresh distant scenery less often inside.
   if(full||frame%(inside?8:mobile&&!game.driving?4:2)===0){
     arch.update(pos,p.night);street.update(pos,p.night)
     flora.update(dt,t,pos,p.wind,game.driving?car.root.position:null)
   }
   ground.windTime.value=t
   sky.update(pos,t,settings.ev,camera)
   const near=game.driving||game.distance()<235
   // Stagger cube passes and sun shadow updates. Keep distant scenery
   // out of the most expensive frames at road speed.
   const wantProbe=reflections()
   const shadowStride=pressure>=2?24:pressure?16:8
   const shadowFrame=full||force||frame%shadowStride===0
   const nearCar=game.driving||pos.distanceToSquared(car.root.position)<22*22
   if(full)probe.enable(wantProbe)
   // A single cube face between shadow passes on Ultra phones. Avoid
   // rendering the district again for a car across town or during combat.
   const probeDue=mobile
     ?nearCar&&!shadowFrame&&(probe.warming||frame%(game.driving?(pressure?16:8):120)===1)
     :game.driving?frame%4!==0:probe.warming||frame%180===1
   if(wantProbe&&!inside&&near&&probeDue&&(game.driving||gym.powers.mode!=='storm'&&!traffic.patrol.level))probe.sample(false,t,settings.quality)
   car.root.visible=near
   car.parkedView(mobile&&!game.driving&&pos.distanceToSquared(car.root.position)>([16,30,49,81][settings.quality]))
   const roadReflection=game.driving||Math.hypot(camera.position.x-32,camera.position.z+280)>50
   const refQ=mobile||!canGrade?0:settings.quality
   ground.reflect(renderer,camera,car,refQ,t,game.driving,roadReflection,force||full)
   if(mobile){
     // A single forward pass keeps ACES lighting, fog, material maps, shadows
     // and reflections. Avoid desktop HDR, scattering, blur and blend buffers.
     renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled&&shadowFrame
     if(!renderer.shadowMap.needsUpdate)cullActors()
     renderer.render(scene,camera)
   }else{
     renderer.shadowMap.needsUpdate=force||full||frame%(inside?32:settings.quality>=2?2:game.driving?4:game.walk.speed>4?3:6)===0
     const directRender=!canGrade||settings.quality===0||(settings.quality===1&&!settings.blur)
     compose(scene,camera,game,directRender?0:settings.quality,sky,t,car,settings.blur)
   }
   for(const root of culled)root.visible=true
   culled.length=0
   full=false
   ui.sync(dt,fps)
 }
 stage('Preparing roadside objects')
 const initial=skies[settings.weather]
 sky.select(settings.weather)
 game.setWalk(7,-280,-Math.PI/2,.21)
 Object.assign(game.car,{x:10,z:-286,yaw:0})
 game.pose(0,0,initial,true)
 arch.update(camera.position,initial.night);street.update(camera.position,initial.night)
 traffic.update(0,game.position,game.car,initial.night)
 flora.update(0,0,camera.position,initial.wind,null)
 sky.update(camera.position,0,settings.ev,camera)
 const primed=qa?primeMap(renderer,scene,camera):null
 if(qa)window.chrome.webview.postMessage('log:'+JSON.stringify({primed}))
 const api={qa:!!qa,primed,scene,camera,renderer,game,settings,world,car,traffic,gym,powers:gym.powers,draw,audio,exhaust,brakes,resize,get time(){return t},refresh(){full=true}}
  globalThis.meridianApi=api
 ui=hud(api);api.ui=ui
 api.enableTouch=(enabled=true)=>{
   if(enabled&&!api.togglePad)api.togglePad=installTouch(api)
   api.togglePad?.(enabled)
   resize()
   game.keys.clear()
 }
 // Initialise every cube face once before the first playable frame.
 // Driving only updates staggered faces after this point.
 // The first frame can use the sky reflection. Refresh road reflections
 // after first paint without submitting all six scene passes in one frame.
 if(location.hostname==='game.local'&&location.hash==='#frames'){
   document.getElementById('quickPlay').click()
   import('./frame-test.js').then(m=>m.run(api)).catch(e=>console.error('FrameTest '+e.message))
 }else if(window.quickStart)ui.command(controls==='desktop'?'desktop':'mobile')
 else if(!mobile&&controls!=='desktop'){stage('ECR READY',8);const l=document.getElementById('launch');if(l){l.classList.add('done');setTimeout(()=>l.remove(),420)}}
 else stage(controls==='desktop'?'KEYBOARD + MOUSE  ·  READY':'ECR  ·  East Coast Road',8)
 if(qa)probe.sample(true,0,settings.quality)
 draw(.016,true)
 // Compile the lightning, trail and spark programs before the first throw.
 // The first turn from the gym looks straight at the parked car. Build its
 // programs during startup so the first view need only submit the meshes.
 if(mobile&&car.parked){
   renderer.compileAsync(car.parked,camera,scene).catch(e=>console.warn('Parked car warmup',e))
 }
 gym.powers.warmEffects().catch(e=>console.warn('Effect warmup',e))
 if(qa){await (await import('../tools/qa.js')).inspect(api);return}
 const gaps=new Float32Array(180)
 let next=0,mode='',samples=0,previousFrame=0,refreshMs=16.67
 api.p95=0
 // Keep a single callback queued even if a frame fails. WebKit can
 // suspend a pending frame while the window is occluded.
 let pending=0
 function resumeFrames(){
   if(document.hidden)return
   cancelAnimationFrame(pending)
   next=last=mark=performance.now()
   ticks=samples=previousFrame=0
   full=true
   pending=requestAnimationFrame(render)
 }
 document.addEventListener('visibilitychange',resumeFrames)
 window.addEventListener('pageshow',resumeFrames)
 window.addEventListener('focus',resumeFrames)
 window.addEventListener('keydown',()=>{
   if(performance.now()-previousFrame>500)resumeFrames()
 })
 function render(now){
   pending=requestAnimationFrame(render)
   const cadence=now-previousFrame
   previousFrame=now
   if(cadence>0&&cadence<20)refreshMs+=.1*(cadence-refreshMs)
   const interval=ui.mode==='play'?1000/60:ui.mode==='intro'?1000/24:500
   if(mode!==ui.mode){
     mode=ui.mode
     next=last=mark=now
     ticks=fps=samples=api.p95=0
   }
   if(!document.hidden&&!(mode==='pause'&&api.powers.wheelVisible&&!full)&&(now+.65>=next||(mobile&&mode==='play'&&refreshMs>14&&now-last>=13.5)||ui.dirty||full)){
     if(mode==='play'&&now>last&&samples<gaps.length)gaps[samples++]=now-last
     const dt=clamp((now-last)*.001,0,.09)
     next=ui.dirty||full?now+interval:Math.max(now+interval*.5,next+interval)
     last=now
     if(now-mark>750){
       fps=Math.round(ticks*1000/(now-mark));ticks=0;mark=now
       if(samples&&(mobile||settings.showFps))api.p95=Math.round(gaps.subarray(0,samples).sort()[Math.ceil(samples*.95)-1])
       samples=0
       // Hysteresis keeps transitions and shader warmup from resizing every frame.
       if(mode==='play'&&innerWidth*innerHeight>150000){
         const struggling=mobile?(fps<53||api.p95>29):fps<(settings.quality>=3?48:52)
         slow=struggling?slow+1:0
         fast=fps>=(mobile?58:56)&&(!mobile||api.p95<23)?fast+1:0
         if(mobile){
           if(struggling)pressure=Math.min(3,pressure+1)
           else if(fast>=3)pressure=Math.max(0,pressure-1)
         }
         const floor=mobile?[.78,.72,.69,.65][settings.quality]:[.82,.82,.82,.84][settings.quality]
         const nextScale=slow>=(mobile&&fps<40?1:2)?Math.max(floor,scale-.10):fast>=(mobile?5:10)?Math.min(1,scale+.08):scale
         if(nextScale!==scale){scale=nextScale;slow=fast=0;resize()}
       }else{
         slow=fast=0
       }
     }
     ticks++
     draw(mode==='pause'?0:dt)
   }
 }
 resumeFrames()
}
