import {viewport} from './screen.js'
import {warmCast} from './people.js?v=en21'
import {ATHLETES} from './relay-cast.js'
import {direct} from './tour.js'
import * as T from 'three'
import {installTouch} from './touch.js?v=en21'
const mobile=matchMedia('(pointer:coarse), (hover:none) and (any-pointer:coarse)').matches
import {makeWorld,clamp} from './atlas.js'
import {createArchitecture} from './architecture.js?v=en21'
import {createGround} from './ground.js?v=en21'
import {roadsides} from './streets.js?v=en3'
import {climate,makeProbe,skies} from './climate.js?v=en21'
import {createBMW} from './bmw.js?v=en21'
import {createTraffic} from './traffic.js?v=en21'
import {createFlora} from './flora.js?v=en21'
import {Soundscape} from './sound.js?v=en21'
import {controller} from './control.js?v=en21'
import {makeExhaust} from './exhaust.js?v=en3'
import {makeBrakes} from './brakes.js?v=en3'
import {makeWake} from './wake.js'
import {primeMap} from './prime.js'
import {finish} from './finish.js?v=en7'
import {hud} from './ui.js?v=en21'
import {createGym,registerSite} from './gym.js?v=en21'

export async function start(qa){
 // Select smaller texture sets before requests start, including imported club surfaces.
 T.DefaultLoadingManager.setURLModifier(url=>url
   .replace(/\/assets\/(pbr|club|gym_signs|flora|cafe|fitmart)\/(.+\.(?:png|webp|jpg))(\?.*)?$/i,'/assets/stream/$1/$2$3')
   .replace(/\/assets\/(models\/(?:custom|ph_opt)|weapons)\/(.+\.glb)(\?.*)?$/i,'/assets/stream/$1/$2$3')
   .replace('/assets/env/concrete.jpg','/assets/stream/concrete.jpg.webp'))
 const settings={weather:1,quality:mobile?0:1,blur:0,volume:.63,ev:1,sensitivity:1,showFps:false,playerName:'',jersey:0,speech:true,guidance:true}
 if(!qa){try{const v=JSON.parse(localStorage.getItem('lastSet2'));for(let k in settings)if(v&&typeof v[k]===typeof settings[k])settings[k]=v[k]}catch{}}
 for(const [key,lo,hi] of [['blur',0,1],['ev',.6,1.65],['volume',0,1],['sensitivity',.15,1.9],['quality',0,2],['weather',0,skies.length-1]]){
    const n=clamp(settings[key],lo,hi)
    settings[key]=(key==='quality'||key==='weather')?Math.round(n):n
 }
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
 const stage=(text,count)=>{
   const el=document.getElementById('stage')
   if(!el)return
   el.textContent=text
   if(count!=null)el.parentElement.style.setProperty('--ready',count/8)
 }
 const audio=new Soundscape(),compose=finish(renderer)
 let scale=1,slow=0,fast=0
 const resize=()=>{
   renderer.shadowMap.enabled=!mobile
   const {w,h}=viewport()
   const ratio=Math.min(window.devicePixelRatio,mobile?[1.15,1.32,1.55][settings.quality]:[.88,1,1.38][settings.quality],Math.sqrt((mobile?[.44e6,.78e6,1.55e6]:[1.1e6,2.08e6,3.69e6])[settings.quality]/(innerWidth*innerHeight)))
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
   stage('Loading Uthandi · '+(++complete)+' / 6',complete)
   return result
 }))
 if(normalCast)warmCast(ATHLETES.slice(1))
 const wake=makeWake(scene),exhaust=makeExhaust(scene,car,audio),brakes=makeBrakes(scene,car,world)
 const probe=makeProbe(renderer,scene,car,arch,ground)
 probe.enable(!mobile&&settings.quality>0)
 stage('Setting up lighting',7)
 let ui,weather=-1,t=0,full=true,frame=0,last=performance.now(),mark=last,ticks=0,fps=0
 const game=controller({world,bmw:car,traffic,camera,audio,settings,notice:s=>ui.notice(s)})
  const gym=createGym(scene,world,{game,traffic,audio,settings,camera,renderer,notice:s=>ui.notice(s),uiMode:()=>ui.mode,ui:()=>ui})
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
   if(full||frame%(inside?8:mobile&&!game.driving?3:2)===0){
     arch.update(pos,p.night);street.update(pos,p.night)
     flora.update(dt,t,pos,p.wind,game.driving?car.root.position:null)
   }
   ground.windTime.value=t
   sky.update(pos,t,settings.ev,camera)
   const near=game.driving||game.distance()<235
   // Stagger cube passes and sun shadow updates. Keep distant scenery
   // out of the most expensive frames at road speed.
   if(full)probe.enable(!mobile&&settings.quality>0)
   if(!mobile&&settings.quality>0&&!inside&&near&&(game.driving?frame%4!==0:probe.warming||frame%180===1))probe.sample(false,t,settings.quality)
   car.root.visible=near
   const roadReflection=game.driving||Math.hypot(camera.position.x-32,camera.position.z+280)>50
   ground.reflect(renderer,camera,car,mobile?0:settings.quality,t,game.driving,roadReflection,force||full)
   // Avoid shadow-map stalls on door threshold transitions; static indoor lights don't move.
   // On foot at sprint speed a 6-frame shadow cadence strobes ~64 cm per
   // update; tighten to 3 only when actually moving fast, so walking cost
   // stays close to baseline.
   renderer.shadowMap.needsUpdate=force||full||frame%(inside?32:settings.quality===2?2:game.driving?4:game.walk.speed>4?3:6)===0
   // On tile-based phone GPUs, multisampled HDR resolves, AO and cube
   // captures can dominate a frame. Spend higher presets on detail instead.
   const directRender=mobile||(settings.quality===1&&!settings.blur)
   compose(scene,camera,game,directRender?0:settings.quality,sky,t,car,settings.blur)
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
 if(window.quickStart)ui.command('mobile')
 else if(!mobile)document.getElementById('launch').remove()
 else stage('Uthandi  ·  East Coast Road',8)
 if(qa)probe.sample(true,0,settings.quality)
 draw(.016,true)
 if(qa){await (await import('../tools/qa.js')).inspect(api);return}
 const gaps=new Float32Array(180)
 let next=0,mode='',samples=0
 api.p95=0
 function render(now){
   const interval=ui.mode==='play'?1000/60:ui.mode==='intro'?1000/24:500
   if(mode!==ui.mode){
     mode=ui.mode
     next=last=mark=now
     ticks=fps=samples=api.p95=0
   }
   if(!document.hidden&&!(mode==='pause'&&api.powers.wheelVisible&&!full)&&(now+.65>=next||ui.dirty||full)){
     if(mode==='play'&&now>last&&samples<gaps.length)gaps[samples++]=now-last
     const dt=clamp((now-last)*.001,0,.09)
     next=ui.dirty||full?now+interval:Math.max(now+interval*.5,next+interval)
     last=now
     if(now-mark>750){
       fps=Math.round(ticks*1000/(now-mark));ticks=0;mark=now
       if(samples&&settings.showFps)api.p95=Math.round(gaps.subarray(0,samples).sort()[Math.ceil(samples*.95)-1])
       samples=0
       // Hysteresis keeps transitions and shader warmup from resizing every frame.
       if(mode==='play'&&(mobile||settings.quality<2)&&innerWidth*innerHeight>150000){
         slow=fps<52?slow+1:0;fast=fps>=55?fast+1:0
         const floor=mobile?[.78,.70,.62][settings.quality]:.76
         const nextScale=slow>=2?Math.max(floor,scale-.12):fast>=12?Math.min(1,scale+.12):scale
         if(nextScale!==scale){scale=nextScale;slow=fast=0;resize()}
       }else{
         slow=fast=0
         if(!mobile&&scale!==1&&settings.quality===2){scale=1;resize()}
       }
     }
     ticks++
     draw(mode==='pause'?0:dt)
   }
   requestAnimationFrame(render)
 }
 requestAnimationFrame(render)
}
