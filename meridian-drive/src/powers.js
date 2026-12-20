import {stormKit} from './storm.js?v=en19'
import {ribbon} from './powers-fx.js?v=en19'
import * as T from 'three'
import {clamp,sin,cos,PI,drift} from './atlas.js'
import {play as sfx,flightSound} from './sfx.js?v=en19'

const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const lerp=(a,b,f)=>a+(b-a)*f

// Superpowers: a self-contained system with its own Z wheel, HUD, poses,
// flight physics, heat vision, vibranium shield and area powers.
// It never touches the Q tools wheel.
export function createPowers(scene,W,ctx,people){
 const game=ctx.game,camera=ctx.camera,walk=game.walk,player=people.player,npcs=ctx.npcs
 const state={mode:'off',flying:false,laser:false,shield:false,shieldOut:false,flash:false,timeSlow:false,timeScale:1,energy:100,
  speed:0,altitude:0,pitch:0,bank:0,launch:0,dashT:0,slamT:0,slamActive:false,laserTick:0,decalTick:0,impactAt:-9,blitzTick:0}
 const POWER_LIST=[
  {id:'off',name:'Powers Off',color:'#94adc4',glow:'rgba(148,173,196,.48)',hint:'Weapons focus',
   svg:'<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="12" stroke="currentColor" stroke-width="2.2" stroke-dasharray="4 3" opacity=".6"/><path d="M12.5 12.5 23.5 23.5M23.5 12.5 12.5 23.5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>'},
  {id:'fly',name:'Fly',color:'#3ce4ff',glow:'rgba(60,228,255,.68)',hint:'U toggle · Space up · Ctrl down · Shift boost',
   svg:'<svg viewBox="0 0 36 36" fill="none"><path d="M18 5 29 22l-7-3-4 11-4-11-7 3L18 5Z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 11v12M13.5 26.5 18 31l4.5-4.5" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  {id:'laser',name:'Heat Vision',color:'#ff4236',glow:'rgba(255,66,54,.75)',hint:'Hold I or J for 180m lethal plasma beam',
   svg:'<svg viewBox="0 0 36 36" fill="none"><path d="M4 18c3.6-6.2 8.4-9.2 14-9.2S28.4 11.8 32 18c-3.6 6.2-8.4 9.2-14 9.2S7.6 24.2 4 18Z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="2.2"/><circle cx="18" cy="18" r="5.2" fill="currentColor"/><circle cx="18" cy="18" r="2.1" fill="#fff8e0"/><path d="M23.5 18H34M2 18h10.5" stroke="#ff9b52" stroke-width="2.4" stroke-linecap="round"/></svg>'},
  {id:'shield',name:'Shield',color:'#4f9cff',glow:'rgba(79,156,255,.72)',hint:'Hold O 360° dome guard · J spinning multi-kill throw',
   svg:'<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="13.2" fill="#b71c24" fill-opacity=".38" stroke="#ff4c58" stroke-width="2.4"/><circle cx="18" cy="18" r="9.4" stroke="#eef5ff" stroke-width="2.1"/><circle cx="18" cy="18" r="5.8" fill="#184699" stroke="#6bb4ff" stroke-width="1.5"/><path d="M18 13.3 19.3 16.4l3.3.3-2.5 2.1.8 3.2-2.9-1.7-2.9 1.7.8-3.2-2.5-2.1 3.3-.3L18 13.3Z" fill="#fff"/></svg>'},
  {id:'slam',name:'Ground Slam',color:'#ff9f2e',glow:'rgba(255,159,46,.74)',hint:'J seismic dive from air · massive shockwave on ground',
   svg:'<svg viewBox="0 0 36 36" fill="none"><path d="M18 4v16m0 0-6-6m6 6 6-6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="18" cy="26.5" rx="12.5" ry="4.5" stroke="currentColor" stroke-width="2" opacity=".9"/><ellipse cx="18" cy="26.5" rx="7" ry="2.3" fill="currentColor" fill-opacity=".35" stroke="#fff3c4" stroke-width="1.6"/></svg>'},
  {id:'thunder',name:'Thunder',color:'#4cb8ff',glow:'rgba(76,184,255,.78)',hint:'J call down lethal sky lightning storm',
   svg:'<svg viewBox="0 0 36 36" fill="none"><path d="M21 4 9 19.5h8.5L15 32l12-16h-8.5L21 4Z" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M20.5 7 12.5 18h6.5L17 28" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg>'},
  {id:'flash',name:'Flash',color:'#ffcf33',glow:'rgba(255,207,51,.82)',hint:'Auto super-speed run · Shift boost · J 32m lightning blink',
   svg:'<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="13" fill="#c81d25" fill-opacity=".34" stroke="#ffcf33" stroke-width="2.2"/><path d="M20.5 6 11 19h7l-2.5 11L25 17h-7l2.5-11Z" fill="#ffdf55" stroke="#fff8d6" stroke-width="1.5" stroke-linejoin="round"/></svg>'},
  {id:'timeslow',name:'Time Slow',color:'#38d4ff',glow:'rgba(56,212,255,.78)',hint:'Slow time around you · move & strike at full speed',
   svg:'<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="12.5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2.1"/><path d="M18 10v8.5l5.5 3.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="18" r="2" fill="#fff"/></svg>'},
  {id:'storm',name:'Storm Hammer',color:'#4cf2ff',glow:'rgba(76,242,255,.85)',hint:'J spinning lightning throw · Hold O/RMB guard · Y toggle',
   svg:'<svg viewBox="0 0 36 36" fill="none"><rect x="7.5" y="7.5" width="16" height="10" rx="2.2" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 17.5V30" stroke="#ffd885" stroke-width="3.1" stroke-linecap="round"/><path d="M12.5 29.5h6" stroke="#ffbe4a" stroke-width="2.2" stroke-linecap="round"/><path d="M27.5 6 22 15.5h5L22.5 26" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 12.5h10" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/></svg>'},
  {id:'cloak',name:'Invisible',color:'#ad9aff',glow:'#8064ff77',hint:'J toggle invisibility · avoid detection',
   svg:'<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 18Q18-1 32 18Q18 37 4 18ZM6 30 30 6"/><circle cx="18" cy="18" r="5"/></svg>'},
  {id:'portal',name:'Teleport',color:'#68f6ee',glow:'#22d9ee66',hint:'J move up to 24 m forward · stops at walls',
   svg:'<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.4"><ellipse cx="24" cy="18" rx="7" ry="14"/><path d="M2 18h21l-6-6m6 6-6 6M5 11h7M5 25h7"/></svg>'},
  {id:'mend',name:'Recovery',color:'#70f7a4',glow:'#34d27755',hint:'J restore 45 HP · costs 40 energy',
   svg:'<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="18" cy="18" r="14"/><path d="M18 10v16M10 18h16" stroke-width="5"/></svg>'}
 ]

 // ---------------- UI (AAA Smoked-Glass Segmented Wheel + Left-Rail Quick-Switcher) ----------------
 const style=document.createElement('style')
 style.textContent=`
 #pwWheel{position:fixed;inset:0;z-index:120;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(4,7,12,.72);backdrop-filter:blur(12px);font-family:Barlow,system-ui,sans-serif;animation:pwFade .12s ease-out}
 @keyframes pwFade{from{opacity:0}to{opacity:1}}
 #pwWheel[hidden]{display:none!important}
 #pwWheel .pw-ring{position:relative;width:min(78vmin,510px);aspect-ratio:1;border-radius:50%;background:repeating-conic-gradient(from -15deg,rgba(255,255,255,.15) 0deg .55deg,transparent .55deg 30deg),radial-gradient(circle,rgba(8,11,16,.94) 0 33.5%,rgba(255,255,255,.16) 33.6% 34%,rgba(11,15,22,.86) 34.2% 69.2%,rgba(255,255,255,.22) 69.4% 70%,transparent 70.3%);box-shadow:0 28px 80px rgba(0,0,0,.78)}
 #pwWheel .pw-center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:43%;aspect-ratio:1;border-radius:50%;background:rgba(9,13,19,.95);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.08);display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:12px;box-sizing:border-box;pointer-events:none;transition:border-color .14s}
 #pwWheel .pw-center-icon{width:clamp(34px,7.5vmin,52px);height:clamp(34px,7.5vmin,52px);color:#f4f8fc;margin-bottom:5px;display:grid;place-items:center}
 #pwWheel .pw-center-icon svg{width:100%;height:100%;display:block}
 #pwWheel .pw-center b{display:block;font:800 clamp(13px,2.7vmin,20px)/1.08 Barlow,system-ui;letter-spacing:.05em;text-transform:uppercase;color:#fff}
 #pwWheel .pw-center span{display:block;margin-top:4px;font:500 clamp(9.5px,1.65vmin,12.5px)/1.3 system-ui;color:rgba(218,228,240,.72);max-width:92%}
 #pwWheel button{position:absolute;transform:translate(-50%,-50%);width:17%;aspect-ratio:1.08;border-radius:16px;border:1px solid transparent;background:transparent;color:rgba(232,240,248,.82);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:6px 4px;transition:transform .11s ease,border-color .11s ease,background .11s ease,color .11s ease}
 #pwWheel button .pw-ico{width:clamp(24px,5.2vmin,36px);height:clamp(24px,5.2vmin,36px);color:#eef4fa;display:grid;place-items:center;transition:transform .11s ease,color .11s ease}
 #pwWheel button .pw-ico svg{width:100%;height:100%;display:block}
 #pwWheel button small{font:700 clamp(8px,1.55vmin,11px)/1.1 Barlow,system-ui;letter-spacing:.04em;text-transform:uppercase;color:rgba(216,226,238,.78);white-space:normal;text-align:center}
 #pwWheel button:hover,#pwWheel button:focus-visible,#pwWheel button.on{border-color:var(--pw-c,#32b4ff);background:linear-gradient(180deg,rgba(32,126,240,.28),rgba(16,44,86,.42));box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);color:#fff;transform:translate(-50%,-50%) scale(1.06);outline:none}
 #pwWheel button:hover .pw-ico,#pwWheel button.on .pw-ico{transform:scale(1.08);color:#fff}
 #pwWheel button.on small{color:#fff}
 #pwWheel .pw-legend{display:flex;align-items:center;gap:14px;padding:6px 14px;border-radius:8px;background:rgba(10,14,20,.78);border:1px solid rgba(255,255,255,.14);font:600 12px/1.2 Barlow,system-ui;color:rgba(232,240,248,.86);letter-spacing:.04em}
 #pwWheel .pw-legend kbd{display:inline-block;padding:2px 6px;margin-right:4px;border-radius:4px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);color:#fff;font:800 11px/1 system-ui}
 #pwRail{position:fixed;top:198px;left:18px;z-index:82;width:154px;display:flex;flex-direction:column;gap:3px;padding:7px;border-radius:10px;background:rgba(10,14,20,.68);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(12px);font-family:Barlow,system-ui,sans-serif;pointer-events:auto;box-shadow:0 12px 30px rgba(0,0,0,.44)}
 #pwRail[hidden]{display:none!important}
 .cleanFrame #pwRail{display:none!important}
 #pwRail .pw-rail-head{display:flex;align-items:center;justify-content:space-between;padding:2px 6px 5px;border-bottom:1px solid rgba(255,255,255,.12);font:800 10px/1 Barlow,system-ui;letter-spacing:.14em;text-transform:uppercase;color:rgba(220,232,244,.72)}
 #pwRail .pw-rail-head kbd{font:700 9px/1 system-ui;color:rgba(255,255,255,.55)}
 #pwRail button{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:rgba(230,238,248,.82);font:700 12px/1.1 Barlow,system-ui;letter-spacing:.03em;text-align:left;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
 #pwRail button:hover{background:rgba(255,255,255,.08);color:#fff}
 #pwRail button .pw-ri{width:16px;height:16px;flex:none;color:rgba(235,244,252,.86);display:grid;place-items:center}
 #pwRail button .pw-ri svg{width:100%;height:100%;display:block}
 #pwRail button.on{background:linear-gradient(90deg,var(--pw-bg,rgba(30,136,255,.78)),rgba(12,32,64,.52));border-color:var(--pw-c,#32b4ff);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.22)}
 #pwRail button.on .pw-ri{color:#fff}
 #pwHud{position:fixed;right:18px;bottom:56px;z-index:82;display:flex;align-items:center;gap:10px;padding:6px 12px;border-radius:8px;background:rgba(10,14,20,.74);border:1px solid rgba(255,255,255,.15);box-shadow:0 8px 22px rgba(0,0,0,.45);color:#eef4fa;font:700 12px/1.2 Barlow,system-ui;letter-spacing:.05em;pointer-events:auto;cursor:pointer;backdrop-filter:blur(12px);max-width:calc(100vw - 32px);touch-action:manipulation}
 #pwHud[hidden]{display:none!important}
 #pwHud .pw-mode{color:#fff;text-transform:uppercase}
 #pwHud .pw-alt{color:#7cc8ff}
 #pwHud .pw-alt:empty{display:none}
 #pwHud .pw-energy{width:64px;height:5px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden}
 #pwHud .pw-energy i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#24b6ff,#4ef2a6);transition:width .1s}
 #pwHud .pw-keys{color:rgba(216,226,238,.7);font-weight:600}
 @media(max-width:680px),(max-height:540px){#pwRail{top:138px;left:10px;width:128px;padding:5px}#pwRail button{padding:4px 6px;font-size:10.5px;gap:6px}#pwRail button .pw-ri{width:13px;height:13px}#pwHud{bottom:52px;right:10px;font-size:10px;gap:6px}#pwHud .pw-keys{display:none}#pwHud .pw-energy{width:44px}}
 html.touch-play #pwHud{display:none!important}
 .cleanFrame #pwHud{display:none!important}
 #pwTimeTint{position:fixed;inset:0;pointer-events:none;z-index:60;background:radial-gradient(circle at 50% 50%,transparent 48%,rgba(28,156,255,.22) 100%);opacity:0;transition:opacity .22s ease}
 #pwTimeTint.on{opacity:1}
 `
 document.head.append(style)
 const wheel=document.createElement('div')
 wheel.id='pwWheel';wheel.hidden=true
 wheel.innerHTML='<div class="pw-ring"><div class="pw-center"><div class="pw-center-icon" id="pwIcon"></div><b id="pwTitle">Powers</b><span id="pwHint">Z or Esc to close</span></div></div><div class="pw-legend"><span><kbd>1–0 T R</kbd>Select</span><span><kbd>Y</kbd>Storm Hammer</span><span><kbd>O</kbd>Guard</span><span><kbd>Esc</kbd>Close</span></div>'
 const ringEl=wheel.querySelector('.pw-ring')
 const centerEl=wheel.querySelector('.pw-center')
 const iconEl=wheel.querySelector('#pwIcon')
 const title=wheel.querySelector('#pwTitle'),hint=wheel.querySelector('#pwHint')
 // Each square of the 4 × 3 atlas is keyed independently of shortcut order.
 const portraits=['off','fly','laser','shield','slam','thunder','flash','timeslow','storm','cloak','portal','mend']
 function art(item){
  const slot=portraits.indexOf(item.id)
  if(slot<0)return item.svg
  return '<i class="powerArt" aria-hidden="true" style="background-position:'+((slot%4)*100/3)+'% '+(Math.floor(slot/4)*50)+'%"></i>'
 }
 function previewPower(p){
  const item=p||POWER_LIST.find(x=>x.id===state.mode)||POWER_LIST[8]
  title.textContent=item.name
  hint.textContent=document.documentElement.classList.contains('touch-play')?'Tap a power':item.hint
  iconEl.innerHTML=art(item)
  ringEl.style.setProperty('--focus',item.color)
  for(const b of ringEl.querySelectorAll('button'))b.classList.toggle('preview',b.dataset.power===item.id)
  centerEl.style.borderColor=item.color
 }
 POWER_LIST.forEach((p,i)=>{
  const a=i*2*Math.PI/POWER_LIST.length
  const b=document.createElement('button')
  b.dataset.power=p.id;b.type='button'
  b.setAttribute('aria-label',p.name)
  b.style.setProperty('--pw-c',p.color)
  b.style.setProperty('--pw-g',p.glow)
  b.innerHTML=art(p)+'<kbd>'+('1234567890TR'[i])+'</kbd><small>'+p.name+'</small>'
  b.onfocus=()=>previewPower(p)
  b.style.left=(50+39*sin(a))+'%';b.style.top=(50-39*cos(a))+'%'
  b.onpointerenter=()=>previewPower(p)
  b.onclick=()=>select(p.id)
  ringEl.append(b)
 })
 document.body.append(wheel)
 wheel.setAttribute('role','dialog');wheel.setAttribute('aria-label','Select a power')
 wheel.onclick=e=>{if(e.target===wheel)wheelOpen(false)}
 // Left-Rail Superpowers Quick-Switcher (matches reference showcase under radar)
 const rail=document.createElement('div')
 rail.id='pwRail';rail.hidden=true
 rail.innerHTML='<div class="pw-rail-head"><span>Superpowers</span><kbd>Z</kbd></div>'
 let railMode,railFlight,railSlow,railSpeed,energyPercent
 const railBtns=new Map()
 for(const p of POWER_LIST){
  if(p.id==='off')continue
  const b=document.createElement('button')
  b.type='button';b.dataset.power=p.id
  b.style.setProperty('--pw-c',p.color)
  b.style.setProperty('--pw-bg',p.glow)
  b.innerHTML='<span class="pw-ri">'+art(p)+'</span><span>'+p.name+'</span>'
  b.onmousedown=e=>e.stopPropagation()
  b.onclick=e=>{e.stopPropagation();select(state.mode===p.id?'off':p.id)}
  rail.append(b);railBtns.set(p.id,b)
 }
 document.body.append(rail)
 const hud=document.createElement('button')
 hud.type='button';hud.setAttribute('aria-label','Open powers')
 hud.onmousedown=e=>e.stopPropagation()
 hud.onclick=()=>wheelOpen(true)
 hud.id='pwHud';hud.hidden=true
 hud.innerHTML='<span class="pw-mode"></span><span class="pw-alt"></span><span class="pw-energy"><i></i></span><span class="pw-keys">Z powers · Y hammer · O shield · U fly</span>'
 document.body.append(hud)
 const hudMode=hud.querySelector('.pw-mode'),hudAlt=hud.querySelector('.pw-alt'),hudEnergy=hud.querySelector('.pw-energy i'),hudKeys=hud.querySelector('.pw-keys')
 const timeTint=document.createElement('div');timeTint.id='pwTimeTint';document.body.append(timeTint)

 // ---------------- Shared FX pools ----------------
 const glowTex=(()=>{
  const c=document.createElement('canvas');c.width=c.height=64
  const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,1,32,32,31)
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)')
  x.fillStyle=gr;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)
 })()
 const sparkGeo=new T.BoxGeometry(.022,.022,.22)
 const sparkMatGold=new T.MeshBasicMaterial({color:0xffd27a,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const sparkMatCyan=new T.MeshBasicMaterial({color:0x86f4ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const sparks=Array.from({length:64},()=>{const m=new T.Mesh(sparkGeo,sparkMatGold);m.visible=false;m.life=0;m.v=V3();scene.add(m);return m})
 let sparkNext=0
 const rings=Array.from({length:8},()=>{
  const m=new T.Mesh(new T.TorusGeometry(1,.03,8,44),new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
  m.rotation.x=-PI/2;m.visible=false;m.life=0;scene.add(m);return m
 })
 let ringNext=0
 const decals=Array.from({length:26},()=>{
  const m=new T.Mesh(new T.CircleGeometry(.16,10),new T.MeshBasicMaterial({color:0xff5a1a,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
  m.visible=false;m.age=9;scene.add(m);return m
 })
 let decalNext=0
 const hitLight=new T.PointLight(0xff3a20,0,9)
 scene.add(hitLight)

 function burst(pos,count,color=0xffd27a,spread=5){
  const mat=(color&0xff)>(color>>16)?sparkMatCyan:sparkMatGold
  for(let i=0;i<count;i++){
   const s=sparks[sparkNext++%sparks.length]
   s.material=mat
   s.visible=true;s.life=.22+Math.random()*.3
   s.position.copy(pos)
   const a=Math.random()*PI*2,spd=spread*(.4+Math.random())
   s.v.set(cos(a)*spd,1.2+Math.random()*3.4,sin(a)*spd)
   s.lookAt(s.position.x+s.v.x,s.position.y+s.v.y,s.position.z+s.v.z)
   s.scale.set(.85,.85,.65+Math.random())
  }
 }
 function ring(pos,radius,color=0xffdf8a,dur=.45){
  const m=rings[ringNext++%rings.length]
  m.visible=true;m.life=dur;m.max=dur;m.radius=radius
  m.position.copy(pos);m.position.y+=.05
  m.material.color.setHex(color)
  m.scale.setScalar(.2)
 }
 const _decLook=V3()
 function decal(point,normal,hot=true){
  const m=decals[decalNext++%decals.length]
  m.position.copy(point).addScaledVector(normal,-.012)
  m.lookAt(_decLook.copy(point).add(normal))
  m.rotation.z=Math.random()*PI
  m.scale.setScalar(.6+Math.random()*.7)
  m.material.color.setHex(hot?0xff5a1a:0x1a1210)
  m.material.opacity=.85;m.age=0;m.visible=true
 }

 // ---------------- Flight ----------------
 const _q=new T.Quaternion(),_q2=new T.Quaternion(),_v=V3(),_v2=V3()
 function rightVec(out=V3()){return out.set(cos(walk.yaw),0,-sin(walk.yaw))}
 function fwdVec(out=V3()){return out.set(-sin(walk.yaw),0,-cos(walk.yaw))}
 function canAct(){return !game.driving&&ctx.uiMode()==='play'&&!people.exerciseActive&&!game.frozen}
 function setFlying(on){
  if(on===state.flying)return
  if(on){
   if(!canAct())return
   people.setThirdPerson(true)
   Object.assign(walk,{flying:true,air:Math.max((walk.roof||0)+.08,walk.air||0),vy:0,flightX:0,flightZ:0,flightY:0,takeoff:.42})
   state.flying=true;state.flash=false;walk.flash=false
   state.launch=.3
   sfx('lift')
  }else{
   state.flying=false;walk.flying=false
   if(state.mode==='fly')state.mode='off'
   walk.speed=walk.flightX=walk.flightZ=walk.flightY=walk.takeoff=0
   state.speed=state.pitch=state.bank=0
   sfx('whoosh')
  }
 }
 function playerPos(out=V3()){
  return out.set(walk.x,W.floor(walk.x,walk.z)+(walk.air||0),walk.z)
 }
 function updateFlight(dt){
  if(!state.flying)return
  if(!canAct()){if(game.driving||people.exerciseActive)setFlying(false);return}
  state.speed=Math.abs(walk.speed||0)
  state.altitude=(walk.air||0)-(walk.roof||0)
  // Auto-land when back on the ground.
  if(state.altitude<=.02&&!game.keys.has('Space')&&!state.slamActive){
    walk.air=walk.roof||0
    setFlying(false)
    if(!walk.armed)state.landing=.3
    return
  }
  if(walk.flightY < -14 && state.altitude>2 && !walk.armed)startSlam()
  const wantPitch=clamp(state.speed/24,0,1)*(walk.armed?.42:1.56)
  state.pitch=drift(state.pitch,wantPitch,6,dt)

  state.bank=drift(state.bank,clamp(walk.side||(Number(game.keys.has('KeyD'))-Number(game.keys.has('KeyA'))),-1,1)*.35*clamp(state.speed/16),5,dt)
 }

 // Pooled scratch vectors & quaternions for zero-GC per-frame posing.
 const _up=V3(0,1,0),_down=V3(0,-1,0),_pFwd=V3(),_pRight=V3(),_pAxis=V3()
 const _qd=new T.Quaternion(),_qb=new T.Quaternion(),_qw=new T.Quaternion(),_pq=new T.Quaternion(),_qp=new T.Quaternion()
 const _hFace=V3(),_hWant=V3(),_hPos=V3(),_fHip=V3(),_fChest=V3(),_fBodyUp=V3(),_fAft=V3()
 const _fNeckT=V3(),_fHeadT=V3(),_fKnee=V3(),_fFoot=V3(),_fTrail=V3(),_fHand=V3(),_fReach=V3(),_fPole=V3()
 const _fLine=V3(),_fOrig=V3(),_fJoint=V3(),_fWrist=V3(),_fElbow=V3(),_fMid=V3(),_pPos=V3()

 // Pose overlay: body pitch around the hips, limbs aimed analytically.
 function setHipsPitch(p,pitch,bank){
  fwdVec(_pFwd)
  // Axis up x forward tips the spine toward travel for a positive pitch.
  _pAxis.crossVectors(_up,_pFwd).normalize()
  _qd.setFromAxisAngle(_pAxis,pitch)
  _qb.setFromAxisAngle(_pFwd,bank)
  _qd.multiply(_qb)
  p.bones.Hips.getWorldQuaternion(_qw)
  p.bones.Hips.parent.getWorldQuaternion(_pq).invert()
  p.bones.Hips.quaternion.copy(_pq.multiply(_qd).multiply(_qw))
  p.group.updateMatrixWorld(true)
 }
 const _headFwd=new WeakMap()
 function headLocalForward(p){
  if(_headFwd.has(p))return _headFwd.get(p)
  const chain=[];let b=p.bones.Head
  while(b){chain.push(b);b=b.parent}
  const q=new T.Quaternion()
  for(let i=chain.length-1;i>=0;i--){
   const rq=p.restQ.get(chain[i].name)
   if(rq)q.multiply(rq)
  }
  const local=V3(0,0,1).applyQuaternion(q.invert()).normalize()
  _headFwd.set(p,local)
  return local
 }
 // Exact gaze: rotate the Head bone so its face axis points at the target.
 function aimHead(p,target){
  const head=p.bones.Head
  if(!head)return
  head.getWorldQuaternion(_qw)
  _hFace.copy(headLocalForward(p)).applyQuaternion(_qw).normalize()
  _hWant.copy(target).sub(head.getWorldPosition(_hPos)).normalize()
  _qd.setFromUnitVectors(_hFace,_hWant)
  head.parent.getWorldQuaternion(_pq).invert()
  head.quaternion.copy(_pq.multiply(_qd.multiply(_qw)))
 }

 function flightPose(p){
  p.resetPose()
  const pitch=state.pitch,bank=state.bank
  setHipsPitch(p,pitch,bank)
  p.boneWorld('Hips',_fHip);p.boneWorld('Chest',_fChest)
  fwdVec(_pFwd);rightVec(_pRight)
  _qp.setFromAxisAngle(_pAxis.crossVectors(_up,_pFwd).normalize(),pitch)
  // bodyUp is the spine axis after pitching: travel direction at full pitch.
  _fBodyUp.copy(_up).applyQuaternion(_qp)
  const travel=T.MathUtils.smoothstep(state.speed,0,9)
  const fast=T.MathUtils.smoothstep(state.speed,9,21)
  _fAft.copy(_pFwd).negate()
  // Both shoulders descend from Neck on this rig. Aim it before solving the arms.
  // Gaze stays on the horizon, not along the pitched spine.
  _fNeckT.copy(_fChest).addScaledVector(_pFwd,2.5).addScaledVector(_up,1.55)
  p.aimBone('Neck','Head',_fNeckT)
  p.bones.Head.getWorldPosition(_fHeadT).addScaledVector(_pFwd,3).addScaledVector(_up,.12)
  aimHead(p,_fHeadT)
  _fKnee.copy(_pFwd).lerp(_down,fast*.8).normalize()
  for(const [side,sign] of [['L',-1],['R',1]]){
    _fFoot.copy(_fHip).addScaledVector(_pRight,sign*.105)
      .addScaledVector(_pFwd,side==='L'?.20:0).addScaledVector(_up,side==='L'?-.56:-.81)
    _fTrail.copy(_fHip).addScaledVector(_fBodyUp,-.83-.12*fast)
      .addScaledVector(_pRight,sign*.105).addScaledVector(_up,-.045)
    p.aimTwoBone('UpperLeg.'+side,'LowerLeg.'+side,'Foot.'+side,_fFoot.lerp(_fTrail,travel),_fKnee)
    _fHand.copy(_fChest).addScaledVector(_pRight,sign*(.30+.06*travel))
      .addScaledVector(_up,-.41+.10*travel).addScaledVector(_pFwd,.10-.27*travel)
    p.boneWorld('UpperArm.'+side,_fReach)
    _fPole.copy(_fAft).lerp(_down,.32+fast*.68).addScaledVector(_pRight,sign*.28)
    if(side==='R')_fReach.addScaledVector(_pFwd,.75).addScaledVector(_up,.02)
    else _fReach.addScaledVector(_pFwd,-.66).addScaledVector(_up,-.105)
    p.aimTwoBone('UpperArm.'+side,'LowerArm.'+side,'Wrist.'+side,_fHand.lerp(_fReach,fast),_fPole)
    if(fast>.01){
      // Blend toward a straight streamlined arm at full boost.
      _fLine.copy(_pFwd).multiplyScalar(sign).addScaledVector(_up,side==='R'?.06:-.16).normalize()
      for(const [a,b] of [['UpperArm','LowerArm'],['LowerArm','Wrist']]){
        p.boneWorld(a+'.'+side,_fOrig);p.boneWorld(b+'.'+side,_fJoint)
        _fJoint.sub(_fOrig).normalize().lerp(_fLine,fast*.9).normalize()
        p.aimBone(a+'.'+side,b+'.'+side,_fOrig.add(_fJoint))
      }
      p.boneWorld('Wrist.'+side,_fWrist);p.boneWorld('LowerArm.'+side,_fElbow)
      _fMid.copy(_fWrist).multiplyScalar(2).sub(_fElbow)
      p.aimBone('Wrist.'+side,'Middle1.'+side,_fMid)
      for(const digit of ['Index','Middle','Ring','Pinky','Thumb'])for(let j=1;j<=3;j++){
        const finger=p.bones['mixamorig'+(side==='L'?'Left':'Right')+'Hand'+digit+j]
        finger?.rotateZ(fast*(digit==='Thumb'?.41:[0,.94,1.34,1.04][j]))
      }
    }
  }
  if(state.mode==='shield'&&state.shield&&!state.shieldOut)shieldPose(p)

 }

 // Authored upper-body gestures layer over locomotion without moving the feet.
 let gesture='',gestureT=0,groundHit=0
 function cue(id){
   gesture=id;gestureT=.52
 }
 function castPose(p){
   const weight=sin(PI*clamp(gestureT/.52,0,1))
   p.boneWorld('Chest',_fChest);fwdVec(_pFwd);rightVec(_pRight)
   for(const side of ['R','L']){
     const sign=side==='R'?1:-1
     const high=gesture==='thunder'||gesture==='laser'
     const close=gesture==='mend'||gesture==='cloak'
     const spread=gesture==='timeslow'||gesture==='portal'
     const y=high?(gesture==='laser'?.27:sign>0?.59:-.17):close?.08:spread?.14:sign*.19
     _fHand.copy(_fChest).addScaledVector(_pRight,sign*(close?.095:spread?.51:.24))
       .addScaledVector(_pFwd,high?.13:spread?.32:sign>0?.47:.24).addScaledVector(_up,y)
     _fPole.copy(_down).addScaledVector(_pRight,sign*.65)
     p.aimTwoBone('UpperArm.'+side,'LowerArm.'+side,'Wrist.'+side,p.boneWorld('Wrist.'+side,_fWrist).lerp(_fHand,weight),_fPole)
   }
 }
 function landingPose(p){
  const crouch=groundHit>0?Math.pow(1-groundHit/.32,2):Math.sin(Math.min(1,state.landing/.45)*PI*.5)
  playerPos(_pPos);rightVec(_pRight);fwdVec(_pFwd)
  p.group.position.y-=.605*crouch
  setHipsPitch(p,crouch*.99,0)
  for(const [side,sign] of [['L',-1],['R',1]]){
    _fFoot.copy(_pPos).addScaledVector(_pRight,sign*.21).addScaledVector(_pFwd,-sign*.39*crouch)
    _fFoot.y+=.105
    p.aimTwoBone('UpperLeg.'+side,'LowerLeg.'+side,'Foot.'+side,_fFoot,_pFwd)
  }
  _fHand.copy(_pPos).addScaledVector(_pFwd,.46).addScaledVector(_pRight,.24)
  _fHand.y+=.09
  const windup=groundHit>0?sin(PI*groundHit/.32):0
  _fHand.addScaledVector(_pFwd,-.62*windup)
  _fHand.y+=1.84*windup
  p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',p.boneWorld('Wrist.R',_fWrist).lerp(_fHand,Math.max(windup,crouch)),_pRight)
 }
 function shieldPose(p){
  p.boneWorld('Chest',_fChest)
  fwdVec(_pFwd);rightVec(_pRight)
  _fHand.copy(_fChest).addScaledVector(_pFwd,.44).addScaledVector(_pRight,-.055).addScaledVector(_up,.1)
  _fPole.copy(_down).addScaledVector(_pRight,-.4)
  p.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',_fHand,_fPole)
  _fHand.copy(_fChest).addScaledVector(_pFwd,.18).addScaledVector(_pRight,.26).addScaledVector(_up,-.08)
  p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',_fHand,_down)
 }

 // ---------------- Heat vision ----------------
 function beamGeometry(){
  const g=new T.CylinderGeometry(1,1,1,10,1,true)
  g.rotateX(PI/2);g.translate(0,0,.5);return g
 }
 const beamGeo=beamGeometry()
 const coreMat=new T.MeshBasicMaterial({color:0xfff6e0,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending})
 const haloMat=new T.MeshBasicMaterial({color:0xff2a18,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending})
 const plasmaMat=new T.ShaderMaterial({
  uniforms:{uTime:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv;uniform float uTime;
   void main(){
    float n=sin(vUv.y*90.0-uTime*42.0+sin(vUv.x*31.4+uTime*9.0)*2.2)*.5+.5;
    float edge=sin(vUv.x*3.14159);
    vec3 col=mix(vec3(1.0,.05,.02),vec3(1.0,.62,.08),n*.7);
    gl_FragColor=vec4(col,(.42+.28*n)*edge);
   }`,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide
 })
 const beams=[]
 for(let eye=0;eye<2;eye++)for(const [mat,rad] of [[coreMat,.006],[plasmaMat,.016],[haloMat,.034]]){
  const m=new T.Mesh(beamGeo,mat)
  m.visible=false;m.radius=rad;scene.add(m);beams.push(m)
 }
 const eyeFlares=[0,1].map(()=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xff4030,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}))
  s.visible=false;s.scale.setScalar(.066);scene.add(s);return s
 })
 const ray=new T.Ray(V3(),V3()),segA=V3(),segB=V3(),onRay=V3(),onSeg=V3()
 const _aimO=V3(),_aimDir=V3(),_aimPt=V3(),_aimRes={point:_aimPt,target:null,dir:_aimDir,unit:null}
 const _eyeFwd=V3(),_eyeRight=V3(),_eyeBase=V3(),_eyeOut=[V3(),V3()],_negDir=V3()
 function aimTarget(){
  _aimO.copy(camera.position);camera.getWorldDirection(_aimDir)
  ray.set(_aimO,_aimDir)
  let dist=180
  for(let l=.8;l<180;l+=(l<24?.24:.85)){
   const px=_aimO.x+_aimDir.x*l,py=_aimO.y+_aimDir.y*l,pz=_aimO.z+_aimDir.z*l
   if(py<=W.floor(px,pz)||W.blocked(px,pz,.03,py-W.floor(px,pz))){dist=l;break}
  }
  let target=null
  const base=W.floor(walk.x,walk.z)
  for(const n of npcs.values()){
   if(n.dead)continue
   const p=n.person.group.position
   if(!state.flying&&Math.abs(base-p.y)>42)continue
   segA.set(p.x,p.y+.20,p.z);segB.set(p.x,p.y+1.72,p.z)
   if(ray.distanceSqToSegment(segA,segB,onRay,onSeg)>.28*.28)continue
   const t=onRay.distanceTo(_aimO)
   if(t<dist){dist=t;target=n}
  }
  const cruiser=ctx.traffic?.patrol?.trace?.(ray,dist)
  if(cruiser){target=null;dist=cruiser.distance}
  _aimPt.copy(_aimO).addScaledVector(_aimDir,dist)
  _aimRes.target=target;_aimRes.unit=cruiser?.unit
  return _aimRes
 }
 function eyeOrigins(){
  if(people.thirdPerson&&player.eyeAnchors&&player.group.visible){
   // Cached bind-space iris locations, transformed by the animated head.
   for(let i=0;i<2;i++)player.eyeAnchors[i].getWorldPosition(_eyeOut[i])
  }else{
   camera.getWorldDirection(_eyeFwd);_eyeRight.crossVectors(_eyeFwd,_up).normalize()
   _eyeBase.copy(camera.position).addScaledVector(_eyeFwd,.35)
   _eyeOut[0].copy(_eyeBase).addScaledVector(_eyeRight,.11).addScaledVector(_up,.085)
   _eyeOut[1].copy(_eyeBase).addScaledVector(_eyeRight,-.11).addScaledVector(_up,.085)
  }
  return _eyeOut
 }
 function updateLaser(dt,active){
  state.laser=active;walk.beaming=active
  plasmaMat.uniforms.uTime.value+=dt
  const firing=active&&canAct()&&state.energy>0
  for(const m of beams)m.visible=firing
  for(const f of eyeFlares)f.visible=firing
  if(!firing){hitLight.intensity=0;return}
  const aim=aimTarget(),origins=eyeOrigins()

  for(let i=0;i<2;i++){
   const a=origins[i]
   for(let layer=0;layer<3;layer++){
    const m=beams[i*3+layer]
    const d=Math.max(.2,a.distanceTo(aim.point))
    m.position.copy(a)
    m.scale.set(m.radius,m.radius,d)
    m.lookAt(aim.point)
   }
   eyeFlares[i].position.copy(a)
  }
  // Impact: pooled light, sparks, scorch, sustained damage.
  const point=aim.point
  hitLight.position.copy(point)
  hitLight.intensity=drift(hitLight.intensity,7,20,dt)
  state.impactAt=now
  if(aim.target||point.distanceTo(camera.position)<179.5)burst(point,4,0xff7a2a,4.2)
  state.decalTick-=dt
  if(state.decalTick<=0){state.decalTick=.08;decal(point,_negDir.copy(aim.dir).negate())}
  state.laserTick-=dt
  if(aim.unit&&state.laserTick<=0){
   state.laserTick=.09
   ctx.traffic.patrol.damage(aim.unit,220)
   burst(point,8,0xff7a2a,5.5);ring(point,3.0,0xff5232,.32)
  }
  if(aim.target&&state.laserTick<=0){
   state.laserTick=.09
   const report=state.lastLaserHit!==aim.target||now-(state.reportAt??-99)>3
   if(report){state.lastLaserHit=aim.target;state.reportAt=now}
   ctx.hitNpc?.(aim.target,true,false,6,{damage:180,silent:!report})
   if(aim.target.dead){ring(point,2.8,0xff5232,.36);burst(point,10,0xff7a2a,5.5)}
  }
 }

 // ---------------- Vibranium shield ----------------
 function buildShield(){
  const g=new T.Group()
  const mat=(c,m,r)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,envMapIntensity:1.1})
  const crimson=mat(0x9e1218,.85,.24),silver=mat(0xd9dee6,.94,.18),cobalt=mat(0x112b5c,.88,.2),chrome=mat(0xedf2f7,.96,.14),leather=mat(0x4a2c18,.05,.82)
  const profile=[]
  for(let i=0;i<=14;i++){const r=i/14*.34;profile.push(new T.Vector2(r,.085*(1-(r/.34)**2)))}
  crimson.side=T.DoubleSide
  const dish=new T.Mesh(new T.LatheGeometry(profile,48),crimson)
  g.add(dish)
  // Rear backplate so the shield reads from behind too.
  const back=new T.Mesh(new T.CircleGeometry(.335,48),new T.MeshStandardMaterial({color:0x2a2f36,metalness:.6,roughness:.5,side:T.DoubleSide}))
  back.rotation.x=PI/2;back.position.y=-.004;g.add(back)
  for(const [r,m] of [[.335,silver],[.26,crimson],[.175,silver],[.09,cobalt]]){
   const y=.085*(1-(r/.34)**2)+.002
   const ring=new T.Mesh(new T.TorusGeometry(r,.009,8,56),m)
   ring.rotation.x=PI/2;ring.position.y=y;g.add(ring)
  }
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
   const a=-PI/2+i*PI/5,r=i%2?.062:.14
   i?shape.lineTo(cos(a)*r,sin(a)*r):shape.moveTo(cos(a)*r,sin(a)*r)
  }
  shape.closePath()
  const star=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),chrome)
  star.rotation.x=-PI/2;star.position.y=.086;g.add(star)
  // Rear forearm straps and grip.
  for(const z of [-.09,.09]){
   const strap=new T.Mesh(new T.BoxGeometry(.13,.022,.05),leather)
   strap.position.set(0,-.028,z);g.add(strap)
  }
  const grip=new T.Mesh(new T.CylinderGeometry(.014,.014,.16,8),silver)
  grip.rotation.z=PI/2;grip.position.set(0,-.034,0);g.add(grip)
  // Dome faces +Y; reorient so +Z is the front.
  g.rotation.x=PI/2
  const wrap=new T.Group();wrap.add(g)
  wrap.visible=false
  wrap.name='Vibranium shield'
  scene.add(wrap)
  return wrap
 }
 const shield=buildShield()
 const storm=stormKit(scene,W,ctx,player,burst,ring)
 function stormPose(p){
   if(state.flying)flightPose(p)
   storm.pose(p,state.shield)
 }
 function guardingMode(){return state.mode==='storm'||state.mode==='shield'}
 function shieldForward(){
  return fwdVec(_v)
 }
 function shieldBlocks(officer){
  if(!state.shield||state.shieldOut)return false
  return true
 }
 const _shWrist=V3(),_shElbow=V3(),_shRight=V3()
 function placeShield(dt){
  const active=state.mode==='shield'
  if(state.shieldOut){shield.visible=true;return}
  shield.visible=active
  if(!shield.visible)return
  player.boneWorld('LowerArm.L',_shElbow)
  player.boneWorld('Wrist.L',_shWrist)
  shield.position.lerpVectors(_shElbow,_shWrist,.68)
  const fwd=shieldForward()
  rightVec(_shRight)
  if(state.shield){
   shield.position.addScaledVector(fwd,.18).addScaledVector(_shRight,.04)
   shield.position.y+=.02
   shield.rotation.set(0,walk.yaw+PI,.06,'YXZ')
  }else{
   shield.position.addScaledVector(_shRight,-.11).addScaledVector(fwd,.03)
   shield.rotation.set(0,walk.yaw+PI+1.22,.16,'YXZ')
  }
 }

 // ---------------- Shield Spinning Multi-Kill Boomerang ----------------
 const throwState={t:0,phase:'idle',hits:new Set(),units:new Set(),next:null}
 const _throwWrist=V3(),_throwTarget=V3(),_throwDir=V3(),_throwCenter=V3()
 function pickNextShieldTarget(fromPos,hits){
  let best=48,pick=null
  for(const priority of [true,false]){
   for(const m of npcs.values()){
    if(m.dead||hits.has(m)||!m.person.group.visible||!!(m.isPolice||m.fight)!==priority)continue
    const d=m.person.group.position.distanceTo(fromPos)
    if(d<best){best=d;pick=m}
   }
   if(pick)return pick
  }
  return null
 }
 function throwShield(){
  if(state.shieldOut||state.mode!=='shield')return
  state.shieldOut=true;guards.clear();state.shield=false
  const hits=new Set(),units=new Set()
  const first=pickNextShieldTarget(shield.position,hits)
  Object.assign(throwState,{t:0,phase:'out',hits,units,dir:_throwDir.copy(shieldForward()),next:first,orbit:0})
  ring(playerPos(),2.6,0x4f9cff,.35);burst(shield.position,10,0x86f4ff,5)
  sfx('swing')
 }
 function updateThrow(dt){
  if(!state.shieldOut)return
  const t=throwState,q=shield.position
  t.t+=dt
  const wrist=player.boneWorld('Wrist.L',_throwWrist)
  const target=_throwTarget
  const spd=44
  const steps=Math.max(1,Math.ceil(dt*spd/.34))
  for(let i=0;i<steps;i++){
    if(t.phase==='back'){
      const dist=q.distanceTo(wrist)
      if(dist<.42||t.t>5.2){
        state.shieldOut=false;t.phase='idle';sfx('clank')
        ring(playerPos(),2.2,0xffd27a,.32);burst(wrist,10,0xffd27a,4.2)
        if(t.hits.size)ctx.notice('🛡️ Shield · '+t.hits.size+' down · back in hand')
        break
      }
      q.lerp(wrist,Math.min(1,dt*58/(steps*Math.max(.01,dist))))
      continue
    }
    if(!t.next||t.next.dead)t.next=t.hits.size<18?pickNextShieldTarget(q,t.hits):null
    if(t.next){
      target.copy(t.next.person.group.position);target.y+=1.1
      t.dir.copy(target).sub(q).normalize()
      q.addScaledVector(t.dir,dt*spd/steps)
    }else{
      // Sweep a wide 360-degree spinning boomerang arc around the player before returning
      t.orbit+=dt*6.2/steps
      _throwCenter.copy(playerPos()).setY(playerPos().y+1.25)
      const rad=Math.min(7.5,2.4+t.orbit*2.2)
      target.set(_throwCenter.x+cos(t.orbit)*rad,_throwCenter.y+.3*sin(t.orbit*2),_throwCenter.z+sin(t.orbit)*rad)
      q.lerp(target,Math.min(1,dt*18/steps))
      if(t.orbit>PI*2.2)t.phase='back'
    }
    if(t.t>3.4||t.hits.size>=18){t.phase='back';continue}
    // Obliterate any NPC in the spinning shield path
    for(const n of npcs.values()){
      if(n.dead||t.hits.has(n))continue
      target.copy(n.person.group.position);target.y+=1.08
      if(target.distanceToSquared(q)>1.25*1.25)continue
      t.hits.add(n);sfx('ricochet');burst(q,12,0x86f4ff,6.0);ring(q,2.4,0x4f9cff,.36)
      ctx.hitNpc?.(n,true,false,6,{damage:250,silent:t.hits.size>1})
      t.next=t.hits.size<18?pickNextShieldTarget(q,t.hits):null
      if(!t.next&&t.hits.size>=1)t.phase='back'
      break
    }
    // Smash police cruisers too
    for(const u of ctx.traffic?.patrol?.units||[]){
      if(u.hp<=0||t.units.has(u))continue
      const d2=(u.x-q.x)**2+(u.z-q.z)**2
      if(d2<2.8*2.8){
        t.units.add(u);sfx('ricochet');burst(q,14,0xffd27a,6.5);ring(q,3.4,0xffd27a,.42)
        ctx.traffic.patrol.damage(u,280)
      }
    }
  }
  shield.rotateZ(dt*42)
 }

 // ---------------- Area powers ----------------
 function nearNpcs(radius){
  const p=playerPos(),out=[]
  for(const n of npcs.values()){
   if(n.dead)continue
   const q=n.person.group.position
   if(Math.abs(q.y-p.y)>1.4)continue
   const d=Math.hypot(q.x-p.x,q.z-p.z)
   if(d<radius)out.push([n,d])
  }
  return out
 }
 function shock(radius,damage){
  const p=playerPos()
  ring(p,radius,0xffd27a,.55)
  burst(V3(p.x,p.y+.1,p.z),18,0xffd27a,7)
  sfx('crush')
  for(const unit of ctx.traffic?.patrol?.units||[]){
   const d=Math.hypot(unit.x-p.x,unit.z-p.z,W.floor(unit.x,unit.z)-p.y)
   if(d<radius)ctx.traffic.patrol.damage(unit,Math.round(damage*13*(1-d/radius)))
  }
  for(const [n,d] of nearNpcs(radius)){
   const q=n.person.group.position
   const ux=(q.x-p.x)/(d||1),uz=(q.z-p.z)/(d||1)
   const nx=q.x+ux*2.2,nz=q.z+uz*2.2
   if(!W.blocked(nx,nz,.3))q.set(nx,W.floor(nx,nz),nz)
   n.stun=Math.max(n.stun||0,1.5)
   n.fight=null
   if(damage)ctx.hitNpc?.(n,true,false,9,{damage})
  }
 }
 function startSlam(){
  if(state.slamActive||groundHit>0||state.landing>.22)return
  if(state.flying&&(walk.air||0)>.2){state.slamActive=true;walk.flightY=0;state.slamT=0;walk.takeoff=0}
  else{groundHit=.32;sfx('swing')}
 }
 function updateSlam(dt){
  if(groundHit>0){
    groundHit=Math.max(0,groundHit-dt)
    if(!groundHit){state.landing=.54;shock(18,180)}
  }
  if(!state.slamActive)return
  state.slamT+=dt
  walk.flightX=walk.flightY=walk.flightZ=0
  walk.air=Math.max(walk.roof||0,(walk.air||0)-dt*42)
  state.pitch=drift(state.pitch,1.4,12,dt)
  if((walk.air||0)<=(walk.roof||0)+.01){
   state.slamActive=false
   const p=playerPos();player.group.position.copy(p)
   ring(p,22,0x9fe8ff,.65)
   ring(p,14,0xffd27a,.50)
   burst(V3(p.x,p.y+.1,p.z),36,0xffd27a,11)
   shock(22,220)
   walk.air=walk.roof||0
   setFlying(false);state.landing=.45
  }
 }
 function castThunder(){
  cue('thunder')
  const p=playerPos(),radius=38
  ring(p,radius*.65,0x4cb8ff,.58);ring(p,radius*.35,0xffffff,.42)
  burst(V3(p.x,p.y+1.2,p.z),22,0x86f4ff,8);sfx('thunder')
  let count=0
  for(const priority of [true,false])for(const n of npcs.values()){
   if(n.dead||!n.person.group.visible||!!(n.isPolice||n.fight)!==priority)continue
   const q=n.person.group.position
   if(Math.hypot(q.x-p.x,q.z-p.z)>radius)continue
   storm.skyStrike(V3(q.x,q.y+1.0,q.z),1.65)
   burst(q,10,0x86f4ff,5.5);ring(q,3.2,0x4cb8ff,.4)
   ctx.hitNpc?.(n,true,false,6,{damage:240,silent:count>0,electric:true})
   if(++count>=16)break
  }
  for(const u of ctx.traffic?.patrol?.units||[]){
   if(u.hp<=0||Math.hypot(u.x-p.x,u.z-p.z)>radius)continue
   const pt=V3(u.x,W.floor(u.x,u.z)+1.0,u.z)
   storm.skyStrike(pt,1.75);burst(pt,14,0x86f4ff,6.5);ring(pt,4.2,0x4cb8ff,.46)
   ctx.traffic.patrol.damage(u,380)
  }
  if(!count){
   const fwd=fwdVec(V3())
   for(let i=1;i<=3;i++){
    const pt=V3(p.x+fwd.x*i*8,W.floor(p.x+fwd.x*i*8,p.z+fwd.z*i*8),p.z+fwd.z*i*8)
    storm.skyStrike(pt,1.55);ring(pt,3.4,0x4cb8ff,.42)
   }
  }
 }
 const dashHits=new Set()
 function setFlash(on){
  state.flash=!!on;walk.flash=!!on
  if(on){
   if(state.flying)setFlying(false)
   people.setThirdPerson(true)
   ring(playerPos(),3.0,0xffcf33,.36);burst(playerPos(),14,0xffcf33,6);sfx('whoosh')
  }
 }
 function startFlashBlink(){
  if(state.dashT>0)return
  state.dashT=.18
  dashHits.clear()
  const fwd=fwdVec(V3())
  state.dashDir=fwd.clone()
  ring(playerPos(),3.2,0xffcf33,.32)
  burst(playerPos(),14,0xffcf33,6.5)
  sfx('whoosh')
 }
 function updateDash(dt){
  if(state.dashT<=0)return
  const step=Math.min(dt,state.dashT)*(32/.18)
  state.dashT-=dt
  const p=player.group.position
  const nx=p.x+state.dashDir.x*step,nz=p.z+state.dashDir.z*step
  const steps=Math.ceil(step/.20)
  for(let i=1;i<=steps;i++){
    const x=lerp(p.x,nx,i/steps),z=lerp(p.z,nz,i/steps)
    const above=p.y-W.floor(x,z)
    if(above<-.45||W.blocked(x,z,.32,above)){state.dashT=0;break}
    walk.x=x;walk.z=z
    if(walk.roof||state.flying)walk.air=Math.max(0,above)
    for(const n of npcs.values()){
      if(n.dead||dashHits.has(n))continue
      const q=n.person.group.position
      if(Math.abs(q.y-p.y)>1.6)continue
      if(Math.hypot(q.x-x,q.z-z)<2.2){
        dashHits.add(n);burst(q,12,0xffcf33,6);ring(q,2.2,0xffcf33,.3)
        storm.zap(V3(x,p.y+1.1,z),V3(q.x,q.y+1.1,q.z),1.15)
        ctx.hitNpc?.(n,true,false,9,{damage:220,electric:true})
      }
    }
  }
  burst(V3(p.x,p.y+1,p.z),4,0xffcf33,3.2)
 }
 function setTimeSlow(on){
  if(on)cue('timeslow')
  state.timeSlow=!!on
  state.timeScale=on?.22:1
  timeTint.classList.toggle('on',state.timeSlow)
  if(on){ring(playerPos(),6.0,0x38d4ff,.45);sfx('charge')}
 }

 // ---------------- AAA 3D Hex Force-Field Dome ----------------
 // Hexagonal geodesic energy shield dome (active during Shield / Dynamo Guard)
 const hexDomeMat=new T.ShaderMaterial({
  uniforms:{uTime:{value:0},uHit:{value:0},uColor:{value:new T.Color(0xffae28)}},
  vertexShader:`varying vec3 vN;varying vec3 vP;varying vec3 vL;
   void main(){vL=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vP=mv.xyz;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec3 vN;varying vec3 vP;varying vec3 vL;
   uniform float uTime;uniform float uHit;uniform vec3 uColor;
   float hexDist(vec2 p){p=abs(p);return max(dot(p,normalize(vec2(1.0,1.73205))),p.x);}
   float hexEdge(vec2 uv){
    vec2 r=vec2(1.0,1.73205);vec2 h=r*0.5;
    vec2 a=mod(uv,r)-h;vec2 b=mod(uv-h,r)-h;
    vec2 gv=dot(a,a)<dot(b,b)?a:b;
    return smoothstep(0.42,0.495,hexDist(gv));
   }
   void main(){
    if(vL.y<-0.35)discard;
    float fres=pow(1.0-abs(dot(normalize(vN),normalize(-vP))),2.1);
    vec2 uv=vec2(atan(vL.z,vL.x)*4.8,vL.y*6.2);
    float grid=hexEdge(uv);
    float wave=0.5+0.5*sin(vL.y*7.0-uTime*6.5);
    float rim=smoothstep(-0.35,-0.12,vL.y);
    vec3 col=mix(uColor,vec3(1.0,0.96,0.84),grid*0.55+uHit*0.6);
    float alpha=rim*(fres*0.55+grid*(0.28+0.26*fres+0.22*wave)+uHit*0.35);
    gl_FragColor=vec4(col*(1.1+uHit*0.9),clamp(alpha,0.0,0.88));
   }`,
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
 })
 const hexDome=new T.Mesh(new T.SphereGeometry(1.62,40,26),hexDomeMat)
 hexDome.visible=false;scene.add(hexDome)
 let domeHit=0

 // ---------------- Selection & keys ----------------
 let now=0,laserHeld=false,laserAudio=0
 function releaseAttack(){laserHeld=false;state.laser=false;walk.beaming=false}
 const guards=new Set()
 function guardInput(input,on){
   if(on){
     if(!guardingMode()||!canAct()||state.shieldOut)return
     guards.add(input)
   }else if(!guards.delete(input))return
   state.shield=guards.size>0
   if(!state.shield)endQuick('shield')
 }
 function releaseAll(){releaseAttack();guards.clear();state.shield=false}
 // Momentary power hotkeys keep the previous firearm slot. Reset and
 // explicit equipment changes invalidate it before any later keyup.
 let quick=null,stormPrevSlot=0
 function beginQuick(id){
   if(walk.armed&&ctx.story)quick={id,slot:ctx.story.holster()}
   if(state.mode!==id)select(id,true)
 }
 function endQuick(id){
   if(!quick||quick.id!==id)return
   const slot=quick.slot
   weaponMode()
   ctx.story.restore(slot)
 }
 function toggleStorm(){
   if(state.mode==='storm'){
     const prev=stormPrevSlot;stormPrevSlot=0
     weaponMode()
     if(prev)ctx.story?.restore(prev)
     else ctx.notice('Weapons ready')
     return
   }
   stormPrevSlot=walk.armed&&ctx.story?ctx.story.holster():0
   select('storm',true)
 }
 let hidden=false,blinkDelay=0
 function cloak(on){
   if(hidden===on)return
   if(on&&state.energy<10){ctx.notice('Recharge to 10 energy');return}
   hidden=on;cue('cloak')
   player.setOpacity(on?.16:1)
   ring(playerPos(),2.2,0xb19aff,.32)
   sfx('whoosh')
 }
 function teleport(){
   if(blinkDelay>0)return
   if(state.energy<20){ctx.notice('Teleport needs 20 energy');return}
   const start=playerPos(),dir=fwdVec(),end=start.clone()
   // Sweep the full route at foot height, including curbs and roof edges.
   const air=state.flying,roof=walk.roof||0
   if(!air&&(walk.air||0)>roof+.08){ctx.notice('Land or fly to teleport');return}
   for(let i=1;i<=120;i++){
     const x=start.x+dir.x*i*.2,z=start.z+dir.z*i*.2
     const floor=W.floor(x,z),y=air?start.y:roof?W.roofAt?.(x,z):floor
     if(y==null||y<floor-.01||Math.abs(y-end.y)>.42||W.blocked(x,z,.4,y-floor))break
     if(y-floor<1&&!game.canStand(x,z))break
     end.set(x,y,z)
   }
   if(start.distanceTo(end)<1){ctx.notice('Path blocked');return}
   walk.x=end.x;walk.z=end.z;walk.air=Math.max(0,end.y-W.floor(end.x,end.z))
   if(!air)walk.roof=walk.air
   walk.speed=walk.vy=walk.flightX=walk.flightZ=0
   state.energy-=20;blinkDelay=.42;cue('portal')
   for(const point of [start,end]){ring(point,2.4,0x64ffed,.38);burst(point,12,0x64ffed,4)}
   sfx('phase')
 }
 function recover(){
   if(ctx.combat.hp>=100||state.energy<40){ctx.notice(ctx.combat.hp>=100?'Full health':'Recovery needs 40 energy');return}
   ctx.combat.hp=Math.min(100,ctx.combat.hp+45)
   state.energy-=40;cue('mend');ring(playerPos(),3,0x71ffad,.5);sfx('mend')
 }
 function weaponMode(){
   cloak(false);gestureT=groundHit=state.dashT=0
   storm.clear()
   quick=null;stormPrevSlot=0
   releaseAll();setFlash(false)
   state.mode=state.flying?'fly':'off'
   state.shieldOut=false;throwState.phase='idle';shield.visible=false
 }
 function wheelOpen(open){
   if(open===!wheel.hidden)return
   if(open){
     if(!canAct()||ctx.combat.down>0||!player.loaded)return
     releaseAll();ctx.story?.release();game.keys.clear()
     ctx.ui().pause('root')
     document.getElementById('menu').style.visibility='hidden'
     wheel.hidden=false
     for(const b of ringEl.querySelectorAll('button')){
       b.classList.toggle('on',b.dataset.power===state.mode)
       b.setAttribute('aria-pressed',String(b.dataset.power===state.mode))
     }
     previewPower(POWER_LIST.find(p=>p.id===state.mode)||POWER_LIST[8])
     sfx('uiOpen')
   }else{
     wheel.hidden=true
     document.getElementById('menu').style.visibility=''
     ctx.ui().command('play')
   }
 }
 function select(id,momentary=false){
   if(id==='flight')id='fly'
   if(!POWER_LIST.some(p=>p.id===id))return
   wheelOpen(false)
   if(!canAct())return
   if(!momentary)quick=null
   if(id==='off'){reset();return}
   storm.clear()
   if(id==='storm'){people.setThirdPerson(true);sfx('catchHammer')}
   releaseAll()
   if(id!=='shield'){state.shieldOut=false;throwState.phase='idle';shield.visible=false}
   if(id!=='flash'){setFlash(false);state.dashT=0}
   cloak(id==='cloak')
   if(id!=='fly'&&!momentary)ctx.story?.disarm()
   state.mode=id
   groundHit=gestureT=0
   if(!momentary&&id!=='fly'&&id!=='slam'){
     cue(id)
     if(['laser','shield','mend','portal'].includes(id))sfx('draw')
   }
   if(id==='fly')setFlying(!state.flying)
   if(id==='shield'){people.setThirdPerson(true);placeShield(0)}
   if(id==='flash')setFlash(true)
   if(id==='timeslow')setTimeSlow(!state.timeSlow)
   if(id==='slam')startSlam()
   if(id==='thunder')castThunder()
   if(state.mode!=='off'){const item=POWER_LIST.find(p=>p.id===id);ctx.notice(document.documentElement.classList.contains('touch-play')?item.name:item.hint)}
 }
 function handleAttackKey(){
   if(!canAct())return false
   if(state.flying&&walk.air>5&&walk.flightY<-1&&state.mode==='fly'&&!walk.armed){startSlam();return true}
   if(state.mode==='cloak'){cloak(!hidden);return true}
   if(state.mode==='portal'){teleport();return true}
   if(state.mode==='mend'){recover();return true}
   if(state.mode==='storm'){storm.cast();return true}
   if(state.mode==='laser'){laserHeld=true;return true}
   if(state.mode==='shield'){throwShield();return true}
   if(state.mode==='flash'){startFlashBlink();return true}
   if(state.mode==='slam'){startSlam();return true}
   if(state.mode==='thunder'){castThunder();return true}
   if(state.mode==='timeslow'){setTimeSlow(!state.timeSlow);return true}
   return false
 }
 window.addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey||/^(INPUT|TEXTAREA)$/.test(e.target?.tagName||''))return
   if(!wheel.hidden){
     if(e.code==='Tab'||e.code==='Enter'||e.code==='Space'&&wheel.contains(e.target))return
     e.stopImmediatePropagation();e.preventDefault()
     if(e.repeat)return
     if(/^(Digit|Numpad)[0-9]$/.test(e.code))select(POWER_LIST[(Number(e.code.at(-1))+9)%10].id)
     else if(e.code==='KeyT'||e.code==='KeyR')select(e.code==='KeyT'?'portal':'mend')
     else if(e.code==='Escape'||e.code==='KeyZ')wheelOpen(false)
     return
   }
   if(e.repeat||!canAct())return
   if(e.code==='KeyZ'){e.preventDefault();e.stopImmediatePropagation();wheelOpen(true)}
   if(e.code==='KeyY'){e.preventDefault();toggleStorm()}
   if(e.code==='KeyU'){setFlying(!state.flying);if(state.flying&&state.mode==='off')state.mode='fly'}
   if(e.code==='KeyI'){beginQuick('laser');laserHeld=true}
   if(e.code==='KeyG')guardInput('KeyG',true)
   if(e.code==='KeyO'){if(!guardingMode())beginQuick('shield');guardInput('KeyO',true)}
 },true)
 window.addEventListener('keyup',e=>{
   if(e.code==='KeyI')endQuick('laser')
   if(e.code==='KeyO'&&!guards.has('KeyO')&&!guards.size)endQuick('shield')
   if(e.code==='KeyI'||e.code==='KeyJ')releaseAttack()
   if(e.code==='KeyO'||e.code==='KeyG')guardInput(e.code,false)
 })
 window.addEventListener('mousedown',e=>{if(e.button===2)guardInput('mouse',true)})
 window.addEventListener('mouseup',e=>{if(e.button===2)guardInput('mouse',false)})
 window.addEventListener('blur',()=>{if(quick)endQuick(quick.id);releaseAll()})
 const flashRibbons=[ribbon(scene,0xffcf33,.06,.24),ribbon(scene,0xff9622,.06,.24),ribbon(scene,0xfff3a8,.05,.20)]
 const arc=ribbon(scene,0xffcb65,.085,.34)
 const _flL=V3(),_flR=V3(),_flC=V3(),_flZap=V3()
 function trails(dt){
   const flPower=state.flash&&walk.speed>4?clamp(walk.speed/20,0,1):0
   flashRibbons[0](player.boneWorld('Foot.L',_flL),camera,dt,flPower)
   flashRibbons[1](player.boneWorld('Foot.R',_flR),camera,dt,flPower)
   flashRibbons[2](player.boneWorld('Chest',_flC),camera,dt,flPower)
   if(flPower>.35&&Math.random()<.45){
     _flZap.copy(_flC).addScaledVector(fwdVec(_pFwd),-1.4).addScaledVector(rightVec(_pRight),(Math.random()-.5)*.9)
     _flZap.y+=(Math.random()-.5)*.7
     storm.zap(_flC,_flZap,.55)
     burst(_flL,2,0xffcf33,3.5)
   }
   arc(shield.position,camera,dt,Number(state.shieldOut))
 }
 function afterPose(dt){
   if(!player.loaded||!canAct())return
   updateLaser(dt,state.laser)
   placeShield(dt)
   if(state.mode==='storm')storm.update(dt,state.shield)
   else storm.tickArcs(dt)
   trails(dt)
   if(state.laser&&(laserAudio-=dt)<=0){sfx('beam');laserAudio=.15}
 }
 // ---------------- Update loop ----------------
 function update(dt,t){
  now=t
  const uiShow=player.loaded&&canAct()
  flightSound(uiShow&&state.flying&&!document.hidden?Math.hypot(state.speed,walk.flightY||0):null)
  if(hud.hidden===uiShow)hud.hidden=!uiShow
  if(rail.hidden===uiShow)rail.hidden=!uiShow
  if(!player.loaded)return
  if(!canAct()){
    releaseAll();updateLaser(0,false);shield.visible=false;hexDome.visible=false
    if(game.driving||people.exerciseActive){if(state.flying||state.mode!=='off'||state.flash||state.timeSlow)reset()}
    return
  }
  // Energy economy: generous regen; laser & time slow drain gently.
  const laserOn=laserHeld&&state.mode==='laser'&&canAct()
  blinkDelay=Math.max(0,blinkDelay-dt)
  state.energy=clamp(state.energy+(hidden?-7:laserOn?-5:state.timeSlow?-4:26)*dt,0,100)
  if(state.energy<=0){cloak(false);releaseAttack();setTimeSlow(false)}
  updateFlight(dt)
  gestureT=Math.max(0,gestureT-dt)
  updateSlam(dt)
  updateDash(dt)
  updateThrow(dt)
  // Flash speedster contact blitz: running past enemies knocks them out with golden lightning
  if(state.flash&&walk.speed>10){
   state.blitzTick-=dt
   if(state.blitzTick<=0){
    state.blitzTick=.06
    const p=playerPos(_pPos)
    for(const n of npcs.values()){
     if(n.dead||!n.person.group.visible)continue
     const q=n.person.group.position
     if(Math.abs(q.y-p.y)>1.6||Math.hypot(q.x-p.x,q.z-p.z)>2.2)continue
     storm.zap(V3(p.x,p.y+1.1,p.z),V3(q.x,q.y+1.1,q.z),1.05)
     burst(q,10,0xffcf33,5.5);ring(q,2.0,0xffcf33,.28)
     ctx.hitNpc?.(n,true,false,9,{damage:200,electric:true})
    }
   }
  }
  // Pose override priority.
  state.landing=Math.max(0,(state.landing||0)-dt)
  if(state.mode==='storm')player.poseOverride=stormPose
  else if(state.flying)player.poseOverride=flightPose
  else if(state.landing>0||groundHit>0)player.poseOverride=landingPose
  else if(state.shield)player.poseOverride=shieldPose
  else if(gestureT>0&&!walk.armed&&!walk.action)player.poseOverride=castPose
  else player.poseOverride=null
  walk.beaming=state.laser=state.mode==='laser'&&laserHeld&&state.energy>0
  // Hexagonal Force-Field Dome follows player during Shield / Dynamo Guard
  const domeOn=state.shield&&!state.shieldOut&&guardingMode()
  hexDome.visible=domeOn
  domeHit=Math.max(0,domeHit-dt*3.8)
  if(domeOn){
   const p=playerPos(_pPos)
   hexDome.position.set(p.x,p.y+.98,p.z)
   hexDomeMat.uniforms.uTime.value=t
   hexDomeMat.uniforms.uHit.value=domeHit
   hexDomeMat.uniforms.uColor.value.setHex(state.mode==='storm'?0x36c4ff:0xffae28)
  }
  // FX lifetimes.
  for(const s of sparks)if(s.visible){
   s.life-=dt;s.position.addScaledVector(s.v,dt);s.v.y-=13*dt
   s.lookAt(s.position.x+s.v.x,s.position.y+s.v.y,s.position.z+s.v.z)
   if(s.life<=0)s.visible=false
  }
  for(const m of rings)if(m.visible){
   m.life-=dt
   const f=1-Math.max(0,m.life)/m.max
   m.scale.setScalar(.2+ (m.radius||8)*f)
   m.material.opacity=(1-f)*.8
   if(m.life<=0)m.visible=false
  }
  for(const m of decals)if(m.visible){
   m.age+=dt
   m.material.opacity=Math.max(0,.85-m.age*.14)
   if(m.age>6)m.visible=false
  }
  if(now-state.impactAt>.12)hitLight.intensity=drift(hitLight.intensity,0,12,dt)
  // Refresh selection only on a mode change, including layered effects.
  if(railMode!==state.mode||railFlight!==state.flying||railSlow!==state.timeSlow||railSpeed!==state.flash){
   railMode=state.mode;railFlight=state.flying;railSlow=state.timeSlow;railSpeed=state.flash
   for(const [id,btn] of railBtns){
   const on=state.mode===id||(id==='fly'&&state.flying)||(id==='flash'&&state.flash)||(id==='timeslow'&&state.timeSlow)
    btn.classList.toggle('on',on)
    btn.setAttribute('aria-pressed',String(on))
   }
  }
  // HUD.
  const def=POWER_LIST.find(p=>p.id===state.mode)
  const modeText=state.mode==='storm'?'⚡ '+(storm.phase==='ready'?'J Throw':storm.phase.toUpperCase())+' · '+(state.shield?'Guarding':'O Guard')+' · '+storm.charge+'/3':'Z  /  '+(state.mode==='off'?'Powers':def.name)
  if(hudMode.textContent!==modeText)hudMode.textContent=modeText
  const alt=hidden?'CLOAKED':state.flying?Math.round(state.altitude)+' m · '+Math.round(walk.speed*3.6)+' km/h':state.flash?Math.round(walk.speed*3.6)+' km/h':state.timeSlow?'0.22× TIME':walk.roof?'ROOFTOP':''
  if(hudAlt.textContent!==alt)hudAlt.textContent=alt
  if(energyPercent!==Math.round(state.energy)){
    energyPercent=Math.round(state.energy);hudEnergy.style.width=energyPercent+'%'
  }
  const cue=state.mode==='off'?'Y hammer · O shield · U fly · I laser':def.hint
  if(hudKeys.textContent!==cue)hudKeys.textContent=cue
 }
 function reset(){
  cloak(false);blinkDelay=groundHit=gestureT=0;flightSound(null)
  storm.clear()
  quick=null;stormPrevSlot=0
  releaseAll()
  if(state.flying)setFlying(false)
  Object.assign(walk,{flightX:0,flightY:0,flightZ:0,takeoff:0,flying:false})
  state.lastLaserHit=null;state.reportAt=-99
  state.laserTick=state.decalTick=laserAudio=0
  state.mode='off';state.laser=false;state.shield=false;state.shieldOut=false
  state.landing=0;state.energy=100;state.pitch=state.bank=0;state.dashT=0;state.slamActive=false
  throwState.phase='idle'
  setFlash(false);setTimeSlow(false)
  shield.visible=false;hexDome.visible=false;domeHit=0
  for(const m of beams)m.visible=false
  for(const f of eyeFlares)f.visible=false
  for(const m of decals)m.visible=false
  for(const s of sparks)s.visible=false
  for(const m of rings)m.visible=false
  hitLight.intensity=0
  player.poseOverride=null;walk.beaming=false
  if(player.loaded)trails(0)
  wheelOpen(false)
 }
 return {
  setGuard(on){
   if(on){
     if(!canAct())return
     if(!guardingMode())beginQuick('shield')
     guardInput('touch',true)
   }else guardInput('touch',false)
  },
  setBeam(on){
   if(on){if(!canAct())return;if(state.mode!=='laser')beginQuick('laser');laserHeld=true}
   else{releaseAttack();endQuick('laser')}
  },
  activePowerInfo(){
   const cur=POWER_LIST.find(p=>p.id===state.mode)||POWER_LIST[0]
   return {id:cur.id,name:cur.name,color:cur.color,glow:cur.glow,svg:art(cur)}
  },
  toggleStorm,update,afterPose,reset,select,releaseAttack,weaponMode,wheelOpen,get wheelVisible(){return !wheel.hidden},setFlying,shieldBlocks,throwShield,handleAttackKey,
  get punchingGround(){return groundHit>0||state.landing>0},
  get invisible(){return hidden},
  get mode(){return state.mode},
  get active(){return state.flying||state.mode!=='off'||state.flash||state.timeSlow},
  get altitude(){return walk.air||0},
  get speed(){return state.flying||state.flash?walk.speed:0},
  get heatVision(){return state.laser},
  get shieldThrown(){return state.shieldOut},
  get flightPhase(){
    if(state.landing>0)return 'landing'
    if(!state.flying&&walk.roof)return 'rooftop'
    if(!state.flying)return 'ground'
    if(state.slamActive||walk.flightY<-3)return 'diving'
    if(walk.takeoff>0)return 'launch'
    return state.speed>16?'boost':state.speed>1?'cruise':'hover'
  },
  get flying(){return state.flying},
  get flash(){return state.flash},
  get timeSlow(){return state.timeSlow},
  get timeScale(){return state.timeScale},
  get shieldRaised(){return state.shield},
  get quickShield(){return !!(quick&&quick.id==='shield')},
  get energy(){return state.energy},
  get laser(){return state.laser},
  get storm(){return storm},
  onDeflect(){domeHit=1;if(state.mode==='storm')storm.block();else{sfx('ricochet');burst(shield.position,7,0xffd06a,4);ring(shield.position,.9,0xffc24d,.24)}},
  get shieldMesh(){return state.mode==='storm'?storm.guard:shield},
 }
}
