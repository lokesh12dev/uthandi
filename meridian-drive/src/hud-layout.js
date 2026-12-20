// Store control centres in viewport coordinates. Keep CSS defaults until a control moves.
import {viewport,point,bounds} from './screen.js'
const key='forge.touch.layout.v1'
function load(){
  try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
export function bindLayout(pad){
  const nodes=[...pad.querySelectorAll('#driveWheel,#stick,#steps button,.tc-top,.tc-seat,.tc-turn button,.tc-pedals button')]
  const id=n=>n.id||n.classList[0]
  let saved=load(),draft=null
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
  function place(n,data){
    n.style.translate='';n.style.scale=''
    if(!data)return
    n.style.scale=clamp(data.s,.75,1.6)
    const r=bounds(n)
    if(!r.width)return
    const x=clamp(data.x*viewport().w,4+r.width/2,viewport().w-4-r.width/2)
    const y=clamp(data.y*viewport().h,4+r.height/2,viewport().h-4-r.height/2)
    const k=r.width/n.offsetWidth/Number(n.style.scale)
    n.style.translate=(x-r.left-r.width/2)/k+'px '+(y-r.top-r.height/2)/k+'px'
  }
  function apply(){
    const layout=draft||saved
    for(const n of nodes)place(n,layout[id(n)])
  }
  window.addEventListener('resize',apply)
  function edit(done){
    const parent=pad.parentNode
    const dialog=document.createElement('dialog')
    dialog.id='layoutEditor'
    dialog.setAttribute('aria-label','Touch layout')
    dialog.innerHTML='<section><strong>Drag a control</strong><label>Size <input type="range" min="75" max="160" value="100"></label><output>100%</output><button data-action="reset">Reset</button><button data-action="cancel">Cancel</button><button data-action="save">Save</button></section>'
    document.body.append(dialog);dialog.append(pad)
    draft=structuredClone(saved)
    dialog.showModal()
    const slider=dialog.querySelector('input'),out=dialog.querySelector('output')
    let selected,drag
    function select(n){
      selected?.classList.remove('adjusting')
      selected=n;n.classList.add('adjusting')
      const r=bounds(n)
      const v=draft[id(n)]??={x:(r.left+r.width/2)/viewport().w,y:(r.top+r.height/2)/viewport().h,s:1}
      slider.value=Math.round(v.s*100);out.value=slider.value+'%'
    }
    apply()
    select(nodes.find(n=>n.id==='tcPrimary'&&n.offsetWidth)||nodes.find(n=>n.offsetWidth))
    slider.oninput=()=>{
      const v=draft[id(selected)]
      v.s=Number(slider.value)/100;out.value=slider.value+'%'
      place(selected,v)
    }
    const controller=new AbortController()
    const listen=(type,fn)=>dialog.addEventListener(type,fn,{capture:true,signal:controller.signal})
    listen('pointerdown',e=>{
      if(!pad.contains(e.target))return
      e.stopPropagation();e.preventDefault()
      const n=nodes.find(o=>o.contains(e.target))
      if(!n||drag)return
      select(n)
      const r=bounds(n)
      drag={pointer:e.pointerId,x:point(e).x-r.left-r.width/2,y:point(e).y-r.top-r.height/2}
      dialog.setPointerCapture(e.pointerId)
    })
    listen('pointermove',e=>{
      if(drag?.pointer!==e.pointerId)return
      const v=draft[id(selected)]
      v.x=(point(e).x-drag.x)/viewport().w;v.y=(point(e).y-drag.y)/viewport().h
      place(selected,v)
    })
    listen('lostpointercapture',()=>{drag=null})
    listen('click',e=>{
      if(pad.contains(e.target)){e.stopPropagation();return}
      const action=e.target.dataset.action
      if(action==='reset'){draft={};apply();select(selected)}
      if(action==='save'||action==='cancel')finish(action==='save')
    })
    function finish(save){
      if(save){
        try{localStorage.setItem(key,JSON.stringify(draft));saved=draft}
        catch{dialog.querySelector('strong').textContent='Storage unavailable';return}
      }
      controller.abort();selected.classList.remove('adjusting')
      draft=null;parent.append(pad);dialog.close();dialog.remove();apply();done(save)
    }
    dialog.oncancel=e=>{e.preventDefault();finish(false)}
  }
  return {edit,apply}
}
