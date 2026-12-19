import {direct} from './tour.js'
import * as T from 'three'
import {installTouch} from './touch.js'
const mobile=matchMedia('(pointer:coarse), (hover:none) and (any-pointer:coarse)').matches
import {makeWorld,clamp} from './atlas.js'
import {createArchitecture} from './architecture.js?v=en3'
import {createGround} from './ground.js'
import {roadsides} from './streets.js?v=en3'
import {climate,makeProbe,skies} from './climate.js?v=en6'
import {createBMW} from './bmw.js?v=en3'
import {createTraffic} from './traffic.js?v=en6'
import {createFlora} from './flora.js?v=en6'
import {Soundscape} from './sound.js?v=en3'
import {controller} from './control.js?v=en3'
import {makeExhaust} from './exhaust.js?v=en3'
import {makeBrakes} from './brakes.js?v=en3'
import {makeWake} from './wake.js'
import {primeMap} from './prime.js'
import {finish} from './finish.js?v=en6'
import {hud} from './ui.js?v=en3'
import {createGym,registerSite} from './gym.js?v=en6'

export async function start(qa){
 const settings={weather:1,quality:mobile?0:1,blur:0,volume:.63,ev:1,sensitivity:1,showFps:false,playerName:'',jersey:0,speech:true,guidance:true}
 if(!qa){try{const v=JSON.parse(localStorage.getItem('lastSet2'));for(let k in settings)if(v&&typeof v[k]===typeof settings[k])settings[k]=v[k]}catch{}}
 for(const [key,lo,hi] of [['blur',0,1],['ev',.6,1.65],['volume',0,1],['sensitivity',.15,1.9],['quality',0,2],['weather',0,skies.length-1]]){
    const n=clamp(settings[key],lo,hi)
    settings[key]=(key==='quality'||key==='weather')?Math.round(n):n
 }
 const canvas=document.getElementById('world')
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!qa})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.155,6200)
 const stage=(t)=>{document.getElementById('stage').textContent=t}
 const audio=new Soundscape(),compose=finish(renderer)
 const resize=()=>{
   const ratio=Math.min(window.devicePixelRatio,[.78,1,1.38][settings.quality],Math.sqrt((mobile?[.45e6,.84e6,1.55e6]:[1.1e6,2.08e6,3.69e6])[settings.quality]/(innerWidth*innerHeight)))
   renderer.setPixelRatio(ratio)
   renderer.setSize(innerWidth,innerHeight,false)
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 stage('Building East Coast Road')
 const world=makeWorld();registerSite(world);const street=roadsides(scene,world)
 const [ground,arch,sky,car,flora,traffic]=await Promise.all([createGround(scene,world),createArchitecture(scene,world),climate(scene,renderer),createBMW(scene),createFlora(scene,world),createTraffic(scene,world)])
 const wake=makeWake(scene),exhaust=makeExhaust(scene,car,audio),brakes=makeBrakes(scene,car,world)
 const probe=makeProbe(renderer,scene,car,arch,ground)
 stage('Setting up lighting')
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
   traffic.update(dt,game.position,game.car,p.night)
   gym.group.visible=Math.hypot(pos.x-36,pos.z+280)<210
   const inside=!game.driving&&pos.x>26.2&&pos.x<53.9&&pos.z>-287.9&&pos.z< -272.1
   if(inside!==wasInside){wasInside=inside}
   // Keep traffic simulation continuous. Refresh distant scenery less often inside.
   if(full||frame%(inside?8:game.driving?1:2)===0){
     arch.update(pos,p.night);street.update(pos,p.night)
     flora.update(dt,t,pos,p.wind,game.driving?car.root.position:null)
   }
   ground.windTime.value=t
   sky.update(pos,t,settings.ev,camera)
   const near=game.driving||game.distance()<235
   if(!inside&&near&&(game.driving||frame<=6||frame%180===0))probe.sample(game.driving&&full,t,settings.quality)
   car.root.visible=near
   if(game.driving||Math.hypot(camera.position.x-32,camera.position.z+280)>50)ground.reflect(renderer,camera,car,settings.quality)
   // Avoid shadow-map stalls on door threshold transitions; static indoor lights don't move.
   // On foot at sprint speed a 6-frame shadow cadence strobes ~64 cm per
   // update; tighten to 3 only when actually moving fast, so walking cost
   // stays close to baseline.
   renderer.shadowMap.needsUpdate=force||full||frame%(inside?32:settings.quality===2?2:game.driving?4:game.walk.speed>4?3:6)===0
   compose(scene,camera,game,settings.quality,sky,t,car,settings.blur)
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
 const api={qa:!!qa,primed,scene,camera,renderer,game,settings,world,car,traffic,gym,draw,audio,exhaust,brakes,resize,get time(){return t},refresh(){full=true}}
  globalThis.meridianApi=api
 ui=hud(api);api.ui=ui
 api.enableTouch=(enabled=true)=>{
   if(enabled&&!api.togglePad)api.togglePad=installTouch(api)
   api.togglePad?.(enabled)
   game.keys.clear()
 }
 draw(.016,true)
 if(qa){await (await import('../tools/qa.js')).inspect(api);return}
 let next=0,mode=''
 function render(now){
   const interval=ui.mode==='play'?1000/60:ui.mode==='intro'?1000/24:500
   if(mode!==ui.mode){
     mode=ui.mode
     next=last=mark=now
     ticks=fps=0
   }
   if(!document.hidden&&(now+.65>=next||ui.dirty||full)){
     const dt=clamp((now-last)*.001,0,.09)
     next=now-next>=interval||ui.dirty||full?now+interval:next+interval
     last=now
     if(now-mark>750){fps=Math.round(ticks*1000/(now-mark));ticks=0;mark=now}
     ticks++
     draw(mode==='pause'?0:dt)
   }
   requestAnimationFrame(render)
 }
 requestAnimationFrame(render)
}
