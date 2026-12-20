import {clubRadio} from './radio.js?v=forge5'
import {dressClub} from './club.js?v=forge5'
import {createStreetCrowd} from './crowd.js?v=forge5'
import {loadPBRMaterial, placePH, approachRooms, waitAssetsReady} from './assets3d.js?v=forge5'
import {makeEquipmentBuilders} from './equipment.js?v=forge5'
import {ATHLETES} from './relay-cast.js'
import {TOPICS,opening,SPEAKERS,topicLabel} from './dialogue.js?v=en3'
import {play as sfx,setVolume} from './sfx.js?v=forge5'
import {loadRecorded} from './voices.js'
import {chapter} from './chapter.js?v=forge5'
import {createPowers} from './powers.js?v=forge5'
import * as T from 'three'
import {PI,sin,cos,abs,min,max,clamp,mix,angle} from './atlas.js'
import {E} from './ground.js?v=forge5'
import {Person,createPeople,CAST,makeDumbbell,makeBarbell} from './people.js?v=forge5'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Body Mechanics destination inside the Forge world.
// Site: east of the main road at (40,-280), flat ground (height ~0), no
// existing buildings/trees inside 70 m. One unit = one metre.
export const SITE={
 x0:26,x1:54,z0:-288,z1:-272,cx:40,cz:-280,
 groundY:.02,upperY:3.62,
 lot:{x0:9,x1:26,z0:-293,z1:-267},
 stair:{x0:30,x1:43,z0:-287.4,z1:-285.6},
 door:{x:26,z:-280,gap:3.2},
 desk:{x:28.5,z:-274.8},
 lift:{x0:31.8,x1:34.05,z0:-283.6,z1:-281.2,cx:32.92,cz:-282.4},
}
let liftY=.02, landing=0
let doorOpen01=0 // 0 closed .. 1 open (foot traffic only)
export function floorYAt(x,z){
 const s=SITE
 if(x>=23.35&&x<26.8&&Math.abs(z+280)<1.8){
   if(x<23.85)return .105
   if(x<24.35)return .19
   if(x<=26)return .275
   return mix(.275,.02,(x-26)/.8)
 }
 if(x<s.x0||x>s.x1||z<s.z0||z>s.z1)return null
 const L=s.lift
 if(x>=L.x0&&x<=L.x1&&z>=L.z0&&z<=L.z1)return liftY
 const st=s.stair
 if(x>=st.x0&&x<=st.x1&&z>=st.z0&&z<=st.z1)return mix(s.groundY,s.upperY,(x-st.x0)/(st.x1-st.x0))
 return x>=34?s.upperY:s.groundY
}
const inLot=(x,z)=>x>=SITE.lot.x0&&x<=SITE.lot.x1&&z>=SITE.lot.z0&&z<=SITE.lot.z1

// Synchronous site registration: collision, floors, trees. Must run before
// flora/architecture creation (game.js) so the world generators see the gym.
export function registerSite(W){
 // Heights are world coordinates from the campus meshes below. Keep
 // indoor floors independent so street traffic and NPCs never snap up.
 const roofs=new Map()
 const roofKey=(x,z)=>Math.floor(x/32)+Math.floor(z/32)*256
 for(const b of W.buildings||[]){
   if(!['tower','apartment','office','shop'].includes(b.type))continue
   const r=Math.hypot(b.w,b.d)/2+1
   const data={b,c:cos(b.yaw),s:sin(b.yaw)}
   for(let i=Math.floor((b.x-r)/32);i<=Math.floor((b.x+r)/32);i++){
     for(let j=Math.floor((b.z-r)/32);j<=Math.floor((b.z+r)/32);j++){
       const k=i+j*256
       if(!roofs.has(k))roofs.set(k,[])
       roofs.get(k).push(data)
     }
   }
 }
 function cityDeck(x,z){
   const cell=roofs.get(roofKey(x,z))
   if(!cell)return null
   let height=null
   for(const {b,c,s} of cell){
     const X=(x-b.x)*c-(z-b.z)*s,Z=(x-b.x)*s+(z-b.z)*c
     if(Math.abs(X)>b.w*.5+.09||Math.abs(Z)>b.d*.5+.09)continue
     const deck=b.deck
     let y=b.y+b.h+.051
     if(deck&&Math.abs(X-deck.x)<deck.pentW/2+.12&&Math.abs(Z-deck.z)<deck.pentD/2+.12)y+=deck.pentH+.086
     if(deck&&Math.abs(X+deck.x)<b.w*.103&&Math.abs(Z+deck.z)<b.d*.153)y+=1.101
     height=Math.max(height??-Infinity,y)
   }
   return height
 }
 W.roofAt=(x,z)=>{
   if(Math.abs(x-25.9)<.78&&Math.abs(z+280)<8.75)return 11.5
   if(Math.abs(x-40)<=14&&Math.abs(z+280)<=8){
     if(Math.abs(x-34)<1.1&&Math.abs(z+284)<.7||Math.abs(x-46)<1.1&&Math.abs(z+276)<.7)return 8.63
     if(Math.hypot(x-50,z+284)<.3)return 8.65
     return 7.64
   }
   if(Math.abs(x-39)<=7.5&&Math.abs(Math.abs(z+280)-26)<=5.775)return 5.1
   return cityDeck(x,z)
 }
 const origFloor=W.floor,origLand=W.land,origBlocked=W.blocked
 const extras=[] // upper-level-only obstacles (railings, columns), checked by floor height
 W.floor=(x,z)=>{const y=floorYAt(x,z);return y===null?origFloor(x,z):y}
 W.land=(x,z)=>{
   if(inLot(x,z))return 'gravel'
   if(floorYAt(x,z)!==null)return 'city'
   return origLand(x,z)
 }
 const origPlant=W.plant
 const inNeighbour=(x,z)=>x>20&&x<54&&((z>-319&&z<-295)||(z>-265&&z<-241))
 const inPrecinct=(x,z)=>x>12&&x<64&&z>-320&&z<-240
 W.plant=(x,z)=>(floorYAt(x,z)!==null||inLot(x,z)||inNeighbour(x,z)||inPrecinct(x,z))?0:origPlant(x,z)
 W.blocked=(x,z,r=.31,y=0)=>{
   if(y>1&&z< -317){
     const deck=cityDeck(x,z)
     if(deck!==null)return W.floor(x,z)+y<deck-.001
   }
   if(y>0&&inPrecinct(x,z)){
     const h=W.floor(x,z)+y,roof=W.roofAt(x,z)
     if(roof!==null){
       if(h>=roof-.001)return false
       if(h>=(roof<=5.1?4.86:6.96))return true
     }
   }
   // Custom door, lift and railing tests are horizontal only. Above the
   // roof, use height-aware world collisions instead.
   if(y>0&&y+W.floor(x,z)>7.7&&inPrecinct(x,z))return origBlocked(x,z,r,y)
   if(Math.hypot(x-20,z+287.6)<r+.2||Math.hypot(x-21,z+272.7)<r+.2||Math.hypot(x-20.2,z+292.4)<r+.2)return true
   if(doorOpen01<.6&&r>.6&&x>25.55&&x<26.45&&z>-281.7&&z<-278.3)return true // closed doors block vehicles, never snag pedestrians
   if(z>-283.6 && z<-281.2){
     if(Math.abs(x-31.8)<r+.03 && landing!==0)return true
     if(Math.abs(x-34.05)<r+.03 && (landing!==1||Math.abs(z+282.4)>.55-r))return true
   }
   if(x>30.35&&x<42.9&&Math.abs(z+285.55)<.06+r)return true
   if(x>30.35&&x<43&&z<-287.38&&z>-288)return true
   if(origBlocked(x,z,r,y))return true
   const fy=floorYAt(x,z)
   if(fy!==null&&fy>3){
     for(const o of extras){
       const dx=x-o.x,dz=z-o.z
       const a=max(0,abs(dx*o.c-dz*o.s)-o.w),b=max(0,abs(dx*o.s+dz*o.c)-o.d)
       if(a*a+b*b<r*r)return true
     }
   }
   return false
 }
 const wall=(x,z,w,d,h=8,yaw=0)=>W.block(x,z,w,d,yaw,h)
 const s=SITE
 // Exterior walls with a 3.2 m entrance gap in the west wall (z -281.6..-278.4).
 wall(s.x0,-284.8,.35,6.4); wall(s.x0,-275.2,.35,6.4)
 wall(s.x1,-280,.35,16)
 wall(40,s.z0,28,.35); wall(40,s.z1,28,.35)
 // Lobby east wall above/under the slab edge (stair strip stays open).
wall(34,-284.55,.35,2.1,3.62);wall(34,-276.85,.35,8.9,3.62)
 // lift shaft walls (west door gap z-282.9..-281.9)
 wall(32.95,-283.6,2.4,.3,7.2);wall(32.95,-281.2,2.4,.3,7.2)
 wall(31.8,-283.25,.3,.7,7.2);wall(31.8,-281.55,.3,.7,7.2)
 // Reception desk.
 wall(s.desk.x,s.desk.z,5.2,1.05,1.15)
 // Neighbouring commercial units along the same roadside strip.
 for(const z of [-306,-254]){
   wall(46.4,z,.25,11,5)
   for(const k of [-1,1]){
     wall(39,z+k*5.4,15,.22,5)
     wall(31.5,z+k*3.24,.31,4.36,5)
   }
 }
 // Upper-only obstacles.
 const up=(x,z,w,d)=>extras.push({x,z,w:w/2,d:d/2,c:cos(0),s:sin(0)})
 up(37.75,-285.5,7.5,.18)      // stairwell railing (north edge of hole, ends at stair exit)
 up(34,-284.35,.18,1.7);up(34,-276.85,.18,8.9) // mezzanine railing, gap at lift door
 for(const [x,z] of [[40,-284],[48,-284],[40,-276],[48,-276]])up(x,z,.5,.5)
 // Street trees on the lot edges (picked up by createFlora).
 // (no decorative trees: original site was empty; roadside flora remains)
 return {extras}
}

// ---------- procedural canvas textures ----------
function seeded(seed){let x=seed|0;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)}
function canvasTex(w,h,draw,rx=1,ry=1){
 const c=document.createElement('canvas')
 const scale=matchMedia('(pointer:coarse)').matches?Math.min(1,768/Math.max(w,h)):1
 c.width=Math.ceil(w*scale);c.height=Math.ceil(h*scale)
 const pen=c.getContext('2d');pen.scale(scale,scale)
 draw(pen,w,h)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4
 return t
}
function woodTexture(){
 return canvasTex(512,512,(g,w,h)=>{
  const r=seeded(77)
  g.fillStyle='#5d3d24';g.fillRect(0,0,w,h)
  const rows=8
  for(let i=0;i<rows;i++){
    const y=i*h/rows, tone=.82+r()*.36
    g.fillStyle=`rgb(${Math.round(108*tone)},${Math.round(72*tone)},${Math.round(42*tone)})`
    g.fillRect(0,y,w,h/rows-2)
    g.fillStyle='rgba(30,18,8,.55)';g.fillRect(0,y+h/rows-2,w,2)
    for(let k=0;k<26;k++){
      g.strokeStyle=`rgba(50,30,12,${.08+r()*.15})`;g.beginPath()
      const yy=y+r()*h/rows;g.moveTo(0,yy);g.bezierCurveTo(w*.3,yy+r()*4-2,w*.7,yy+r()*4-2,w,yy);g.stroke()
    }
    const jx=r()*w;g.fillStyle='rgba(30,18,8,.5)';g.fillRect(jx,y,2,h/rows-2)
  }
 },6,4)
}
function marbleTexture(){
 return canvasTex(512,256,(g,w,h)=>{
  const r=seeded(41)
  g.fillStyle='#e9e7e2';g.fillRect(0,0,w,h)
  for(let i=0;i<26;i++){
    g.strokeStyle=`rgba(120,124,128,${.12+r()*.25})`;g.lineWidth=.6+r()*1.8;g.beginPath()
    let x=r()*w,y=r()*h;g.moveTo(x,y)
    for(let k=0;k<5;k++){x+=(r()-.3)*170;y+=(r()-.5)*60;g.lineTo(x,y)}
    g.stroke()
  }
 })
}
function posterTexture(title,sub,c1,c2){
 return canvasTex(512,720,(g,w,h)=>{
  const street=title==='GYM'
  g.fillStyle=street?'#ffdc45':'#141d23';g.fillRect(0,0,w,h)
  g.save();g.translate(0,406);g.rotate(-.28)
  g.fillStyle=c2;g.fillRect(-200,0,900,320)
  g.fillStyle='#fff2';for(let i=0;i<11;i++)g.fillRect(30+i*42,0,18,320)
  g.restore()
  g.fillStyle=street?'#181a20':'#ffcc3e';g.font='900 31px Arial'
  g.fillText('BM   /   UTHANDI',34,63)
  g.fillRect(34,89,444,4)
  g.fillStyle=street?'#c02723':'white';g.font='italic 900 '+(street?166:108)+'px Arial'
  title.split('\n').forEach((line,i)=>g.fillText(line,28,street?290:222+i*110,w-58))
  g.save();g.translate(256,493);g.rotate(-.28)
  g.fillStyle='white';g.fillRect(-200,-9,400,18)
  for(const d of [-1,1])for(let i=0;i<3;i++)g.fillRect(d*(112+i*30)-12,-85+i*20,24,170-i*40)
  g.restore()
  g.fillStyle='#101a1f';g.fillRect(0,620,w,100)
  g.font='900 42px Arial';g.fillStyle='#fff';g.fillText(sub.replace(/\n/g," "),30,686,w-60)
 })
}
function tvTexture(){
 return canvasTex(1024,576,(g,w,h)=>{
  g.fillStyle='#0a1420';g.fillRect(0,0,w,h)
  const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'rgba(247,209,23,.25)');gr.addColorStop(1,'rgba(247,209,23,0)')
  g.fillStyle=gr;g.fillRect(0,0,w,h)
  g.fillStyle='#fff';g.textAlign='center';g.font='900 130px Arial';g.fillText('BODY MECHANICS',w/2,h*.48,w-82)
  g.font='600 54px Arial';g.fillStyle='#f7d117';g.fillText('MORE THAN A GYM',w/2,h*.66)
 })
}
function shutterTexture(){
 return canvasTex(256,512,(g,w,h)=>{
  g.fillStyle='#2e8b6e';g.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=26){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,y,w,5);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,y+5,w,4)}
  g.fillStyle='rgba(255,255,255,.85)';g.textAlign='center';g.font='700 52px Arial';g.fillText('Fresh',w/2,h*.55)
 })
}

// ---------- mesh helpers ----------
const std=(color,rough=.85,metal=0,map=null,extra={})=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,map,...extra})
function box(parent,w,h,d,mat,x,y,z,ry=0){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
 m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true
 parent.add(m);return m
}
function plane(parent,w,h,mat,x,y,z,rx=0,ry=0){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 m.position.set(x,y,z);m.rotation.set(rx,ry,0);m.receiveShadow=true
 parent.add(m);return m
}
function cyl(parent,rt,rb,h,mat,x,y,z,seg=14){
 const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg),mat)
 m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true
 parent.add(m);return m
}

export function createGym(scene,W,ctx){
 const s=SITE,g=new T.Group();g.name='BodyMechanics';scene.add(g)
 const DBG=new URLSearchParams(location.search).has('debug')
 let gameNow=0 // game time, so cooldowns pause with the game and tests advance them
 // Player vitals + NPC confrontation state. NPC damage is applied at the
 // animation contact event, never on a decision or a key press.
 const combat={hp:100,max:100,block:false,lastHit:-99,down:0,shake:0,attackers:0,wins:0,losses:0}
 const vitals=document.createElement('div');vitals.id='gymVitals';vitals.hidden=true
 vitals.innerHTML='<div class="hp"><i></i></div><span></span>'
 document.body.append(vitals)
 const hurt=document.createElement('div');hurt.id='gymHurt';document.body.append(hurt)
 window.addEventListener('mousedown',e=>{if(e.button===2&&!ctx.game.walk.armed)combat.block=true},true)
 window.addEventListener('mouseup',e=>{if(e.button===2)combat.block=false},true)
 window.addEventListener('blur',()=>{combat.block=false})
 window.addEventListener('keydown',e=>{if(e.code==='KeyG')combat.block=true})
 window.addEventListener('keyup',e=>{if(e.code==='KeyG')combat.block=false})
 window.addEventListener('contextmenu',e=>{if(document.pointerLockElement)e.preventDefault()})
 function setVitals(){
   const show=combat.hp<combat.max||combat.attackers>0
   vitals.hidden=!show
   if(!show){hurt.style.opacity=0;return}
   vitals.querySelector('i').style.width=(100*combat.hp/combat.max).toFixed(1)+'%'
   vitals.querySelector('span').textContent=Math.round(combat.hp)+' HP'+(combat.block?' \u00b7 guard':'')
   vitals.classList.toggle('blocking',combat.block)
   hurt.style.opacity=Math.max(0,Math.min(.55,(gameNow-combat.lastHit<.4?(1-(gameNow-combat.lastHit)/.4)*.55:0)+combat.down*.1))
 }
 function hurtPlayer(dmg,kick){
   if(combat.down>0||ctx.game.driving||people.exerciseActive||dialogue)return
   // Short post-hit grace so a burst can never stack-delete the player in one frame.
   if(gameNow-combat.lastHit<.22)return
   const dealt=combat.block?Math.max(2,Math.round(dmg*.25)):dmg
   combat.hp=Math.max(0,combat.hp-dealt)
   combat.lastHit=gameNow
   combat.shake=.22
   sfx(combat.block?'hit':kick?'kick':'punch')
   if(combat.hp===0){
     combat.down=3;combat.block=false;combat.losses++;combat.bout=null;ctx.game.setFrozen(true);sfx('fall')
     ctx.traffic?.patrol.reset()
     powers.reset();story.disarm();ctx.game.keys.clear()
     Object.assign(ctx.game.walk,{speed:0,air:0,roof:0,vy:0,forward:0,side:0})
     for(const n of npcs.values())n.fight=null
     ctx.notice('You went down \u00b7 back at the entrance')
   }
 }
 ctx.combat=combat
 ctx.resetCombat=()=>{Object.assign(combat,{hp:100,block:false,down:0,shake:0,lastHit:-99,attackers:0,bout:null});ctx.game.setFrozen(false)}
 const rounds=[
   ['trainerDev','Dev','Keep your hands up. I’ll lead with a jab.'],
   ['trainerMira','Mira','I saw that counter. Watch my feet this time.'],
   ['memberVikram','Vikram','Last bell. Let’s see what you’ve got left.']
 ]
 function nextRound(index){
   const [id,name,line]=rounds[index]
   const n=npcs.get(id),p=n.person
   ctx.game.setWalk(44,-280,0,0)
   stopExercise(p,true)
   Object.assign(n,{goal:null,path:null,fight:null,panic:0,stun:0,station:null,state:'idle'})
   p.group.position.set(44,3.62,-283.4);p.yaw=0;p.group.rotation.set(0,0,0)
   p.clearPose();alertNpc(n,true)
   n.fight.kick=index===1;n.fight.cool=.35
   combat.bout={index,n,name,line,time:0}
   story.speak(name,line);sfx('ding')
 }
 ctx.startBout=()=>{
   if(!people.loaded||ctx.game.frozen||ctx.game.driving||dialogue||combat.down>0||combat.bout&&!combat.bout.result)return
   if(rounds.some(([id])=>npcs.get(id).dead)){ctx.notice('Reset cast first · Q then 6');return}
   ctx.resetCombat()
   for(const n of npcs.values()){
     if(n.dead||n.id==='receptionist')continue
     stopExercise(n.person,true)
     Object.assign(n,{fight:null,goal:null,path:null,station:null,spotFor:null,panic:0,stun:0,state:'idle',timer:2,hp:100})
     const pos=n.person.group.position
     if(Math.hypot(pos.x-44,pos.z+282)<2.6)npcWalk(n,39,-281,()=>{})
   }
   nextRound(0)
 }
 ctx.fightCue=()=>{
   const b=combat.bout
   if(combat.down>0)return 'Down · Returning to the entrance'
   if(!b)return combat.attackers?'Fight · Hold G or Guard to block':''

   if(b.result)return b.result
   const f=b.n.fight
   return 'LAST BELL  '+(b.index+1)+'/3  ·  '+b.name+'  '+b.n.hp+' HP   /   '+(b.break>0?'Round won':f?.state==='windup'?(f.kick?'Kick':'Jab')+' · Guard!':b.time<3?b.line:'Guard, then counter')
 }
 function boutTick(dt){
   const b=combat.bout
   if(!b||!dt)return
   b.time+=dt
   if(b.result){if(b.time>4)combat.bout=null;return}
   if(b.n.dead||b.break>0){
     b.break=(b.break??1.65)-dt
     if(b.break<=0){
       // A sparring knockout ends the round. The coach returns to the sideline.
       const p=b.n.person
       p.mixer.stopAllAction();p.current=null;p.clearPose()
       p.group.position.set(42+b.index*1.3,3.62,-284.6);p.group.rotation.set(0,0,0);p.yaw=0
       Object.assign(b.n,{dead:false,fall:false,landing:null,corpseY:null,hp:100,stun:0,fight:null,timer:3})
       if(b.index<2)nextRound(b.index+1)
       else {b.result='Last Bell · Three rounds won · T to replay';b.time=0;sfx('relayDone');story.speak('Mira','That’s the bell. You earned your break.')}
     }
   }else if(!b.n.fight){combat.bout=null;ctx.notice('You left the bout')}
 }
 function alertNpc(n,direct=false){
   if(!n||n.dead||n.id==='receptionist')return false
   if(n.fight){n.panic=0;n.path=n.goal=null;n.fight.state='chase';n.fight.cool=.18;return true}
   if(combat.bout&&!direct)return false
   const maxRange=n.isCrowd?28:7
   if(Math.hypot(n.person.group.position.x-ctx.game.walk.x,n.person.group.position.z-ctx.game.walk.z)>maxRange)return false
   if(people.exerciseActive||dialogue||ctx.uiMode()!=='play')return false
   const trainer=n.id.startsWith('trainer')
   if(!direct&&!trainer&&!n.isCrowd&&n.rng()>.45)return false
   if(!direct&&n.isCrowd&&!n.isPolice&&n.persona.temper!=='angry'&&n.persona.skill<.68)return false
   const activeF=[...npcs.values()].filter(o=>o.fight).length
   if(!n.isPolice&&activeF>=(n.isCrowd?4:2))return false
   if(n.isPolice&&activeF>=8)return false
   n.fight={state:'chase',timer:0,cool:n.isCrowd?1.4-n.persona.skill:1.1,kick:n.isCrowd?n.persona.skill>.6:n.rng()>.5}
   n.panic=0;n.goal=null;n.path=null;n.station=null;n.state='idle'
   if(!n.stun)n.person.play('Run')
   return true
 }
 function combatTick(npc,dt,t,pWalk){
   if(ctx.powers?.invisible){npc.fight=null;return false}
   const c=npc.fight
   if(!c)return false
   const p=npc.person,pos=p.group.position
   const dx=pWalk.x-pos.x,dz=pWalk.z-pos.z,d=Math.hypot(dx,dz)
   const sameFloor=Math.abs(W.floor(pWalk.x,pWalk.z)+(pWalk.air||0)-pos.y)<.9
   const pause=people.exerciseActive||dialogue||ctx.uiMode()!=='play'||combat.down>0
   if(npc.dead){npc.fight=null;return false}
   const maxFightD=npc.isCrowd?30:7
   if(ctx.game.driving||d>maxFightD||!sameFloor){npc.fight=null;p.play('Idle');return false}
   if(pause){p.play('Idle');faceTarget(p,pWalk.x,pWalk.z,dt,4);return true}
   faceTarget(p,pWalk.x,pWalk.z,dt,7)
   if(c.state==='windup'){
     c.timer-=dt
     if(c.timer<=0){
       if(d<1.55&&sameFloor&&!W.blocked(pos.x+dx*.5,pos.z+dz*.5,.09)){
         if(ctx.powers?.shieldBlocks(npc)){
           ctx.powers.onDeflect()
           npc.stun=Math.max(npc.stun||0,.65)
         }else hurtPlayer(npc.isPolice?(c.kick?8:6):c.kick?14:10,c.kick)
       }
       c.state='recover';c.timer=npc.isPolice?.96:npc.isCrowd?(c.kick?.55:.43)+.21*(1-npc.persona.skill):.7
     }
     return true
   }
   if(c.state==='recover'){
     c.timer-=dt
     if(c.timer<=0){c.state='chase';c.kick=!c.kick;c.cool=.32+npc.rng()*.45
       if(npc.isCrowd){
         c.sequence=(c.sequence||0)+1
         c.kick=c.sequence%3===2&&npc.persona.skill>.4
         c.cool=(c.sequence%3===1?.14:.55)+.32*(1-npc.persona.skill)
       }}
     return true
   }
   if(c.cool>0)c.cool-=dt
   if(d>1.2){
     const sprint=npc.isCrowd&&d>3.6
     // Police spread into left/right flank arcs instead of stacking on one line.
     let tx=dx,tz=dz,td=d
     if(npc.isPolice&&d<5){
       const side=npc.flankSign||1,w=.55+Math.min(.8,Math.max(0,d-1.2)*.35)
       tx=dx-dz/d*w*side;tz=dz+dx/d*w*side;td=Math.max(.05,Math.hypot(tx,tz))
     }
     const stepLen=Math.min(Math.max(.01,td-.05),dt*(sprint?3.4:1.7))
     const nx=pos.x+tx/td*stepLen,nz=pos.z+tz/td*stepLen
     if(!W.blocked(nx,nz,.3)&&Math.abs(W.floor(nx,nz)-pos.y)<.22){
       pos.set(nx,W.floor(nx,nz),nz);npc.goal=npc.path=null;npc.state='idle'
     }else{
       if(t>=(c.routeAt||0)){npcWalk(npc,pWalk.x,pWalk.z);c.routeAt=t+.6}
       npcMoveTick(npc,dt)
     }
     p.play(sprint?'Run':'Walk')
     if(npc.isCrowd&&p.current)p.current.timeScale=sprint?1:1.7/((p.walkRate||1.35)*p.height)
     return true
   }
   if(c.cool<=0){
     c.state='windup';c.timer=c.kick?.46:.34;sfx('swing')
     const side=npc.isCrowd&&c.sequence%2===1?'Left':'Right'
     p.play((c.kick?'Kick_':'Punch_')+side,.08)
     if(p.current){p.current.reset().setLoop(T.LoopOnce,1).play();p.current.clampWhenFinished=true;p.current.timeScale=p.current.getClip().duration/(c.timer*2)}
   }else p.play('Idle')
   return true
 }
 // Pairwise separation for living NPCs and distance from corpses.
 const _sepLiving=[],_sepCorpses=[]
 function separate(){
   _sepLiving.length=0;_sepCorpses.length=0
   for(const n of npcs.values()){if(n.dead)_sepCorpses.push(n);else if(!n.fight)_sepLiving.push(n)}
   const list=_sepLiving,corpses=_sepCorpses
   for(let i=0;i<list.length;i++){
     const a=list[i].person.group.position
     for(let j=i+1;j<list.length;j++){
       const b=list[j].person.group.position
       if(Math.abs(a.y-b.y)>.6||list[i].station||list[j].station)continue
       const dx=b.x-a.x,dz=b.z-a.z
       if(dx*dx+dz*dz>=1.05*1.05)continue
       const d=Math.sqrt(dx*dx+dz*dz)
       if(d>=(list[i].isCrowd||list[j].isCrowd?1.05:.62)||d<.0001)continue
       const push=((list[i].isCrowd||list[j].isCrowd?1.05:.62)-d)*.5,ux=dx/d,uz=dz/d
       if(!W.blocked(a.x-ux*push,a.z-uz*push,.27)){a.x-=ux*push;a.z-=uz*push}
       if(!W.blocked(b.x+ux*push,b.z+uz*push,.27)){b.x+=ux*push;b.z+=uz*push}
     }
     for(const c of corpses){
       const cp=c.person.group.position
       if(Math.abs(a.y-(c.corpseY??cp.y))>.6)continue
       const dx=a.x-cp.x,dz=a.z-cp.z,d=Math.hypot(dx,dz)
       if(d<.55&&d>.0001){const push=.55-d;a.x+=dx/d*push;a.z+=dz/d*push}
     }
   }
 }
 ctx.alertNpc=alertNpc
 ctx.patrolCombat=combatTick
 ctx.hurtPlayer=hurtPlayer
 setVolume(ctx.settings?.volume??.63)
 loadRecorded() // recorded clips override system speech when present
 // This chapter uses the matching action clips and skeletons from the local cast.
  // Cast files/heights come from CAST (people.js); accessories off for realistic models.
  const preview=new URLSearchParams(location.search).get('cast')==='studio'
  const cast=(preview?CAST:ATHLETES).map(c=>({...c,acc:null}))
 const people=createPeople(scene,W,{cast,settings:ctx.settings,game:ctx.game,camera:ctx.camera,notice:ctx.notice,uiMode:ctx.uiMode||(()=>'play')})
 let castSpawned=false
 function place(person,x,z,yaw){
   person.group.position.set(x,W.floor(x,z),z);person.group.rotation.set(0,yaw,0);person.yaw=yaw;person.group.visible=true
 }
 function spawnCast(){
   if(!people.loaded||castSpawned)return;castSpawned=true
   const H={receptionist:[28.5,-273.6,Math.PI],trainerMira:[44,-280,Math.PI],trainerDev:[38,-283,Math.PI/2],
     memberArun:[51,-281,PI/2],memberNila:[38.5,-275,PI],memberIsha:[44,-278,0],
     memberRohan:[50.9,-277,Math.PI/2],memberKabir:[41,-280.8,Math.PI],memberSana:[48,-284.6,Math.PI],memberVikram:[32,-278.1,Math.PI/2]}
   for(const id in H){const per=people.persons.get(id);if(per)place(per,...H[id])}
 }
 const fans=[],doorLeaves=[];let doorWas=false
 // shared materials (upgraded with real Poly Haven 1K CC0 PBR maps)
 const facade=loadPBRMaterial('white_stucco',{rx:5,ry:1.5,color:0xece7dc,roughness:.85})
 const lining=loadPBRMaterial('plaster_grey_04',{rx:4,ry:1.5,color:0x4b5c5f,roughness:.82})
 const concrete=std(0xb9b4a8,.92),darkMetal=std(0x23282c,.40,.72)
 const steel=std(0xb8c0c6,.24,.94),yellowPaint=std(0xf2c117,.45,.15)
 const glassMat=new T.MeshStandardMaterial({color:0x7cb1ad,roughness:.07,metalness:.1,transparent:true,opacity:.32,envMapIntensity:1.5,side:T.DoubleSide})
 const tealGlass=new T.MeshStandardMaterial({color:0x2e8f8a,roughness:.06,metalness:.15,transparent:true,opacity:.48,envMapIntensity:1.7,side:T.DoubleSide})
 const woodMat=loadPBRMaterial('herringbone_parquet',{rx:5,ry:3.5,color:0xc9a888,roughness:.58,normalScale:.75})
 const marbleMat=loadPBRMaterial('marble_01',{rx:2,ry:1,color:0xf0eee9,roughness:.32,metalness:.04})
 const trimYellow=new T.MeshStandardMaterial({color:0xf7d117,roughness:.36,emissive:0xffca2a,emissiveIntensity:.32})
 const loader=new T.TextureLoader()
 // Backlit graphics keep their source colors under day and night exposure.
 function printMaterial(file){
   const map=loader.load(new URL('../assets/club/'+file,import.meta.url).href)
   map.colorSpace=T.SRGBColorSpace
   map.anisotropy=8
   return new T.MeshBasicMaterial({map,toneMapped:false})
 }

 const concreteTex=loader.load(E('concrete.jpg'))
 concreteTex.colorSpace=T.SRGBColorSpace;concreteTex.wrapS=concreteTex.wrapT=T.RepeatWrapping;concreteTex.repeat.set(4,4)

 // ---- site ground: parking lot, sidewalk, foundation ----
 const lot=new T.Mesh(new T.BoxGeometry(17,.07,26),loadPBRMaterial('granite_tile',{rx:7,ry:11,color:0x858a90,roughness:.72,normalScale:.56}))
 lot.position.set(17.5,-.015,-280);lot.receiveShadow=true;lot.name='Gym parking';g.add(lot)
 for(let i=0;i<5;i++){ // parking bay lines (west edge bays)
   const line=box(g,.12,.02,4.6,std(0xe8e6da,.9),12,-.0,-290+i*5);line.castShadow=false
 }
 const walk1=box(g,2.6,.1,17,new T.MeshStandardMaterial({map:concreteTex,roughness:.9}),24.7,.01,-280)
 const found=box(g,28.4,.3,16.4,concrete,40,-.21,-280)
 // entrance step
 for(const [x,width,h] of [[23.6,.5,.105],[24.1,.5,.19],[25.175,1.65,.275]]){
    box(g,width,h,3.6,concrete,x,h/2,-280)
    box(g,.052,.008,3.6,trimYellow,x-width/2+.03,h,-280)
 }
 box(g,.84,.045,3.6,concrete,26.4,.126,-280).rotation.z=-.308

 // ---- building walls (ground floor) ----
 const wallH=3.62
 // west wall: glass storefront north, door gap, timber+glass south
 const westGlassN=new T.Group();g.add(westGlassN)
 box(westGlassN,.3,wallH,6.4,lining,26,wallH/2+.02,-284.8)
 plane(westGlassN,5.6,2.6,glassMat,25.83,1.7,-284.8,0,-PI/2)
 box(westGlassN,.34,.9,5.6,lining,26,3.17,-284.8)
 const shutter=plane(westGlassN,2.8,2.6,new T.MeshStandardMaterial({map:shutterTexture(),roughness:.7,metalness:.3}),25.8,1.55,-286.2,0,-PI/2)
 box(g,.3,wallH,6.4,lining,26,wallH/2+.02,-275.2)
 plane(g,3.4,2.2,glassMat,25.83,1.6,-276.4,0,-PI/2)
 // timber slats south of entrance
 const timber=std(0x9a6a3d,.75)
 for(let i=0;i<14;i++)box(g,.085,2.46,.099,timber,25.63,1.45,-277.9+i*.34)
 // east / north / south ground walls
 box(g,.35,wallH,16,lining,54,wallH/2,-280)
 plane(g,10,1.8,glassMat,53.81,2,-280,0,-PI/2)
 box(g,28,wallH,.35,lining,40,wallH/2,-288)
 box(g,28,wallH,.35,lining,40,wallH/2,-272)
 // interior lining accents lobby north wall handled by logo plane later

 // ---- upper floor: glass band + white band + sign ----
 const upY=s.upperY,upTop=7.0
 // west teal glass band with mullions
 const westBand=plane(g,15.6,3.1,tealGlass,25.82,upY+1.7,-280,0,-PI/2);westBand.castShadow=false
 for(let i=0;i<=7;i++)box(g,.12,3.3,.14,darkMetal,25.8,upY+1.75,-287.8+i*2.0)
 box(g,.14,.18,16,facade,25.85,upY+3.3,-280)
 // east window wall (treadmills inside face it)
 plane(g,13,2.6,glassMat,54.18,upY+1.6,-280,0,PI/2)
 for(let i=0;i<=5;i++)box(g,.14,2.8,.12,darkMetal,54.15,upY+1.6,-286+i*2.4)
 // north/south upper walls with window strips
 for(const zz of [-288,-272]){
   box(g,28,3.38,.3,lining,40,upY+1.69,zz)
   plane(g,20,1.5,glassMat,40,upY+1.9,zz+(zz<0?.18:-.18),0,zz<0?0:PI)
   for(let i=0;i<6;i++)box(g,.12,1.6,.1,darkMetal,32+i*3.2,upY+1.9,zz+(zz<0?.2:-.2))
 }
 // white band + roof
 box(g,28.3,.5,16.3,facade,40,upTop+.25,-280)
 const roofSurface=loadPBRMaterial('granite_tile',{rx:12,ry:7,color:0x777d80,roughness:.94,normalScale:.34})
 box(g,28,.18,16,roofSurface,40,upTop+.55,-280)
 for(const z of [-306,-254]){
   box(g,15,.015,11.55,roofSurface,39,5.095,z)
   for(const side of [-1,1]){
     box(g,14.9,.04,.09,darkMetal,39,5.11,z+side*5.69)
     box(g,.09,.04,11.3,darkMetal,39+side*7.43,5.11,z)
   }
 }
 const grille=std(0x273037,.65,.35)
 const alloy=std(0xaab4bd,.45,.48)
 // roof plant: AC units + vent
 for(const [x,z] of [[34,-284],[46,-276]]){
   box(g,2.2,.9,1.4,std(0xb9bcbc,.6,.4),x,upTop+1.05,z)
   const fan=cyl(g,.42,.42,.16,darkMetal,x,upTop+1.55,z,32);fans.push(fan)
   cyl(g,.085,.085,.025,alloy,x,8.64,z,20)
   for(let j=-4;j<=4;j++)box(g,.012,.015,Math.sqrt(.42**2-(j*.09)**2)*2,alloy,x+j*.09,8.64,z)
   for(const side of [-1,1]){
     box(g,.018,.65,1.15,grille,x+side*1.105,8.06,z)
     for(let i=0;i<8;i++)box(g,.035,.024,1.14,alloy,x+side*1.12,7.78+i*.08,z)
     box(g,2.01,.58,.022,grille,x,8.08,z+side*.705)
     for(let i=0;i<6;i++)box(g,2.02,.028,.045,alloy,x,7.88+i*.08,z+side*.72)
   }
 }
 cyl(g,.3,.3,1.1,steel,50,upTop+1.1,-284,12)
 // rooftop sign fascia (west face carries the artwork)
 const signMats=[std(0xf7d117,.5),printMaterial('roof.webp'),std(0xf7d117,.5),std(0xf7d117,.5),std(0xf7d117,.5),std(0xf7d117,.5)]
 const sign=new T.Mesh(new T.BoxGeometry(1.1,1.9,17.5),signMats)
 sign.position.set(25.9,upTop+3.55,-280);sign.castShadow=true;g.add(sign)
 // A stepped parapet and ribbon glazing above the playable mezzanine.
 box(g,1.1,2.06,16.15,facade,26.12,8.02,-280)
 const reflective=std(0x377477,.21,.38)
 for(let i=0;i<10;i++)box(g,.1,1.87,1.55,reflective,25.52,8.04,-287.15+i*1.59)
 for(const z of [-287.98,-277.4,-272.02])box(g,.24,2.1,.19,concrete,25.43,8,z)
 function board(text,x,y,z,w,h,bg,fg,font='900'){
   const tex=canvasTex(1536,160,(c,a,b)=>{
     c.fillStyle=bg;c.fillRect(0,0,a,b);c.fillStyle=fg;c.textAlign='center'
     c.font=font+' 102px Arial';c.fillText(text,a/2,116,a-75)
   })
   plane(g,w,h,new T.MeshBasicMaterial({map:tex}),x,y,z,0,-PI/2)
 }
 board('STUDIO    /    essensuals      •      BRIDAL STUDIO',25.27,6.84,-280,16.3,.77,'#f7f2e7','#242529','bold')
 for(const z of [-285.83,-274.17]){
   box(g,2.2,.15,4.35,std(0x106459),24.9,3.1,z)
   board(z<-280?'Goodlife':'MIGHTY MIXES',23.76,3,z,4.35,.63,z<-280?'#087465':'#202024',z<-280?'#fff':'#ffce40','italic bold')
   for(const y of [.25,.52,.85])box(g,.05,.045,3.86,yellowPaint,24.05,y,z)
   for(const n of [-1,0,1])box(g,.055,.89,.055,yellowPaint,24.05,.45,z+n*1.92)
   W.block(24.05,z,.1,4,0,1)
 }
 // The trees use the same branch and leaf meshes as the rest of the map.
 for(const [x,z] of [[20,-287.6],[21,-272.7],[20.2,-292.4],[23,-290],[22,-270]]){
   box(g,1.14,.085,1.08,concrete,x,.045,z)
   box(g,.97,.018,.91,std(0x503825),x,.09,z)
 }
 // Forecourt dressing: painted entry walkway, planters flanking the doors, bike rack.
 for(const z of [-281.7,-278.3])box(g,3.4,.014,.14,yellowPaint,24.4,.012,z).castShadow=false
 // Clean forecourt walkway without cluttered small planters
 for(const z of [-287.2,-286.3,-285.4]){
   cyl(g,.03,.03,.78,steel,24.7,.39,z-.28,8);cyl(g,.03,.03,.78,steel,24.7,.39,z+.28,8)
   const top=cyl(g,.03,.03,.62,steel,24.7,.78,z,8);top.rotation.x=PI/2
 }
 W.block(24.7,-286.3,.4,2.4,0,1)
 for(let i=0;i<3;i++)box(g,.014,.014,48,darkMetal,16+i*.55,10.1+i*.3,-280).rotation.x=.015
 for(const z of [-298,-262]){
   cyl(g,.092,.138,11.15,concrete,16,5.55,z,10)
   box(g,2.8,.12,.1,darkMetal,16.4,10.57,z)
   W.block(16,z,.27,.27)
 }
 // Street-level shop interiors, shade and glazing.
 const shop=std(0x132e2e,.32,.2),eave=std(0x105b53,.45,.14)
 box(g,.09,2.62,5.98,shop,25.87,1.35,-275.21)
 box(g,.16,2.62,2.88,shop,25.73,1.35,-283.19)
 for(let i=0;i<6;i++)box(g,.07,.07,5.22,timber,25.7,.37+i*.32,-275.31)
 for(const z of [-287.94,-284.75,-281.82,-278.18,-272.15]){
   box(g,.28,3,.15,eave,25.61,1.52,z)
 }
 for(const z of [-287.65,-284.7,-275.1,-272.34]){
   box(g,.13,2.82,.13,shop,23.98,1.46,z)
 }
 box(g,2.55,.16,16.6,eave,24.86,3.4,-280)
 for(let i=0;i<33;i++)box(g,2.62,.065,.048,darkMetal,24.85,3.51,-288+i*.5)
 box(g,.09,.09,16.6,trimYellow,23.53,3.36,-280)
 for(const z of [-287,-282.6,-277.4,-273]){
   box(g,.52,.08,.22,darkMetal,25.13,11.62,z)
   box(g,.09,.36,.07,darkMetal,25.42,11.55,z)
   box(g,.26,.05,.58,facade,24.9,11.57,z).rotation.z=.46
 }
 // Flush brass bands lead from the curb to the gym steps.
 const inlay=std(0xb69456,.48,.47)
 for(const side of [-1,1]){
   box(g,12,.003,.048,inlay,17.32,.022,-280+side*1.64).castShadow=false
   box(g,12,.003,.018,inlay,17.32,.022,-280+side*1.73).castShadow=false
 }
 // side return signs (north/south faces of fascia, plain yellow boxes)
 box(g,28.4,.5,.5,yellowPaint,40,upTop+.75,-288.1)
 box(g,28.4,.5,.5,yellowPaint,40,upTop+.75,-271.9)

 // ---- entrance canopy + doors ----
 const canopyMat=printMaterial('entry.webp')
 const canopy=box(g,2.2,.12,7.4,std(0x0d7a5f,.6),24.9,3.15,-280)
 canopy.rotation.z=.18
 const fascia=new T.Mesh(new T.BoxGeometry(.14,.62,7.4),[std(0x0d7a5f,.6),canopyMat,std(0x0d7a5f,.6),std(0x0d7a5f,.6),std(0x0d7a5f,.6),std(0x0d7a5f,.6)])
 fascia.position.set(23.85,3.02,-280);fascia.castShadow=true;g.add(fascia)
 for(const zz of [-283.4,-276.6])cyl(g,.06,.06,3.0,steel,23.9,1.5,zz,10)
 function doorLeaf(hingeZ,dir){
   const pivot=new T.Group();pivot.position.set(26,.02,hingeZ);g.add(pivot)
   const leaf=new T.Group();leaf.position.z=dir*0; pivot.add(leaf)
   const pane=plane(leaf,1.56,2.5,glassMat,0,1.35,dir*.78,0,dir>0?PI/2:-PI/2)
   // pane plane rotated to lie along Z; frame rails:
   box(leaf,.07,.1,1.6,darkMetal,0,2.62,dir*.78)
   box(leaf,.07,.3,1.6,darkMetal,0,.32,dir*.78)
   box(leaf,.07,2.5,.08,darkMetal,0,1.35,dir*1.56)
   const handle=cyl(leaf,.025,.025,.7,steel,-.12,1.1,dir*1.42,8);handle.rotation.x=PI/2
   doorLeaves.push({pivot,dir,angle:0})
   return pivot
 }
 doorLeaf(-281.6,1); doorLeaf(-278.4,-1)
 // A-frame sign + planters
 const aframe=new T.Group();aframe.position.set(23.4,.0,-274.6);aframe.rotation.y=-PI/2+.22;g.add(aframe)
 const af1=plane(aframe,.95,1.15,new T.MeshStandardMaterial({map:posterTexture('GYM','BODY\nMECHANICS','#f7d117','#d90429'),roughness:.6}),0,.58,.28,-.32,0)
 const af2=plane(aframe,.95,1.15,std(0xf7d117,.7),0,.58,-.28,.32,PI)
 // Entrance canopy flanks kept clean and open (small planters removed)

 // ---- entrance legibility: driveway apron, blade sign, walkway lights ----
 {
   const apron=box(g,3.4,.05,27,std(0x9a968c,.95),10.6,.005,-280);apron.castShadow=false
   for(const zz of [-293.2,-266.8]){const el=box(g,3.4,.02,.14,std(0xf2f0e6,.8),10.6,.035,zz);el.castShadow=false}
   const glowMat=new T.MeshStandardMaterial({color:0xfff3d0,roughness:.4,emissive:0xffe9b0,emissiveIntensity:1.6})
   for(let i=0;i<4;i++)for(const zz of [-281.9,-278.1]){const d=cyl(g,.07,.07,.03,glowMat,15+i*3.2,.06,zz,10);d.castShadow=false}
   const header=box(g,.18,.09,3.6,trimYellow,25.62,3.32,-280);header.castShadow=false
   const doorLight=new T.PointLight(0xffd9a0,20,13,2);doorLight.position.set(24.2,3.1,-280);scene.add(doorLight)
   cyl(g,.05,.05,4.3,darkMetal,15,.0,-265.2,10).position.y=2.15
   const bladeTex=canvasTex(1024,420,(gg,w,h)=>{gg.fillStyle='#f7d117';gg.fillRect(0,0,w,h);gg.fillStyle='#111';gg.textAlign='center';gg.font='900 150px Arial';gg.fillText('BODY',w/2,165);gg.fillText('MECHANICS',w/2,320);gg.fillStyle='#d90429';gg.font='900 84px Arial';gg.fillText('GYM \u2192',w/2,405)})
   const bladeMats=[std(0xf7d117,.5),new T.MeshStandardMaterial({map:bladeTex,roughness:.5}),std(0xf7d117,.5),std(0xf7d117,.5),std(0xf7d117,.5),new T.MeshStandardMaterial({map:bladeTex,roughness:.5})]
   const blade=new T.Mesh(new T.BoxGeometry(.09,1.15,2.9),bladeMats);blade.position.set(15,3.55,-265.2);blade.castShadow=true;g.add(blade)
 }
 // ---- interior floors / slabs / ceiling ----
 box(g,28,.14,16,woodMat,40,-.09,-280) // ground slab (top at ~-.02 -> covered by pad at .02)
 const gfloor=box(g,28,.05,16,woodMat,40,-.005,-280);gfloor.position.y=s.groundY-.025
 // upper slab: main east piece + west piece north of stairwell hole
 const slabE=box(g,11,.28,16,concrete,48.5,upY-.14,-280)
 const slabW=box(g,9,.28,13.55,concrete,38.5,upY-.14,-278.775)
 // wood finish on upper slab (thin plane pieces matching holes)
 const ufloorE=plane(g,11,16,woodMat,48.5,upY+.005,-280,-PI/2,0);ufloorE.rotation.z=0
 const ufloorW=plane(g,9,13.55,woodMat,38.5,upY+.005,-278.775,-PI/2,0)
 // yellow edge beams at stairwell hole
 box(g,7.5,.16,.18,darkMetal,37.75,upY-.1,-285.68)
 // ceilings (dark)
box(g,28.2,.12,16.2,std(0x88908d,.95),40,7.02,-280)
 // recessed ceiling lights (emissive discs) + interior point lights
 const lightDisc=std(0xfff3d0,.4,0,null,{emissive:0xffe9b0,emissiveIntensity:2.2})
 function disc(x,y,z){const d=cyl(g,.16,.16,.03,lightDisc,x,y,z,16);d.castShadow=false;return d}
 for(let ix=0;ix<4;ix++)for(let iz=0;iz<3;iz++)disc(36+ix*5.2,6.93,-284+iz*4.2)
 for(let iz=0;iz<2;iz++)disc(40,6.93,-283+iz*6)
 function point(x,y,z,i,d,col=0xffd9a0){const l=new T.PointLight(col,i,d,2);l.position.set(x,y,z);scene.add(l);return l}
 point(29,3.1,-280,14,10); point(45,6.2,-280,21,16,0xfff2dc);
 for(const x of [35,41,47,53]){
   box(g,.34,.16,15.9,lining,x,6.87,-280)
   box(g,.035,.032,15.8,trimYellow,x+.18,6.86,-280)
   for(const z of [-284,-276])box(g,.13,.025,3.2,lightDisc,x,6.78,z)
 }
 for(const x of [38,44,50]){
   box(g,1.24,.08,1.24,lining,x,6.88,-280)
   for(let i=0;i<8;i++)box(g,.92,.04,.045,darkMetal,x,6.83,-280.36+i*.1)
 }
 for(const z of [-287,-273])box(g,.18,3.25,2.1,lining,54,5.25,z)
 for(const y of [3.82,6.66])box(g,.18,.46,16,lining,54,y,-280)
 for(const [x,z,w,d] of [[39.5,-279,3.7,3.1],[46.8,-279,3.5,3],[47.35,-285.9,5.25,2],[36.7,-283.75,2.6,2.25]]){
    box(g,w,.018,d,std(0x202c32),x,upY+.016,z)
    box(g,w,.008,.04,trimYellow,x,upY+.03,z+d/2)
 }
 // Zone wayfinding decals + colour bands (static, merged later; no lights).
 function zoneDecal(text,sub,x,y,z,rotZ,color){
   const tex=canvasTex(1024,256,(c,w,h)=>{
     c.clearRect(0,0,w,h);c.textAlign='center'
     c.fillStyle=color;c.font='900 118px Arial';c.fillText(text,w/2,118)
     c.fillStyle='#e8e4d8';c.font='700 44px Arial';c.fillText(sub,w/2,196)
     c.fillRect(w/2-180,214,360,10)
   })
   const m=plane(g,3.6,.9,new T.MeshStandardMaterial({map:tex,transparent:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z,-PI/2,0)
   m.rotation.z=rotZ;m.castShadow=false;return m
 }
 zoneDecal('CARDIO','TREADMILLS  ·  ENDURANCE',50.4,upY+.024,-280,-PI/2,'#e8c676')
 zoneDecal('STRENGTH','IRON  ·  MACHINES',43,upY+.024,-281.6,0,'#f2d586')
 zoneDecal('FREE WEIGHTS','DUMBBELLS  ·  BENCHES',44,upY+.024,-276.4,PI,'#e8c676')
 zoneDecal('STRETCH','MATS  ·  MOBILITY',36.4,upY+.024,-275,PI,'#9bd4bd')
 zoneDecal('CHECK IN','RECEPTION  →',28.5,.033,-278.2,PI,'#f2d586')
 const texLoaderSign=new T.TextureLoader()
 const signTexMap=(file,emit=.78)=>{const t=texLoaderSign.load(new URL('../assets/gym_signs/'+file,import.meta.url).href);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:emit,roughness:.42,metalness:.08})}
 box(g,.07,1.18,15.4,std(0x111519,.45,.25),53.88,upY+2.75,-280)     // dark luxury obsidian cardio header band
 box(g,.07,.045,15.4,trimYellow,53.87,upY+2.16,-280).castShadow=false // crisp champagne-gold lower trim
 box(g,15,1.0,.07,std(0x111519,.45,.25),44,upY+3.05,-287.86)          // strength obsidian band, north wall
 box(g,15,.05,.02,trimYellow,44,upY+2.54,-287.85).castShadow=false    // gold edge
 box(g,16.8,.5,.07,std(0x111519,.45,.25),44.5,upY+3.18,-272.36)       // obsidian band above mirrors, south wall
 // lobby ceiling lights over entrance (double height)
 for(let iz=0;iz<3;iz++){const d=cyl(g,.16,.16,.03,lightDisc,28,6.93,-284+iz*4,16);d.castShadow=false}
 // LED strips along gym beams
 for(const x of [40,48]){const led=box(g,.14,.07,14.5,trimYellow,x,6.85,-280);led.castShadow=false}
 // yellow columns in hall
 for(const [x,z] of [[40,-284],[48,-284],[40,-276],[48,-276]]){
   box(g,.48,3.38,.48,lining,x,upY+1.69,z)
   box(g,.5,1.03,.5,darkMetal,x,upY+.51,z)
   box(g,.51,.055,.51,trimYellow,x,upY+1.045,z)
   box(g,.51,.035,.51,yellowPaint,x,upY+1.135,z)
 }
 // mirror wall (south interior wall of hall)
 const mirrorMat=new T.MeshStandardMaterial({color:0x6d8794,roughness:.07,metalness:1,envMapIntensity:1.1})
 for(let i=0;i<7;i++){
   const mp=plane(g,2.3,2.6,mirrorMat,36+i*2.45,upY+1.55,-272.32,0,PI)
   box(g,.08,2.7,.06,darkMetal,34.9+i*2.45,upY+1.55,-272.34)
 }
 // Diagonal sheen across the mirror wall: fake glass streak, one transparent plane.
 const sheenTex=canvasTex(1024,256,(c,w,h)=>{
   c.clearRect(0,0,w,h)
   for(const [x,ww,a] of [[120,150,.20],[330,60,.12],[560,190,.16],[820,80,.10]]){
     const gr=c.createLinearGradient(x,0,x+ww,h)
     gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,'+a+')');gr.addColorStop(1,'rgba(255,255,255,0)')
     c.fillStyle=gr;c.beginPath();c.moveTo(x-w*.12,h);c.lineTo(x+ww*.7,0);c.lineTo(x+ww*.7+ww*.3,0);c.lineTo(x+w*.12,h);c.closePath();c.fill()
   }
 })
 const sheen=plane(g,16.8,2.6,new T.MeshBasicMaterial({map:sheenTex,transparent:true,depthWrite:false}),44.5,upY+1.55,-272.345,0,PI)
 sheen.castShadow=false
 // lobby east wall (under slab) + logo wall
 box(g,.3,3.62,2.1,lining,34,1.81,-284.55)
 box(g,.3,3.62,8.9,lining,34,1.81,-276.85)
 box(g,.3,1.18,2.2,lining,34,upY+2.79,-282.4)
 // dressing on lobby east wall (faces lobby, normal -X)
 box(g,.06,.5,8.45,yellowPaint,33.84,.85,-276.85)
 box(g,.1,.48,1.84,darkMetal,30.44,3.07,-286.47)
 for(const z of [-287.18,-285.76])cyl(g,.015,.015,3.64,darkMetal,30.44,5.13,z,8)
 plane(g,3.5,.50,signTexMap('reception-header.jpg',.76),33.67,2.96,-279.15,0,-PI/2)
 box(g,.08,.56,3.58,std(0x0d1014,.4,.6),33.72,2.96,-279.15)
 plane(g,1.83,.44,signTexMap('stair-wayfinding.jpg',.72),30.37,3.07,-286.47,0,-PI/2)
 // ---- reception desk ----
 const desk=new T.Group();desk.position.set(s.desk.x,0,s.desk.z);g.add(desk)
 box(desk,5.2,1.08,1.0,marbleMat,0,.56,0)
 const deskTopTex=canvasTex(512,256,(c,w,h)=>{
   const r=seeded(31)
   c.fillStyle='#242220';c.fillRect(0,0,w,h)
   for(let i=0;i<180;i++){
     const y=r()*h,a=0.03+r()*0.07
     c.strokeStyle=`rgba(198,176,144,${a})`;c.lineWidth=0.6+r()*1.8
     c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*0.33,y+(r()-.5)*22,w*0.66,y+(r()-.5)*22,w,y+(r()-.5)*16);c.stroke()
   }
   c.fillStyle='rgba(232,198,118,0.12)';c.fillRect(0,h-6,w,6)
 })
 const deskTopMat=new T.MeshStandardMaterial({map:deskTopTex,roughness:.66,metalness:.08})
 box(desk,5.5,.09,1.3,deskTopMat,0,1.14,0)
 box(desk,5.52,.018,.025,trimYellow,0,1.185,-.655).castShadow=false
 const ledStrip=box(desk,5.2,.07,.06,trimYellow,0,1.02,-.53);ledStrip.castShadow=false
 box(desk,5.2,.06,.06,trimYellow,0,.12,-.53).castShadow=false
 for(let i=0;i<12;i++)box(desk,.09,.8,.03,darkMetal,-2.42+i*.44,.56,-.515) // front slat screen
 for(const qz of [-276.7,-277.6,-278.5])box(g,3.4,.014,.16,yellowPaint,s.desk.x,.012,qz).castShadow=false // queue stripes
 // monitor + keyboard + bottle + plant
 const mon=new T.Group();mon.position.set(-.9,1.19,.12);mon.rotation.y=PI;desk.add(mon)
 box(mon,.62,.4,.04,std(0x14161a,.62,.25),0,.28,0)
 // Subtle rear ventilation louvers & champagne-gold club badge facing guests
 for(let v=0;v<4;v++)box(mon,.36,.012,.008,std(0x0b0c0e,.85),0,.36-v*.028,.022).castShadow=false
 box(mon,.12,.024,.009,trimYellow,0,.43,.023).castShadow=false
 const scr=plane(mon,.56,.34,new T.MeshStandardMaterial({color:0x0c1a26,emissive:0x2a4a66,emissiveIntensity:.8,roughness:.4}),0,.28,-.025,0,PI)
 box(mon,.08,.16,.05,darkMetal,0,.06,0)
 box(desk,.55,.03,.2,std(0x22252a,.6),0,1.2,.49)
 const bottle=cyl(desk,.045,.045,.26,steel,-1.9,1.32,.25,12)
 // Lobby desk plant upgraded to Poly Haven potted_plant_01 in club.js
 // office chair behind desk
 const chair=new T.Group();chair.position.set(-.9,0,.95);chair.rotation.y=PI;desk.add(chair)
 box(chair,.52,.07,.5,std(0x1d1f22,.8),0,.5,0)
 box(chair,.5,.62,.07,std(0x1d1f22,.8),0,.95,-.28)
 cyl(chair,.035,.035,.45,steel,0,.25,0,10)
 // wall fan on lobby north wall
 const fanG=new T.Group();fanG.position.set(33.2,2.9,-287.6);g.add(fanG)
 const fanRing=new T.Mesh(new T.TorusGeometry(.34,.03,8,24),steel);fanG.add(fanRing)
 const blades=new T.Group();fanG.add(blades)
 for(let i=0;i<3;i++){const b=box(blades,.13,.3,.02,std(0x9aa0a4,.5,.6),0,.14,0);b.rotation.z=i*2.1;b.position.set(sin(i*2.1)*.14,cos(i*2.1)*.14,.01)}
 fans.push(blades)
 // lobby seating + water cooler
 for(const zz of [-276.5,-274.6]){
   W.block(31,zz,2.3,.85,0,1)
   box(g,2.2,.12,.55,std(0x35383c,.8),31,.42,zz)
   box(g,2.2,.5,.1,std(0x35383c,.8),31,.75,zz+.28)
   box(g,.12,.42,.5,darkMetal,30.1,.21,zz);box(g,.12,.42,.5,darkMetal,31.9,.21,zz)
 }
 box(g,.42,.95,.42,std(0xe6e8e6,.6),31.8,.5,-273.4)
 cyl(g,.16,.18,.34,new T.MeshStandardMaterial({color:0x7fb4d8,roughness:.3,transparent:true,opacity:.8}),31.8,1.14,-273.4,14)
 // trophy shelf beside the logo (reference detail)
 for(const sx of [26.2,33.8]){
   box(g,1.7,.06,.3,darkMetal,sx,2.55,-287.7)
   for(let i=0;i<3;i++){
     const tx=sx-.55+i*.55
     cyl(g,.05,.035,.16,std(0xd8b34a,.3,.9),tx,2.66,-287.7,10)
     const cup=new T.Mesh(new T.SphereGeometry(.075,12,8),std(0xe8c860,.25,.95));cup.position.set(tx,2.8,-287.7);cup.scale.y=.8;cup.castShadow=true;g.add(cup)
   }
 }
 // Luxury brushed-obsidian & gold hanging wayfinding sign in lobby (stairs + lift)
 {
   const sgnMat=signTexMap('gym-floor-wayfinding.jpg',.78)
   const sideMat=std(0x0f1318,.45,.65)
   const signMats=[sideMat,sgnMat,sideMat,sideMat,sideMat,sgnMat]
   const sgn=new T.Mesh(new T.BoxGeometry(.09,.78,3.15),signMats);sgn.position.set(29.5,4.12,-282.4);sgn.castShadow=false;g.add(sgn)
   for(const zz of [-283.6,-281.2])cyl(g,.015,.015,2.55,steel,29.5,5.7,zz,8)
 }
 // subtle floor guide strips aligned to stairs (flush above parquet, zero seam conflict)
 for(const [x,z,ry] of [[28.4,-283.6,.35],[29.5,-284.8,.15]]){
   const ar=box(g,.75,.006,.10,trimYellow,x,.026,z,ry);ar.castShadow=false
 }

 // ---- lift: glass tower in the lobby east corridor ----
 const liftG=new T.Group();liftG.name='Lift';g.add(liftG)
 const Lf=SITE.lift
 // Both lift entrances get a brushed frame with a shared, live indicator.
 const dial=canvasTex(512,128,()=>{})
 const indicator=new T.MeshBasicMaterial({map:dial})
 let lastMessage=''
 for(const [x,y,rot] of [[31.58,2.51,-PI/2],[34.22,6.16,PI/2]]){
    plane(liftG,1.48,.37,indicator,x,y,-282.4,0,rot)
    box(liftG,.18,.58,2.25,darkMetal,x+.1*(rot<0?1:-1),y,-282.4)
    for(const side of [-1,1])box(liftG,.18,2.28,.086,steel,x+.105*(rot<0?1:-1),y-1.37,-282.4+side*.59)
 }
 function floorDisplay(){
    const moving=lift.state!=='idle'
    const floor=lift.floor?'01':'G'
    const label=moving?(lift.target?'↑   GYM':'↓   RECEPTION'):(floor+(lift.floor?'   /   GYM':'   /   LOBBY'))
    if(label===lastMessage)return
    lastMessage=label
    const c=dial.image.getContext('2d')
    c.fillStyle='#0b0e12';c.fillRect(0,0,512,128)
    c.fillStyle='#e8c676';c.fillRect(0,0,512,5);c.fillRect(0,123,512,5)
    c.fillStyle=moving?'#ffcf54':'#f0d58c';c.font='bold 62px Arial';c.textAlign='center';c.fillText(label,256,84,480);dial.needsUpdate=true
 }

 for(const [px,pz] of [[31.85,-283.55],[31.85,-281.25],[34.0,-283.55],[34.0,-281.25]])
   box(liftG,.13,7.1,.13,darkMetal,px,3.55,pz)
 plane(liftG,2.3,7,glassMat,32.92,3.5,-283.55,0,PI)
 plane(liftG,2.3,7,glassMat,32.92,3.5,-281.25,0,0)
 plane(liftG,2.3,4.6,glassMat,31.78,4.75,-282.4,0,-PI/2)
 box(liftG,2.7,.28,2.9,yellowPaint,32.92,7.18,-282.4)
 {
   plane(liftG,1.56,.49,signTexMap('lift-sign.jpg',.85),31.6,3.1,-282.4,0,-PI/2)
   // call button beside ground door
   box(liftG,.07,.2,.14,steel,31.62,1.35,-281.5)
   const dot=cyl(liftG,.028,.028,.03,new T.MeshStandardMaterial({color:0xffca2a,emissive:0xffca2a,emissiveIntensity:2}),31.58,1.42,-281.5,10);dot.rotation.z=PI/2
 }
 const cab=new T.Group();cab.name='LiftCabin';cab.position.set(Lf.cx,SITE.groundY,Lf.cz);g.add(cab)
 box(cab,1.95,.08,2.05,std(0x17191c,.85,.05),0,.04,0)
 box(cab,1.95,.07,2.05,darkMetal,0,2.32,0)
 for(const [px,pz] of [[-.92,-.97],[.92,-.97],[-.92,.97],[.92,.97]])box(cab,.08,2.3,.08,darkMetal,px,1.17,pz)
 plane(cab,1.8,2.1,glassMat,0,1.18,-1.0,0,PI)
 plane(cab,1.8,2.1,glassMat,0,1.18,1.0,0,0)
 for(const sx of [-1,1])for(const sz of [-1,1])box(cab,.06,2.3,.42,darkMetal,sx*.96,1.17,sz*.79)
 const cabRail=cyl(cab,.02,.02,1.7,steel,0,1.02,-.9,10);cabRail.rotation.z=PI/2
 const cabLight=cyl(cab,.14,.14,.03,std(0xfff3d0,.4,0,null,{emissive:0xffe9b0,emissiveIntensity:2}),0,2.27,0,14);cabLight.castShadow=false
 const cabPoint=new T.PointLight(0xffd9a0,5,5,2);cabPoint.position.set(0,2.05,0);// Emissive ceiling panel lights the cab visually.
 box(liftG,.09,3.5,2.25,darkMetal,34.01,1.75,-282.4)
 for(const side of [-1,1]){
    box(liftG,.15,2.35,.58,steel,34.08,4.78,-282.4+side*.87)
    box(liftG,.1,2.35,.58,steel,31.78,1.18,-282.4+side*.87)
 }
 box(liftG,.16,.22,2.36,darkMetal,34.08,5.93,-282.4)
 const westDoors=[],eastDoors=[]
 for(const dz of [-1,1]){
   const wp=box(liftG,.06,2.15,.55,darkMetal,31.72,SITE.groundY+1.08,-282.4+dz*.25);westDoors.push({m:wp,closed:-282.4+dz*.25,side:dz})
   const ep=box(liftG,.06,2.15,.55,darkMetal,34.08,SITE.upperY+1.08,-282.4+dz*.25);eastDoors.push({m:ep,closed:-282.4+dz*.25,side:dz})
   const win=box(wp,.02,.5,.34,glassMat,-.045,.47,0);win.castShadow=false
 }
 const cabinLeaves=[]
 for(const k of [-1,1]){
   box(cab,.095,.06,1.77,trimYellow,.75*k,2.245,0)
   box(cab,.1,.22,1.91,darkMetal,.915*k,2.12,0)
   plane(cab,.86,.215,indicator,.856*k,2.12,0,0,-k*PI/2)
   for(const j of [-1,1]){
      const leaf=box(cab,.04,1.98,.552,steel,.946*k,1.06,.276*j)
      box(leaf,.025,1.94,.014,darkMetal,-.019*k,0,-.26*j)
      box(leaf,.029,.08,.53,trimYellow,-.018*k,.12,0)
      cabinLeaves.push({leaf,k,j})
   }
 }
 const lift={y:SITE.groundY,floor:0,target:0,fromY:SITE.groundY,state:'idle',t:0,doors:1,carrying:false}
 function liftTick(dt){
   floorDisplay()
   for(const {leaf,k,j} of cabinLeaves)leaf.position.z=j*(.276+((lift.floor?1:-1)===k?lift.doors*.55:0))
   if(lift.state==='closing'){
     lift.doors=Math.max(0,lift.doors-dt*1.6)
     if(lift.doors<=0){lift.state='riding';lift.t=0}
   }else if(lift.state==='riding'){
     lift.t+=dt
     const k=sstep(Math.min(1,lift.t/2.2))
     lift.y=mix(lift.fromY,lift.target?SITE.upperY:SITE.groundY,k);liftY=lift.y;cab.position.y=lift.y
     if(lift.t>=2.2){lift.floor=lift.target;lift.state='opening';ctx.audio.cue('checkin')}
   }else if(lift.state==='opening'){
     lift.doors=Math.min(1,lift.doors+dt*1.6)
     if(lift.doors>=1){lift.state='idle';if(lift.carrying){lift.carrying=false;gameCtl().setFrozen(false)}}
   }
   landing=lift.doors>.97?lift.floor:-1
   const off=lift.doors*.55
   if(lift.carrying){
     const w=gameCtl().walk
     w.yaw=lift.target?-PI/2:PI/2
     w.pitch=.06
   }
   for(const d of westDoors)d.m.position.z=d.closed+d.side*off*(1-lift.floor)
   for(const d of eastDoors)d.m.position.z=d.closed+d.side*off*lift.floor
 }
 function callLift(floor){
   if(lift.state!=='idle')return
   if(lift.floor===floor)return
   lift.target=floor;lift.fromY=lift.y;lift.state='closing'
 }

 // ---- stairs ----
 const st=s.stair,run=st.x1-st.x0,rise=s.upperY-s.groundY,treads=20
 const treadMat=std(0x65594e,.7)
 for(let i=0;i<treads;i++){
   const fx=i/(treads-1),x=st.x0+fx*run,y=mix(s.groundY,s.upperY,fx)
   box(g,.69,.19,st.z1-st.z0,treadMat,x,y-.08,(st.z0+st.z1)/2)
   const nose=box(g,.06,.035,st.z1-st.z0-.04,trimYellow,x-.317,y+.005,(st.z0+st.z1)/2);nose.castShadow=false
 }
 // inclined stringer under treads (north side)
 const slopeLen=Math.hypot(run,rise),ang=Math.atan2(rise,run)
 const stringer=box(g,slopeLen,.3,.08,darkMetal,(st.x0+st.x1)/2,(s.groundY+s.upperY)/2-.3,st.z1-.04)
 stringer.rotation.z=ang
 // railing: posts + handrail along north edge, full run
 for(let i=0;i<=8;i++){
   const fx=i/8,x=st.x0+fx*run,y=mix(s.groundY,s.upperY,fx)
   cyl(g,.03,.03,1,steel,x,y+.5,st.z1+.06,8)
 }
 const rail=cyl(g,.035,.035,slopeLen+.4,steel,(st.x0+st.x1)/2,(s.groundY+s.upperY)/2+1.0,st.z1+.06,10)
 rail.rotation.z=ang-PI/2
 const railInner=rail.clone()
 railInner.position.z=st.z0+.03;g.add(railInner)
 for(let i=0;i<=8;i++){
   const k=i/8
   cyl(g,.027,.027,1,steel,st.x0+k*run,mix(s.groundY,s.upperY,k)+.5,st.z0+.03,8)
 }
 // stairwell railings on upper floor (visual matches extras blocks)
 for(let i=0;i<=5;i++)cyl(g,.03,.03,.95,steel,34.2+i*1.45,upY+.47,-285.5,8)
 const rail2=box(g,7.5,.07,.07,steel,37.75,upY+.95,-285.5)
 for(let i=0;i<=7;i++){const zz=-285+i*1.7;if(zz>-283.6&&zz<-281.2)continue;cyl(g,.03,.03,.95,steel,34,upY+.47,zz,8)}
 box(g,.07,.07,1.7,steel,34,upY+.95,-284.35)
 box(g,.07,.07,8.9,steel,34,upY+.95,-276.85)
 // Close the gap below the guards with laminated glass.
 const guard=new T.MeshStandardMaterial({color:0x74bdbc,transparent:true,depthWrite:false,opacity:.23,side:T.DoubleSide})
 plane(g,8.65,.84,guard,38.35,upY+.49,-285.54)
 for(const [z,w] of [[-284.37,1.68],[-276.85,8.83]])plane(g,w,.84,guard,34,upY+.49,z,0,-PI/2)
 for(const y of [.22,.55,.87]){
   const pipe=cyl(g,.021,.021,slopeLen,steel,36.5,1.82+y,-285.56,10)
   pipe.rotation.z=ang-PI/2
 }
 for(let i=0;i<8;i++)box(g,.045,.038,.41,trimYellow,30.9+1.51*i,.34+1.51*i*rise/run,-287.57)
 // AC units high on hall north wall + TV
 for(const x of [40,48]){
   box(g,1.5,.55,.28,std(0xe8eaea,.6),x,6.64,-287.7)
   box(g,1.3,.3,.04,std(0x777d80,.6),x,6.59,-287.54)
 }
 const muralTex=new T.TextureLoader().load(new URL('../assets/gym_signs/strength-mural.jpg',import.meta.url).href)
 muralTex.colorSpace=T.SRGBColorSpace;muralTex.anisotropy=4
 box(g,2.76,1.59,.08,std(0x0c0f13,.4,.6),51,upY+2.2,-272.36)
 plane(g,2.62,1.47,new T.MeshStandardMaterial({map:muralTex,emissive:0xffffff,emissiveMap:muralTex,emissiveIntensity:.72,roughness:.35}),51,upY+2.2,-272.41,0,PI)


// ---------- gym equipment (upgraded with Blender 5.3.0 PBR GLB models) ----------
const frameMat=std(0x242a30,.40,.65),padMat=std(0x16181b,.80,.06),plateMat=std(0x17191b,.48,.35)
function ebox(parent,w,h,d,mat,x,y,z){return box(parent,w,h,d,mat,x,y,z)}
function ecyl(parent,r,h,mat,x,y,z,seg=12){return cyl(parent,r,r,h,mat,x,y,z,seg)}
function setCable(line,a,b){const p=line.geometry.attributes.position;p.setXYZ(0,a.x,a.y,a.z);p.setXYZ(1,b.x,b.y,b.z);p.needsUpdate=true}
const EQ=makeEquipmentBuilders({box,plane,cyl,frameMat,padMat,steel,darkMetal,plateMat,yellowPaint,makeBarbell,makeDumbbell})
const buildBenchPress=EQ.buildBenchPress
const buildSquat=EQ.buildSquat
const buildCrossover=EQ.buildCrossover
const buildLatPulldown=EQ.buildLatPulldown
const buildSeatedRow=EQ.buildSeatedRow
const buildLegPress=EQ.buildLegPress
const buildTreadmill=EQ.buildTreadmill
const buildBike=EQ.buildBike
const buildElliptical=EQ.buildElliptical
const buildAdjustableBench=EQ.buildInclineBench
function benchUnit(parent){EQ.buildFlatBench(parent);return parent}
function medicineBalls(parent){
  for(const [x,z,r,col] of [[-.8,.3,.16,0x1d1f22],[-.45,.55,.13,0x9e3026],[.4,.5,.18,0x116c66]]){
    const b=new T.Mesh(new T.SphereGeometry(r,20,16),std(col,.68,.04));b.position.set(x,r,z);b.castShadow=true;parent.add(b)
    const seam=new T.Mesh(new T.TorusGeometry(r*.99,.006,6,24),std(0xf2c117,.5));seam.position.set(x,r,z);seam.rotation.x=PI/2;parent.add(seam)
  }
}

// ---------- stations, exercise poses, sessions ----------
const _q1=new T.Quaternion()
const _t1=new T.Vector3(),_t2=new T.Vector3(),_t3=new T.Vector3(),_t4=new T.Vector3()
function LW(st,x,y,z,out){return st.group.localToWorld(out.set(x,y,z))}
function LD(st,x,y,z,out){st.group.getWorldQuaternion(_q1);return out.set(x,y,z).applyQuaternion(_q1)}
function limb(p,st,root,mid,end,tx,ty,tz,pole){
  p.aimTwoBone(root,mid,end,LW(st,tx,ty,tz,_t1),LD(st,pole[0],pole[1],pole[2],_t2))
}
function spineAim(p,st,dx,dy,dz){
  const dir=LD(st,dx,dy,dz,_t3).clone()
  let pos=p.boneWorld('Abdomen',new T.Vector3())
  p.aimBone('Abdomen','Torso',pos.clone().addScaledVector(dir,.5))
  pos=p.boneWorld('Torso',new T.Vector3());p.aimBone('Torso','Chest',pos.clone().addScaledVector(dir,.4))
  pos=p.boneWorld('Chest',new T.Vector3());p.aimBone('Chest','Neck',pos.clone().addScaledVector(dir,.3))
}
function placeRoot(p,st,lx,ly,lz,yawOffset=0,pitchX=0){
  p.group.position.copy(LW(st,lx,ly,lz,_t4))
  p.group.rotation.order='YXZ'
  p.group.rotation.set(pitchX,st.rotY+yawOffset,0)
  p.group.updateMatrixWorld(true)
}
function armPose(p,st,side,tx,ty,tz,pole){
  const s=cos(p.group.rotation.y-st.rotY)>.5?(side==="L"?"R":"L"):side
  limb(p,st,'UpperArm.'+s,'LowerArm.'+s,'Wrist.'+s,tx,ty,tz,pole)
}
function legPose(p,st,side,tx,ty,tz,pole){
  const s=cos(p.group.rotation.y-st.rotY)>.5?(side==="L"?"R":"L"):side
  limb(p,st,'UpperLeg.'+s,'LowerLeg.'+s,'Foot.'+s,tx,ty,tz,pole)
}
// The rig's wrist pivot sits below the palm. Aim through the grip, then
// close the fingers using the character's own closed-hand animation.
function grip(p,st,sign,x,y,z,pole,dy=.105,dz=0){
 const side=(cos(p.group.rotation.y-st.rotY)*sign>0?'L':'R')
 limb(p,st,'UpperArm.'+side,'LowerArm.'+side,'Wrist.'+side,x,y-dy,z-dz,pole)
 p.aimBone('Wrist.'+side,'Middle1.'+side,LW(st,x,y,z,_t1))
 if(!p.gripPose){
   p.gripPose={L:[],R:[]}
   for(const track of p.actions.Punch_Right?.getClip().tracks||[]){
     const m=track.name.match(/^(Index|Middle|Ring|Pinky|Thumb)\d([LR])\.quaternion$/)
     const hand=track.name.match(/^mixamorig(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)\d\.quaternion$/)
     if(!m&&!hand)continue
     const bone=p.bones[track.name.split('.')[0]]
     if(bone)p.gripPose[hand?hand[1][0]:m[2]].push([bone,new T.Quaternion().fromArray(track.values,4*Math.floor(track.times.length*.4))])
   }
 }
 for(const [bone,q] of p.gripPose[side])bone.quaternion.copy(q)
}
function joint(p,st,name){return st.group.worldToLocal(p.boneWorld(name,new T.Vector3()))}
const EX={
 benchPress(p,st,osc){
   placeRoot(p,st,0,.60,.91,0,-PI/2)
   spineAim(p,st,0,.06,-1)
   const shoulder=st.group.worldToLocal(p.boneWorld('UpperArm.L',new T.Vector3()))
   const reach=(p.segLen.get('UpperArm.L')||.2)+(p.segLen.get('LowerArm.L')||.22)-.015
   const by=shoulder.y+mix(.115,Math.sqrt(Math.max(.02,reach*reach-.15**2)),osc)
   const width=Math.abs(shoulder.x)+.15
   st.parts.bar.position.set(0,by+.105,shoulder.z)
   for(const sign of [-1,1]){
     const side=sign<0?'L':'R'
     legPose(p,st,side,sign*.32,.14,.46,[sign*.35,1,.68])
     const foot=p.bones['Foot.'+(sign<0?'R':'L')]
     if(foot)foot.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2.15))
     grip(p,st,sign,sign*width,by+.105,shoulder.z,[sign,-.4,.4])
   }
 },
 dumbbellPress(p,st,osc){
   placeRoot(p,st,0,.49-(p.hipH||.98)+.05,-.14,0,0)
   spineAim(p,st,0,.82,-.57)
   legPose(p,st,'L',-.24,.145,.52,[0,.25,1]);legPose(p,st,'R',.24,.145,.52,[0,.25,1])
   const shoulder=joint(p,st,'UpperArm.L')
   const hx=mix(.405,.24,osc),hy=shoulder.y+mix(.16,.47,osc)
   for(const sign of [-1,1]){
     const dumb=sign>0?st.parts.dL:st.parts.dR
     if(st.occupiedBy){dumb.rotation.set(0,0,0);dumb.position.set(sign*hx,hy,shoulder.z+.11)}
     grip(p,st,sign,sign*hx,hy,shoulder.z+.11,[sign,-1,-.1])
   }
 },
 crossover(p,st,osc){
   placeRoot(p,st,0,0,.62,PI,0)
   legPose(p,st,'L',-.21,.145,.61,[0,.15,-1]);legPose(p,st,'R',.21,.145,.75,[0,.15,-1])
   spineAim(p,st,0,.97,-.12)
   const mixv=(a,b)=>mix(a,b,osc)
   const hxL=mixv(-.53,-.11),hxR=-hxL,hy=mixv(1.52,1.26),hz=mixv(.39,.13)
   const hL=new T.Vector3(hxL,hy,hz),hR=new T.Vector3(hxR,hy,hz)
   st.parts.handles[0].position.copy(hL);st.parts.handles[1].position.copy(hR)
   st.parts.handles[0].visible=st.parts.handles[1].visible=true
   for(const sign of [-1,1])grip(p,st,sign,sign*hxR,hy,hz,[sign,-.5,.3],0,-.1)
   setCable(st.parts.cables[0],st.parts.pulleys[0],hL);setCable(st.parts.cables[1],st.parts.pulleys[1],hR)
 },
 latPulldown(p,st,osc){
   placeRoot(p,st,0,.56-(p.hipH||.98)+.03,.32,0,0)
   legPose(p,st,'L',-.19,.15,.77,[0,.4,1]);legPose(p,st,'R',.19,.15,.77,[0,.4,1])
   spineAim(p,st,0,.98,-.08)
   const shoulder=st.group.worldToLocal(p.boneWorld('UpperArm.L',new T.Vector3()))
   const reach=(p.segLen.get('UpperArm.L')||.22)+(p.segLen.get('LowerArm.L')||.24)-.02
   const x=Math.abs(shoulder.x)+.155,z=shoulder.z+.145
   const height=Math.sqrt(Math.max(.01,reach*reach-.155**2-.145**2))
   const by=shoulder.y+mix(height,.06,osc)
   st.parts.bar.position.set(0,by+.042,z)
   for(const sign of [-1,1])grip(p,st,sign,sign*x,by+.042,z,[sign,-1,-.35],.09,.045)
   setCable(st.parts.cable,st.parts.pulley,st.parts.bar.position)
 },
 seatedRow(p,st,osc){
   placeRoot(p,st,0,.34-(p.hipH||.98)+.03,.35,PI,0)
   legPose(p,st,'L',-.18,.26,-.32,[0,.9,-.2]);legPose(p,st,'R',.18,.26,-.32,[0,.9,-.2])
   spineAim(p,st,0,.97,-.1)
   const hz=mix(-.19,.115,osc),hy=mix(.94,.87,osc)
   st.parts.handle.position.set(0,hy,hz)
   for(const sign of [-1,1])grip(p,st,sign,sign*.16,hy,hz,[sign,-.45,.75],.015,-.1)
   setCable(st.parts.cable,st.parts.pulley,new T.Vector3(0,hy,hz))
 },
 legPress(p,st,osc){
   placeRoot(p,st,0,.56-(p.hipH||.98)+.14,-.44,0,0)
   spineAim(p,st,0,.72,-.68)
   const travel=mix(-.21,.21,osc)
   const sledY=.87+travel*.62,sledZ=.40+travel*.78
   st.parts.sled.position.set(0,sledY,sledZ)
   legPose(p,st,'L',-.19,sledY+.05,sledZ-.185,[0,.75,.45]);legPose(p,st,'R',.19,sledY+.05,sledZ-.185,[0,.75,.45])
   armPose(p,st,'L',-.42,.72,-.25,[-1,-.3,0]);armPose(p,st,'R',.42,.72,-.25,[1,-.3,0])
 },
 squat(p,st,osc,t){
   const dip=.375*osc
   placeRoot(p,st,0,-dip,.045-.185*osc)
   spineAim(p,st,0,1,.07+.39*osc)
   const centre=joint(p,st,'UpperArm.L').lerp(joint(p,st,'UpperArm.R'),.5)
   const bar=st.parts.bar.position
   bar.set(0,centre.y+.065,centre.z-.105)
   for(const sign of [-1,1]){
     const side=sign<0?'L':'R'
     legPose(p,st,side,sign*.22,.145,.045,[sign*.22,.1,1])
     const shoulder=joint(p,st,'UpperArm.'+(sign>0?'L':'R'))
     grip(p,st,sign,shoulder.x+sign*.225,bar.y,bar.z,[sign*.25,-1,-.55],.095,.04)
   }
 },
 dumbbellRow(p,st,osc){
   placeRoot(p,st,-.005,-.015,.02)
   spineAim(p,st,0,.38,1)
   legPose(p,st,'L',-.2,.69,-.34,[0,-1,1])
   legPose(p,st,'R',.19,.145,-.12,[.2,0,1])
   armPose(p,st,'L',-.225,.695,.59,[-1,0,-.2])
   const shoulder=joint(p,st,'UpperArm.L')
   const tx=.265,ty=shoulder.y-mix(.47,.175,osc),tz=shoulder.z-.15*osc
   if(st.occupiedBy){
     const dumb=st.parts.dR
     dumb.position.set(tx,ty,tz)
     dumb.rotation.y=PI/2
   }
   grip(p,st,1,tx,ty,tz,[.4,.45,-1],-.1)
 },
 treadmill(p,st,osc,t,dt){
   placeRoot(p,st,0,.21,.08,0,0)
   // The Run clip already supplies stride and vertical hip movement.

 },
 bike(p,st,osc,t){
   placeRoot(p,st,0,0,-.17)
   p.group.position.y+=.96-joint(p,st,'UpperLeg.L').y
   spineAim(p,st,0,1,.66)
   const a=t*2*PI*EX_RATE.bike
   st.parts.crank.rotation.x=a
   st.parts.pedals.forEach((pedal,i)=>{
     pedal.rotation.x=-a
     const v=st.group.worldToLocal(pedal.getWorldPosition(new T.Vector3()))
     const sign=i?1:-1
     legPose(p,st,i?'R':'L',v.x,v.y+.145,v.z-.105,[sign*.13,.45,1])
     grip(p,st,sign,sign*.225,1.23,.4,[sign,-.6,-.3],-.045,.085)
   })
 },
 elliptical(p,st,osc,t){
   const a=t*2*PI*EX_RATE.elliptical
   placeRoot(p,st,0,.115+.035*cos(a)**2,-.04)
   spineAim(p,st,0,1,.24)
   st.parts.pedals.forEach((pedal,i)=>{
     const sign=i?1:-1,arm=st.parts.arms[i]
     pedal.position.set(sign*.16,.25+sign*Math.sin(a)*.085,.035+sign*cos(a)*.235)
     const support=st.parts.supports[i]
     support.scale.y=Math.max(.08,pedal.position.y-.145)
     support.position.set(pedal.position.x,.135+support.scale.y/2,pedal.position.z)
     legPose(p,st,i?'R':'L',pedal.position.x,pedal.position.y+.15,pedal.position.z-.085,[sign*.12,0,1])
     arm.rotation.x=sign*cos(a)*.185
     const v=st.group.worldToLocal(arm.localToWorld(new T.Vector3(0,-.64,0)))
     grip(p,st,sign,v.x,v.y,v.z,[sign,-1,-.6],-.065,.08)
   })
 },
 matCore(p,st,osc){
   placeRoot(p,st,0,.07,.78,0,-PI/2)
   legPose(p,st,'L',-.18,.16,.48,[-.6,.7,-.2]);legPose(p,st,'R',.18,.16,.48,[.6,.7,-.2])
   spineAim(p,st,0,osc*.85,-1+osc*.4)
   p.group.updateMatrixWorld(true)
   const head=p.boneWorld('Head',new T.Vector3()),right=LD(st,1,0,0,new T.Vector3()),up=new T.Vector3(0,1,0)
   const hL=head.clone().addScaledVector(right,-.17).addScaledVector(up,.09)
   const hR=head.clone().addScaledVector(right,.17).addScaledVector(up,.09)
   p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',hL,LD(st,-1,.2,0,new T.Vector3()))
   p.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',hR,LD(st,1,.2,0,new T.Vector3()))
 },
 matStretch(p,st,osc,t){
   placeRoot(p,st,0,.16-(p.hipH||.98)+.02,0,0,0)
   legPose(p,st,'L',-.22,.145,.5,[-.4,.3,.8]);legPose(p,st,'R',.22,.145,.5,[.4,.3,.8])
   const sweep=Math.sin(t*2*PI*EX_RATE.matStretch)
   spineAim(p,st,sweep*.42,.92,.12)
   armPose(p,st,'R',.3+sweep*.28,1.52,.22,[.7,-.3,-.2])
   armPose(p,st,'L',-.38,.3,.3,[-.7,-.5,.2])
 },
}
const EX_RATE={benchPress:.45,squat:.4,crossover:.5,latPulldown:.45,seatedRow:.5,legPress:.4,dumbbellPress:.55,dumbbellRow:.55,treadmill:.25,bike:.8,elliptical:.7,matCore:.7,matStretch:.2}

const stations=[]
function toWorldVec(st,l){return st.group.localToWorld(new T.Vector3(...l))}
function station(id,name,type,desc,x,z,rotY,build,opts={}){
 const grp=new T.Group();grp.position.set(x,opts.y??W.floor(x,z),z);grp.rotation.y=rotY;g.add(grp)
 const st={id,name,type,desc,group:grp,x,z,rotY,y:grp.position.y,parts:build?build(grp):{},occupiedBy:null,phase:0,reps:0,props:opts.props||null}
 st.approach=toWorldVec(st,opts.approachLocal||[0,0,2])
 st.exit=toWorldVec(st,opts.exitLocal||opts.approachLocal||[0,0,2])
 st.camPos=toWorldVec(st,opts.camLocal||[2.8,1.9,3])
 st.camTgt=toWorldVec(st,opts.camTargetLocal||[0,1,0])
 if(opts.block)W.block(x,z,opts.block[0],opts.block[1],rotY,2.4)
 stations.push(st);return st
}
const UY=SITE.upperY
station('bench','Bench Press','benchPress','Barbell bench press in the guided frame.',39.5,-279,PI/2,buildBenchPress,{y:UY,block:[2,2.8],approachLocal:[0,0,2.4],exitLocal:[1.9,0,.6],camLocal:[1.4,2.1,3.4],camTargetLocal:[0,.9,-.2]})
station('squat','Squat Rack','squat','Barbell back squat in the power rack.',47,-279,PI/2,buildSquat,{y:UY,block:[2.2,2],approachLocal:[0,0,2.2],exitLocal:[0,0,2.2],camLocal:[.35,1.74,3.45],camTargetLocal:[0,1.1,0]})
station('crossover','Cable Crossover','crossover','Standing cable fly between the pulley columns.',47.35,-285.9,0,buildCrossover,{y:UY,block:[5,1.4],approachLocal:[0,0,2.8],exitLocal:[2.6,0,2.2],camLocal:[0,1.9,4.2],camTargetLocal:[0,1.3,-.3]})
station('lat','Lat Pulldown','latPulldown','Wide-grip pulldown to the chest.',36.7,-283.75,PI/2,buildLatPulldown,{y:UY,block:[1.6,2],approachLocal:[0,0,2.1],exitLocal:[1.4,0,1.8],camLocal:[2.4,2,2.8],camTargetLocal:[0,1.2,-.2]})
station('row','Seated Cable Row','seatedRow','Seated row, handle to the torso.',35.9,-279.5,PI/2,buildSeatedRow,{y:UY,block:[1.4,2],approachLocal:[0,0,2.1],exitLocal:[-1.4,0,1.8],camLocal:[1.9,1.8,2.6],camTargetLocal:[0,.9,-.2]})
station('legpress','Leg Press','legPress','45-degree leg press sled.',49.5,-276,PI/2,buildLegPress,{y:UY,block:[2,2.6],approachLocal:[0,0,2.4],exitLocal:[-1.8,0,.8],camLocal:[-2.8,2,2.8],camTargetLocal:[0,.9,.2]})
station('dbpress','Dumbbell Shoulder Press','dumbbellPress','Seated incline dumbbell press.',42,-276.5,0,(grp)=>{buildAdjustableBench(grp,true);const dL=EQ.buildHeroDumbbell(14),dR=EQ.buildHeroDumbbell(14);dL.visible=dR.visible=false;grp.add(dL,dR);return {dL,dR}},{y:UY,block:[1.4,1.8],approachLocal:[0,0,1.9],exitLocal:[1.4,0,1.2],camLocal:[2.8,2,-2.2],camTargetLocal:[0,1.1,0],props:'dumbbells'})
station('dbrow','Dumbbell Row','dumbbellRow','One-arm dumbbell row on the flat bench.',45.5,-275.5,0,(grp)=>{const b=new T.Group();b.position.set(-.3,0,.2);grp.add(b);benchUnit(b);const d=EQ.buildHeroDumbbell(16);d.visible=false;grp.add(d);return {dR:d}},{y:UY,block:[1.8,1.8],approachLocal:[0,0,1.9],exitLocal:[1.5,0,1.4],camLocal:[2.4,1.9,-1.8],camTargetLocal:[0,.9,0],props:'dumbbellR'})
for(let i=0;i<3;i++)station('tread'+i,'Treadmill '+(i+1),'treadmill','Walk or jog facing the windows.',52.9,-282.5+i*3,PI/2,buildTreadmill,{y:UY,block:[1.1,2.4],approachLocal:[0,0,-2.2],exitLocal:[-1.2,0,-1.4],camLocal:[2.4,1.9,-2.8],camTargetLocal:[0,1,.2]})
station('bike','Exercise Bike','bike','Seated stationary bike.',52.9,-273.6,PI/2,buildBike,{y:UY,block:[1,1.6],approachLocal:[0,0,-2],exitLocal:[-1.2,0,-1.4],camLocal:[2.4,1.9,-2.8],camTargetLocal:[0,1,.2]})
station('elliptical','Elliptical','elliptical','Elliptical trainer by the windows.',52.9,-285.4,PI/2,buildElliptical,{y:UY,block:[1.1,2],approachLocal:[0,0,-2.1],exitLocal:[-1.2,0,-1.4],camLocal:[2.4,1.9,-2.8],camTargetLocal:[0,1.1,.1]})
station('matcore','Mat Core Work','matCore','Crunches on the training mat.',35.8,-276.5,0,(grp)=>{ebox(grp,1.9,.03,1.1,std(0x2b2e33,.9),0,.02,.25);medicineBalls(grp);return {}},{y:UY,approachLocal:[0,0,1.8],exitLocal:[1.4,0,1.2],camLocal:[2.4,1.8,2.6],camTargetLocal:[0,.7,0]})
station('matstretch','Stretching Mat','matStretch','Seated stretch and mobility flow.',37,-273.6,PI,(grp)=>{ebox(grp,1.9,.03,1.1,std(0x2b2e33,.9),0,.02,.2);return {}},{y:UY,approachLocal:[0,0,1.8],exitLocal:[-1.4,0,1],camLocal:[2.4,1.8,-2.2],camTargetLocal:[0,.8,0]})
// dumbbell racks along the south mirror wall (upgraded Blender 5.3.0 2-tier 22-dumbbell rack)
{
 W.block(44,-273.1,11,.56,0,1.3)
 const rack=new T.Group();rack.position.set(44,UY,-273.1);g.add(rack)
 EQ.buildDumbbellRack(rack)
}

// ---------- gym UI, dialogue, exercise sessions, NPC brains ----------
const gymUI=document.createElement('div');gymUI.id='gymUI'
gymUI.innerHTML='<button id="gymPrompt" type="button" hidden></button>'+
 '<div id="gymDialog" hidden><div id="gymCard"><div class="gymEyebrow"></div><h3></h3><p></p><div id="gymOptions"></div></div></div>'+
 '<div id="gymStatus" hidden><div class="gymName"></div><div class="gymReps"></div><div class="gymHow"></div></div>'
document.body.append(gymUI)
const promptEl=gymUI.querySelector('#gymPrompt'),dialogEl=gymUI.querySelector('#gymDialog'),
 statusEl=gymUI.querySelector('#gymStatus'),statusName=statusEl.querySelector('.gymName'),
 statusReps=statusEl.querySelector('.gymReps'),statusHow=statusEl.querySelector('.gymHow')
const uiObj=()=>ctx.ui();const gameCtl=()=>ctx.game
let dialogue=null
// Snap interaction points to clear floor, including both sides of benches.
for(const st of stations){
 for(const v of [st.approach,st.exit]){
   const ok=(x,z)=>W.floor(x,z)>3.6&&!W.blocked(x,z,.39)&&x>34.65&&x<53.5&&z>-287.45&&z<-272.5
   search:for(let radius=0;radius<3;radius+=.15)for(let i=0;i<24;i++){
     const x=v.x+radius*cos(i*PI/12),z=v.z+radius*sin(i*PI/12)
     if(ok(x,z)){v.set(x,UY,z);break search}
   }
 }
 st.camPos.z=clamp(st.camPos.z,-287.6,-272.4)
 st.camPos.x=clamp(st.camPos.x,34.45,53.6)
}
function openDialogue(spec){
  if(!spec)return
  sfx('uiOpen')
  dialogue=spec
  const translation=story.translate(spec)
  const bodyText=translation||spec.body||''
  if(spec.eyebrow!=='BODY MECHANICS')story.speak(spec.title,bodyText,'en-IN',spec.spokenParts)
  dialogEl.querySelector('#voiceChoice')?.remove()
  const ui=uiObj()
  if(ui&&ui.mode==='play')ui.pause('root')
  const menu=document.getElementById('menu');if(menu)menu.style.visibility='hidden'
  const card=dialogEl.querySelector('#gymCard');if(card)card.className=''
  const optsReset=dialogEl.querySelector('#gymOptions');if(optsReset)optsReset.className=''
  dialogEl.querySelector('.gymEyebrow').textContent=spec.eyebrow||'BODY MECHANICS'
  dialogEl.querySelector('h3').textContent=spec.title
  dialogEl.querySelector('p').textContent=translation||spec.body||''
  const opts=dialogEl.querySelector('#gymOptions');opts.innerHTML=''
  spec.options.forEach((opt,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=opt.label
    if(opt.primary)b.className='primary'
    b.onclick=()=>chooseOption(i)
    opts.append(b)
  })
  dialogEl.hidden=false
  const first=opts.querySelector('button');if(first)first.focus()
}
function closeDialogue(resume=true){
  if(dialogue)sfx('uiClose')
  if(dialogue)story.stopSpeech()
  dialogue=null;dialogEl.hidden=true
  const menu=document.getElementById('menu');if(menu)menu.style.visibility=''
  if(resume){const ui=uiObj();if(ui&&ui.mode!=='play')ui.command('play')}
}
function chooseOption(i){
  sfx('uiSelect')
  // A double click fires this twice; the first click closes the dialogue.
  const opt=dialogue?.options?.[i];if(!opt)return
  if(opt.next){const next=opt.next;closeDialogue(false);const spec=typeof next==='function'?next():next;if(spec)openDialogue(spec)}
  else{closeDialogue(opt.resume!==false);if(opt.run)opt.run()}
}
const sessions=new Map() // person -> session
function oscOf(s){return (1-Math.cos(s.cycle*PI*2))/2}
const sstep=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
let exiting=null
function blendEntry(p,s){
  if(!s.entry)return
  const k=sstep(s.t/.7)
  if(k>=1){s.entry=null;return}
  const tp=p.group.position.clone(),tq=p.group.quaternion.clone()
  p.group.position.lerpVectors(s.entry.pos,tp,k)
  p.group.quaternion.slerpQuaternions(s.entry.quat,tq,k)
}
function startExercise(st,person,isPlayer=false,opts={}){
  if(st.occupiedBy||!person.loaded||sessions.has(person)||(!isPlayer&&st.vacantUntil>gameNow)||isPlayer&&ctx.uiMode()!=="play")return false
  if(person===people.player&&exiting)return false
  st.occupiedBy=person.name;st.reps=0
  const entryPos=isPlayer?new T.Vector3(gameCtl().walk.x,W.floor(gameCtl().walk.x,gameCtl().walk.z),gameCtl().walk.z):person.group.position.clone()
  if(!isPlayer){
    const npc=[...npcs.values()].find(n=>n.person===person)
    if(npc)Object.assign(npc,{goal:null,path:null,state:'exercise',station:st})
    // Scripted starts away from the machine must not interpolate across walls.
    if(Math.hypot(entryPos.x-st.approach.x,entryPos.z-st.approach.z)>1.2)
      entryPos.set(st.approach.x,W.floor(st.approach.x,st.approach.z),st.approach.z)
  }
  const entryQuat=isPlayer?new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),gameCtl().walk.yaw+PI):person.group.quaternion.clone()
  const s={st,person,isPlayer,t:0,cycle:0,osc:0,maxReps:opts.maxReps||0,maxTime:opts.maxTime||0,cueAt:0,
    entry:{pos:entryPos,quat:entryQuat}}
  sessions.set(person,s)
  st.restBar=st.parts.bar?.position.clone()
  person.detachAll();person.group.rotation.order='YXZ'
  if(st.type==='treadmill'){
    person.play('Run');person.current.timeScale=.9
    person.setPose(p=>{EX.treadmill(p,st,s.osc,s.t,0);blendEntry(p,s)},'rootOnly')
  }else{
    person.setPose(p=>{EX[st.type](p,st,s.osc,s.t,0);blendEntry(p,s)})
  }
  if(st.props==='dumbbells'&&st.parts.dL){
    st.parts.dL.visible=st.parts.dR.visible=true
  }
  if(st.props==='dumbbellR'&&st.parts.dR){
    st.parts.dR.visible=true
  }
  // Avoid broadcasting all NPC equipment sounds across the district.
  if(isPlayer&&!opts.initial){
    sfx(st.type==='treadmill'?'treadmill':st.type==='bike'?'bike':'plates')
  }
  if(isPlayer){
    people.setExerciseActive(true);gameCtl().setFrozen(true)
    statusName.textContent=st.name.toUpperCase()
    statusHow.innerHTML='<kbd>E</kbd> or <kbd>Space</kbd> to finish'
    statusEl.hidden=false;statusReps.textContent=''
    if(st.type==='benchPress'||st.type==='squat')requestSpot(st)
  }
  return true
}
function finishStop(person,st,isPlayer,quiet,sessionT){
  person.poseFn=null;person.poseMode='reset';person.clearPose()
  person.group.rotation.set(0,person.group.rotation.y,0)
  if(!isPlayer)person.group.position.copy(st.exit)
  if(isPlayer){
    people.setExerciseActive(false);gameCtl().setFrozen(false)
    statusEl.hidden=true
    const ex=st.exit
    const toSt=Math.atan2(-(st.x-ex.x),-(st.z-ex.z))
    gameCtl().setWalk(ex.x,ex.z,toSt,0)
    if(!quiet){
      if(st.type==='treadmill')ctx.notice(`Workout done \u00b7 ${Math.floor(sessionT/60)}:${String(Math.floor(sessionT%60)).padStart(2,'0')} on the treadmill`)
      else ctx.notice(`Set complete \u00b7 ${st.reps} reps`)
    }
    if(!quiet)story.finish(st,sessionT)
    ctx.audio.cue('click')
    sfx('uiConfirm')
  }
}
function stopExercise(person,quiet=false){
  const s=sessions.get(person);if(!s)return
  s.st.vacantUntil=gameNow+1.2
  const {st,isPlayer}=s
  sessions.delete(person);st.occupiedBy=null
  st.parts.display?.()
  st.group.userData.lifts?.forEach(l=>l.position.y=0)
  if(st.restBar&&st.parts.bar)st.parts.bar.position.copy(st.restBar)
  if(st.type==='latPulldown')setCable(st.parts.cable,st.parts.pulley,st.restBar)
  person.detachAll()
  if(st.parts.dL){st.group.add(st.parts.dL);st.parts.dL.visible=false;st.parts.dL.position.set(0,.45,-.3);st.parts.dL.rotation.set(0,0,0)}
  if(st.parts.dR){st.group.add(st.parts.dR);st.parts.dR.visible=false;st.parts.dR.position.set(0,.45,st.props==='dumbbellR'?.4:-.3);st.parts.dR.rotation.set(0,0,0)}
  if(st.parts.handle){
    st.parts.handle.position.set(0,.95,-.2)
    setCable(st.parts.cable,st.parts.pulley,st.parts.handle.position)
  }
  if(st.parts.handles)st.parts.handles.forEach((h,i)=>{
    h.visible=false;setCable(st.parts.cables[i],st.parts.pulleys[i],st.parts.pulleys[i])
  })
  if(isPlayer&&person.loaded&&!quiet){
    const ex=st.exit,toSt=Math.atan2(-(st.x-ex.x),-(st.z-ex.z))
    exiting={person,st,t:0,sessionT:s.t,quiet,
      fromPos:person.group.position.clone(),fromQuat:person.group.quaternion.clone(),
      toPos:new T.Vector3(ex.x,W.floor(ex.x,ex.z),ex.z),
      toQuat:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),toSt)}
    statusEl.hidden=true
    return
  }
  finishStop(person,st,isPlayer,quiet,s.t)
}
function exitingTick(dt){
  if(!exiting)return
  exiting.t+=dt
  const k=sstep(exiting.t/.45),p=exiting.person
  p.group.position.lerpVectors(exiting.fromPos,exiting.toPos,k)
  p.group.quaternion.slerpQuaternions(exiting.fromQuat,exiting.toQuat,k)
  if(exiting.t>=.45){const e=exiting;exiting=null;finishStop(e.person,e.st,true,e.quiet,e.sessionT)}
}
function exerciseTick(dt,t){
  for(const s of [...sessions.values()]){
    const {st,person,isPlayer}=s
    s.t+=dt
    const rate=EX_RATE[st.type]||.5
    s.cycle=(s.t*rate)%1
    if(st.type!=='treadmill')st.reps=Math.floor(s.t*rate+1e-8)
    s.osc=oscOf(s)
    if(st.parts.beltTex)st.parts.beltTex.offset.y=(s.t*3.5)%1
    st.parts.display?.(s.t)
    st.group.userData.lifts?.forEach(l=>l.position.y=.345*s.osc)
    if(isPlayer&&(st.type==='benchPress'||st.type==='squat')&&s.cycle>0.92&&t-s.cueAt>1.4){s.cueAt=t;try{ctx.audio.cue('rep')}catch{}}
    if(isPlayer){
      const cam=ctx.camera
      if(!s.camInit||cam.position.distanceTo(st.camPos)>7){cam.position.copy(st.camPos);s.camInit=true}
      else cam.position.lerp(st.camPos,min(1,dt*7))
      cam.lookAt(st.camTgt.x,st.camTgt.y,st.camTgt.z)
      if(cam.fov!==55){cam.fov=55;cam.updateProjectionMatrix()}
      if(st.type==='treadmill')statusReps.textContent=`${Math.floor(s.t/60)}:${String(Math.floor(s.t%60)).padStart(2,'0')}`
      else statusReps.textContent=st.reps+' '+ (st.reps===1?'rep':'reps')
    }
    if(!isPlayer&&((s.maxReps&&st.reps>=s.maxReps)||(s.maxTime&&s.t>=s.maxTime)))stopExercise(person)
  }
}
// soft beep-ish feedback through existing cue names (added in sound.js)
// ---------- NPC brains ----------
function mulberry(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
const npcs=new Map()
const checkedInState={done:false}
const story=chapter(scene,W,ctx,people,npcs,stopExercise,npcWalk,checkedInState,stations)
ctx.npcs=npcs
ctx.story=story
ctx.hitNpc=story.hit
const powers=createPowers(scene,W,ctx,people)
ctx.powers=powers
const chatCounts={}
function rngFor(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return mulberry(h)}
function npcOf(id){return npcs.get(id)}
function setupNPCs(){
  // Street actors can finish loading before the indoor cast.
  if(npcs.has('receptionist'))return
  let order=0
  for(const c of cast){
    if(c.id==='player')continue
    const person=people.persons.get(c.id);if(!person)continue
    npcs.set(c.id,{id:c.id,person,rng:rngFor(c.id),state:'idle',hp:100,dead:false,panic:0,stun:0,timer:.4+order++*.64,goal:null,station:null,spotFor:null,seq:0,waitT:0,waveAt:-99})
  }
  // Open with a running class. Start in place without a walk-in or an audio burst.
  for(const [id,station,elapsed] of [['memberRohan','tread1',8],['memberIsha','dbrow',2],['memberSana','lat',4]]){
    const npc=npcs.get(id),st=stations.find(s=>s.id===station)
    if(!npc||!st||!startExercise(st,npc.person,false,{maxTime:52,maxReps:12,initial:true}))continue
    Object.assign(npc,{state:'exercise',station:st,seq:MEMBER_SEQ[id].indexOf(station)+1})
    sessions.get(npc.person).t=elapsed
  }
  // receptionist typing pose
  const rec=npcs.get('receptionist')
  if(rec){
    rec.person.setPose(p=>{
      const base=p.group.position
      const t=performance.now()*.001
      const bob=Math.sin(t*7)*.006
      p.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',_t1.set(base.x-.18,1.2+bob,base.z-.55),_t2.set(-.6,-.7,-.2))
      p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',_t1.set(base.x+.2,1.2-bob,base.z-.55),_t2.set(.6,-.7,-.2))
    })
  }
}
function npcWalk(npc,x,z,onArrive){
  const pos=npc.person.group.position
  // Prefer unobstructed diagonals and cut grid corners only with full clearance.
  const clearLine=(ax,az,bx,bz)=>{
    const steps=Math.ceil(Math.hypot(bx-ax,bz-az)/.14)
    let y=W.floor(ax,az)
    for(let i=1;i<=steps;i++){
      const u=ax+(bx-ax)*i/steps,v=az+(bz-az)*i/steps,h=W.floor(u,v)
      if(W.blocked(u,v,.34)||Math.abs(y-h)>.25)return false
      y=h
    }
    return true
  }
  // Search a 30 cm grid. Retain only turns and the destination.
  const queue=[{x:pos.x,z:pos.z}],seen=new Set(),path=[]
  let end=clearLine(pos.x,pos.z,x,z)?{x,z}:null
  for(let i=0;!end&&i<queue.length&&i<5500;i++){
    const a=queue[i]
    if(Math.hypot(x-a.x,z-a.z)<.38){end=a;break}
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const X=a.x+u*.3,Z=a.z+v*.3,k=Math.round(X*10)*10000+Math.round(Z*10)
      if(seen.has(k))continue
      if(X<26.6||X>53.6||Z<-287.5||Z>-272.5||W.blocked(X,Z,.34)){seen.add(k);continue}
      if(Math.abs(W.floor(a.x,a.z)-W.floor(X,Z))>.25)continue
      seen.add(k);queue.push({x:X,z:Z,prev:a,u,v})
    }
  }
  if(!end){npc.timer=2;npc.state='idle';npc.person.play('Idle');return}
  for(let a=end,last=null;a.prev;last=a,a=a.prev)if(!last||a.u!==last.u||a.v!==last.v)path.unshift([a.x,a.z])
  if(!path.length)path.push([end.x,end.z])
  for(let i=0;i+1<path.length;){
    const [ax,az]=i?path[i-1]:[pos.x,pos.z]
    if(clearLine(ax,az,...path[i+1]))path.splice(i,1)
    else i++
  }
  npc.state='walk';npc.path=path;npc.goal={x:path[0][0],z:path[0][1],onArrive};npc.waitT=0
  npc.person.play('Walk')
}
function faceTarget(person,tx,tz,dt,rate=6){
  const dx=tx-person.group.position.x,dz=tz-person.group.position.z
  if(Math.hypot(dx,dz)<.05)return
  const target=Math.atan2(dx,dz)
  person.yaw+=angle(person.yaw,target)*min(1,dt*rate)
  person.group.rotation.y=person.yaw
}
function npcMoveTick(npc,dt){
  const p=npc.person,pos=p.group.position
  if(npc.state!=='walk'||!npc.goal)return
  const dx=npc.goal.x-pos.x,dz=npc.goal.z-pos.z,dist=Math.hypot(dx,dz)
  if(dist<.065){
    if(npc.path&&npc.path.length>1){
      npc.path.shift()
      npc.goal={x:npc.path[0][0],z:npc.path[0][1],onArrive:npc.goal.onArrive}
      return
    }
    npc.state='idle';p.play('Idle');const cb=npc.goal.onArrive;npc.goal=null;npc.path=null;if(cb)cb();return
  }
  const speed=npc.panic>0?4.1:dist>11?2.7:1.35,step=Math.min(dist,speed*dt)
  const nx=pos.x+dx/dist*step,nz=pos.z+dz/dist*step
  if(W.blocked(nx,nz,.32)&&!W.blocked(pos.x,pos.z,.32)){
    npc.waitT+=dt
    if(npc.waitT>.7){
      npc.sideTries=(npc.sideTries||0)+1
      if(npc.sideTries>6){npc.state='idle';npc.goal=null;npc.path=null;npc.timer=1.2;npc.sideTries=0;return}
      npc.goal.x+=(npc.rng()-.5)*1.8;npc.goal.z+=(npc.rng()-.5)*1.8;npc.waitT=0
    }
    return
  }
  npc.waitT=0
  pos.x=nx;pos.z=nz
  const fy=W.floor(nx,nz);pos.y+=(fy-pos.y)*min(1,dt*9)
  faceTarget(p,npc.goal.x,npc.goal.z,dt,5)
  if(p.current)p.current.timeScale=clamp(speed/1.35,.7,1.3)
}
function pickStationWork(npc,seq){
  const id=seq[npc.seq%seq.length];npc.seq++
  const st=stations.find(s=>s.id===id)
  if(!st||st.occupiedBy){npc.timer=1.5;return}
  npcWalk(npc,st.approach.x,st.approach.z,()=>{
    const isCardio=st.type==='treadmill'||st.type==='bike'||st.type==='elliptical'
    const ok=startExercise(st,npc.person,false,isCardio?{maxTime:38+npc.rng()*25}:{maxReps:7+Math.floor(npc.rng()*7)})
    if(ok){npc.station=st;npc.state='exercise'}
    else{npc.state='idle';npc.timer=2.5}
  })
}
const MEMBER_SEQ={
 memberArun:['bike','elliptical'],
 memberNila:['matstretch','matcore'],
 memberIsha:['dbrow','dbpress'],
 memberRohan:['tread1','matcore','tread0'],
 memberKabir:['bench','dbpress'],
 memberSana:['row','lat'],
 memberVikram:['legpress','crossover'],
}
function brainTick(dt,t){
  if(!people.loaded||dt<=0)return
  const player=people.player,ppos=player.group.position
  const pWalk=gameCtl().walk
  for(const npc of npcs.values()){
    const p=npc.person
    if(npc.isCrowd||!p.loaded||npc.dead)continue
    if(npc.stun>0){
      npc.stun=Math.max(0,npc.stun-dt)
      if(!npc.stun)p.play(npc.goal?'Run':'Idle')
      continue
    }
    if(npc.panic>0){
      npc.panic-=dt
      if(npc.state==='walk')npcMoveTick(npc,dt)
      if(npc.panic<=0&&npc.id==='receptionist'){
        npc.goal=npc.path=null;p.yaw=Math.PI;p.group.rotation.y=Math.PI
        p.group.position.set(28.5,.02,-273.6);npc.state='idle';p.play('Idle');setupReceptionPose(npc)
      }
      continue
    }
    if(npc.id==='receptionist'){
      const d=Math.hypot(pWalk.x-p.group.position.x,pWalk.z-p.group.position.z)
      if(d<5)faceTarget(p,pWalk.x,pWalk.z,dt,4)
      else faceTarget(p,p.group.position.x,p.group.position.z-1,dt,2)
      if(d<3.2&&t-npc.waveAt>18&&p.actions.Wave){
        npc.waveAt=t;p.poseFn=null;p.play('Wave')
        setTimeout(()=>{if(p.loaded&&!npc.dead&&!npc.panic){setupReceptionPose(npc);p.play('Idle')}},2400)
      }
      continue
    }
    if(combatTick(npc,dt,t,pWalk))continue
    if(combat.bout&&!combat.bout.result){
      if(npc.goal)npcMoveTick(npc,dt)
      else p.play('Idle')
      continue
    }
    // watchdog: a walk with no progress for 4s is cancelled and repicked
    if(npc.state==='walk'){
      const wp=p.group.position
      if(!npc._wp||Math.hypot(wp.x-npc._wp.x,wp.z-npc._wp.z)>.25){npc._wp={x:wp.x,z:wp.z};npc._stillT=0}
      else{npc._stillT=(npc._stillT||0)+dt}
      if((npc._stillT||0)>4){
        npc.state='idle';npc.goal=null;npc.path=null;npc.timer=1;npc._stillT=0
        const rec=(floorYAt(wp.x,wp.z)||0)>3?[42.8,-284.3]:[29,-280]
        npcWalk(npc,rec[0],rec[1],()=>{npc.timer=1.2})
      }
    }else npc._stillT=0
    npcMoveTick(npc,dt)
    if(npc.spotFor){
      const st=npc.spotFor
      faceTarget(p,pWalk.x,pWalk.z,dt,5)
      if(!sessions.has(people.player)||sessions.get(people.player).st!==st)npc.spotFor=null
      continue
    }
    if(npc.state==='exercise'){
      if(!sessions.has(p)){
        const st=npc.station;npc.station=null
        const ex=st?st.exit:{x:p.group.position.x,z:p.group.position.z}
        npcWalk(npc,ex.x,ex.z,()=>{npc.timer=2+npc.rng()*3})
      }
      continue
    }
    if(npc.state==='walk')continue
    npc.timer-=dt
    if(npc.timer>0)continue
    if(npc.id==='trainerMira'||npc.id==='trainerDev'){
      const pool=['bench','squat','crossover','dbpress','tread1','matstretch']
      const st=stations.find(s=>s.id===pool[Math.floor(npc.rng()*pool.length)])
      if(st)npcWalk(npc,st.approach.x+(npc.rng()-.5)*1.6,st.approach.z+(npc.rng()-.5)*1.2,()=>{
        faceTarget(p,st.x,st.z,dt,3);npc.timer=4+npc.rng()*6
      })
      else npc.timer=2
    }else{
      const seq=MEMBER_SEQ[npc.id]
      if(seq)pickStationWork(npc,seq)
      else npc.timer=3
    }
  }
}
function setupReceptionPose(npc){
  const p=npc.person
  p.setPose(pp=>{
    const base=pp.group.position,t2=performance.now()*.001,bob=Math.sin(t2*7)*.006
    pp.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',_t1.set(base.x-.18,1.2+bob,base.z-.55),_t2.set(-.6,-.7,-.2))
    pp.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',_t1.set(base.x+.2,1.2-bob,base.z-.55),_t2.set(.6,-.7,-.2))
  })
}
function requestSpot(st){
  for(const id of ['trainerMira','trainerDev']){
    const npc=npcs.get(id);if(!npc||npc.dead||sessions.has(npc.person))continue
    const spot=toWorldVec(st,[-1.65,0,-.3])
    npc.spotFor=st
    npcWalk(npc,spot.x,spot.z,()=>{})
    return
  }
}
// walking via stairs needs intermediate waypoints for members/trainers crossing floors
// (handled implicitly: straight targets pass the blocked() check on the stair rect)
// ---------- dialogue content ----------
function faceWalkTo(wx,wz){
  const g=gameCtl(),w=g.walk
  const yaw=Math.atan2(-(wx-w.x),-(wz-w.z))
  g.setWalk(w.x,w.z,yaw,w.pitch)
}
function langTag(){return 'en'}
function topicNode(id,topicId,n,lang){
  const t=(TOPICS[id]||[]).find(x=>x.id===topicId)
  if(!t)return libraryDialogue(id)
  const lines=t.lines.en
  const spokenParts=[lines[(n-1)%lines.length]]
  if(lines.length>1)spokenParts.push(lines[n%lines.length])
  const body=spokenParts.join(' ')
  return {eyebrow:'CONVERSATION',title:SPEAKERS[id]||id,body,spokenParts,
    options:[{label:'Ask something else',next:()=>libraryDialogue(id)},
      {label:'Leave',run:()=>{}}]}
}
function libraryDialogue(id){
  const topics=TOPICS[id]
  if(!topics)return null
  const n=chatCounts[id]||1,lang=langTag()
  return {eyebrow:id.startsWith('trainer')?'PERSONAL TRAINER':'MEMBER',title:SPEAKERS[id]||id,
    body:opening(id,n,lang),
    options:[...topics.map(t=>({label:topicLabel(t,lang),next:()=>topicNode(id,t.id,n,lang)})),
      {label:'Leave',run:()=>{}}]}
}
function personDialogue(id){
  const npc=npcs.get(id),p=npc?npc.person:people.persons.get(id)
  const name=p?p.name:id
  chatCounts[id]=(chatCounts[id]||0)+1
  const n=chatCounts[id]
  if(id==='receptionist'){
    const result=story.reception();if(result)return result
    return {
      eyebrow:'RECEPTION',title:'Aisha',
      body:checkedInState.done?"You are checked in. The gym floor is upstairs — stairs at the back, lift on the right. Have a good workout.":"Welcome! Our relay runner is stuck in ECR traffic. Can you take the last leg? Ten seconds on a treadmill, then three reps on a strength machine.",
      options:[
        ...(checkedInState.done?[]:[{label:'Check in · I’m in',primary:true,run:()=>{checkedInState.done=true;story.checkIn();try{ctx.audio.cue('checkin')}catch{}}}]),
        {label:'Membership question',next:()=>({eyebrow:'MEMBERSHIP',title:'Aisha',body:'Day pass, monthly, or annual — all give full gym floor access. Personal training is booked at the desk. Cardio and strength areas are open.',options:[{label:'Ask for a trainer',run:requestTrainerToDesk},{label:'Back',next:()=>personDialogue('receptionist')}]})},
        {label:'Ask for a trainer',run:requestTrainerToDesk},
        {label:'Casual chat',run:()=>ctx.notice(n%2?'Busy morning — the treadmills by the windows are free.':'We just restocked the dumbbell racks.')},
        {label:'Leave',run:()=>{}},
      ]}
  }
  const lib=libraryDialogue(id)
  if(lib)return lib
  if(id.startsWith('trainer')){
    const tips=[
      'Warm up five minutes before heavy sets — treadmill or bike.',
      'Control the negative. If the bar slows down, the set is done.',
      'Squats: feet flat, knees track over toes, chest proud.',
      'Rest a full minute between hard sets. Growth happens between reps.',
    ]
    return {eyebrow:'PERSONAL TRAINER',title:name,
      body:n===1?(id==='trainerMira'?'I am Mira. Hear that double click? That is our relay clock. You take the window lane.':'Dev here. Kabir bet me nobody would take the last leg. Make him buy breakfast.'):tips[(n-2)%tips.length],
      options:[
        {label:'Trainer tip',run:()=>ctx.notice(tips[Math.floor(npc.rng()*tips.length)])},
        {label:'Spot me on the bench',run:()=>ctx.notice('Find me when you load the bar — I\'ll be there.')},
        {label:'How is the gym today?',run:()=>ctx.notice('Steady. Cardio row is quiet right now.')},
        {label:'Leave',run:()=>{}},
      ]}
  }
  const lines={
    memberArun:['My cycle chain snapped on ECR. I came in to finish the ride.','The view is better here. Fewer buses, too.'],
    memberNila:['Mira started this relay with a kitchen timer. We still use the same bell.','Listen for two clicks. That’s the handoff.'],
    memberIsha:['I wrote our team name on the board. Don’t let Dev change it to Team Dosa.','Aisha has the times downstairs. I’m hoping for silver.'],
    memberRohan:['I race the buses outside. They have to stop at the lights. I don’t.','Window lane is yours. I need a breather.'],
    memberKabir:['Dev still owes me two dosas from the last relay.','I said I would buy breakfast. I never said where.'],
    memberSana:['One more pull and I get to pick the playlist.','I can hear the cable squeak even through my headphones.'],
    memberVikram:['My lift was taking ages. I counted the stairs as my warm-up.','Twenty steps. I counted twice.']
  }[id]
  return {eyebrow:'MEMBER',title:name,body:lines[(n-1)%lines.length],
    options:[
      {label:'How\'s your workout?',run:()=>ctx.notice('Good — halfway through. Feeling strong today.')},
      {label:'Any tips for a beginner?',run:()=>ctx.notice('Ask the trainers. And never skip leg day with a straight face.')},
      {label:'Leave',run:()=>{}},
    ]}
}
function requestTrainerToDesk(){
  const npc=npcs.get('trainerMira')
  if(npc&&!npc.dead){npcWalk(npc,29.5,-283.4,()=>{faceWalkTo(npc.person.group.position.x,npc.person.group.position.z)})}
  ctx.notice(npc?.state==='walk'?'Mira is on her way to reception':'Mira is unavailable right now')
}
function stationDialogue(st){
  if(st.occupiedBy){ctx.notice(st.name+' is in use right now');return}
  openDialogue({eyebrow:'BODY MECHANICS',title:st.name,body:st.desc+(document.documentElement.classList.contains('touch-play')?' Tap Finish set when you’re done.':' Press E or Space to finish.'),
    options:[
      {label:'Start exercise',primary:true,run:()=>startExercise(st,people.player,true)},
      {label:'Leave',run:()=>{}},
    ]})
}
// ---------- interaction detection ----------
let currentInteract=null
const deskPoint={x:SITE.desk.x,z:SITE.desk.z-1.2}
function detectInteract(){
  currentInteract=null
  if(ctx.game.walk.roof||ctx.game.walk.flying)return
  if(combat.bout||combat.down>0||ctx.uiMode()!=='play'||!people.loaded||dialogue||sessions.has(people.player)||exiting)return
  const g=gameCtl()
  if(g.driving)return
  const wx=g.walk.x,wz=g.walk.z,wy=W.floor(wx,wz);if(lift.state!=="idle")return
  // Priority 1: a person actually faced by the player, with clear line of
  // sight. Facing matters, not just distance, so a station cannot steal the
  // prompt from someone standing beside it.
  let best=null,bestD=1e9
  const fx=-Math.sin(g.walk.yaw),fz=-Math.cos(g.walk.yaw)
  if(people.loaded){
    for(const npc of npcs.values()){
      if(npc.isCrowd||npc.id==='receptionist')continue
      const pos=npc.person.group.position
      const dx=pos.x-wx,dz=pos.z-wz,d=Math.hypot(dx,dz)
      if(npc.dead||npc.fight||npc.stun>0||npc.panic||Math.abs(pos.y-wy)>.65||d>2.1)continue
      if(d>.01&&(dx*fx+dz*fz)/d<.3)continue
      let hidden=false
      for(let l=.4;l<d-.6;l+=.3)if(W.blocked(wx+dx*l/d,wz+dz*l/d,.05,1.2)){hidden=true;break}
      if(hidden)continue
      if(d<bestD){best={kind:'person',id:npc.id,label:'Talk to '+npc.person.name.split(' ')[0]};bestD=d}
    }
  }
  const dd=Math.hypot(wx-deskPoint.x,wz-deskPoint.z)
  if(!best&&npcs.has("receptionist")&&!npcs.get("receptionist")?.dead&&!npcs.get("receptionist")?.panic&&dd<1.9)best={kind:'person',id:'receptionist',label:'Talk to Aisha at reception'}
  // Priority 2: equipment, only when no person interaction is available.
  if(!best)for(const st of stations){
    const d=Math.hypot(wx-st.approach.x,wz-st.approach.z)
    if(Math.abs(st.y-wy)<.45&&d<1.65&&d<bestD){
      best=st.occupiedBy?{kind:'station',st,label:st.name+' \u2014 In use',noKey:true}:{kind:'station',st,label:'Use '+st.name}
      bestD=d
    }
  }
  const Lz=SITE.lift
  if(wx>Lz.x0&&wx<Lz.x1&&wz>Lz.z0&&wz<Lz.z1)best={kind:'liftInside',label:lift.floor===0?'Lift \u2014 ride to gym floor':'Lift \u2014 ride down'}
  else{
    const dg=Math.hypot(wx-31.2,wz+282.4)
    if(wy<.3&&dg<1.55&&dg<bestD){best={kind:'liftCall',floor:0,label:'Lift \u2014 call / enter'};bestD=dg}
    const du=Math.hypot(wx-34.6,wz+282.4)
    if(wy>3.5&&du<1.55&&du<bestD){best={kind:'liftCall',floor:1,label:'Lift \u2014 call / enter'};bestD=du}
  }
  if(!best&&wx>32&&wx<40.82&&Math.abs(Math.abs(wz+254)-3.25)<1.72){
    best={kind:'counter',cafe:false,label:'Browse Fit Mart'}
  }
  if(!best&&wx>40.4&&wx<42.8){
    for(const z of [-306,-254])if(Math.abs(wz-z)<3.9){
      best={kind:'counter',cafe:z===-306,label:z===-306?'Order at Coastal Café':'Visit Fit Mart'}
    }
  }
  currentInteract=best
}
const SHOP_CATALOG={
 cafe:{
   eyebrow:'COASTAL CAFÉ  ·  ECR CHENNAI',
   title:'Coastal Café',
   sub:'Artisan South Indian brews, chilled coolers & warm bakes',
   theme:'cafe',
   items:[
     {label:'Filter Coffee',price:'₹120',hp:15,tag:'SIGNATURE',stat:'STAMINA +30',img:'assets/cafe/card-coffee.jpg'},
     {label:'Lime Soda',price:'₹140',hp:18,tag:'CHILLED',stat:'HYDRATION +40',img:'assets/cafe/card-limesoda.jpg'},
     {label:'Idli & Sambar',price:'₹180',hp:35,tag:'FUEL MEAL',stat:'RECOVERY +50',img:'assets/cafe/card-idli.jpg'},
     {label:'Fresh Bake',price:'₹160',hp:22,tag:'OVEN FRESH',stat:'ENERGY +25',img:'assets/cafe/card-bake.jpg'},
   ]
 },
 mart:{
   eyebrow:'FIT MART  ·  PRO NUTRITION DROP',
   title:'Fit Mart',
   sub:'Performance fuel, lab-grade whey & hydration essentials',
   theme:'mart',
   items:[
     {label:'Whey Isolate',price:'₹2,499',hp:45,tag:'25G PROTEIN',stat:'POWER +48',img:'assets/fitmart/card-protein.jpg'},
     {label:'Tender Coconut',price:'₹120',hp:20,tag:'ELECTROLYTES',stat:'HYDRATION +45',img:'assets/fitmart/card-coconut.jpg'},
     {label:'Pro Oats Bowl',price:'₹280',hp:32,tag:'HIGH FIBER',stat:'ENDURANCE +38',img:'assets/fitmart/card-oats.jpg'},
     {label:'Hyper Energy',price:'₹190',hp:28,tag:'ZERO SUGAR',stat:'SPEED +35',img:'assets/fitmart/card-energy.jpg'},
   ]
 }
}
function openShopUI(isCafe){
 const spec=isCafe?SHOP_CATALOG.cafe:SHOP_CATALOG.mart
 sfx('uiOpen')
 dialogue={eyebrow:spec.eyebrow,title:spec.title,options:[]}
 const ui=uiObj();if(ui&&ui.mode==='play')ui.pause('root')
 const menu=document.getElementById('menu');if(menu)menu.style.visibility='hidden'
 const card=dialogEl.querySelector('#gymCard')
 card.className='shopCard shop-'+spec.theme
 dialogEl.querySelector('.gymEyebrow').textContent=spec.eyebrow
 dialogEl.querySelector('h3').textContent=spec.title
 dialogEl.querySelector('p').textContent=spec.sub+'  ·  '+combat.hp+' / '+combat.max+' HP'
 const opts=dialogEl.querySelector('#gymOptions')
 opts.className='shopGrid'
 opts.innerHTML=spec.items.map((it,i)=>`<button type="button" class="prodCard" data-idx="${i}">
   <span class="prodTag">${it.tag}</span>
   <img src="${it.img}" alt="${it.label}">
   <div class="prodMeta">
     <strong>${it.label}</strong>
     <div class="prodRow"><span class="prodStat">${it.stat}</span><span class="prodHp">+${it.hp} HP</span></div>
     <div class="prodBar"><i style="width:${Math.min(100,it.hp*2.2)}%"></i></div>
     <div class="prodBuy"><span>${it.price}</span><b>BUY</b></div>
   </div>
 </button>`).join('')+'<button type="button" class="shopClose">Back</button>'
 opts.querySelectorAll('.prodCard').forEach((btn,i)=>{
   btn.onclick=()=>{
     const it=spec.items[i]
     sfx('uiSelect')
     const before=combat.hp
     combat.hp=Math.min(combat.max,combat.hp+it.hp)
     closeDialogue(true)
     ctx.notice(it.label+'  ·  '+(combat.hp===before?'Full health':'+'+(combat.hp-before)+' HP'))
   }
 })
 opts.querySelector('.shopClose').onclick=()=>closeDialogue(true)
 dialogEl.hidden=false
 opts.querySelector('button')?.focus()
}
function activateInteract(){
  const c=currentInteract;if(!c)return
  if(c.kind==='counter'){openShopUI(c.cafe);return}
  else if(c.kind==='station')stationDialogue(c.st)
  else if(c.kind==='liftInside'){
    if(lift.state==='idle'){gameCtl().setWalk(SITE.lift.cx,SITE.lift.cz);lift.target=1-lift.floor;lift.fromY=lift.y;lift.carrying=true;lift.state='closing';gameCtl().setFrozen(true);try{ctx.audio.cue('door')}catch{}}
  }
  else if(c.kind==='liftCall'){if(lift.state==='idle'&&lift.floor===c.floor)gameCtl().setWalk(32.92,-282.4,c.floor?PI/2:-PI/2)
    else callLift(c.floor)}
  else{
    const npc=npcs.get(c.id),p=npc?npc.person:people.persons.get(c.id)
    if(p)faceWalkTo(p.group.position.x,p.group.position.z)
    openDialogue(personDialogue(c.id))
  }
}
promptEl.addEventListener('click',()=>{
  if(sessions.has(people.player)){stopExercise(people.player);return}
  activateInteract()
})
window.addEventListener('keydown',e=>{
  if(ctx.uiMode()!=='play'||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='KeyE'){
    if(sessions.has(people.player)){stopExercise(people.player);return}
    if(!dialogue&&currentInteract)activateInteract()
  }
  if(e.code==='Space'&&sessions.has(people.player))stopExercise(people.player)
})

 const clerks=[[-306,'oliviaalt',0x843529],[-254,'kenjialt',0x087681]].map(([z,file,top])=>{
   const p=new Person(z===-306?'Barista':'Fit Mart associate','metro/'+file+'.glb',{height:1,top})
   scene.add(p.group);p.group.visible=false
   return {p,z}
 })
 function shopTick(dt,w){
   for(const clerk of clerks){
     const {p,z}=clerk
     const near=(w.air||0)<5.1&&Math.hypot(w.x-40,w.z-z)<29&&!ctx.game.driving
     if(near&&!clerk.loading)clerk.loading=p.load().then(()=>{
       p.group.position.set(44.28,.025,z);p.yaw=-PI/2;p.group.rotation.y=p.yaw
     })
     p.group.visible=near&&p.loaded
     if(!p.group.visible)continue
     faceTarget(p,w.x,w.z,dt,3)
     const dist=Math.hypot(w.x-43.2,w.z-z)
     const wave=dist<5.5&&Math.sin(performance.now()*.0012+z)>.45
     p.play(dist<3.6?'Interact':wave?'Talk':'Idle');p.update(dt)
   }
 }
 const radioTick=clubRadio(g,ctx,box,plane,darkMetal)
 const updateBoard=dressClub(g,{box,plane,cyl,canvasTex,printMaterial,trimYellow,darkMetal,timber,glassMat,W})
 const crowd=createStreetCrowd(scene,W,npcs,{activeCount:matchMedia('(pointer:coarse)').matches?12:24})
 ctx.crowd=crowd
 // Small interior props are not visible through two sets of walls. Preserve
 // exterior furniture, signage, structural meshes and all collision geometry.
 const phone=matchMedia('(pointer:coarse)').matches
 const interior=[]
 const stock=g.children.filter(m=>m.isInstancedMesh&&m.name.startsWith('Fit Mart / '))
 const details=g.children.filter(o=>o.name.startsWith('Asset_')&&o.position.x>31.6)
 function detailVisibility(view){
   const eye=ctx.camera.position
   const above=eye.y>7.7&&eye.x>26&&eye.x<54&&Math.abs(eye.z+280)<8
   if(phone){
     for(const {m,sphere} of smallParts){
       const far=6+11*sphere.radius
       m.visible=ctx.settings.quality!==0||sphere.center.distanceToSquared(eye)<far*far
     }
     if(eye.y<11&&!ctx.game.driving&&view.x>18)approachRooms(view.x,view.z)
     const lobby=eye.y<8&&eye.x>20&&eye.x<54&&Math.abs(eye.z+280)<13
     liftG.visible=lobby
     cab.visible=lobby&&eye.x>18
     desk.visible=lobby
     const nearStock=eye.y<6&&(eye.x-43)**2+(eye.z+254)**2<22**2
     for(const m of stock)m.visible=nearStock
     for(const {mesh,x,z,r2} of interior){
       mesh.visible=eye.y<9&&(eye.x-x)**2+(eye.z-z)**2<r2
     }
   }
   const nearGym=(view.x-40)**2+(view.z+280)**2<26**2&&eye.y<10
   // The solid deck occludes the whole exercise floor when viewed
   // from inside its footprint. Keep physics and schedules running.
   // Reveal individual stations by distance instead of submitting every
   // piece of equipment on the same frame at the entrance.
   for(const st of stations){
     const p=st.group.position
     st.group.visible=!above&&nearGym&&(!phone||eye.x>23)&&((view.x-p.x)**2+(view.z-p.z)**2<19**2||view.x>25)
   }
   for(const o of details){
     const {x,z}=o.position
     const span=phone?14:Math.abs(z+280)<9?19:21
     const behindDeck=phone&&o.position.y>=3.5&&Math.abs(z+280)<9&&eye.x<23
     o.visible=!behindDeck&&eye.y<10&&!(above&&Math.abs(z+280)<8)&&(view.x-x)**2+(view.z-z)**2<span*span
   }
 }
 // Batch immutable shell parts per venue. Meshes with different base
 // colours can share a draw when all other surface properties match.
 const batches=new Map()
 const smallParts=[]
 const phoneGlass=new Map()
 if(phone)for(const m of g.children){
   if(!m.isMesh||!m.visible||m.isInstancedMesh||m.children.length||!m.geometry?.attributes.position||Array.isArray(m.material)||fans.includes(m))continue
   if(m.material===glassMat){
     const key=!!m.geometry.index
     if(!phoneGlass.has(key))phoneGlass.set(key,[])
     phoneGlass.get(key).push(m)
   }
 }
 for(const list of phoneGlass.values()){
   if(list.length<2)continue
   const parts=list.map(m=>{m.updateMatrix();return m.geometry.clone().applyMatrix4(m.matrix)})
   const merged=mergeGeometries(parts)
   parts.forEach(p=>p.dispose())
   if(!merged)continue
   const pane=new T.Mesh(merged,glassMat)
   pane.renderOrder=list[0].renderOrder
   g.remove(...list);g.add(pane)
 }
 for(const mesh of [...g.children]){
   if(!mesh.isMesh||mesh.isInstancedMesh||Array.isArray(mesh.material)||mesh.material.transparent||fans.includes(mesh)||!mesh.visible)continue
   const m=mesh.material
   if(phone&&mesh.position.x>28&&mesh.position.y<6.5){
     const {x,z}=mesh.position
     if(mesh.geometry.attributes.position){
       mesh.geometry.computeBoundingSphere()
       const size=mesh.geometry.boundingSphere.radius
       if(size<4.6){
         // Keep shells, glazing and exterior signs resident. Interior art and
         // fittings are submitted only when the camera approaches their room.
         interior.push({mesh,x,z,r2:(8+1.75*size)**2})
         continue
       }
     }
   }
   if(m.map&&(!phone||m.map.isVideoTexture)&&!m.map.isCanvasTexture)continue
   const tint=m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&!m.map&&!m.normalMap&&!m.roughnessMap&&!m.metalnessMap&&!m.aoMap&&!m.alphaMap&&!m.bumpMap&&!m.emissiveMap&&!m.vertexColors&&!m.envMap
   const zone=mesh.position.z< -292?0:mesh.position.z> -268?2:1
   // Bucket painted solids by finish on phones, preserving colour, emission,
   // face orientation and depth settings. Keep custom and mapped surfaces separate.
   const finish=phone&&tint?[m.roughness<.42?.32:.72,m.metalness>.45?.68:.08]:[m.roughness,m.metalness]
   const key=[zone,!phone&&mesh.castShadow,!phone&&mesh.receiveShadow,mesh.renderOrder,mesh.geometry.index!==null,
     tint?[m.side,...finish,m.emissive.getHex(),m.emissiveIntensity,m.flatShading,m.depthWrite,m.polygonOffset,m.envMapIntensity].join('/'):m.uuid].join('|')
   if(!batches.has(key))batches.set(key,{list:[],tint,finish})
   batches.get(key).list.push(mesh)
 }
 for(const {list,tint,finish} of batches.values()){
   if(list.length<(phone?2:3))continue
   const parts=list.map(m=>{
     m.updateMatrix()
     const part=m.geometry.clone().applyMatrix4(m.matrix)
     if(tint){
       const colors=new Float32Array(part.attributes.position.count*3)
       for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i)
       part.setAttribute('color',new T.BufferAttribute(colors,3))
     }
     return part
   })
   const merged=mergeGeometries(parts)
   parts.forEach(p=>p.dispose())
   if(!merged)continue
   const first=list[0],material=tint?first.material.clone():first.material
   if(tint){material.color.setHex(0xffffff);material.vertexColors=true;[material.roughness,material.metalness]=finish}
   const mesh=new T.Mesh(merged,material)
   mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;mesh.renderOrder=first.renderOrder
   g.remove(...list);g.add(mesh)
 }
 if(phone){
   // Static shell pieces only need their transforms calculated once.
   g.matrixAutoUpdate=false
   for(const part of g.children){
     if(!part.isMesh||fans.includes(part)||part.children.length)continue
     part.updateMatrix()
     part.matrixAutoUpdate=false
   }
   for(const m of g.children){
     if(m.matrixAutoUpdate||!m.visible||m.isInstancedMesh||!m.isMesh||m.material?.map?.isVideoTexture)continue
     if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
     const sphere=m.geometry.boundingSphere.clone().applyMatrix4(m.matrix)
     if(sphere.radius<1.8)smallParts.push({m,sphere})
   }
   // Fuse rigid parts in local coordinates. Sliding doors, the fan and lift
   // motion retain independent transforms.
   const moving=new Set([...westDoors,...eastDoors].map(d=>d.m).concat(cabinLeaves.map(d=>d.leaf)))
   for(const group of [liftG,cab,desk,mon,chair,aframe,westGlassN]){
     const buckets=new Map()
     for(const part of group.children){
       if(!part.isMesh||part.children.length||moving.has(part)||part.material.transparent||Array.isArray(part.material))continue
       const key=part.material.uuid+':'+!!part.geometry.index
       if(!buckets.has(key))buckets.set(key,[])
       buckets.get(key).push(part)
     }
     for(const parts of buckets.values()){
       if(parts.length<2)continue
       const geos=parts.map(m=>{m.updateMatrix();return m.geometry.clone().applyMatrix4(m.matrix)})
       const batch=mergeGeometries(geos)
       geos.forEach(geo=>geo.dispose())
       if(!batch)continue
       const first=parts[0],mesh=new T.Mesh(batch,first.material)
       mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow
       group.remove(...parts);group.add(mesh)
     }
   }
 }
 const shadeTex=canvasTex(128,128,c=>{
   const gradient=c.createRadialGradient(64,64,2,64,64,63)
   gradient.addColorStop(0,'rgba(15,7,4,.68)');gradient.addColorStop(.43,'rgba(22,15,12,.38)');gradient.addColorStop(1,'rgba(14,10,7,0)')
   c.fillStyle=gradient;c.fillRect(0,0,128,128)
 })
 const shade=new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const contact=new T.InstancedMesh(new T.PlaneGeometry(1,1),shade,128)
 contact.frustumCulled=false;scene.add(contact)
 const patch=new T.Object3D()
 let fixedShadows=0
 function contacts(){
   contact.count=fixedShadows
   function shadow(x,y,z,w,d,yaw=0){
     patch.position.set(x,y,z);patch.scale.set(w,d,1);patch.rotation.set(-PI/2,0,yaw);patch.updateMatrix()
     contact.setMatrixAt(contact.count++,patch.matrix)
   }
   if(!fixedShadows){
   for(const st of stations)shadow(st.x,upY+.037,st.z,st.id==='crossover'?6:2.25,3,st.rotY)
   for(const x of [40,48])for(const z of [-284,-276])shadow(x,upY+.032,z,2.1,2.1)
   for(const [x,z] of [[20,-287.6],[21,-272.7],[20.2,-292.4],[23,-290],[22,-270]])shadow(x,.074,z,2.65,2.35)
   for(const z of [-306,-254]){
     shadow(43.3,.028,z,3.9,10)
     for(const side of [-1,1])for(let i=0;i<3;i++)shadow(33.23+i*3.16,.03,z+side*3.2,3.8,2.4)
   }
   fixedShadows=contact.count
   }
   for(const [id,p] of people.persons){
     const n=npcs.get(id)
     if(n?.dead&&n.landing){shadow(n.landing.x,n.corpseY+.036,n.landing.z,1.45,2.75,p.yaw);continue}
     if(!p.loaded||!p.group.visible)continue
     const pos=p.group.position
     shadow(pos.x,W.floor(pos.x,pos.z)+(p===people.player?ctx.game.walk.roof||0:0)+.038,pos.z,.98,.68,p.group.rotation.y)
   }
   for(const n of npcs.values())if(n.isCrowd){
     const v=n.person.group.position
     if(n.dead&&n.landing)shadow(n.landing.x,n.corpseY+.028,n.landing.z,1.35,2.45,n.person.yaw)
     else shadow(v.x,v.y+.028,v.z,1.05,.76,n.person.yaw)
   }
   contact.instanceMatrix.needsUpdate=true
 }
 let approached=false
 const tmpV=new T.Vector3()
 let lastPrompt=''
 function update(dt,t,playerPos){
   gameNow=t
   // doors swing when someone is near the entrance
   const wk=ctx.game.walk
   let nearDoor=!ctx.game.driving&&(wk.air||0)<3&&Math.hypot(wk.x-25.5,wk.z+280)<4.8
   if(nearDoor&&!doorWas&&ctx.uiMode()==='play')ctx.audio.cue('reception')
   doorWas=nearDoor
   if(!nearDoor&&people.loaded)for(const npc of npcs.values()){const pos=npc.person.group.position;if(Math.hypot(pos.x-25.5,pos.z+280)<4.5){nearDoor=true;break}}
   doorOpen01+=((nearDoor?1:0)-doorOpen01)*min(1,dt*10)
   for(const d of doorLeaves){
     d.angle=d.dir*1.85*doorOpen01
     d.pivot.rotation.y=d.angle
   }
   for(const f of fans)f.rotation[f===blades?"z":"y"]+=dt*9
   if(!approached){approached=true;people.ensureLoaded()}
   spawnCast()
   if(castSpawned)setupNPCs()
   exerciseTick(dt,t)
   liftTick(dt)
   const worldDt=dt*(powers.timeScale??1)
   brainTick(worldDt,t)
   detectInteract()
   if(sessions.has(people.player)&&ctx.uiMode()==='play'){
     promptEl.hidden=false
     if(lastPrompt!=='finish'){lastPrompt='finish';promptEl.innerHTML='<kbd>E</kbd> Finish set'}
   }else if(currentInteract&&ctx.uiMode()==='play'){
     promptEl.hidden=false
     const text=(currentInteract.noKey?'':'<kbd>E</kbd> ')+currentInteract.label
     if(lastPrompt!==text){lastPrompt=text;promptEl.innerHTML=text}
   }else promptEl.hidden=true
   if(dialogue&&ctx.uiMode()==='play')closeDialogue(false)
   powers.update(dt,t)
   people.update(dt,worldDt)
   powers.afterPose(dt)
   detailVisibility(playerPos)
   if(!wk.air && !ctx.game.driving && !people.exerciseActive && Math.abs(wk.x-32.92)<1.12 && Math.abs(wk.z+282.4)<1.18){
     people.player.group.visible=false
     ctx.camera.position.set(wk.x,lift.y+1.58,wk.z)
     ctx.camera.rotation.set(wk.pitch,wk.yaw,0,'YXZ')
   }
   exitingTick(dt)
   separate()
   let atkCount=0;for(const n of npcs.values())if(n.fight)atkCount++;combat.attackers=atkCount
   if(combat.down>0){
     combat.down=Math.max(0,combat.down-dt)
     if(combat.down<=0){combat.hp=combat.max;ctx.game.setFrozen(false);ctx.game.setWalk(7,-280,-Math.PI/2,0)}
   }else if(combat.hp<combat.max&&gameNow-combat.lastHit>3.5)combat.hp=Math.min(combat.max,combat.hp+dt*12)
   if(combat.shake>0)combat.shake=Math.max(0,combat.shake-dt)
   boutTick(dt)
   if(!ctx.game.driving&&!people.exerciseActive&&ctx.uiMode()==='play'){
     if(combat.shake>0)ctx.camera.rotateX(Math.sin(combat.shake*42)*combat.shake*.15)
     const b=combat.bout
     if(b&&people.thirdPerson&&!wk.armed&&!b.result){
       const amount=b.break>0?Math.sin(b.break/1.65*PI):Math.max(0,1-b.time/1.45)
       ctx.camera.translateX(.72*amount);ctx.camera.rotateY(.13*amount)
       ctx.camera.fov=55-8*amount;ctx.camera.updateProjectionMatrix()
     }
   }else combat.block=false
   setVitals()
   shopTick(dt,wk);radioTick();story.tick(dt);crowd.tick(worldDt,ctx.game.driving?ctx.game.car:wk,combatTick,ctx.uiMode()==='play'&&!document.hidden);ctx.traffic?.patrol.tick(worldDt,ctx.game,npcs,ctx);contacts();updateBoard(stations);updateBoard.tickMedia?.(playerPos.x,playerPos.z,(wk.air||0)<5.1&&!ctx.game.driving&&ctx.uiMode()==='play'&&!document.hidden,ctx.camera)
   // Soft corpse collision: walk around a body on its own floor, no permanent
   // world blocks (which would also block the other floor).
   if(!ctx.game.driving&&!wk.air)for(const n of npcs.values()){
     if(!n.dead)continue
     const pos=n.landing||n.person.group.position,wk=ctx.game.walk
     if(Math.abs(W.floor(wk.x,wk.z)-(n.corpseY??pos.y))>.6)continue
     const dx=wk.x-pos.x,dz=wk.z-pos.z,d=Math.hypot(dx,dz)
     if(d<.46&&d>.001){wk.x=pos.x+dx/d*.46;wk.z=pos.z+dz/d*.46}
   }
   // Only fade spotters during active exercise sessions (prevents shader stalls walking through lobby)
   const exOn=people.exerciseActive
   for(const n of npcs.values()){
     if(!exOn){
       n.person.setOpacity(1)
       const gp=n.person.group.position,cp=ctx.camera.position
       const dist=Math.hypot(playerPos.x-gp.x,playerPos.z-gp.z)
       const camDist=Math.hypot(cp.x-gp.x,cp.y-(gp.y+1.45),cp.z-gp.z)
       const behindFloor=phone&&!n.isCrowd&&!n.isPolice&&gp.y>=upY-.1&&cp.x<23&&cp.y<3.5&&gp.x>31
       n.person.group.visible=!behindFloor&&(n.isPolice||(n.isCrowd?camDist<58:dist<27&&cp.y<10)&&(ctx.game.driving||camDist>0.78))
       continue
     }
     const a=ctx.camera.position,b=people.player.group.position
     const dx=a.x-b.x,dz=a.z-b.z,pos=n.person.group.position
     const t=clamp(((pos.x-b.x)*dx+(pos.z-b.z)*dz)/(dx*dx+dz*dz+.001))
     const perp=Math.hypot(pos.x-b.x-dx*t,pos.z-b.z-dz*t)
     const between=t>.12&&t<1.02&&Math.abs(pos.y-b.y)<1.7&&perp<.55
     n.person.setOpacity(between?.28:1)
     n.person.group.visible=true
   }
   return approached
 }
 globalThis.meridianAssetsReady=waitAssetsReady
 return {group:g,story,update,lift,npcs,crowd,SITE,fans,doorLeaves,people,stations,powers,get currentInteract(){return currentInteract},combat,startExercise:(st,per,isP)=>startExercise(st,per,isP),stopExercise:(per,q)=>stopExercise(per,q),get approached(){return approached}}
}
