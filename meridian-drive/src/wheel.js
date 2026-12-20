import {point,bounds} from './screen.js'

// The rim turns with the finger. A drag beginning on the hub uses horizontal
// travel instead, so crossing the centre never flips steering direction.
export function installWheel(pad,game){
  const wheel=document.createElement('div')
  wheel.id='driveWheel'
  wheel.setAttribute('aria-label','Steer by turning the rim or dragging the centre')
  wheel.innerHTML=`<svg viewBox="0 0 160 160" aria-hidden="true">
    <defs>
      <linearGradient id="wheelSteel" x2=".3" y2="1"><stop stop-color="#fff"/><stop offset=".34" stop-color="#83909b"/><stop offset=".5" stop-color="#cad3dc"/><stop offset="1" stop-color="#485058"/></linearGradient>
      <linearGradient id="wheelGrip" x2=".2" y2="1"><stop stop-color="#424a54"/><stop offset=".42" stop-color="#12161e"/><stop offset="1" stop-color="#262d39"/></linearGradient>
    </defs>
    <circle cx="80" cy="80" r="68" fill="#0b142435" stroke="#06090f" stroke-width="21"/>
    <circle cx="80" cy="80" r="68" fill="none" stroke="url(#wheelGrip)" stroke-width="17"/>
    <circle cx="80" cy="80" r="60" fill="none" stroke="#a4b2c6" stroke-width="1" stroke-dasharray="2 3"/>
    <path d="M16 63L65 68H95L144 63L143 85L108 94L96 112L91 146H69L64 112L52 94L17 85Z" fill="url(#wheelSteel)" stroke="#050811" stroke-width="3"/>
    <path d="M16 60L62 66H98L144 60V79L106 86L88 108L84 137H76L72 108L54 86L16 79Z" fill="#11161c"/>
    <path d="M29 70L43 72M117 72L131 70M124 65V77" stroke="#aeb8c1" stroke-width="2.5"/>
    <circle cx="80" cy="80" r="28" fill="url(#wheelGrip)" stroke="#050811" stroke-width="4"/>
    <circle cx="80" cy="80" r="19" fill="#0c121b" stroke="url(#wheelSteel)" stroke-width="2"/>
    <path d="M70 91L78 69H94M75 80H89" stroke="#e0e8f2" stroke-width="5" fill="none"/>
    <path d="M80 3V20" stroke="#ffbf4a" stroke-width="8"/>
  </svg>`
  pad.append(wheel)
  const rim=wheel.firstElementChild
  let drag=null
  function reset(){
    drag=null
    game.walk.steer=0
    rim.style.transition='transform .17s ease-out'
    rim.style.transform=''
  }
  wheel.onpointerdown=e=>{
    if(drag||!game.driving)return
    e.preventDefault()
    const r=bounds(wheel),p=point(e)
    const x=r.left+r.width/2,y=r.top+r.height/2
    drag={id:e.pointerId,x,y,r:r.width*.36,start:p.x,angle:Math.atan2(p.y-y,p.x-x),
      hub:Math.hypot(p.y-y,p.x-x)<r.width*.23,turn:0}
    rim.style.transition='none'
    wheel.setPointerCapture(e.pointerId)
  }
  wheel.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const p=point(e),d=drag
    if(d.hub)d.turn=(p.x-d.start)/d.r
    else{
      const a=Math.atan2(p.y-d.y,p.x-d.x),delta=a-d.angle
      if(Math.hypot(p.y-d.y,p.x-d.x)>d.r*.32)d.turn+=Math.atan2(Math.sin(delta),Math.cos(delta))/(Math.PI*.62)
      d.angle=a
    }
    d.turn=Math.min(1,Math.max(-1,d.turn))
    game.walk.steer=-d.turn
    rim.style.transform='rotate('+d.turn*111.6+'deg)'
  }
  wheel.onlostpointercapture=e=>{if(e.pointerId===drag?.id)reset()}
  return reset
}
