import {installWheel} from './wheel.js?v=forge4'
import {point,bounds} from './screen.js'
import {bindLayout} from './hud-layout.js?v=forge4'
const paths={
 pause:'M8 5v14m8-14v14',
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
 lights:'M12 6q10-3 10 6t-10 6z M2 8h6m-7 4h7m-6 4h6',
 find:'M12 2v4m0 12v4M2 12h4m12 0h4 M19 12a7 7 0 1 0-14 0 7 7 0 0 0 14 0 M11 12h2',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 gas:'M9 3h6l1.5 18h-9L9 3zM10.5 7h3M10 11h4M9.5 15h5',
 brake:'M4 7h16v10H4zM7 10h2m3 0h2m3 0h0M7 14h2m3 0h2',
 boost:'M9 3h6v3l2 2v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8l2-2V3zM10 13h4m-2-2v4',
 drift:'M5 6a9 9 0 0 0 0 12m14-12a9 9 0 0 1 0 12 M18 12a6 6 0 1 0-12 0 6 6 0 0 0 12 0 M12 9v3m0 2v.6',
 seat:'M3 11l2-5h14l2 5m-18 0h18v8h-2v-2H5v2H3zM6 14h2m8 0h2',
 // AAA smoked-glass vector combat silhouettes (bullet fire, crosshair scope, shield, pedals)
 fire:'M17.5 4.5 20 4l-.5 2.5-9.5 9.5-3 1 1-3 9.5-9.5zM13.5 8.5l2 2M5 19l2-2',
 punch:'M6 13V8a2 2 0 0 1 4 0v1m0-2a2 2 0 0 1 4 0v2m0-1a2 2 0 0 1 4 0v5l-2.5 5H9.5L6 13z',
 kick:'M7 19l5-6 7-4M10 13l-4-2M15 11l3 5',
 jump:'M12 19V5m-6 6 6-6 6 6',
 down:'M12 5v14m-6-6 6 6 6-6',
 land:'M12 4v11m-5-5 5 5 5-5M5 20h14',
 scope:'M12 2v3m0 14v3M2 12h3m14 0h3 M19 12a7 7 0 1 0-14 0 7 7 0 0 0 14 0 M12 9v6M9 12h6',
 shield:'M12 3l8 3v6c0 5-3.4 8.2-8 9.5C7.4 20.2 4 17 4 12V6l8-3z',
 gun:'M3 9h14l4-1v4l-5 1H9l-1 5H5l1-6H3z',
 tools:'M4 7h11l5-1v5l-6 1H8l-1 5H4l1-6H4z M16 15l4 4m0-4-4 4',
 hammer:'M5 6h11v6H5z M10.5 12v8 M20 4l-3 5h3l-3 6',
 beam:'M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6s-7.5-2-10-6z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
 power:'M13 2 4 14h7l-1 8 10-13h-7z',
 pace:'M13 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 20l3-6 3 2 3-5M9 10l5 1 3 3',
 view:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0'
}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'

export function installTouch(api){
  const {game:g,ui}=api, root=document.documentElement
  root.classList.add('touch-play')
  const view=document.getElementById('world'),panel=document.getElementById('panel')
  const pad=document.createElement('div')
  pad.id='touchPad'
  document.getElementById('hud').append(pad)
  function button(parent,key,shape,label,caption=false){
    const node=document.createElement('button')
    node.type='button'
    node.dataset.key=key
    node.setAttribute('aria-label',label)
    node.className='tc-'+shape
    node.innerHTML=icon(shape)+(caption?'<span>'+label+'</span>':'')
    parent.append(node)
    return node
  }
  function cluster(name){
    const node=document.createElement('div')
    node.className='tc-'+name
    pad.append(node)
    return node
  }
  const top=cluster('top')
  button(top,'pause','pause','Pause')
  const camera=button(top,'KeyC','camera','Change camera')
  const locate=button(top,'KeyR','find','Find car')
  const lights=button(top,'KeyL','lights','Lights')
  const left=cluster('turn')
  button(left,'KeyA','left','Left')
  button(left,'KeyD','right','Right')
  const right=cluster('pedals')
  button(right,'KeyS','brake','Reverse',true)
  button(right,'KeyW','gas','Forward',true)
  const releaseWheel=installWheel(pad,g)
  const seat=button(pad,'KeyF','seat','Get in',true)
  function label(b,text){
    b.lastElementChild.textContent=text
    b.setAttribute('aria-label',text)
  }
  const stick=cluster('stickArea');stick.id='stick'
  stick.innerHTML='<i></i><em class="st-u">▲</em><em class="st-d">▼</em><em class="st-l">◄</em><em class="st-r">►</em>'
  const vitals=document.createElement('div')
  vitals.id='touchVitals'
  vitals.innerHTML='<div class="tv-row tv-hp"><span class="tv-ico">♥</span><b class="tv-val">100</b><span class="tv-bar"><i></i></span></div><div class="tv-row tv-en"><span class="tv-ico">🛡</span><b class="tv-val">100</b><span class="tv-bar"><i></i></span></div>'
  pad.append(vitals)
  const tvHpVal=vitals.querySelector('.tv-hp .tv-val'),tvHpBar=vitals.querySelector('.tv-hp .tv-bar i')
  const tvEnVal=vitals.querySelector('.tv-en .tv-val'),tvEnBar=vitals.querySelector('.tv-en .tv-bar i')
  const steps=cluster('moves');steps.id='steps'
  const steer=document.createElement('button');steer.id='steer';steer.textContent='Stick';top.append(steer)
  let pointer=null,pace=0
  function center(){
    releaseWheel()
    pointer=null;stick.firstChild.style.transform=''
    g.walk.forward=g.walk.side=g.walk.steer=0
  }
  const modes=['Wheel','Stick','Arrows']
  let steering=0
  try{steering=Math.max(0,modes.indexOf(localStorage.getItem('forge.steering')))}catch{}
  function setMode(){
    pad.classList.toggle('steering',steering===1)
    pad.classList.toggle('wheelMode',steering===0)
    steer.textContent=modes[steering]
    steer.setAttribute('aria-label',modes[steering]+' · switch steering')
  }
  setMode()
  steer.onpointerdown=e=>{
    e.stopPropagation();center()
    steering=(steering+1)%modes.length
    setMode()
    try{localStorage.setItem('forge.steering',modes[steering])}catch{}
    layout.apply()
  }
  function axis(e){
    if(e.pointerId!==pointer)return
    const rect=bounds(stick),r=rect.width*.34
    let x=(point(e).x-rect.left-rect.width/2)/r,y=(point(e).y-rect.top-rect.height/2)/r
    const distance=Math.hypot(x,y)
    const response=distance<.09?0:Math.min(1,(distance-.09)/.83)/distance
    x*=response;y*=response
    stick.firstChild.style.transform='translate('+x*r+'px,'+y*r+'px)'
    if(g.driving)g.walk.steer=-x
    else{g.walk.forward=-y;g.walk.side=x}
  }
  stick.onpointerdown=e=>{if(pointer===null){pointer=e.pointerId;stick.setPointerCapture(pointer);axis(e)}}
  stick.onpointermove=axis
  stick.onlostpointercapture=e=>{if(pointer===e.pointerId)center()}

  // ---------------- PUBG / Free Fire Circular Auto-Changing Thumb Arc ----------------
  function circleBtn(id,cls,aria){
    const b=document.createElement('button')
    b.type='button';b.id=id;b.className='tc-circle '+cls
    b.dataset.auto='1';b.setAttribute('aria-label',aria)
    b.innerHTML='<i class="tc-ico"></i><span></span>'
    steps.append(b)
    return b
  }
  function setBtn(b,svgHtml,text,active=false){
    b.firstElementChild.innerHTML=svgHtml
    b.lastElementChild.textContent=text
    b.setAttribute('aria-label',text)
    b.classList.toggle('active',!!active)
  }
  const primary=circleBtn('tcPrimary','tc-primary','Primary Action')
  const arc1=circleBtn('tcArc1','tc-arc tc-arc-1','Secondary Left')
  const arc2=circleBtn('tcArc2','tc-arc tc-arc-2','Secondary Upper')
  const arc3=circleBtn('tcArc3','tc-arc tc-arc-3','Secondary Top')
  const toolsWheel=circleBtn('tcToolsWheel','tc-wheel-btn tc-tools-btn','Weapons & Tools Wheel')
  const powerWheel=circleBtn('tcPowerWheel','tc-wheel-btn tc-power-btn','Superpowers Wheel')
  const paceBtn=circleBtn('tcPace','tc-micro tc-pace','Pace')
  const viewBtn=circleBtn('tcView','tc-micro tc-view','Camera View')

  setBtn(toolsWheel,icon('tools'),'TOOLS')

  let aim=null
  let ctxMode='melee',primaryHeld=null,arc1Held=null,arc2Held=null
  // Primary giant circular trigger (auto-adapts to weapon/power/flight)
  primary.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation()
    if(primaryHeld)return
    primary.setPointerCapture(e.pointerId)
    if(ctxMode==='laser'||ctxMode==='gun')aim={id:e.pointerId,...point(e)}
    primary.classList.add('pressed')
    if(ctxMode==='laser'){primaryHeld='laser';api.powers?.setBeam(true);return}
    if(ctxMode==='fly'&&!g.walk.armed){primaryHeld='slam';api.powers?.select('slam',true);return}
    primaryHeld='attack';api.gym.story.key('KeyJ')
  }
  primary.onpointermove=e=>{
    if(!aim||e.pointerId!==aim.id||ui.mode!=='play')return
    const {x,y}=point(e)
    const gain=(g.walk.ads?650:1100)/Math.max(300,Math.min(innerWidth,innerHeight))
    g.look((x-aim.x)*gain,(y-aim.y)*gain,api.time)
    aim.x=x;aim.y=y
  }
  primary.onlostpointercapture=()=>{
    aim=null
    primary.classList.remove('pressed')
    if(primaryHeld==='laser')api.powers?.setBeam(false)
    else if(primaryHeld==='attack')api.gym.story.release()
    primaryHeld=null
  }

  // Arc 1 (left of primary): Gun=Scope | Fly=Down | Storm/Shield/Melee=Guard
  arc1.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation()
    arc1.setPointerCapture(e.pointerId)
    arc1.classList.add('pressed')
    if(ctxMode==='gun'){
      arc1Held='ads'
      g.walk.ads=!g.walk.ads
      arc1.classList.toggle('active',!!g.walk.ads)
    }else if(ctxMode==='fly'){
      arc1Held='down'
      g.key('ControlLeft',true)
    }else{
      arc1Held='guard'
      api.gym.combat.block=true
      api.powers?.setGuard(true)
    }
  }
  arc1.onlostpointercapture=()=>{
    arc1.classList.remove('pressed')
    if(arc1Held==='down')g.key('ControlLeft',false)
    else if(arc1Held==='guard'){
      api.gym.combat.block=false
      api.powers?.setGuard(false)
    }
    arc1Held=null
  }

  // Arc 2 (upper-left): Gun=Quick Vibranium Shield | Fly=Boost | Storm/Shield=Quick Gun | Melee=Kick
  arc2.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation()
    arc2.setPointerCapture(e.pointerId)
    arc2.classList.add('pressed')
    if(ctxMode==='gun'){
      arc2Held='guard'
      api.gym.combat.block=true
      api.powers?.setGuard(true)
    }else if(ctxMode==='fly'){
      arc2Held='boost'
      g.key('ShiftLeft',true)
    }else if(ctxMode==='storm'){
      arc2Held='tap';api.powers?.toggleStorm()
    }else if(ctxMode==='shield'||ctxMode==='laser'||ctxMode==='power'){
      arc2Held='tap';api.powers?.weaponMode()
    }else{
      arc2Held='tap';api.gym.story.key('KeyK')
    }
  }
  arc2.onlostpointercapture=()=>{
    arc2.classList.remove('pressed')
    if(arc2Held==='guard'){
      api.gym.combat.block=false
      api.powers?.setGuard(false)
    }else if(arc2Held==='boost'){
      g.key('ShiftLeft',false)
    }
    arc2Held=null
  }

  // Arc 3 (top): Fly=Ascend (Space) | Ground=Jump (Space)
  arc3.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation()
    arc3.setPointerCapture(e.pointerId)
    arc3.classList.add('pressed')
    g.key('Space',true)
  }
  arc3.onlostpointercapture=()=>{
    arc3.classList.remove('pressed')
    g.key('Space',false)
  }

  // Dedicated GTA 6 Circle Wheel Triggers
  // Open on click so the same tap cannot dismiss the newly mounted wheel.
  toolsWheel.onclick=e=>{
    e.preventDefault();e.stopPropagation()
    api.gym.story.key('KeyQ')
  }
  powerWheel.onclick=e=>{
    e.preventDefault();e.stopPropagation()
    api.powers?.wheelOpen(true)
  }

  // Pace / Land micro-circle
  paceBtn.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation()
    if(g.walk.flying){api.powers?.setFlying(false);return}
    pace=(pace+1)%3
    g.walk.pace=[2.15,4.25,6.4][pace]
  }
  // 1P / 3P view micro-circle
  viewBtn.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation()
    api.gym.people.setThirdPerson(!api.gym.people.thirdPerson)
  }

  let lastHudSig=''
  function syncContextControls(){
    const pw=api.powers
    const pMode=pw?.mode||'off'
    const flying=!!g.walk.flying
    const gun=!!(g.walk.armed&&g.walk.weaponKind)
    const chappal=!!(g.walk.armed&&!g.walk.weaponKind)
    let nextMode='melee'
    if(pw?.quickShield)nextMode='gun'
    else if(pMode==='storm')nextMode='storm'
    else if(pMode==='shield')nextMode='shield'
    else if(pMode==='laser')nextMode='laser'
    else if(['slam','thunder','flash','timeslow','cloak','portal','mend'].includes(pMode))nextMode='power'
    else if(flying&&!gun)nextMode='fly'
    else if(gun)nextMode='gun'

    const ads=!!g.walk.ads
    const tp=!!api.gym.people.thirdPerson
    const pInfo=pw?.activePowerInfo?.()||{id:'off',name:'Powers',color:'#4cf2ff',glow:'rgba(76,242,255,.7)',svg:icon('power')}
    const sig=nextMode+'|'+pMode+'|'+(flying?1:0)+'|'+(chappal?1:0)+'|'+(ads?1:0)+'|'+pace+'|'+(tp?1:0)+'|'+pInfo.id
    if(sig===lastHudSig)return
    lastHudSig=sig
    ctxMode=nextMode

    steps.className='tc-moves mode-'+nextMode
    if(nextMode==='gun'){
      setBtn(primary,icon('fire'),'FIRE')
      setBtn(arc1,icon('scope'),ads?'ADS ON':'SCOPE',ads)
      setBtn(arc2,icon('shield'),'SHIELD')
      setBtn(arc3,icon('jump'),'JUMP')
    }else if(nextMode==='storm'){
      setBtn(primary,icon('hammer'),'THROW')
      setBtn(arc1,icon('hammer'),'PARRY')
      setBtn(arc2,icon('gun'),'GUN')
      setBtn(arc3,icon('jump'),flying?'UP':'JUMP')
    }else if(nextMode==='shield'){
      setBtn(primary,icon('shield'),'THROW')
      setBtn(arc1,icon('shield'),'GUARD')
      setBtn(arc2,icon('gun'),'GUN')
      setBtn(arc3,icon('jump'),flying?'UP':'JUMP')
    }else if(nextMode==='laser'){
      setBtn(primary,icon('beam'),'BEAM')
      setBtn(arc1,icon('shield'),'GUARD')
      setBtn(arc2,icon('gun'),'GUN')
      setBtn(arc3,icon('jump'),flying?'UP':'JUMP')
    }else if(nextMode==='power'){
      const lbl=pMode==='slam'?'SLAM':pMode==='thunder'?'THUNDER':pMode==='flash'?'FLASH':({portal:'BLINK',cloak:'CLOAK',mend:'HEAL'})[pMode]||'SLOW'
      setBtn(primary,pInfo.svg,lbl)
      setBtn(arc1,icon('shield'),'GUARD')
      setBtn(arc2,icon('gun'),'GUN')
      setBtn(arc3,icon('jump'),flying?'UP':'JUMP')
    }else if(nextMode==='fly'){
      setBtn(primary,icon('land'),'SLAM')
      setBtn(arc1,icon('down'),'DOWN')
      setBtn(arc2,icon('boost'),'BOOST')
      setBtn(arc3,icon('jump'),'UP')
    }else{
      setBtn(primary,icon(chappal?'fire':'punch'),chappal?'THROW':'PUNCH')
      setBtn(arc1,icon('shield'),'GUARD')
      setBtn(arc2,icon('kick'),'KICK')
      setBtn(arc3,icon('jump'),'JUMP')
    }

    // Powers Circle Button always reflects active superpower emblem & neon glow
    const showSvg=pInfo.id==='off'?icon('power'):pInfo.svg
    const pColor=pInfo.id==='off'?'#4cf2ff':pInfo.color
    const pGlow=pInfo.id==='off'?'rgba(76,242,255,.68)':pInfo.glow
    powerWheel.style.setProperty('--btn-c',pColor)
    powerWheel.style.setProperty('--btn-g',pGlow)
    setBtn(powerWheel,showSvg,pInfo.id==='off'?'POWERS':pInfo.name.split(' ')[0].toUpperCase(),pInfo.id!=='off')

    // Pace / Land + View micro-circles
    if(flying)setBtn(paceBtn,icon('land'),'LAND',true)
    else setBtn(paceBtn,icon('pace'),['WALK','RUN','SPRINT'][pace],pace===2)
    setBtn(viewBtn,icon('view'),tp?'3P':'1P',tp)
  }

  const holds=new Map(), drags=new Map()
  function hold(id,b){
    const previous=holds.get(id)
    if(previous===b)return
    holds.set(id,b)
    if(previous&&![...holds.values()].includes(previous)){
      previous.classList.remove('pressed')
      g.key(previous.dataset.key,false)
    }
    if(b){b.classList.add('pressed');g.key(b.dataset.key,true)}
  }
  function release(id){
    if(holds.has(id)){hold(id,null);holds.delete(id)}
    drags.delete(id)
  }
  function reset(){
    center()
    for(const id of holds.keys())release(id)
    drags.clear()
    aim=null
    if(primaryHeld==='attack')api.gym.story.release()
    primaryHeld=arc1Held=arc2Held=null
    for(const b of [primary,arc1,arc2,arc3])b.classList.remove('pressed')
    g.key('Space',false);g.key('ControlLeft',false);g.key('ShiftLeft',false)
    api.gym.combat.block=false
    api.powers?.setGuard(false)
    api.powers?.setBeam(false)
  }
  function action(b){
    const key=b.dataset.key
    if(key==='pause'){reset();ui.pause();return}
    if(b===seat)reset()
    g.key(key,true)
    g.key(key,false)
  }
  pad.addEventListener('pointerdown',e=>{
    const b=e.target.closest('button')
    if(!b||ui.mode!=='play'||b.dataset.auto)return
    e.preventDefault()
    if(b===seat||b.parentElement===top){action(b);return}
    pad.setPointerCapture(e.pointerId)
    hold(e.pointerId,b)
  })
  pad.addEventListener('pointermove',e=>{
    if(!holds.has(e.pointerId))return
    const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('#touchPad .tc-turn button, #touchPad .tc-pedals button')
    if(b&&!b.dataset.auto)hold(e.pointerId,b)
  })
  pad.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(e.detail===0&&b&&!b.dataset.auto&&(b===seat||b.parentElement===top)&&ui.mode==='play')action(b)
  })
  view.addEventListener('pointerdown',e=>{
    if(pad.hidden||ui.mode!=='play'||drags.size>=2)return
    e.preventDefault()
    view.setPointerCapture(e.pointerId)
    drags.set(e.pointerId,point(e))
  })
  view.addEventListener('pointermove',e=>{
    const a=drags.get(e.pointerId)
    if(!a||ui.mode!=='play')return
    const {x,y}=point(e)
    if(drags.size===2&&g.driving){
      const b=[...drags.values()].find(p=>p!==a)
      g.wheel((Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(x-b.x,y-b.y))*3)
    }else{
      const gain=(g.walk.ads?650:g.walk.armed?1100:1300)/Math.max(300,Math.min(innerWidth,innerHeight))
      g.look((x-a.x)*gain,(y-a.y)*gain,api.time)
    }
    a.x=x;a.y=y
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    window.addEventListener(type,e=>release(e.pointerId),true)
  for(const node of [pad,view])node.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('blur',reset)
  window.addEventListener('resize',reset)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){reset();if(ui.mode==='play')ui.pause()}
  })
  let driving
  const sync=ui.sync
  ui.sync=(dt,fps)=>{
    sync(dt,fps)
    if(pad.hidden)return
    if(ui.mode!=='play'){reset();return}
    if(driving!==g.driving){
      reset()
      driving=g.driving
      pad.classList.toggle('driving',driving);requestAnimationFrame(()=>layout.apply())
      camera.hidden=lights.hidden=!driving
      locate.hidden=driving
      label(seat,driving?'Exit':'Get in')
    }
    if(!driving)syncContextControls()
    const hp=Math.max(0,Math.round(api.gym?.combat?.hp??100))
    const en=Math.max(0,Math.round(api.powers?.energy??100))
    if(tvHpVal.textContent!==String(hp)){tvHpVal.textContent=String(hp);tvHpBar.style.width=hp+'%'}
    if(tvEnVal.textContent!==String(en)){tvEnVal.textContent=String(en);tvEnBar.style.width=en+'%'}
    vitals.hidden=driving
    const available=driving?Math.abs(g.car.speed)<1.8:g.distance()<=4.05
    if(seat.hidden===available)seat.hidden=!available
    lights.classList.toggle('selected',!!g.car.lights)
  }
  // Keep the native game menu, with touch instructions on touch devices.
  function refreshMenu(){
    panel.scrollTop=0
    const keys=panel.querySelectorAll('.keyrow')
    if(keys.length){
      for(const row of keys)row.remove()
      for(const [k,t] of [
        ['Swipe','Look around'],['Drag on Fire','Aim while firing a gun or beam'],['Two fingers','Change camera distance'],
        ['Stick','Move · tap Pace to switch Walk/Run/Sprint'],
        ['Tools Circle','Open the weapon wheel'],
        ['Powers Circle','Tap a power or slide to it and release. Return to the center to cancel.'],
        ['Primary Circle','Auto-adapts: Fire, Throw Hammer/Shield, Beam, Slam, or Punch'],
        ['Arc Circles','Auto-adapt: Scope & Quick Shield (Gun), Up/Down/Boost (Fly), Guard & Gun'],
        ['Get in','Walk up to the car and get in'],
        ['Wheel','Turn the rim or drag the hub. Tap Wheel to change steering.'],['Forward / Reverse','Hold to accelerate. The opposite pedal brakes before changing direction.'],
        ['View','Switch 1st / 3rd person'],['Pause','Map, weather and settings']
      ]){
        const row=document.createElement('div')
        row.className='keyrow'
        row.innerHTML='<kbd>'+k+'</kbd>'+t
        panel.append(row)
      }
    }
    const sens=panel.querySelector('[data-id="sensitivity"]')
    if(sens)sens.parentElement.querySelector('span').textContent='Look sensitivity'
    const screen=panel.querySelector('[data-act="screen"]')
    if(screen&&!document.fullscreenEnabled)screen.hidden=true
  }
  const observer=new MutationObserver(()=>{
    if(pad.hidden)return
    if(!panel.querySelector('.keyrow')||panel.querySelector('.keyrow kbd')?.textContent!=='Swipe')refreshMenu()
  })
  observer.observe(panel,{childList:true})
  refreshMenu()
  const layout=bindLayout(pad)
  api.editLayout=layout.edit
  return enabled=>{
    reset();driving=undefined;lastHudSig=''
    g.walk.pace=enabled?[2.15,4.25,6.4][pace]:2.15
    pad.hidden=!enabled;root.classList.toggle('touch-play',enabled)
    if(enabled){syncContextControls();layout.apply()}
  }
}
