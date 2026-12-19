import {guidance} from './guidance.js'
import * as T from 'three'

export function chapter(scene,W,ctx,people,npcs,stop,walkTo,check,stations){
 const game=ctx.game,w=game.walk,cam=ctx.camera
 const make=(tag,id,parent=document.body)=>{
   const el=document.createElement(tag);el.id=id;parent.append(el);return el
 }
 const objective=make('div','mission'),wheel=make('div','kit'),aim=make('div','reticle')
 wheel.hidden=objective.hidden=aim.hidden=true
 const goalText=make('div','nextGoal',objective)
 const route=make('div','route',objective),arrow=make('span','bearing',route),label=make('span','destination',route)
 arrow.textContent='➤'
 const guide=guidance(W,w,stations)
 const title=make('strong','kitTitle',wheel)
 const items=['Hands','Pistol ∞','Cricket bat','Chappal','Torch','Reset cast']
 let tool=0,stage=0,round=1,actionTime=0,flashTime=0
 let elapsed=0,finished=false,best=Infinity,record=false
 try{best=Number(localStorage.getItem('uthandi.best'))||Infinity}catch{}
 const format=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0')
 const goals=['Check in with Aisha · right of entry','Upstairs · 10 seconds on any treadmill','Complete 3 reps on a strength machine','Return to Aisha for the relay result']
 function language(){
   return 'English'
 }
 const voices=['Aisha','Mira','Dev','Rohan','Kabir','Sana','Vikram']
 function speak(name,line,lang='en-IN'){
   const synth=window.speechSynthesis
   if(!synth||ctx.settings.speech===false||!line)return
   synth.cancel()
   const n=Math.max(0,voices.findIndex(a=>name.startsWith(a)))
   const u=new SpeechSynthesisUtterance(line)
   const available=synth.getVoices()
   const preferred=available.filter(v=>v.lang.replace('_','-')===lang)
   const local=preferred.length?preferred:available.filter(v=>v.lang.startsWith(lang.slice(0,2)))
   if(local.length)u.voice=local[n%local.length]
   u.lang=lang;u.rate=.91+(n%4)*.045;u.pitch=[1.08,1.16,.82,.97,.89,1.05,.92][n]
   u.volume=ctx.settings.volume;synth.speak(u)
 }
 function advance(index,line){
    stage=index;ctx.notice(line);speak('Aisha',line,'en-IN')
 }
 function finish(st,time){
   if(stage===1&&st.type==='treadmill'&&time>=10)advance(2,'First split logged. Three clean reps will bring us home.')
   else if(stage===2&&!['treadmill','bike','elliptical','matCore','matStretch'].includes(st.type)&&st.reps>=3)advance(3,'That is three. Aisha has the result downstairs.')
 }
 function reception(){
   if(stage!==3)return
   if(!finished){
     finished=true;record=elapsed<best
     if(record){best=elapsed;try{localStorage.setItem('uthandi.best',String(best))}catch{}}
   }
   const tier=elapsed<75?'GOLD':elapsed<120?'SILVER':'BRONZE'
   return {title:'Aisha',eyebrow:'ECR RELAY   /   FINISH   /   '+tier+'   '+format(elapsed),
    body:(ctx.settings.playerName?ctx.settings.playerName+', ':'')+(record?'Personal best! Lime soda’s on me.':'You made the handoff! Best time so far is '+format(best)+'.')+' Same team tomorrow?',
    options:[{label:'Run another relay',run:()=>{round++;stage=0;elapsed=0;finished=false;check.done=false}},{label:'Free roam',run:()=>{}}]}
 }
 const metal=new T.MeshStandardMaterial({color:0x37424c,metalness:.68,roughness:.32})
 const rubber=new T.MeshStandardMaterial({color:0x161a20})
 const equipment=new T.Group();scene.add(equipment)
 function part(geo,mat,x,y,z,parent=equipment){
   const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 function block(a,b,c,x,y,z,mat=metal){return part(new T.BoxGeometry(a,b,c),mat,x,y,z)}
 const flash=new T.MeshBasicMaterial({color:0xffcc55})
 const lamp=new T.SpotLight(0xffebce,38,12,.32,.52)
 scene.add(lamp,lamp.target)
 let muzzle
 function equip(i){
   equipment.children.forEach(m=>m.geometry.dispose());equipment.clear()
   tool=i;w.armed=i===1;muzzle=null
   if(i===1){
     block(.055,.062,.265,0,.066,-.074)
     block(.049,.045,.218,0,.03,-.062,rubber)
     block(.049,.145,.075,0,-.032,.014,rubber).rotation.x=-.21
     block(.055,.016,.077,0,-.1,.03)
     for(let k=0;k<6;k++)block(.057,.039,.004,0,.068,.034-k*.009,rubber)
     for(const z of [.036,-.183])block(.016,.014,.018,0,.103,z,rubber)
     part(new T.CylinderGeometry(.016,.016,.05,16),rubber,0,.061,-.2).rotation.x=Math.PI/2
     part(new T.TorusGeometry(.031,.005,6,16),metal,0,-.012,-.057).rotation.y=Math.PI/2
     muzzle=part(new T.OctahedronGeometry(.073),flash,0,.065,-.275)
   }else if(i===2){
     block(.044,.37,.044,0,.06,0,rubber)
     block(.113,.58,.054,0,.52,0,new T.MeshStandardMaterial({color:0xbe8754}))
     block(.115,.084,.056,0,.36,0)
   }else if(i===3){
     const sole=part(new T.CapsuleGeometry(.063,.185,5,12),rubber,0,.09,0);sole.scale.z=.25
     for(const k of [-1,1])block(.021,.129,.028,k*.026,.125,.025,new T.MeshStandardMaterial({color:0xff7032})).rotation.z=k*.5
   }else if(i===4){
     part(new T.CylinderGeometry(.047,.031,.21,16),metal,0,0,-.05).rotation.x=-Math.PI/2
     block(.057,.057,.009,0,0,-.156,flash)
   }
 }
 const home=new Map()
 function reset(){
   for(const n of npcs.values()){
     const p=n.person,h=home.get(n)
     if(!h)continue
     stop(p,true);p.clearPose();p.group.position.copy(h);p.group.rotation.set(0,0,0)
     Object.assign(n,{dead:false,panic:0,state:'idle',goal:null,spotFor:null,station:null,timer:1+n.rng()*6})
   }
   check.done=false;stage=0;elapsed=0;finished=false
 }
 function close(i=tool){
   if(i===5){reset();i=0}
   equip(i);wheel.hidden=true;document.getElementById('menu').style.visibility=''
   ctx.ui().command('play')
 }
 const paths=[
   'M5 12V7a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6l-4 7H9l-6-7a2 2 0 0 1 2-2z M9 7v4 M13 6v5 M17 8v3',
   'M2 5h20v5H11l-1 3H8l-1 6H2l2-9H2z M8 10v3 M2 8h20',
   'M3 21l6-6-1-3L18 2l4 4-10 10-3-1 M4 18l2 2',
   'M11 21C6 19 9 16 6 10 3 0 19-1 18 8c-2 7 1 15-7 13z M12 6v2l-5 5 M12 8l5 4',
   'M3 18l8-8V6l3-3 7 7-3 3h-4l-8 8z M12 5l7 7',
   'M4 10a8 8 0 1 1 1 7 M4 4v6h6'
 ]
 items.forEach((name,i)=>{
   const b=make('button','kit'+i,wheel),a=i*Math.PI/3
   b.style.left=(50+36*Math.sin(a))+'%';b.style.top=(50-36*Math.cos(a))+'%'
   b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'+(i+1)+'  '+name;b.onclick=()=>close(i)
 })
 function open(){
   if(!wheel.hidden){close();return}
   if(game.frozen||game.driving||ctx.uiMode()!=='play')return
   ctx.ui().pause('root');document.getElementById('menu').style.visibility='hidden'
   title.textContent=items[tool];wheel.hidden=false
 }
 let sound
 function impact(gun){
   if(!window.AudioContext)return
   sound??=new AudioContext()
   const a=sound.createBuffer(1,Math.round(sound.sampleRate*(gun?.22:.09)),sound.sampleRate),data=a.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-7*i/data.length)*ctx.settings.volume*(gun?.8:.13)
   const src=sound.createBufferSource();src.buffer=a;src.connect(sound.destination);src.start()
 }
 const blood=new T.MeshBasicMaterial({color:0x931f2b})
 const drops=Array.from({length:12},()=>{const m=part(new T.SphereGeometry(.026,6,4),blood,0,0,0,scene);m.visible=false;m.v=new T.Vector3();return m})
 function attack(kick=false){
   if(actionTime>0||game.driving||game.frozen||ctx.uiMode()!=='play')return
   const gun=!kick&&tool===1
   w.action=kick?'Kick_Right':gun?'Gun_Shoot':tool===2||tool===3?'Sword_Slash':'Punch_Right'
   actionTime=gun?.28:.57;flashTime=gun?.09:0;impact(gun)
   let target,range=gun?32:tool===2?2.45:1.8
   const dir=cam.getWorldDirection(new T.Vector3()),base=W.floor(w.x,w.z)
   for(const n of npcs.values()){
     const p=n.person.group.position,dx=p.x-w.x,dz=p.z-w.z,d=Math.hypot(dx,dz)
     if(n.dead||d>range||Math.abs(base-p.y)>.94)continue
     if(gun){
       const ray=new T.Ray(cam.position,dir)
       if(ray.distanceSqToSegment(p.clone().add(new T.Vector3(0,.23,0)),p.clone().add(new T.Vector3(0,1.64,0)))>.18)continue
     }else if(-dx*Math.sin(w.yaw)-dz*Math.cos(w.yaw)<d*.4)continue
     let blocked=false
     for(let l=.25;l<d-.35;l+=.18)if(W.blocked(w.x+dx*l/d,w.z+dz*l/d,.04,1.45)){blocked=true;break}
     if(!blocked){target=n;range=d}
   }
   if(!target&&!gun)return
   for(const n of npcs.values()){
     const p=n.person,pos=p.group.position
     if(n.dead||Math.abs(pos.y-base)>1.1||Math.hypot(pos.x-w.x,pos.z-w.z)>(target?Math.max(13,range+1):13))continue
     stop(p,true);p.clearPose();n.spotFor=null
     if(n===target){
       n.dead=true;p.play('Death',.08)
       if(p.actions.Death){p.current.setLoop(T.LoopOnce,1);p.current.clampWhenFinished=true}else p.group.rotation.x=-Math.PI/2
       for(const m of drops){
         m.visible=true;m.position.copy(pos);m.position.y+=1.08
         m.v.set(Math.random()*3-1.5,Math.random()*2,Math.random()*3-1.5);m.life=.44
       }
     }else{
       n.panic=5;n.goal=null;n.state='idle'
       const x=pos.x>40?35.2:49.5
       walkTo(n,base>2?x:27.2,base>2?-281.8:-280,()=>{n.timer=3})
       if(n.goal)p.play('Run')
     }
   }
   if(target)ctx.notice('Tools → Reset cast to restart the relay')
 }
 function key(code){
   if(code==='KeyQ')open()
   if(code==='KeyJ')attack()
   if(code==='KeyK')attack(true)
   if(code==='KeyB'){ctx.settings.speech=!ctx.settings.speech;window.speechSynthesis?.cancel();ctx.notice(!ctx.settings.speech?'Voices off':'Voices on')}
 }
 window.addEventListener('keydown',e=>{
   if(!wheel.hidden){
     e.stopImmediatePropagation();e.preventDefault()
     if(!e.repeat&&['Escape','KeyQ'].includes(e.code))close()
     if(/^Digit[1-6]$/.test(e.code))close(Number(e.key)-1)
   }else if(!e.repeat&&ctx.uiMode()==='play'&&!e.metaKey&&!e.ctrlKey)key(e.code)
 },true)
 window.addEventListener('mousedown',e=>{if(document.pointerLockElement&&e.button===0)attack()})
 function tick(dt){
   const active=ctx.uiMode()==='play'&&!game.driving
   objective.hidden=!active||Math.hypot(w.x-40,w.z+280)>75
   if(stage>0&&!finished&&ctx.uiMode()==='play')elapsed+=dt
   const text=(ctx.settings.playerName?ctx.settings.playerName+'   /   ':'')+'RELAY  '+String(round).padStart(2,'0')+(stage?'  ·  '+format(elapsed):'')+'   /   '+(finished?'Finished · Talk to Aisha to replay':goals[stage])
   if(goalText.textContent!==text)goalText.textContent=text
   route.hidden=game.frozen||objective.hidden||!ctx.settings.guidance
   if(!route.hidden)guide(stage,dt,arrow,label)
   for(const n of npcs.values())if(!home.has(n))home.set(n,n.person.group.position.clone())
   if(!active)dt=0
   actionTime-=dt;flashTime-=dt;if(actionTime<=0)w.action=null
   if(muzzle)muzzle.visible=flashTime>0
   aim.hidden=!active||game.frozen||tool!==1
   for(const m of drops)if(m.visible){m.position.addScaledVector(m.v,dt);m.v.y-=9*dt;m.life-=dt;m.visible=m.life>0}
   equipment.visible=active&&!game.frozen&&!!tool&&people.player.loaded
   lamp.visible=equipment.visible&&tool===4
   if(!equipment.visible)return
   equipment.quaternion.copy(cam.quaternion)
   if(people.player.group.visible){
     people.player.boneWorld('Wrist.R',equipment.position)
     if(tool===2||tool===3)equipment.rotateX(w.action?-1.9+actionTime*4:-.65)
   }else equipment.position.set(.185,-.16,-.45).applyQuaternion(cam.quaternion).add(cam.position)
   if(flashTime>0)equipment.rotateX(.13)
   lamp.position.copy(equipment.position);lamp.target.position.set(0,0,-6).applyQuaternion(cam.quaternion).add(cam.position)
 }
 return {tick,key,speak,reception,finish,language,
   translate(){return null},checkIn:()=>advance(1,'You are on the relay. Ten seconds by the windows, then three reps.')}
}
