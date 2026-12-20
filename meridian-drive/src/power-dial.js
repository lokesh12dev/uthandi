// Eight equal sectors and four auxiliary slots. Keep input order independent
// of artwork order so existing keyboard shortcuts and saves stay valid.
const sectors=['storm','fly','cloak','shield','mend','laser','timeslow','portal']
const side=['flash','slam','thunder','off']
const names={storm:'Hammer',mend:'Heal',timeslow:'Slow time',off:'Off',slam:'Slam'}
const actions={
 storm:'Throw · Parry',fly:'Lift · Boost',cloak:'Toggle cloak',shield:'Throw · Guard',
 mend:'Heal +45 HP',laser:'Hold beam',timeslow:'Toggle slow',portal:'Blink 24 m',
 flash:'Run · Dash',slam:'Strike ground',thunder:'Call lightning',off:'Clear powers'
}
const badge=`<svg viewBox="0 0 100 80" aria-hidden="true">
 <defs><linearGradient id="ion" x2=".28" y2="1"><stop stop-color="#e6f8ff"/><stop offset=".46" stop-color="#bc92ff"/><stop offset="1" stop-color="#7744ff"/></linearGradient></defs>
 <path fill="url(#ion)" d="M5 13L43 21 36 32 16 27ZM18 35L33 39 30 46 25 45ZM95 13L67 20 58 32 83 27ZM80 34L68 38 61 51 74 44ZM52 7H72L51 35 65 33 36 76 43 46 31 48Z"/>
</svg>`

function sector(button,index){
 const angle=index*Math.PI/4
 const pts=[]
 // Use the tight bounding box of each curved sector for accurate layout,
 // focus and touch hit testing, including in sideways orientation.
 for(const r of [49.72,20.9]){
  for(let j=-18;j<=18;j++){
   const a=angle+(r>30?1:-1)*j*.386/18
   pts.push([50+r*Math.sin(a),50-r*Math.cos(a)])
  }
 }
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
 Object.assign(button.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%',
  clipPath:'polygon('+pts.map(([a,b])=>((a-x)*100/w).toFixed(3)+'% '+((b-y)*100/h).toFixed(3)+'%').join(',')+')'})
 const radius=index===0?36.4:index===4?34.8:36
 button.style.setProperty('--cx',(50+radius*Math.sin(angle)-x)*100/w+'%')
 button.style.setProperty('--cy',(50-radius*Math.cos(angle)-y)*100/h+'%')
 button.style.setProperty('--angle',index*45+'deg')
}

export function powerDial(wheel,list,art,choose,close){
 wheel.innerHTML=`<div class="pw-ring">
   <div class="pw-center"><div id="pwIcon"></div><b id="pwTitle"></b><span id="pwHint"></span></div>
 </div><div class="pw-legend"><span><kbd>1–0 T R</kbd> Select</span><span><kbd>Z</kbd> Powers</span><span><kbd>Esc</kbd> Close</span></div>`
 const ring=wheel.querySelector('.pw-ring'),hub=ring.querySelector('.pw-center')
 const title=ring.querySelector('#pwTitle'),hint=ring.querySelector('#pwHint'),icon=ring.querySelector('#pwIcon')
 const buttons=new Map()
 let active,preview,drag
 function show(item){
  if(item===preview)return
  preview=item
  ring.style.setProperty('--focus',item?.color||'#af84ff')
  icon.innerHTML=item?art(item):badge
  title.textContent=item?.name||'Superpowers'
  const touch=document.documentElement.classList.contains('touch-play')
  hint.textContent=touch?(item?actions[item.id]:'Tap or slide'):(item?.hint||'Select a power')
  hub.classList.toggle('portrait',!!item)
  for(const [id,b] of buttons)b.classList.toggle('preview',id===item?.id)
 }
 function restore(){show(active?.id==='off'?null:active)}
 for(const id of [...sectors,...side]){
  const i=list.findIndex(p=>p.id===id),p=list[i],b=document.createElement('button')
  b.dataset.power=id;b.type='button'
  b.setAttribute('aria-label',p.name)
  b.setAttribute('aria-keyshortcuts','1234567890TR'[i])
  b.style.setProperty('--pw-c',p.color)
  b.innerHTML=art(p)+'<small>'+ (names[id]||p.name)+'</small><kbd>'+'1234567890TR'[i]+'</kbd>'
  const slot=sectors.indexOf(id)
  if(slot>=0)sector(b,slot)
  else{
   const n=side.indexOf(id)
   b.className='pw-side'
   b.style.left=(n<2?-12:112)+'%'
   b.style.top=(n%2?65:35)+'%'
  }
  b.onfocus=()=>show(p)
  b.onpointerenter=e=>{if(e.pointerType!=='touch')show(p)}
  b.onclick=e=>{if(!wheel.hidden&&!drag)choose(id)}
  buttons.set(id,b);ring.append(b)
 }
 // Native click for a tap. Once the finger travels, preview the item under
 // it and commit only on release. Sliding into the hub cancels.
 ring.onpointerdown=e=>{
  if(e.pointerType!=='touch'||!e.isPrimary||drag)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  const id=e.target.closest('[data-power]')?.dataset.power
  if(id)show(list.find(p=>p.id===id))
 }
 ring.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return
  if(!drag.moved){drag.moved=true;ring.setPointerCapture(e.pointerId)}
  const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-power]')
  drag.item=b&&ring.contains(b)?list.find(p=>p.id===b.dataset.power):null
  show(drag.item)
 }
 ring.onpointercancel=e=>{if(e.pointerId===drag?.id){drag=null;restore()}}
 ring.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return
  const last=drag;drag=null
  if(last.moved){
   // Capturing the pointer keeps the compatibility click on the ring.
   // Dropping back in the center dismisses without changing the loadout.
   const end=document.elementFromPoint(e.clientX,e.clientY)
   if(end&&hub.contains(end))close()
   else if(end&&ring.contains(end)&&end.closest('[data-power]'))choose(end.closest('[data-power]').dataset.power)
   else restore()
  }
 }
 wheel.onpointermove=e=>{if(e.pointerType==='mouse'&&e.target===wheel)restore()}
 wheel.onclick=e=>{if(!wheel.hidden&&!drag&&(e.target===wheel||hub.contains(e.target)))close()}
 wheel.onkeydown=e=>{
  if(!['Tab','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  const choices=[...buttons.values()]
  const i=choices.indexOf(document.activeElement)
  const back=e.shiftKey||e.key==='ArrowLeft'||e.key==='ArrowUp'
  choices[(i<0?(back?choices.length-1:0):i+(back?-1:1)+choices.length)%choices.length].focus({preventScroll:true})
 }
 wheel.tabIndex=-1
 wheel.setAttribute('role','dialog');wheel.setAttribute('aria-label','Select a power')
 document.body.append(wheel)
 return id=>{
   drag=null
   active=list.find(p=>p.id===id)
   for(const [key,b] of buttons){
    b.classList.toggle('on',id===key)
    b.setAttribute('aria-pressed',String(id===key))
   }
   restore()
   wheel.focus({preventScroll:true})
 }
}
