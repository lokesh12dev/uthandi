import {installRestore} from './restore-people.js'
import {sandals} from './throws.js'
import {loadout} from './props.js?v=forge5'
import {voiceFor, recorded, playRecorded, stopRecorded} from './voices.js'
import {play as sfx} from './sfx.js?v=forge5'
import {guidance} from './guidance.js'
import * as T from 'three'

export function chapter(scene,W,ctx,people,npcs,stop,walkTo,check,stations){
 const game=ctx.game,w=game.walk,cam=ctx.camera
 const make=(tag,id,parent=document.body)=>{
   const el=document.createElement(tag);el.id=id;parent.append(el);return el
 }
 const objective=make('div','mission'),wheel=make('div','kit'),aim=make('div','reticle')
 wheel.hidden=objective.hidden=aim.hidden=true
 const missionHead=make('div','missionHead',objective)
 missionHead.innerHTML='<i class="m-diamond">◆</i><span>Main Mission</span>'
 const goalText=make('div','nextGoal',objective)
 const route=make('div','route',objective),arrow=make('span','bearing',route),label=make('span','destination',route)
 arrow.textContent='➤'
 const guide=guidance(W,w,stations)
 const kitPreview=make('div','kitPreview',wheel)
 const title=make('strong','kitTitle',wheel)
 const kitSub=make('span','kitSub',wheel)
 const items=['Hands','Pistol','Cricket Bat','Chappal','Torch','Reset Cast','Assault Rifle','SMG','Carbine','Shotgun']
 const itemMeta=['Unarmed','15 / ∞','Melee','∞ Throw','Light','Reset','30 / ∞','32 / ∞','30 / ∞','8 / ∞']
 let tool=0,stage=0,round=1,actionTime=0,flashTime=0
 let elapsed=0,finished=false,best=Infinity,record=false
 try{best=Number(localStorage.getItem('uthandi.best'))||Infinity}catch{}
 const format=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0')
 const goals=['Check in with Aisha · right of entry','Upstairs · 10 seconds on any treadmill','Complete 3 reps on a strength machine','Return to Aisha for the relay result']
 function language(){
   return 'English'
 }
 // Stable, distinct voice per character (see voices.js). Recorded clips from
 // the TTS pipeline take precedence over system speech when present.
 const assigned=new Map(),spokenAt=new Map()
 function speak(name,line,lang='en-IN',parts=null){
   if(!line||ctx.settings.speech===false)return
   const key=name+'|'+line,now=performance.now()
   // Reopening or navigating back must not restart the same sentence.
   if(spokenAt.get(key)&&now-spokenAt.get(key)<4500)return
   spokenAt.set(key,now)
   window.speechSynthesis?.cancel()
   if(recorded[key]){playRecorded([recorded[key]],ctx.settings.volume);return}
   const sentences=parts||line.split(/(?<=[.!?])\s+/).filter(Boolean)
   if(sentences.length>1&&sentences.every(s=>recorded[name+'|'+s])){
     playRecorded(sentences.map(s=>recorded[name+'|'+s]),ctx.settings.volume)
     return
   }
   const synth=window.speechSynthesis
   if(!synth)return
   stopRecorded()
   const available=synth.getVoices()
   const used=new Set([...assigned].filter(([k])=>k!==name).map(([,v])=>v.voice?.name))
   const v=voiceFor(name,lang,available,used)
   assigned.set(name,v)
   const u=new SpeechSynthesisUtterance(line)
   if(v.voice)u.voice=v.voice
   u.lang=v.voice?.lang||lang;u.rate=v.rate;u.pitch=v.pitch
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
 const kit=loadout(scene),equipment=kit.root
 const lamp=new T.SpotLight(0xffebce,0,12,.32,.52)
 scene.add(lamp,lamp.target)
 const projectile=sandals(scene,kit.shoe,W,npcs,target=>{
   resolveHit(target,false,false,3)
 })
 const ranged=i=>i===1||i>=6
 const loadoutLabel=make('div','heldItem')
 loadoutLabel.hidden=true
 let pending=null,hitTime=0,held=false,released=false,lastBloom=0
 function renderWeaponCard(i){
   loadoutLabel.innerHTML='<div class="w-sil"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg></div><div class="w-row"><span class="w-name">'+items[i]+'</span><b class="w-ammo">'+itemMeta[i]+'</b></div>'
 }
 let lastGun=1
 function equip(i){
   if(ranged(i))lastGun=i
   if(tool!==i){pending=null;w.action=null;actionTime=flashTime=0}
   held=released=false
   if(i!==tool&&ranged(i))sfx('draw')
   tool=i;w.armed=ranged(i)||i===3;w.weaponKind=i>=6?'rifle':i===1?'pistol':null
   if(!ranged(i))w.ads=false
   renderWeaponCard(i)
   const control=document.querySelector('#steps button')
   if(control&&!control.dataset.auto)control.textContent=i===3?'Throw':ranged(i)?'Fire':'Attack'
 }
 const home=new WeakMap()
 function disarm(){
   release();equip(0);projectile.clear();kit.clearEffects()
   pending=null;w.action=null;w.recoil=w.bloom=flashTime=actionTime=hitTime=0
   equipment.visible=false;lamp.intensity=0
   for(const fx of [...fxPool,...sparkPool,...drops])fx.visible=false
 }
 function reset(){
   disarm()
   ctx.crowd?.reset()
   ctx.powers?.reset()
   // Keep a solid surface below the player. The street directly beneath
   // a tower is inside its collision hull and cannot be a reset position.
   const roof=W.roofAt?.(w.x,w.z),ground=W.floor(w.x,w.z)
   w.air=w.roof=roof!=null&&ground+(w.air||0)>=roof-.001?roof-ground:0
   w.vy=0;game.keys.clear()
   for(const m of marks)m.visible=false
   ctx.traffic?.patrol.reset()
   for(const stain of stains)stain.visible=false
   for(const n of npcs.values()){
     const p=n.person,h=home.get(n)
     if(!h)continue
     stop(p,true);p.mixer.stopAllAction();p.current=null;p.clearPose()
     p.group.position.copy(h.position);p.yaw=h.yaw;p.group.rotation.set(0,h.yaw,0)
     p.setOpacity?.(1)
     Object.assign(n,{dead:false,landing:null,fall:false,corpseY:null,hp:100,stun:0,panic:0,fight:null,state:'idle',path:null,goal:null,seq:0,waitT:0,spotFor:null,station:null,timer:1+n.rng()*6})
   }
   projectile.clear();pending=null;w.action=null;flashTime=actionTime=hitTime=0
   for(const m of drops)m.visible=false
   stopRecorded();window.speechSynthesis?.cancel()
   check.done=false;stage=0;elapsed=0;finished=false
 }
 function close(i=tool){
   if(ctx.combat.bout&&!ctx.combat.bout.result&&i!==5)i=0
   if(i===5){reset();ctx.resetCombat();i=0}
   if(arguments.length)ctx.powers?.weaponMode()
   equip(i);wheel.hidden=true;document.getElementById('menu').style.visibility=''
   ctx.ui().command('play')
 }
 const challenge=make('button','challenge',wheel)
 challenge.textContent='Spar  /  T'
 challenge.onclick=()=>{close(0);projectile.clear();ctx.startBout()}
 const paths=[
   'M5 12V7a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6l-4 7H9l-6-7a2 2 0 0 1 2-2z M9 7v4 M13 6v5 M17 8v3',
   'M2 5h20v5H11l-1 3H8l-1 6H2l2-9H2z M8 10v3 M2 8h20',
   'M3 21l6-6-1-3L18 2l4 4-10 10-3-1 M4 18l2 2',
   'M11 21C6 19 9 16 6 10 3 0 19-1 18 8c-2 7 1 15-7 13z M12 6v2l-5 5 M12 8l5 4',
   'M3 18l8-8V6l3-3 7 7-3 3h-4l-8 8z M12 5l7 7',
   'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
   'M2 9h14l5-2v6l-6-1H6V9M10 12q0 5-4 6l3 2q4-3 4-8m2 0 1 5',
   'M3 9h15v4H3zM18 10h4v5l-4-3M7 13v7h3v-7m4 0 1 5',
   'M1 10h6V8h11v5H7v-3m12 0 3-2v7l-4-3M9 13l-1 5h3l1-5M11 8V5h5v3',
   'M1 8h16l5-1v7l-6-3H1zM6 11v3h7v-3'
 ]
 const images={1:'pistol',6:'ak47',7:'smg',8:'carbine',9:'shotgun'}
 const thumbnail=i=>'<img draggable="false" alt="" src="./assets/weapons/'+images[i]+'.png">'
 function setKitPreview(i){
   wheel.style.setProperty('--sector',i*36-18+'deg')
   kitPreview.innerHTML=images[i]?thumbnail(i):'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'
   title.textContent=items[i]
   kitSub.textContent=itemMeta[i]
 }
 items.forEach((name,i)=>{
   const b=make('button','kit'+i,wheel),a=i*2*Math.PI/items.length
   b.style.left=(50+39*Math.sin(a))+'%';b.style.top=(50-36*Math.cos(a))+'%'
   b.onpointerenter=b.onfocus=()=>setKitPreview(i)
   b.setAttribute('aria-label',name)
   b.innerHTML=(images[i]?thumbnail(i):'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="'+paths[i]+'"/></svg>')+'<span>'+((i+1)%10)+' · '+name+'</span>';b.onclick=()=>close(i)
 })
 const kitLegend=make('div','kitLegend',wheel)
 kitLegend.innerHTML='<span><kbd>Q</kbd>Weapon</span><span><kbd>1–0</kbd>Select</span><span><kbd>Esc</kbd>Close</span>'
 renderWeaponCard(0)
 function open(){
   if(!wheel.hidden){close();return}
   if(game.frozen||game.driving||ctx.uiMode()!=='play')return
   ctx.ui().pause('root');document.getElementById('menu').style.visibility='hidden'
   items.forEach((_,i)=>wheel.querySelector('#kit'+i).setAttribute('aria-pressed',String(i===tool)))
   setKitPreview(tool);wheel.hidden=false
 }
 function impact(gun,kick,hit){
   if(!gun&&hit)sfx(kick?'kick':tool===2?'bat':'punch')
   if(hit)sfx('hit')
 }
 // Reusable hit effects: additive flash puff + fiery directional metallic blade/bullet spark shower!
 const fxTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d')
   const gr=x.createRadialGradient(32,32,1,32,32,31);gr.addColorStop(0,'rgba(255,250,225,1)');gr.addColorStop(.32,'rgba(255,204,90,.92)');gr.addColorStop(1,'rgba(255,95,25,0)')
   x.fillStyle=gr;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})()
 const fxPool=Array.from({length:10},()=>{
   const m=new T.Mesh(new T.PlaneGeometry(.38,.38),new T.MeshBasicMaterial({map:fxTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
   m.visible=false;m.life=0;scene.add(m);return m
 })
 const sparkMat=new T.MeshBasicMaterial({color:0xffdf78,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const sparkGeo=new T.BoxGeometry(.022,.022,.22)
 const sparkPool=Array.from({length:48},()=>{
   const m=new T.Mesh(sparkGeo,sparkMat)
   m.visible=false;m.life=0;m.v=new T.Vector3();scene.add(m);return m
 })
 let fxNext=0,spNext=0
 function spawnFx(n,gun,head=false){
   const m=fxPool[fxNext++%fxPool.length],pos=n.person.group.position
   const hy=head?1.52:1.18
   m.visible=true;m.life=gun?.18:.28;m.scale.setScalar((gun?.9:1.25)*(head?1.3:1))
   m.position.set(pos.x+(Math.random()-.5)*.2,pos.y+hy+(Math.random()-.5)*.35,pos.z+(Math.random()-.5)*.2)
   m.material.rotation=Math.random()*Math.PI
   const count=gun?(head?24:14):20
   for(let i=0;i<count;i++){
     const s=sparkPool[spNext++%sparkPool.length]
     s.visible=true;s.life=.22+Math.random()*.28
     s.position.set(pos.x+(Math.random()-.5)*.18,pos.y+hy+(Math.random()-.5)*.32,pos.z+(Math.random()-.5)*.18)
     const ang=Math.random()*Math.PI*2,spd=(gun?5.5:4.0)+Math.random()*6.5
     s.v.set(Math.cos(ang)*spd,1.5+Math.random()*4.2,Math.sin(ang)*spd)
     s.lookAt(s.position.x+s.v.x,s.position.y+s.v.y,s.position.z+s.v.z)
     s.scale.set(1,1,.65+Math.random()*1.15)
   }
 }
 let stainIndex=0
 const stainMat=new T.MeshBasicMaterial({color:0x661422,transparent:true,opacity:.83,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const stains=Array.from({length:16},(_,i)=>{
   const shape=new T.Shape()
   for(let j=0;j<=48;j++){
     const a=j*Math.PI/24,r=.37+.042*Math.sin(5*a+i)+.018*Math.sin(13*a)
     shape[j?'lineTo':'moveTo'](r*Math.cos(a),r*.72*Math.sin(a))
   }
   const m=new T.Mesh(new T.ShapeGeometry(shape),stainMat)
   m.rotation.x=-Math.PI/2;m.rotation.z=i;m.visible=false;scene.add(m);return m
 })
 const blood=new T.MeshBasicMaterial({color:0x931f2b})
 const drops=Array.from({length:12},()=>{const m=new T.Mesh(new T.SphereGeometry(.026,6,4),blood);scene.add(m);m.visible=false;m.v=new T.Vector3();return m})
 function attack(kick=false){
   if(ctx.combat.down>0||actionTime>0||game.driving||game.frozen||ctx.uiMode()!=='play')return
   const gun=!kick&&ranged(tool)
   w.action=kick?'Kick_Right':gun?'Gun_Shoot':tool===2||tool===3?'Sword_Slash':'Punch_Right'
   w.strikeId=(w.strikeId||0)+1
   released=false
   actionTime=w.actionDuration=gun?(GUN_RATE[tool]??.17):kick?.66:tool===2?.62:.49
   flashTime=gun?.053:0
   if(gun){
     sfx(['rifle','smg','carbine','shotgun'][tool-6]||'pistol',{force:true})
     kit.spawnShell(tool)
     shoot()
   }else {sfx('swing');pending={kick,delay:actionTime*.41}}
 }
 // --- Ballistics: one reticle ray, one muzzle-to-impact tracer -------------
 const optic=make('div','aimOptic')
 optic.hidden=true
 optic.innerHTML='<svg viewBox="0 0 200 200" fill="none" aria-hidden="true"><circle cx="100" cy="100" r="79" stroke="#0b111a" stroke-width="4" opacity=".48"/><circle cx="100" cy="100" r="78" stroke="#effaff" opacity=".65"/><path d="M22 100h34m88 0h34M100 142v36M100 22v13M64 96v8m72-8v8m-40 12h8m-10 10h12" stroke="#fff" stroke-width="1.4"/><path d="M92 101l8-7 8 7" stroke="#80ffe1" stroke-width="2.5"/></svg>'
 const GUN_RATE={1:.17,6:.115,7:.085,8:.105,9:.55}
 const GUN_SPREAD={1:.006,6:.014,7:.010,8:.008,9:.052}
 const GUN_KICK={1:.011,6:.016,7:.007,8:.009,9:.028}
 const markGeo=new T.PlaneGeometry(.11,.11)
 const markMat=new T.MeshBasicMaterial({color:0x191512,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 const marks=Array.from({length:18},()=>{const m=new T.Mesh(markGeo,markMat);m.visible=false;scene.add(m);return m})
 let markNext=0
 const segA=new T.Vector3(),segB=new T.Vector3(),onRay=new T.Vector3(),onSeg=new T.Vector3()
 const _ray=new T.Ray(),_hitPt=new T.Vector3(),_impLook=new T.Vector3(),_impSpk=new T.Vector3()
 const _shOrig=new T.Vector3(),_shBase=new T.Vector3(),_shMuz=new T.Vector3(),_shDir=new T.Vector3(),_shRight=new T.Vector3(),_shUp=new T.Vector3(),_worldUp=new T.Vector3(0,1,0)
 function castRay(origin,dir,maxRange){
   _ray.set(origin,dir)
   let target=null,head=false,dist=maxRange
   const base=W.floor(w.x,w.z)
   for(const n of npcs.values()){
     if(n.dead)continue
     if(ctx.combat.bout&&!ctx.combat.bout.result&&ctx.combat.bout.n!==n)continue
     const p=n.person.group.position
     if(!w.flying&&Math.abs(base-p.y)>42)continue
     segA.set(p.x,p.y+.20,p.z);segB.set(p.x,p.y+1.72,p.z)
     if(_ray.distanceSqToSegment(segA,segB,onRay,onSeg)>.28*.28)continue
     const t=onRay.distanceTo(origin)
     if(t<dist){dist=t;target=n;head=onSeg.y>p.y+1.44}
   }
   // Fast adaptive wall march so 220m shots stay crisp with zero frame drops.
   const tc=target?.person.group.position
   let wall=Math.min(maxRange,dist)
   for(let l=.35;l<wall;l+=(l<24?.24:.75)){
     const px=origin.x+dir.x*l,py=origin.y+dir.y*l,pz=origin.z+dir.z*l
     if(!W.blocked(px,pz,.03,py-W.floor(px,pz)))continue
     if(tc&&Math.hypot(px-tc.x,pz-tc.z)<1.0)continue
     wall=l;break
   }
   if(wall<dist){target=null;head=false;dist=wall}
   const cruiser=ctx.traffic?.patrol?.trace?.(_ray,dist)
   if(cruiser){target=null;dist=cruiser.distance}
   return {unit:cruiser?.unit,target,head,dist,point:_hitPt.copy(origin).addScaledVector(dir,dist)}
 }
 function spawnImpact(point,dir){
   const m=marks[markNext++%marks.length]
   m.position.copy(point).addScaledVector(dir,-.012)
   m.lookAt(_impLook.copy(point).add(dir))
   m.rotation.z=Math.random()*Math.PI
   m.scale.setScalar(.55+Math.random()*.8)
   m.visible=true
   for(let i=0;i<6;i++){
     const s=sparkPool[spNext++%sparkPool.length]
     s.visible=true;s.life=.14+Math.random()*.2
     s.position.copy(point)
     const ang=Math.random()*Math.PI*2,spd=2+Math.random()*4
     _impSpk.set(Math.cos(ang)*spd,.6+Math.random()*2.2,Math.sin(ang)*spd)
     s.v.copy(dir).multiplyScalar(-1.2-Math.random()*1.6).add(_impSpk)
     s.lookAt(s.position.x+s.v.x,s.position.y+s.v.y,s.position.z+s.v.z)
     s.scale.set(.7,.7,.5+Math.random()*.7)
   }
 }
 function shoot(){
   _shOrig.copy(cam.position);cam.getWorldDirection(_shBase)
   kit.muzzleWorld(_shMuz)
   const pellets=tool===9?7:1
   const spread=(GUN_SPREAD[tool]??.008)*(1+(w.bloom||0)*1.8)*(w.ads&&tool!==9?.46:1)
   const hits=new Map()
   for(let i=0;i<pellets;i++){
     _shDir.copy(_shBase)
     if(pellets>1||spread>0){
       _shRight.crossVectors(_shDir,_worldUp)
       if(_shRight.lengthSq()<1e-6)_shRight.set(1,0,0)
       _shRight.normalize()
       _shUp.crossVectors(_shRight,_shDir).normalize()
       const ang=Math.random()*Math.PI*2,rad=Math.sqrt(Math.random())*spread
       _shDir.addScaledVector(_shRight,Math.cos(ang)*rad).addScaledVector(_shUp,Math.sin(ang)*rad).normalize()
     }
     const hit=castRay(_shOrig,_shDir,tool===9?85:tool===1?220:180)
     kit.spawnTracer(_shMuz,hit.point)
     if(hit.target){
       const rec=hits.get(hit.target)||{dmg:0,head:false}
       rec.dmg+=(tool===9?65:tool===1?240:([180,150,200,240][tool-6]??180))*(hit.head?1.8:1)
       rec.head||=hit.head
       hits.set(hit.target,rec)
     }else{
       if(hit.unit)ctx.traffic.patrol.damage(hit.unit,tool===9?60:tool===1?120:110)
       spawnImpact(hit.point,_shDir)
     }
   }
   for(const [n,rec] of hits)resolveHit(n,true,false,tool,{damage:Math.round(rec.dmg),head:rec.head})
   w.recoil=(w.recoil||0)+(GUN_KICK[tool]??.01)
   w.bloom=Math.min(1,(w.bloom||0)+(tool===9?.5:.22))
 }
 // The animated hips travel backwards from the feet. Reserve the landing
 // area, including the head, independently of the standing root.
 function settleCorpse(n){
   const p=n.person,g=p.group,pos=g.position,floor=W.floor(pos.x,pos.z)
   const others=[]
   for(const o of npcs.values()){
     if(o!==n&&o.dead&&o.landing&&Math.abs(o.corpseY-floor)<.6&&Math.hypot(o.person.group.position.x-pos.x,o.person.group.position.z-pos.z)<6)others.push(o)
   }
   let best=null,score=-Infinity
   for(let ring=0;ring<=4&&score<1.25;ring++){
     const count=ring?ring*6:1
     for(let j=0;j<count;j++){
       const x=pos.x+ring*.48*Math.cos(j*6.283/count),z=pos.z+ring*.48*Math.sin(j*6.283/count)
       if(Math.abs(W.floor(x,z)-floor)>.09||W.blocked(x,z,.24))continue
       for(let k=0;k<8;k+=2){
         const yaw=p.yaw+k*Math.PI/4,dx=-Math.sin(yaw),dz=-Math.cos(yaw)
         const cx=x+.66*dx,cz=z+.66*dz
         if(W.blocked(x+.6*dx,z+.6*dz,.33)||W.blocked(x+1.35*dx,z+1.35*dz,.33)||Math.abs(W.floor(x+1.35*dx,z+1.35*dz)-floor)>.09)continue
         let free=1.8
         for(const o of others){
           const q=o.person.group.position
           free=Math.min(free,Math.hypot(q.x-x,q.z-z),Math.hypot(o.landing.x-cx,o.landing.z-cz))
         }
         const value=free-ring*.04-Math.min(k,8-k)*.03
         if(value>score){best={x,z,cx,cz,yaw};score=value}
       }
     }
   }
   if(best){pos.set(best.x,floor,best.z);g.rotation.set(0,best.yaw,0)}
   n.landing={x:best?.cx??pos.x,z:best?.cz??pos.z}
   n.corpseY=W.floor(pos.x,pos.z)
   n.fall=true;n.fight=null
   if(!p.actions.Death)g.rotateX(-Math.PI/2)
 }
 const bounds=new T.Box3(),contactVertex=new T.Vector3()
 function contactHeight(root){
   // A full deformed AABB can skin tens of thousands of vertices. Probe
   // the final pose with a bounded sample per body part on phones.
   if(!matchMedia('(pointer:coarse)').matches)return bounds.setFromObject(root,true).min.y
   let low=Infinity
   root.traverseVisible(o=>{
     if(!o.isSkinnedMesh)return
     const count=o.geometry.attributes.position.count
     const stride=Math.max(1,Math.ceil(count/96))
     for(let i=0;i<count;i+=stride){
       o.getVertexPosition(i,contactVertex).applyMatrix4(o.matrixWorld)
       low=Math.min(low,contactVertex.y)
     }
   })
   return Number.isFinite(low)?low:bounds.setFromObject(root,true).min.y
 }
 function groundFalls(){
   // Skinning every vertex for the floor contact of a large group at once
   // stalls the frame. Finish the settled bodies over successive frames.
   let remaining=2
   for(const n of npcs.values()){
     if(!n.dead||!n.fall)continue
     const p=n.person,a=p.actions.Death
     if(a&&!a.paused&&a.time<a.getClip().duration-.001)continue
     p.group.updateMatrixWorld(true)
     const low=contactHeight(p.group)
     if(Number.isFinite(low))p.group.position.y+=n.corpseY+.012-low
     p.group.updateMatrixWorld(true)
     n.fall=false;sfx('fall')
     if(--remaining===0)break
   }
 }
 function strike(gun,kick){
   let target,range=gun?(tool===9?85:180):!kick&&tool===2?2.45:1.8
   cam.getWorldDirection(_shDir);const base=W.floor(w.x,w.z)
   if(gun)_ray.set(cam.position,_shDir)
   for(const n of npcs.values()){
     const p=n.person.group.position,dx=p.x-w.x,dz=p.z-w.z,d=Math.hypot(dx,dz)
     if(ctx.combat.bout&&!ctx.combat.bout.result&&ctx.combat.bout.n!==n)continue
     if(n.dead||d>range||Math.abs(base-p.y)>.94)continue
     if(gun){
       segA.set(p.x,p.y+.23,p.z);segB.set(p.x,p.y+1.64,p.z)
       if(_ray.distanceSqToSegment(segA,segB)>.18)continue
     }else if(-dx*Math.sin(w.yaw)-dz*Math.cos(w.yaw)<d*.4)continue
     // Target-aware obstruction: the target's own machine may wrap its body,
     // so collision samples next to the target do not count. Walls and other
     // equipment still block.
     let blocked=false
     for(let l=.25;l<d-.35;l+=.18){
       const bx=w.x+dx*l/d,bz=w.z+dz*l/d
       if(!W.blocked(bx,bz,.04,1.45))continue
       if(Math.hypot(bx-p.x,bz-p.z)<.92)continue
       blocked=true;break
     }
     if(!blocked){target=n;range=d}
   }
   resolveHit(target,gun,kick,tool)
 }
 function resolveHit(target,gun,kick,source,opts={}){
   const pos=target?.person.group.position
   const base=pos?W.floor(pos.x,pos.z):W.floor(w.x,w.z)
   const range=pos?Math.hypot(pos.x-w.x,pos.z-w.z):0
   if(source===3&&!kick)sfx('chappal')
   else if(!opts.electric)impact(gun,kick,!!target)
   if(target&&!ctx.combat.bout&&!opts.silent)ctx.traffic?.patrol.report(gun,!!target.isPolice)
   if(target){hitTime=.18;if(!opts.electric)spawnFx(target,gun,opts.head)}
   if(!target&&!gun)return
   let runner=0
   // Radius-based emotion & reaction contagion: gunfire startles 38m, melee 15m
   const alertRadius=gun?38:(target?Math.max(15,range+2):15)
   for(const n of opts.electric&&opts.silent?[target]:npcs.values()){
     const p=n.person,pos=p.group.position
     if(n.dead||n!==target&&(Math.abs(pos.y-base)>1.1||Math.hypot(pos.x-w.x,pos.z-w.z)>alertRadius))continue
     if(n!==target&&((ctx.combat.bout&&!ctx.combat.bout.result)||n.panic>0||n.fight))continue
     stop(p,true);p.clearPose();n.spotFor=null
     n.goal=n.path=n.station=null;n.state='idle';n.stun=0
     if(n===target){
       const damage=opts.damage??(gun?([180,150,200,240][source-6]??200):kick?50:source===2?65:source===3?20:35)
       n.hp=Math.max(0,n.hp-damage)
     }
     if(n===target&&n.hp===0){
       n.dead=true;n.panic=0;n.mood='down'
       if(!gun)ctx.combat.wins++
       p.play('Death',.08)
       if(p.actions.Death){p.current.setLoop(T.LoopOnce,1);p.current.clampWhenFinished=true}else p.group.rotation.x=-Math.PI/2
       settleCorpse(n)
       if(gun&&!opts.electric&&!ctx.combat.bout){
         const m=stains[stainIndex++%stains.length]
         m.visible=true;m.age=0;m.scale.setScalar(.01)
         m.position.set(n.landing.x,n.corpseY+.014,n.landing.z)
       }
       if(!opts.electric&&!ctx.combat.bout)for(const m of drops){
         m.visible=true;m.position.copy(pos);m.position.y+=1.08
         m.v.set(Math.random()*3-1.5,Math.random()*2,Math.random()*3-1.5);m.life=.44
       }
     }else{
       const brave=n.isCrowd&&((n.persona?.temper==='brave'||n.persona?.temper==='angry')||n.persona?.skill>.68)
       n.mood=n===target?'angry':brave?'angry':'scared'
       n.panic=brave?0:(gun?9:5);n.goal=null;n.state='idle'
       const i=runner++
       const x=pos.x>40?35.2+i%4*1.38:49.5-i%4*1.38
       if(!n.isCrowd)walkTo(n,base>2?x:27.2+i%2,base>2?-281.75+Math.floor(i/4)*.51:-280+i*.4,()=>{n.timer=3})
       if(n===target){
         n.stun=.38
         p.play(kick?'HitRecieve_2':'HitRecieve',.045)
         ctx.alertNpc(n,true)
       }else{
         if(brave&&n.isCrowd){
           n.startle=.22;p.play('Wave',.06)
           ctx.alertNpc(n,false)
         }else if(n.isCrowd){
           n.startle=.38;p.play('HitRecieve',.06)
         }else{
           if(n.goal)p.play('Run')
           ctx.alertNpc(n,false)
         }
       }
     }
   }
   if(target&&!opts.electric&&!ctx.combat.bout)ctx.notice(target.dead?(target.id==='receptionist'?'Restore People · Backspace':target.person.name.split(' ')[0]+' · Down'):target.person.name.split(' ')[0]+' · '+target.hp+' HP')
 }
 function key(code){
   // Powers may claim the attack key (shield throw, heat vision) first.
   if(ctx.powers?.wheelVisible||ctx.combat.down>0)return
   if(code==='KeyJ'&&ctx.powers?.handleAttackKey?.())return
   if(code==='KeyQ')open()
   if(code==='KeyT'&&!game.frozen&&!game.driving){ctx.powers?.weaponMode();projectile.clear();equip(0);ctx.startBout()}
   if(code==='KeyJ'){
     held=ctx.uiMode()==='play'&&!game.frozen&&!game.driving&&tool>=6&&tool<=8
     attack()
   }
   if(code==='KeyK')attack(true)
   if(code==='KeyB'){ctx.settings.speech=!ctx.settings.speech;stopRecorded();window.speechSynthesis?.cancel();ctx.notice(!ctx.settings.speech?'Voices off':'Voices on')}
 }
 window.addEventListener('keydown',e=>{
   if(ctx.powers?.wheelVisible||/^(INPUT|TEXTAREA)$/.test(e.target?.tagName))return
   if(!wheel.hidden){
     e.stopImmediatePropagation();e.preventDefault()
     if(!e.repeat&&['Escape','KeyQ'].includes(e.code))close()
     if(/^Digit[0-9]$/.test(e.code))close((Number(e.code.slice(-1))+9)%10)
   }else if(!e.repeat&&ctx.uiMode()==='play'&&!e.metaKey&&!e.ctrlKey)key(e.code)
 },true)
 window.addEventListener('mousedown',e=>{
   if(e.button===2&&ranged(tool)&&ctx.uiMode()==='play'&&!game.driving&&!game.frozen)w.ads=true
   if(document.pointerLockElement&&e.button===0)key('KeyJ')
 })
 function releaseTrigger(){held=false;ctx.powers?.releaseAttack()}
 function release(){releaseTrigger();w.ads=false}
 window.addEventListener('keyup',e=>{if(e.code==='KeyJ')releaseTrigger()})
 window.addEventListener('mouseup',e=>{
   if(e.button===0)releaseTrigger()
   if(e.button===2)w.ads=false
 })
 window.addEventListener('blur',release)
 document.addEventListener('pointerlockchange',release)
 const syncRestore=installRestore(ctx,W,npcs,home,()=>{
   for(const stain of stains)stain.visible=false
   for(const drop of drops)drop.visible=false
 })
 function tick(dt){
   syncRestore()
   groundFalls()
   for(const m of stains)if(m.visible&&m.age<2){
     m.age+=dt;m.scale.setScalar(1-Math.exp(-2*m.age))
   }
   const active=ctx.uiMode()==='play'&&!game.driving
   objective.hidden=!active||w.flying||!!w.roof||Math.hypot(w.x-40,w.z+280)>75
   if(!ctx.combat.bout&&stage>0&&!finished&&!npcs.get('receptionist')?.dead&&ctx.uiMode()==='play')elapsed+=dt
   const desk=npcs.get('receptionist')
   const recovery=ctx.fightCue()||(desk?.dead?'Relay paused · Restore People (Backspace)':desk?.panic>0?'Wait for Aisha to return to reception':'')
   const text=recovery||(ctx.settings.playerName?ctx.settings.playerName+'   /   ':'')+'RELAY  '+String(round).padStart(2,'0')+(stage?'  ·  '+format(elapsed):'')+'   /   '+(finished?'Finished · Talk to Aisha to replay':goals[stage])
   if(goalText.textContent!==text)goalText.textContent=text
   route.hidden=!!recovery||game.frozen||objective.hidden||!ctx.settings.guidance
   if(!route.hidden)guide(stage,dt,arrow,label)
   for(const n of npcs.values())if(!home.has(n))home.set(n,{position:n.person.group.position.clone(),yaw:n.person.yaw})
   loadoutLabel.hidden=!active||!tool||game.frozen
   if(!active||game.frozen)release()
   if(!active)dt=0
   projectile.update(dt)
   kit.tickFx(dt,(x,z)=>W.floor(x,z))
   actionTime-=dt;flashTime-=dt;if(actionTime<=0)w.action=null
   // Recoil and crosshair bloom recover smoothly; never a hard snap.
   w.recoil=(w.recoil||0)*Math.exp(-8*dt)
   w.bloom=Math.max(0,(w.bloom||0)-dt*1.6)
   if(game.frozen||game.driving){pending=null;actionTime=flashTime=0;w.action=null}
   hitTime-=dt
   if(held&&actionTime<=0){
     const overdue=Math.min(.09,-actionTime)
     attack()
     if(w.action)actionTime-=overdue
   }
   if(!w.action)released=false
   if(pending&&(pending.delay-=dt)<=0){
     if(tool===3&&!pending.kick){
       projectile.launch(equipment.position,equipment.quaternion,cam);released=true
     }else strike(false,pending.kick)
     pending=null
   }
   aim.hidden=!active||game.frozen||(!w.armed&&hitTime<=0)
   optic.hidden=aim.hidden||!w.ads||!ranged(tool)||game.driving
   aim.classList.toggle('scoped',!optic.hidden)
   aim.classList.toggle('hit',hitTime>0)
   const bloomScale=(.78+(w.bloom||0)*1.5)*(w.ads?.6:1)
   if(Math.abs(bloomScale-(lastBloom||0))>.01){
     lastBloom=bloomScale
     aim.style.transform=`translate(-50%,-50%) scale(${bloomScale.toFixed(3)})`
   }
   for(const m of fxPool)if(m.visible){
     m.life-=dt;m.scale.multiplyScalar(1+dt*6);m.material.opacity=Math.max(0,m.life*4);m.visible=m.life>0
   }
   for(const s of sparkPool)if(s.visible){
     s.life-=dt;s.position.addScaledVector(s.v,dt);s.v.y-=14*dt;s.lookAt(s.position.x+s.v.x,s.position.y+s.v.y,s.position.z+s.v.z);s.visible=s.life>0
   }
   for(const m of drops)if(m.visible){m.position.addScaledVector(m.v,dt);m.v.y-=9*dt;m.life-=dt;m.visible=m.life>0}
   const kick=w.action==='Kick_Right',first=!people.player.group.visible
   equipment.visible=active&&!game.frozen&&people.player.loaded&&(first?!!w.action||!!tool:!!tool&&!kick)
   lamp.intensity=equipment.visible&&tool===4&&!kick?38:0
   if(!equipment.visible){kit.syncLight();return}
   const phase=w.action?1-Math.max(0,actionTime)/w.actionDuration:0
   const recoil=w.action==='Gun_Shoot'?Math.max(0,1-phase*1.9):0
   const swing=w.action&&!recoil&&w.action!=='Gun_Shoot'?Math.sin(Math.PI*phase):0
   kit.update(tool,first,kick,recoil,flashTime>0,released)
   equipment.quaternion.copy(cam.quaternion)
   const ads=!!w.ads&&ranged(tool)
   if(!first){
     people.player.boneWorld('Wrist.R',equipment.position)
     if(ranged(tool)){
       // Keep barrel parallel to aim line, seated tightly in the right palm
       equipment.position.y-=.015
       equipment.rotateX(-.01+.045*recoil)
     }else if(tool===2||tool===3)equipment.rotateX(-.38-1.78*swing)
   }else{
     if(ads){
       // True center-line Aim Down Sights bringing iron sights / rail directly behind crosshair
       const sightY=tool===1?-.088:tool===6?-.124:tool===7?-.116:tool===8?-.136:-.082
       const sightZ=tool===1?-.285:tool>=6?-.36:-.33
       equipment.position.set(0,sightY,sightZ+.038*recoil)
     }else{
       equipment.position.set(.167-.092*swing,-.175+.079*swing,-.395-.24*swing+.044*recoil)
       if(tool>=6)equipment.position.set(.148,-.195,-.455+.038*recoil)
       if(kick)equipment.position.set(.105,-.48+.37*swing,-.38-.37*swing)
     }
     equipment.position.applyQuaternion(cam.quaternion).add(cam.position)
     if(!ads&&ranged(tool))equipment.rotateY(tool>=6?.07:.09)
     if(tool===2||tool===3){
       equipment.rotateZ(-.32+.82*swing)
       equipment.rotateX((tool===2?-.98:-.36)-1.1*swing)
     }
   }
   if(recoil)equipment.rotateX((ads?.06:tool>=6?.11:.19)*recoil)
   kit.syncLight()
   lamp.position.copy(equipment.position);lamp.target.position.set(0,0,-6).applyQuaternion(cam.quaternion).add(cam.position)
 }
 return {tick,key,release,releaseTrigger,disarm,
   quickGun(){
     if(game.frozen||game.driving||ctx.combat.down||ctx.uiMode()!=='play'||(ctx.combat.bout&&!ctx.combat.bout.result))return
     ctx.powers?.weaponMode()
     equip(lastGun)
   },
   holster(){const slot=tool;release();equip(0);return slot},
   restore(slot){if(!tool&&!ctx.combat.down&&!game.driving&&!game.frozen)equip(slot)},
   hit:resolveHit,speak,reception,finish,language,stopSpeech(){stopRecorded();window.speechSynthesis?.cancel()},
   translate(){return null},checkIn:()=>advance(1,'You are on the relay. Ten seconds by the windows, then three reps.'),
   getGoal:()=>stage===0?{x:28.5,z:-276.1,label:'Reception'}:stage===1?{x:52.2,z:-280,label:'Cardio'}:stage===2?{x:43.5,z:-278.5,label:'Strength'}:{x:28.5,z:-276.1,label:'Aisha'}}
}
