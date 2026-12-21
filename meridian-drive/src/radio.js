import {tracks,tamilChart,musicLibrary} from './tamil.js?v=en3'
import * as T from 'three'

// Browser queue follows the previous/next and play-when-ready controls in
// Forge's Flutter audio service. No remote service or sign-in is required.
export function clubRadio(g,ctx,box,plane,darkMetal){
 const asset=file=>new URL('../assets/media/'+file,import.meta.url).href
 const video=document.createElement('video')
 video.loop=video.muted=video.playsInline=true
 const map=new T.VideoTexture(video)
 map.colorSpace=T.SRGBColorSpace
 box(g,5.36,3.06,.14,darkMetal,28.85,5.18,-272.33)
 plane(g,5.2,2.925,new T.MeshBasicMaterial({map,toneMapped:false}),28.85,5.18,-272.414,0,Math.PI)
 const phone=document.createElement('dialog')
 phone.id='forge'
 phone.innerHTML=`<header>COAST RADIO  ·  ECR <button aria-label="Close" id="endPhone">×</button></header>
 <div class="album"><div><b></b><span></span></div></div>
 <div class="times"><span>0:00</span><span>0:00</span></div>
 <select aria-label="Music queue"></select>
 <input type="range" aria-label="Seek" min="0" max="1000" value="0">
 <div class="transport"><button aria-label="Previous">❮</button><button id="listen">Play</button><button aria-label="Next">❯</button><button id="stopSong">Stop</button></div>
 <label>Volume <input aria-label="Music volume" type="range" value="32"></label>
 <label class="auto">Auto-play in gym<input type="checkbox" checked></label>
 <div class="cover"></div>
 <label class="files">+ Save music offline<input type="file" accept="audio/*" multiple></label>
 <button id="resolution"></button><small role="status"></small>`
 document.body.append(phone)
 const launch=document.createElement('button')
 launch.id='openPhone';launch.textContent='♫  Radio';launch.hidden=true
 document.body.append(launch);launch.title='Coast Radio (N)'
 const [exit,prev,play,next,stop,res]=phone.querySelectorAll('button')
 const [seek,gain,auto,files]=phone.querySelectorAll('input'),list=phone.querySelector('select'),msg=phone.querySelector('small')
 const audio=new Audio()
 // Prime this same media element during the first user gesture on mobile.
 function unlock(){
   if(wanted||!audio.paused)return
   audio.play().catch(()=>{})
   audio.pause()
 }
 window.addEventListener('pointerdown',unlock,{once:true,capture:true})
 const [song,album]=phone.querySelectorAll('.album b,.album span')
 const [current,total]=phone.querySelectorAll('.times span')
 const stamp=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00'
 function describe(i){
   const [title,subtitle]=tracks[i]||list.options[i].text.split('   /   ')
   song.textContent=title
   album.textContent=subtitle||'Local music'
   current.textContent=total.textContent='0:00'
 }
 try{
   auto.checked=localStorage.getItem('forge.gymMusic')!=='off'
   gain.value=localStorage.getItem('forge.radioVolume')??32
 }catch{}
 gain.onchange=()=>{try{localStorage.setItem('forge.radioVolume',gain.value)}catch{}}
 auto.onchange=()=>{
   try{localStorage.setItem('forge.gymMusic',auto.checked?'on':'off')}catch{}
   if(inside){
     if(auto.checked)start()
     else{wanted=false;audio.pause()}
   }
 }
 const library=musicLibrary()
 const highlight=tamilChart(phone,i=>{manual=true;choose(i)})
 const remove=document.createElement('button')
 remove.textContent='Remove saved track';remove.hidden=true
 files.closest('label').after(remove)
 const queue=[]
 function add(name,url){list.add(new Option(name));queue.push(url)}
 tracks.forEach(([title,album],i)=>{
   const rank=String(i+1).padStart(2,'0')
   add(rank+'   '+title+'   /   '+album,asset('tamil-'+rank+'.m4a'))
 })
 add('Salt Air   /   108 BPM',asset('coast.mp3'))
 add('Night Run   /   128 BPM',asset('pulse.mp3'))
 const builtIn=queue.length
 let inside=false,manual=false,wanted=false,high=ctx.settings.quality===3&&!matchMedia('(pointer:coarse)').matches,shown=false
 function screen(){
   res.textContent='Reception screen  ·  '+(high?'4K':'480p')
   if(!shown)return
   video.src=asset(high?'club-4k.mp4':'club.mp4')
   video.play().catch(()=>{})
 }
 video.onerror=()=>{if(high){high=false;screen()}else msg.textContent='Screen unavailable'}
 res.onclick=()=>{high=!high;screen()};screen()
 function volume(){audio.volume=(ctx.settings.volume??.63)*gain.valueAsNumber/100}
 gain.oninput=volume;window.addEventListener('volumechange',volume);volume()
 function start(){
   wanted=true;msg.textContent=''
   audio.play().catch(e=>{if(e.name!=='AbortError')msg.textContent='Tap Play or choose another track.'})
 }
 function choose(i){
   highlight(i);describe(i)
   list.selectedIndex=i
   remove.hidden=list.selectedIndex<builtIn
   audio.src=queue[list.selectedIndex];seek.value=0;start()
 }
 highlight(0);describe(0)
 audio.preload='none'
 audio.src=queue[0]
 audio.onplay=()=>play.textContent='Pause'
 audio.onpause=()=>play.textContent='Play'
 // Loop the chart independently from the original stations and personal music.
 function skip(step){
   const i=list.selectedIndex
   const first=i<tracks.length?0:tracks.length
   const count=first===0?tracks.length:queue.length-first
   choose(first+(i-first+step+count)%count)
 }
 audio.onended=next.onclick=()=>skip(1)
 prev.onclick=()=>skip(-1)
 list.onchange=()=>choose(list.selectedIndex)
 function importFile(f){
   const existing=Array.from(list.options).findIndex((option,i)=>i>=builtIn&&option.text===f.name)
   if(existing<0){add(f.name,URL.createObjectURL(f));return queue.length-1}
   URL.revokeObjectURL(queue[existing]);queue[existing]=URL.createObjectURL(f)
   return existing
 }
 const restored=library.load().then(saved=>saved.forEach(importFile)).catch(()=>{msg.textContent='Local storage unavailable.'})
 files.onchange=async()=>{
   const selected=Array.from(files.files);files.value=''
   if(!selected.length)return
   await restored
   choose(selected.map(importFile)[0])
   try{
     await Promise.all(selected.map(file=>library.save(file)))
     msg.textContent='Saved on this browser'
   }catch{msg.textContent='Storage unavailable. Playing for this session.'}
 }
 remove.onclick=async()=>{
   const index=list.selectedIndex,name=list.options[index].text
   if(index<builtIn)return
   try{
     await library.remove(name)
     URL.revokeObjectURL(queue[index]);queue.splice(index,1);list.remove(index);choose(0)
   }catch{msg.textContent='Could not remove saved file.'}
 }
 audio.ontimeupdate=()=>{current.textContent=stamp(audio.currentTime);total.textContent=stamp(audio.duration);if(!scrubbing)seek.value=1000*audio.currentTime/(audio.duration||1)}
 // Simple static servers can ignore byte ranges. Cache only tracks scrubbed
 // on such servers so the browser can seek within the local blob.
 let scrubbing=false
 seek.oninput=()=>{scrubbing=true}
 seek.onchange=async()=>{
   scrubbing=false
   const i=list.selectedIndex,url=queue[i],fraction=seek.valueAsNumber/1000
   if(!audio.duration)return
   const time=audio.duration*fraction
   if(i<builtIn&&!url.startsWith('blob:')&&(!audio.seekable.length||audio.seekable.end(0)<time)){
     try{
       const response=await fetch(url)
       if(!response.ok)throw new Error()
       const blob=await response.blob()
       if(i!==list.selectedIndex||queue[i]!==url)return
       const resume=!audio.paused
       queue[i]=URL.createObjectURL(blob)
       audio.src=queue[i]
       audio.currentTime=time
       if(resume)start()
     }catch{msg.textContent='Unable to seek. Try again.'}
   }else audio.currentTime=time
 }
 play.onclick=()=>{if(audio.paused){manual=true;start()}else{wanted=false;audio.pause()}}
 stop.onclick=()=>{wanted=false;audio.pause();audio.currentTime=0;seek.value=0}
 phone.addEventListener('click',e=>{if(e.target.closest('.transport'))manual=true})
 list.addEventListener('change',()=>manual=true);files.addEventListener('change',()=>manual=true)
 function toggle(){
   const menu=document.getElementById('menu')
   if(phone.open){phone.close();menu.style.visibility='';ctx.ui().command('play');return}
   if(ctx.uiMode()!=='play'||ctx.game.frozen||!document.getElementById('kit')?.hidden)return
   ctx.ui().pause();menu.style.visibility='hidden';phone.showModal()
 }
 launch.onclick=exit.onclick=toggle
 phone.oncancel=e=>{e.preventDefault();toggle()}
 window.addEventListener('keydown',e=>{
   if(phone.open){e.stopImmediatePropagation();if(e.code==='Escape'||e.code==='KeyN'){e.preventDefault();if(!e.repeat)toggle()}}
   else if(e.code==='KeyN'&&!e.repeat&&!e.metaKey&&!e.ctrlKey)toggle()
 },true)
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){audio.pause();video.pause()}
   else if(phone.open&&wanted&&(inside||manual))start()
 })
 let running=false
 return ()=>{
   const {x,z}=ctx.game.walk,active=ctx.uiMode()==='play',live=(active||phone.open)&&!document.hidden
   launch.hidden=!active||ctx.game.frozen
   const here=!ctx.game.driving&&(ctx.game.walk.air||0)<6.8&&x>=26&&x<=54&&z>=-288&&z<=-272
   const show=live&&here&&x<38
   if(show!==shown){shown=show;if(show){if(video.src)video.play().catch(()=>{});else screen()}else video.pause()}
   if(here!==inside){
     manual=false
     wanted=here&&auto.checked
   }
   if(here!==inside||live!==running){
     inside=here;running=live
     if(!live||!wanted||(!inside&&!manual))audio.pause()
     else if(wanted&&audio.paused)start()
   }
 }
}
