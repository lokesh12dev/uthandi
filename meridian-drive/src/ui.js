import {mouseLook} from './mouse.js'
import {skies} from './climate.js?v=forge5'
import {depots,spot,clamp,PI} from './atlas.js'
import {createRadar} from './radar.js?v=forge5'
const icons={
 play:'M4 12h15m-6-6 6 6-6 6',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 sliders:'M4 6h9m4 0h3M4 12h3m4 0h9M4 18h7m4 0h5M13 4v4h4V4zM7 10v4h4v-4zM11 16v4h4v-4z',
 back:'M20 12H4m6-6-6 6 6 6',
 power:'M12 2v9m-5-6a9 9 0 1 0 10 0',
 check:'m4 12 5 5L20 6',
 foot:'M12 4a1.6 1.6 0 1 1 3.2 0 1.6 1.6 0 1 1-3.2 0M5 13l2-4 5-2 4 5 4 1m-8-6-2 7 5 3 1 5M10 14l-2 4-5 2',
 auto:'M3 11l2-5h14l2 5m-18 0h18v8h-2v-2H5v2H3zM6 14h2m8 0h2M2 9h2m16 0h2',
 0:'M6 16a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.5 3.5 0 1 1 1 7zM8 20h8',
 1:'M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 2:'M2 16h20M6 16a6 6 0 1 1 12 0M12 2v3M3 7l2 2m14 0 2-2M6 20h12',
 3:'M5 14a4 4 0 0 1 1-8 6 6 0 0 1 11 1 3.5 3.5 0 1 1 1 7M8 13l-2 6m7-6-3 8m8-8-2 6',
 4:'M3 6h8m3 0h5M7 10h15M2 14h11m3 0h4M5 18h12',
 5:'M21 14a9 9 0 0 1-11-11A9.4 9.4 0 1 0 21 14zM18 3v6m-3-3h6'
}
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[n]+'"/></svg>'
const get=id=>document.getElementById(id)
const row=(id,label,ic,tail='',cls='')=>'<button class="row '+cls+'" data-act="'+id+'">'+icon(ic)+'<span>'+label+'</span><small>'+tail+'</small></button>'
const key=t=>'<kbd>'+t+'</kbd>'
const heading=(a,b)=>'<button class="back" data-act="back">'+icon('back')+' Back</button><div class="eyebrow">'+a+'</div><h2>'+b+'</h2>'
const svgLogo='<svg viewBox="0 0 45 25" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="miter"><path d="M9 23V4h28M9 13h20"/></svg>'
export function hud(api){
 const {audio,game:g,settings:s,world:W,resize}=api
 const app=get('app')
 let releasedAt=-1000
 let mode='intro',page='root',hide=false,hold=0,now=0,dirty=true
 const isHost=false
 app.innerHTML='<div id="menu"><div id="brand">'+'<a href="credits.html" data-act="credits">'+svgLogo+' FORGE</a></div><div id="panel"></div><div id="edition">FORGE &nbsp; / &nbsp; EPISODE 01</div><div id="meta"></div></div><div id="hud" hidden><div id="area"></div><div id="readout"></div><div id="action"></div><div id="hint"></div></div><div id="wanted" hidden></div><div id="fps"></div><div id="note"></div>'
 const panel=get('panel'),menu=get('menu'),info=get('hud'),note=get('note'),area=get('area'),action=get('action'),read=get('readout'),wanted=get('wanted')
 const blurb=()=>get('meta').innerHTML='<b>BODY MECHANICS</b><span>UTHANDI &nbsp; / &nbsp; CHENNAI</span>'
 const radar=createRadar(api)
 const save=()=>{if(api.qa)return;try{localStorage.setItem('lastSet2',JSON.stringify(s))}catch{}}
 const notice=text=>{note.textContent=text;hold=2.25;note.classList.add('up')}
 const mouse=mouseLook(api,()=>mode==='play',notice,()=>{releasedAt=performance.now();pause()})
 function open(p='root'){
  dirty=true;page=p;panel.dataset.page=p
  radar.update(0,0,false)
  menu.hidden=false;info.hidden=true;get('fps').hidden=true;note.classList.remove('up')
  menu.classList.toggle('wide',p==='map')
  blurb()
  if(p==='root'){
   const init=mode==='intro'
   panel.innerHTML='<div class="eyebrow"><i></i>UTHANDI &nbsp; / &nbsp; ECR</div><h1>THE LAST <em>SET</em></h1><div class="sub">Body Mechanics &nbsp; / &nbsp; Team relay</div>'+
     (init?row('desktop','Gym · Mac / Desktop','foot',key('Enter'),'primary')+row('mobile','Gym · Mobile','foot')+row('watch','Watch gym loop','play')+row('profile','My player','foot')+row('d1','Free drive','auto'):row('play','Continue','play',key('Enter'),'primary')+(document.documentElement.classList.contains('touch-play')?row('customHud','Edit controls','sliders')+row('profile','My player','foot'):row('layout','Switch to mobile','foot')))+
     row('map','Map','pin',init?'Uthandi':spot(g.position.x,g.position.z))+
     row('climate','Weather',s.weather,skies[s.weather].name)+
     row('settings','Settings','sliders')+
     (isHost?'<button class="quit" data-act="exit">'+icon('power')+'Quit Game</button>':'')
  }else if(p==='profile'){
   panel.innerHTML=heading('THE LAST SET','My player')+
     '<div class="locker"><label for="playerTag">Relay name</label><input id="playerTag" type="text" maxlength="15" autocomplete="off" placeholder="You"><p>Hoodie colour</p></div>'+
     ['Ember','Deep blue','Marigold','Onyx'].map((name,i)=>row('kit'+i,name,'foot',s.jersey===i?icon('check'):'',s.jersey===i?'active':'')).join('')+
     row('back','Done','play','','primary')
   const field=get('playerTag')
   field.value=s.playerName
   field.oninput=()=>{s.playerName=field.value.trim().slice(0,15);save()}
   field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();open()}}
  }else if(p==='climate'){
   panel.innerHTML=heading('ENVIRONMENT','Weather')+skies.map(({name},i)=>row('w'+i,name,i,s.weather===i?icon('check'):'',s.weather===i?'active':'')).join('')+
    '<p class="foot">Choose the weather to see it on the map right away.</p>'
  }else if(p==='map'){
   const tip='Choose a starting point. The BMW will move with you.'
   panel.innerHTML=heading('NORTHVALE','Map')+'<div class="mapList">'+depots.map(([name],i)=>'<button class="row" data-act="d'+i+'"><em>0'+(i+1)+'</em><span>'+name+'</span>'+icon('play')+'</button>').join('')+'</div><p class="foot">'+tip+'</p><div id="chart"><canvas width="680" height="916"></canvas></div>'
   drawMap()
  }else if(p==='settings'){
   const phone=matchMedia('(pointer:coarse)').matches
   const bar=(k,title,lo,hi)=>'<label><span>'+title+'</span><output>'+Math.round(s[k]*100)+'%</output><input aria-label="'+title+'" type="range" data-id="'+k+'" min="'+lo+'" max="'+hi+'" value="'+Math.round(s[k]*100)+'"></label>'
   const qualityNotes=phone?[
     'Adaptive resolution. Recommended for smoother movement.',
     'A sharper image with automatic resolution scaling.',
     'Higher resolution for phones with extra graphics capacity.',
     '2K skies, live car reflections, shadows and HDR bloom. Uses more battery.'
   ]:[
     'Direct rendering for lower graphics load.',
     'Balanced resolution and reflections.',
     'Contact shading, atmospheric haze and live reflections.',
     '2K skies, live car reflections, soft shadows and HDR bloom.'
   ]
   panel.innerHTML=heading('FORGE','Settings')+'<div class="quality" role="group" aria-label="Graphics quality">'+['Smooth','Balanced','High','Ultra'].map((t,i)=>'<button class="'+(s.quality===i?'active':'')+'" data-act="q'+i+'" aria-pressed="'+(s.quality===i)+'">'+t+(i===3?'<small>MAX</small>':'')+'</button>').join('')+'</div><p class="qualityNote">'+qualityNotes[s.quality]+'</p>'+
    bar('ev','Brightness',60,165)+bar('sensitivity','Mouse sensitivity',15,190)+(phone?'':bar('blur','Blur',0,100))+bar('volume','Volume',0,100)+
    row('speech','Spoken dialogue','sliders',s.speech?'On':'Off')+row('guidance','Direction arrow','pin',s.guidance?'On':'Off')+row('stats','Show FPS','sliders',s.showFps?'Yes':'No')+row('screen','Fullscreen','play',key('F11'))+row('customHud','Edit touch layout','sliders')+(document.documentElement.classList.contains('touch-play')&&matchMedia('(any-pointer:fine)').matches?row('layout','Switch to desktop','foot'):'')+row('keys','Controls','auto')+row('credits','Credits','pin','M. Lokesh')
   for(const o of panel.querySelectorAll('input'))o.oninput=()=>{
    s[o.dataset.id]=o.value/100;o.previousElementSibling.value=o.value+'%';audio.volume(s.volume);dirty=true;save()
    if(o.dataset.id==='volume')try{window.dispatchEvent(new CustomEvent('volumechange',{detail:s.volume}))}catch{}
   }
  }else if(p==='keys'){
   panel.innerHTML=heading('FORGE','Controls')+[
    ['W A S D','Move'],['Mouse','Look around'],['Shift','Run or use nitro'],['X','Sprint'],['Q','Weapons & tools · 1–9 or 0'],['Z','Powers wheel · 1–9 or 0'],['Z 0','Invisibility · J toggle'],['Z T','Teleport · J blink'],['Z R','Recovery · J heal'],['Backspace','Restore people'],['Y','Toggle Storm Hammer + Shield combo'],['J / LMB','Fire weapon / throw power'],['K','Kick'],['O','Hold for shield · release to return to gun'],['G / RMB','Hold guard / Aim weapon'],['T','Last Bell sparring'],['N','Forge music'],['B','Toggle voices'],['F','Get in or out of the BMW'],['C','Hold for front view on foot · switch driving camera'],['Wheel','Change camera distance'],['Space','Jump or handbrake'],['L','Lights'],['M','Map and fast travel'],['P','Weather'],['R','Distance to the BMW'],['H','Hide HUD'],['Esc','Pause'],['V','Third-person camera'],['E','Interact and exercise']
   ].map(([k,t])=>'<div class="keyrow">'+key(k)+t+'</div>').join('')
  }else if(p==='credits'){
   panel.innerHTML=heading('FORGE','Credits')+
    '<div class="sub" style="margin:.4rem 0 1.2rem">Created &amp; developed by <strong>M. Lokesh</strong></div>'+
    '<a class="row primary" href="https://theycallmelokesh.vercel.app/" target="_blank" rel="noopener">'+icon('play')+'<span>theycallmelokesh.vercel.app</span></a>'+
    '<a class="row" href="credits.html" target="_blank" rel="noopener">'+icon('pin')+'<span>Full appreciation &amp; credits</span></a>'+
    '<p class="foot">With thanks to Three.js, Barlow, Poly Haven, Quaternius, Pexels, Freesound, and the 3D vehicle creators.</p>'
  }
 }
 function drawMap(){
  const chart=get('chart'),c=chart.querySelector('canvas'),a=c.getContext('2d')
  const loc=(x,z)=>[340+x*.229,458+z*.229]
  const gradient=a.createLinearGradient(0,0,680,916)
  gradient.addColorStop(0,'#17282c');gradient.addColorStop(1,'#202f32')
  a.fillStyle=gradient;a.fillRect(0,0,680,916)
  for(let z=-1880;z<1880;z+=20)for(let x=-1400;x<1400;x+=20){
    const [X,Z]=loc(x,z),h=W.height(x,z)
    if(h>2){a.fillStyle='rgba(128,163,143,'+clamp(h/430,.018,.4)+')';a.fillRect(X,Z,4.9,4.9)}
  }
  a.fillStyle='#45585a'
  for(const b of W.buildings){
    a.save();a.translate(...loc(b.x,b.z));a.rotate(-b.yaw);a.fillRect(-b.w*.115,-b.d*.115,b.w*.23,b.d*.23);a.restore()
  }
  for(const {pts,kind} of W.roads){
    a.beginPath();a.strokeStyle=kind==='main'?'#cbf7dd':'#89999b';a.lineWidth=kind==='main'?3.6:2
    for(const [x,z] of pts)a.lineTo(...loc(x,z));a.stroke()
  }
  for(let i=0;i<depots.length;i++){
    const [n,x,z]=depots[i],[X,Z]=loc(x,z),q=document.createElement('button')
    q.dataset.act='d'+i;q.textContent='0'+(i+1);q.title=n;q.ariaLabel=n;q.style.left=X/6.8+'%';q.style.top=Z/9.16+'%';chart.append(q)
  }
  for(const [o,c,r] of [[g.car,'#6cccf6',10],[g.driving?g.car:g.walk,'#fdf6d9',5]]){
    a.beginPath();a.fillStyle=c;a.arc(...loc(o.x,o.z),r,0,PI*2);a.fill()
  }
 }
 function resume(){
  document.getElementById('launch')?.remove()
  if(!api.qa){audio.start();audio.volume(s.volume);audio.pause(false)}
  mode='play';hold=0;dirty=true;menu.hidden=true;info.hidden=hide
  g.keys.clear();api.refresh()
  now=0
  mouse.cancel();if(!document.documentElement.classList.contains('touch-play'))mouse.acquire()
 }
 function pause(p='root'){
  if(mode==='play'){
   mouse.cancel();g.keys.clear();audio.pause(true)
   mode='pause';if(document.pointerLockElement)document.exitPointerLock()
  }
  open(p)
 }
 const tour=document.createElement('div')
 tour.id='tour';tour.hidden=true
 tour.innerHTML='<strong id="tourLocation"></strong><span id="tourLine"></span><button data-act="endTour">Exit tour &nbsp; ×</button>'
 app.append(tour)
 function command(id){
  if(id==='watch'||id==='endTour'){
    if(mode!=='intro')return
    api.touring=id==='watch';api.tourStart=api.time;api.shot=-1
    menu.hidden=api.touring;tour.hidden=!api.touring
    if(!api.touring)api.gym.story.stopSpeech()
    return
  }
  if(id==='mobile'||id==='desktop'){
    if(id==='mobile'){
      if(!window.quickStart)window.enterLandscape?.()
      window.quickStart=false
      api.enableTouch()
    }
    Object.assign(g.car,{x:10,z:-286,yaw:0,speed:0})
    g.setWalk(7,-280,-PI/2,id==='mobile'?-.08:.34)
    resume()
    audio.cue('arrival')
  }
  if(id==='play')resume()
  if(id==='back')open(page==='keys'?'settings':'root')
  if(/^kit[0-3]$/.test(id)){s.jersey=+id[3];save();open('profile')}
  if(['profile','climate','map','settings','keys','credits'].includes(id))open(id)
  if(/^w\d$/.test(id)){s.weather=+id[1];save();open('climate');api.refresh()}
  if(/^d\d$/.test(id)){if(g.jump(+id[1])!==false)resume()}
  if(/^q\d$/.test(id)){s.quality=+id[1];save();resize();open('settings');api.refresh();notice(['Smooth','Balanced','High','Ultra'][s.quality])}
  if(id==='screen'){
    if(isHost)window.chrome.webview.postMessage('fullscreen-toggle')
    else if(document.fullscreenEnabled){
      const request=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
      request?.catch(()=>notice('Fullscreen is unavailable'))
    } else notice('Fullscreen is unavailable')
  }
  if(id==='customHud'){
    const active=document.documentElement.classList.contains('touch-play')
    api.enableTouch(true)
    menu.hidden=true
    const previousPage=page
    api.editLayout(save=>{
      api.enableTouch(active||save)
      open(previousPage)
    })
    return
  }
  if(id==='layout'){
    api.enableTouch(!document.documentElement.classList.contains('touch-play'))
    hide=false;document.body.classList.remove('cleanFrame');resume()
  }
  if(id==='speech'||id==='guidance'){
    s[id]=!s[id];if(!s.speech)api.gym.story.stopSpeech()
    save();open('settings')
  }
  if(id==='stats'){s.showFps=!s.showFps;save();open('settings')}
  if(id==='exit')window.chrome?.webview?.postMessage('exit')
 }
 function set(o,v){if(o.dataset.html!==v){o.dataset.html=v;o.innerHTML=v}}
 function sync(dt,fps){
  dirty=false
  if(mode!=='play')return
  now+=dt
  const drive=g.driving
  get('fps').hidden=!s.showFps||hide
  if(s.showFps)set(get('fps'),'<i></i>'+(fps||'—')+' FPS · P95 '+(api.p95||'—')+' ms')
  radar.update(dt,now,!hide)
  if(hide)return
  const stars=api.traffic?.patrol?.stars??0
  wanted.hidden=!stars
  if(stars){
    const patrol=api.traffic.patrol,phase=patrol.heatState
    wanted.dataset.phase=phase
    wanted.style.setProperty('--remaining',patrol.cooldownProgress)
    set(wanted,'★'.repeat(stars)+'<i>'+'★'.repeat(5-stars)+'</i>'+(phase==='spotted'?'':'<small>'+phase+'</small>'))
  }
  hold-=dt
  if(hold<=0)note.classList.remove('up')
  set(area,icon('pin')+spot(g.position.x,g.position.z))
  set(action,(!drive&&g.distance()<=4.05)?key('F')+' Get in':drive&&Math.abs(g.car.speed)<1.8?key('F')+' Get out of the car':'')
  if(drive){
    const kmh=Math.round(Math.abs(g.car.speed)*3.6)
    const gear=g.car.speed<-.15?'R':g.car.handbrake&&kmh===0?'P':'D'+Math.max(1,g.car.gear)
    const rpmFrac=clamp(kmh/210,0,1)
    const arcLen=238,dashOff=(arcLen*(1-rpmFrac)).toFixed(1)
    const nit=Math.round(g.car.nitro*100)
    if(!read.firstChild){
      set(read,'<div class="spd-dial'+(g.car.boosting?' boosting':'')+'"><svg class="spd-svg" viewBox="0 0 112 112"><circle class="spd-track" cx="56" cy="56" r="46"/><circle class="spd-arc" cx="56" cy="56" r="46" stroke-dasharray="238 300" stroke-dashoffset="'+dashOff+'"/><circle class="spd-red" cx="56" cy="56" r="46" stroke-dasharray="36 300" stroke-dashoffset="-202"/></svg><div class="spd-mid"><b>'+kmh+'</b><span>KM/H</span><em class="spd-gear">'+gear+'</em></div><div class="spd-nit"><i style="width:'+nit+'%"></i></div></div>')
    }else{
      const dial=read.firstElementChild
      dial.classList.toggle('boosting',g.car.boosting)
      if(dial.dataset.speed!==String(kmh)){
        dial.dataset.speed=kmh
        dial.querySelector('b').textContent=kmh
        dial.querySelector('.spd-arc').setAttribute('stroke-dashoffset',dashOff)
      }
      if(dial.dataset.gear!==gear){dial.dataset.gear=gear;dial.querySelector('em').textContent=gear}
      if(dial.dataset.nit!==String(nit)){dial.dataset.nit=nit;dial.querySelector('i').style.width=nit+'%'}
    }
  }else set(read,'')
  set(get('hint'),drive?key('Shift')+' Nitro '+key('C')+' Camera '+key('L')+' Lights '+key('M')+' Map '+key('Esc')+' Menu':key('WASD')+' Move '+key('Q')+' Weapons '+key('Z')+' Powers '+key('Y')+' Hammer '+key('O')+' Shield '+key('J/K')+' Attack '+key('Esc')+' Menu')
  get('hint').style.opacity=g.frozen?0:(now<11||drive&&Math.abs(g.car.speed)<4)?1:0
 }
 app.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){if(b.tagName==='A'&&b.dataset.act==='credits')e.preventDefault();command(b.dataset.act)}})
 window.addEventListener('keydown',e=>{
   if(e.altKey||(e.ctrlKey&&!g.walk.flying)||e.metaKey||e.repeat||api.gym.powers.wheelVisible)return
   const k=e.code,drive=g.driving
   if(document.getElementById('layoutEditor'))return
   if(api.touring){if(k==='Escape')command('endTour');return}
   if(k==='Escape'){if(mode==='play')pause();else if(page!=='root')command('back');else if(mode==='pause'&&performance.now()-releasedAt>195)resume();return}
   if(mode!=='play'){
     if(k==='Enter'&&e.target.tagName!=='INPUT'&&page==='root'&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='A')command(mode==='intro'?'desktop':'play')
     else if(k==='KeyM'&&page==='map')mode==='pause'?resume():open()
     return
   }
   if(k==='KeyM'){pause('map');return}
   if(k==='KeyH'||(k==='KeyC'&&e.shiftKey&&!drive&&!g.walk.flying)){hide=!hide;document.body.classList.toggle('cleanFrame',hide);info.hidden=hide;note.classList.remove('up');return}
   if(k==='KeyP'){pause('climate');return}
   if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
   if(k==='KeyF'||k==='KeyC')mouse.reset()
   g.key(k,true)
 })
 window.addEventListener('keyup',e=>g.key(e.code,false))
 window.addEventListener('blur',()=>{if(mode==='play'&&!api.qa)pause()})
 window.addEventListener('wheel',e=>{if(mode==='play'){e.preventDefault();g.wheel(e.deltaY)}},{passive:false})
 open()
 return {get mode(){return mode},set mode(m){mode=m;menu.hidden=m!=='intro'},get dirty(){return dirty},sync,command,notice,pause,stepLook:mouse.stepLook}
}
