const paths={
 pause:'M8 5v14m8-14v14',
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
 lights:'M12 6q10-3 10 6t-10 6z M2 8h6m-7 4h7m-6 4h6',
 find:'M12 2v4m0 12v4M2 12h4m12 0h4 M19 12a7 7 0 1 0-14 0 7 7 0 0 0 14 0 M11 12h2',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 gas:'M5 17l7-7 7 7 M5 10l7-7 7 7',brake:'M5 6l7 7 7-7M5 18h14',
 boost:'M14 2 4 14h7l-1 8 10-13h-7z',
 drift:'M5 6a9 9 0 0 0 0 12m14-12a9 9 0 0 1 0 12 M18 12a6 6 0 1 0-12 0 6 6 0 0 0 12 0 M12 9v3m0 2v.6',
 seat:'M3 11l2-5h14l2 5m-18 0h18v8h-2v-2H5v2H3zM6 14h2m8 0h2'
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
  const boost=button(right,'ShiftLeft','boost','Nitro',true)
  const drift=button(right,'Space','drift','Handbrake',true)
  const brake=button(right,'KeyS','brake','Brake',true)
  const gas=button(right,'KeyW','gas','Gas',true)
  const seat=button(pad,'KeyF','seat','Get in',true)
  function label(b,text){
    b.lastElementChild.textContent=text
    b.setAttribute('aria-label',text)
  }
  const stick=cluster('stickArea');stick.id='stick';stick.innerHTML='<i></i>'
  const steps=cluster('moves');steps.id='steps'
  const steer=document.createElement('button');steer.id='steer';steer.textContent='Stick';top.append(steer)
  let pointer=null,pace=0
  function center(){
    pointer=null;stick.firstChild.style.transform=''
    g.walk.forward=g.walk.side=g.walk.steer=0
  }
  steer.onpointerdown=e=>{
    e.stopPropagation();center()
    steer.textContent=pad.classList.toggle('steering')?'Arrows':'Stick'
  }
  function axis(e){
    if(e.pointerId!==pointer)return
    const rect=stick.getBoundingClientRect(),r=rect.width*.34
    let x=(e.clientX-rect.left-rect.width/2)/r,y=(e.clientY-rect.top-rect.height/2)/r
    const d=Math.max(1,Math.hypot(x,y));x/=d;y/=d
    stick.firstChild.style.transform='translate('+x*r+'px,'+y*r+'px)'
    if(g.driving)g.walk.steer=-x
    else{g.walk.forward=-y;g.walk.side=x}
  }
  stick.onpointerdown=e=>{if(pointer===null){pointer=e.pointerId;stick.setPointerCapture(pointer);axis(e)}}
  stick.onpointermove=axis
  stick.onlostpointercapture=e=>{if(pointer===e.pointerId)center()}
  for(const [label,key] of [['Attack','KeyJ'],['Kick','KeyK'],['Jump','Space'],['Walk','pace'],['Tools','KeyQ'],['View','view']]){
    const btn=document.createElement('button');steps.append(btn);btn.textContent=label
    if(key==='KeyJ')btn.onlostpointercapture=()=>api.gym.story.release()
    btn.onpointerdown=e=>{
      if(key==='KeyJ')btn.setPointerCapture(e.pointerId)
      e.preventDefault();e.stopPropagation()
      if(key==='pace'){
        pace=(pace+1)%3;btn.textContent=['Walk','Run','Sprint'][pace];g.walk.pace=[2.15,4.25,6.4][pace]
      }else if(key==='view')api.gym.people.setThirdPerson(!api.gym.people.thirdPerson)
      else if(key==='Space'){g.key(key,true);g.key(key,false)}
      else api.gym.story.key(key)
    }
  }
  const guard=document.createElement('button');guard.id='guard';guard.textContent='Guard';steps.append(guard)
  guard.onpointerdown=e=>{e.preventDefault();e.stopPropagation();guard.setPointerCapture(e.pointerId);api.gym.combat.block=true}
  guard.onlostpointercapture=()=>api.gym.combat.block=false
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
    if(!b||ui.mode!=='play')return
    e.preventDefault()
    if(b===seat||b.parentElement===top){action(b);return}
    pad.setPointerCapture(e.pointerId)
    hold(e.pointerId,b)
  })
  pad.addEventListener('pointermove',e=>{
    if(!holds.has(e.pointerId))return
    const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('#touchPad .tc-turn button, #touchPad .tc-pedals button')
    if(b)hold(e.pointerId,b)
  })
  pad.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(e.detail===0&&b&&(b===seat||b.parentElement===top)&&ui.mode==='play')action(b)
  })
  view.addEventListener('pointerdown',e=>{
    if(pad.hidden||ui.mode!=='play'||drags.size>=2)return
    e.preventDefault()
    view.setPointerCapture(e.pointerId)
    drags.set(e.pointerId,{x:e.clientX,y:e.clientY})
  })
  view.addEventListener('pointermove',e=>{
    const a=drags.get(e.pointerId)
    if(!a||ui.mode!=='play')return
    const x=e.clientX,y=e.clientY
    if(drags.size===2&&g.driving){
      const b=[...drags.values()].find(p=>p!==a)
      g.wheel((Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(x-b.x,y-b.y))*3)
    }else{
      const gain=1300/Math.max(300,Math.min(innerWidth,innerHeight))
      g.look((x-a.x)*gain,(y-a.y)*gain,api.time)
    }
    a.x=x;a.y=y
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    window.addEventListener(type,e=>release(e.pointerId),true)
  for(const node of [pad,view])node.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('blur',reset)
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
      pad.classList.toggle('driving',driving)
      camera.hidden=lights.hidden=drift.hidden=!driving
      locate.hidden=driving
      label(boost,driving?'Nitro':'Run')
      label(gas,driving?'Gas':'Forward')
      label(brake,driving?'Brake':'Back')
      label(seat,driving?'Exit':'Get in')
    }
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
        ['Swipe','Look around'],['Two fingers','Change camera distance'],
        ['Stick','Move · tap Walk to change pace'],['Get in','Walk up to the car and get in'],
        ['Brake','Reverse after stopping'],['Nitro','Boost speed'],['Handbrake','Start a drift'],
        ['View','First or third person'],['Tools','Choose a tool or reset cast'],['Attack / Kick','Use tool or kick'],['Jump','Leap on foot'],['Stick / Arrows','Change steering while driving'],['Pause','Map, weather and settings'],['Tap prompt','Interact and exercise']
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
  return enabled=>{
    reset();driving=undefined
    g.walk.pace=enabled?[2.15,4.25,6.4][pace]:2.15
    pad.hidden=!enabled;root.classList.toggle('touch-play',enabled)
  }
}
