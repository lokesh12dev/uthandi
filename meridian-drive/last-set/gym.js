import {chapter} from './chapter.js?v=en3'
import * as T from 'three'
import {PI,sin,cos,abs,min,max,clamp,mix,angle} from './atlas.js'
import {E} from './ground.js'
import {createPeople,CAST,makeDumbbell,makeBarbell} from './people.js'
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
 const origFloor=W.floor,origLand=W.land,origBlocked=W.blocked
 const extras=[] // upper-level-only obstacles (railings, columns), checked by floor height
 W.floor=(x,z)=>{const y=floorYAt(x,z);return y===null?origFloor(x,z):y}
 W.land=(x,z)=>{
   if(inLot(x,z))return 'gravel'
   if(floorYAt(x,z)!==null)return 'city'
   return origLand(x,z)
 }
 const origPlant=W.plant
 const inNeighbour=(x,z)=>x>29&&x<49&&((z>-313&&z<-299)||(z>-261&&z<-247))
 const inPrecinct=(x,z)=>x>14&&x<66&&z>-306&&z<-254
 W.plant=(x,z)=>(floorYAt(x,z)!==null||inLot(x,z)||inNeighbour(x,z)||inPrecinct(x,z))?0:origPlant(x,z)
 W.blocked=(x,z,r=.31,y=0)=>{
   if(Math.hypot(x-20,z+287.6)<r+.2||Math.hypot(x-21,z+272.7)<r+.2||Math.hypot(x-20.7,z+283.4)<r+.2)return true
   if(doorOpen01<.6&&x>25.55&&x<26.45&&z>-281.7&&z<-278.3)return true // closed entrance doors block vehicles too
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
 wall(39,-306,18,12,5.5); wall(39,-254,18,12,5.5)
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
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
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
function signTexture(){
 return canvasTex(3072,384,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#ffe895');grad.addColorStop(1,'#ffb832')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  c.textAlign='center';c.fillStyle='#ce2322';c.font='1000 138px Arial'
  for(const x of [135,w-135])Array.from('GYM').forEach((l,i)=>c.fillText(l,x,115+i*121))
  c.fillStyle='#20212a';c.font='italic 1000 204px Arial'
  c.fillText('BODY',895,169);c.fillText('MECHANICS',1700,329)
  c.font='900 61px Arial';c.fillText('UTHANDI   /   ECR',2370,102)
  c.font='bold 41px Arial';c.fillText('STRENGTH    /    CARDIO',590,326)
  c.fillStyle='#c5271f';c.fillRect(302,192,715,14)
  for(let k=0;k<12;k++){
    c.save();c.translate(810,99);c.rotate(k*PI/6);c.fillRect(-10,53,20,23);c.restore()
  }
  c.beginPath();c.arc(810,99,58,0,PI*2);c.fill()
  c.fillStyle='#ffd272';c.beginPath();c.arc(810,99,31,0,PI*2);c.fill()
  c.fillStyle='#12181b';c.fillRect(340,86,189,14)
  for(const x of [357,489])c.fillRect(x,51,23,84)
  c.fillStyle='#cf2426';c.fillRect(2450,306,298,14)
 })
}
function logoTexture(){
 return canvasTex(1024,384,(g,w,h)=>{
  g.clearRect(0,0,w,h)
  g.fillStyle='#141414';g.textAlign='left'
  // barbell glyph
  g.fillRect(82,122,28,140);g.fillRect(120,100,35,184)
  g.fillRect(279,122,28,140);g.fillRect(234,100,35,184);g.fillRect(53,184,282,16)
  g.font='900 132px Arial';g.fillText('BODY',w*.36,h*.52)
  g.font='900 92px Arial';g.fillText('MECHANICS',w*.36,h*.86)
  g.fillStyle='#e8a812';g.beginPath();g.arc(w*.665,h*.30,17,0,7);g.fill()
 })
}
function wallWordsTexture(){
 return canvasTex(512,768,(g,w,h)=>{
  g.fillStyle='#101214';g.fillRect(0,0,w,h)
  const words=[['STRONGER','#f7d117'],['FITTER','#ffffff'],['HEALTHIER','#f7d117'],['HAPPIER','#ffffff']]
  g.textAlign='center';g.font='900 86px Arial'
  words.forEach(([t,c],i)=>{g.fillStyle=c;g.fillText(t,w/2,180+i*160)})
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
function canopyTexture(){
 return canvasTex(1024,160,(g,w,h)=>{
  g.fillStyle='#0d7a5f';g.fillRect(0,0,w,h)
  g.fillStyle='#fff';g.textAlign='center';g.font='italic 900 76px Arial'
  g.fillText('BODY MECHANICS   /   GYM   ↑',w/2,h*.68,w-44)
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
 // This chapter uses the matching action clips and skeletons from the local cast.
  // Cast files/heights come from CAST (people.js); accessories off for realistic models.
  const cast=CAST.map(c=>({...c,acc:null}))
 const people=createPeople(scene,W,{cast,settings:ctx.settings,game:ctx.game,camera:ctx.camera,notice:ctx.notice,uiMode:ctx.uiMode||(()=>'play')})
 let castSpawned=false
 function place(person,x,z,yaw){
   person.group.position.set(x,W.floor(x,z),z);person.group.rotation.set(0,yaw,0);person.yaw=yaw;person.group.visible=true
 }
 function spawnCast(){
   if(!people.loaded||castSpawned)return;castSpawned=true
   const H={receptionist:[28.5,-273.6,Math.PI],trainerMira:[44,-280,Math.PI],trainerDev:[38,-283,Math.PI/2],
     memberRohan:[50.9,-277,Math.PI/2],memberKabir:[41,-280.8,Math.PI],memberSana:[48,-284.6,Math.PI],memberVikram:[32,-278.1,Math.PI/2]}
   for(const id in H){const per=people.persons.get(id);if(per)place(per,...H[id])}
 }
 const fans=[],doorLeaves=[];let doorWas=false
 // shared materials
 const white=std(0xf2f0ea,.8),concrete=std(0xb9b4a8,.92),darkMetal=std(0x2b2f31,.45,.65)
 const steel=std(0x8f979c,.32,.9),yellowPaint=std(0xf2c117,.55,.05)
 const glassMat=new T.MeshStandardMaterial({color:0x7cb1ad,roughness:.07,metalness:.1,transparent:true,opacity:.38,envMapIntensity:1.5,side:T.DoubleSide})
 const tealGlass=new T.MeshStandardMaterial({color:0x2e8f8a,roughness:.06,metalness:.15,transparent:true,opacity:.55,envMapIntensity:1.7,side:T.DoubleSide})
 const woodMat=new T.MeshStandardMaterial({color:0xafa19d,map:woodTexture(),roughness:.55,metalness:.02})
 const marbleMat=new T.MeshStandardMaterial({map:marbleTexture(),roughness:.28,metalness:.05})
 const trimYellow=new T.MeshStandardMaterial({color:0xf7d117,roughness:.4,emissive:0xffca2a,emissiveIntensity:.28})
 const loader=new T.TextureLoader()
 const gravelTex=loader.load(E('gravel_ground_01_Diffuse.jpg'))
 gravelTex.colorSpace=T.SRGBColorSpace;gravelTex.wrapS=gravelTex.wrapT=T.RepeatWrapping;gravelTex.repeat.set(5,8)
 const concreteTex=loader.load(E('concrete.jpg'))
 concreteTex.colorSpace=T.SRGBColorSpace;concreteTex.wrapS=concreteTex.wrapT=T.RepeatWrapping;concreteTex.repeat.set(4,4)

 // ---- site ground: parking lot, sidewalk, foundation ----
 const lot=new T.Mesh(new T.BoxGeometry(17,.07,26),new T.MeshStandardMaterial({map:gravelTex,roughness:.95,color:0xcbbfa5}))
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
 box(westGlassN,.3,wallH,6.4,white,26,wallH/2+.02,-284.8)
 plane(westGlassN,5.6,2.6,glassMat,25.83,1.7,-284.8,0,-PI/2)
 box(westGlassN,.34,.9,5.6,white,26,3.17,-284.8)
 const shutter=plane(westGlassN,2.8,2.6,new T.MeshStandardMaterial({map:shutterTexture(),roughness:.7,metalness:.3}),25.8,1.55,-286.2,0,-PI/2)
 box(g,.3,wallH,6.4,white,26,wallH/2+.02,-275.2)
 plane(g,3.4,2.2,glassMat,25.83,1.6,-276.4,0,-PI/2)
 // timber slats south of entrance
 const timber=std(0x9a6a3d,.75)
 for(let i=0;i<14;i++)box(g,.085,2.46,.099,timber,25.63,1.45,-277.9+i*.34)
 // east / north / south ground walls
 box(g,.35,wallH,16,white,54,wallH/2,-280)
 plane(g,10,1.8,glassMat,53.81,2,-280,0,-PI/2)
 box(g,28,wallH,.35,white,40,wallH/2,-288)
 box(g,28,wallH,.35,white,40,wallH/2,-272)
 // interior lining accents lobby north wall handled by logo plane later

 // ---- upper floor: glass band + white band + sign ----
 const upY=s.upperY,upTop=7.0
 // west teal glass band with mullions
 const westBand=plane(g,15.6,3.1,tealGlass,25.82,upY+1.7,-280,0,-PI/2);westBand.castShadow=false
 for(let i=0;i<=7;i++)box(g,.12,3.3,.14,darkMetal,25.8,upY+1.75,-287.8+i*2.0)
 box(g,.14,.18,16,white,25.85,upY+3.3,-280)
 // east window wall (treadmills inside face it)
 plane(g,13,2.6,glassMat,54.18,upY+1.6,-280,0,PI/2)
 for(let i=0;i<=5;i++)box(g,.14,2.8,.12,darkMetal,54.15,upY+1.6,-286+i*2.4)
 // north/south upper walls with window strips
 for(const zz of [-288,-272]){
   box(g,28,3.38,.3,white,40,upY+1.69,zz)
   plane(g,20,1.5,glassMat,40,upY+1.9,zz+(zz<0?.18:-.18),0,zz<0?0:PI)
   for(let i=0;i<6;i++)box(g,.12,1.6,.1,darkMetal,32+i*3.2,upY+1.9,zz+(zz<0?.2:-.2))
 }
 // white band + roof
 box(g,28.3,.5,16.3,white,40,upTop+.25,-280)
 const roof=box(g,28,.18,16,std(0x3a3f42,.9),40,upTop+.55,-280)
 // roof plant: AC units + vent
 for(const [x,z] of [[34,-284],[46,-276]]){
   box(g,2.2,.9,1.4,std(0xb9bcbc,.6,.4),x,upTop+1.05,z)
   const fan=cyl(g,.42,.42,.16,darkMetal,x,upTop+1.55,z,18);fans.push(fan)
 }
 cyl(g,.3,.3,1.1,steel,50,upTop+1.1,-284,12)
 // rooftop sign fascia (west face carries the artwork)
 const signMats=[std(0xf7d117,.5),new T.MeshStandardMaterial({map:signTexture(),roughness:.45}),std(0xf7d117,.5),std(0xf7d117,.5),std(0xf7d117,.5),std(0xf7d117,.5)]
 const sign=new T.Mesh(new T.BoxGeometry(1.1,1.9,17.5),signMats)
 sign.position.set(25.9,upTop+3.55,-280);sign.castShadow=true;g.add(sign)
 // A stepped parapet and ribbon glazing above the playable mezzanine.
 box(g,1.1,2.06,16.15,white,26.12,8.02,-280)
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
 for(const [x,z] of [[20,-287.6],[21,-272.7],[20.7,-283.4],[23,-290],[22,-270]]){
   box(g,1.14,.085,1.08,concrete,x,.045,z)
   box(g,.97,.018,.91,std(0x503825),x,.09,z)
 }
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
   box(g,.26,.05,.58,white,24.9,11.57,z).rotation.z=.46
 }
 const blemish=seeded(19)
 const pebble=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),std(0xb29d7f),420)
 const peb=new T.Object3D()
 for(let i=0;i<420;i++){
   const h=.008+.045*blemish()**3
   peb.position.set(12.35+10.8*blemish(),.021,-292+24*blemish())
   peb.scale.set(h*1.85,h*.7,h);peb.rotation.y=blemish()*PI;peb.updateMatrix()
   pebble.setMatrixAt(i,peb.matrix)
   pebble.setColorAt(i,new T.Color().setScalar(.17+blemish()*1.37))
 }
 g.add(pebble)
 // side return signs (north/south faces of fascia, plain yellow boxes)
 box(g,28.4,.5,.5,yellowPaint,40,upTop+.75,-288.1)
 box(g,28.4,.5,.5,yellowPaint,40,upTop+.75,-271.9)

 // ---- entrance canopy + doors ----
 const canopyMat=new T.MeshStandardMaterial({map:canopyTexture(),roughness:.6,side:T.DoubleSide})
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
 for(const [x,z] of [[24.6,-277.4],[24.6,-282.6]]){
   W.block(x,z,1.12,1.12,0,1.4)
   box(g,1.1,.55,1.1,std(0x4a4d4f,.8),x,.3,z)
   const bush=new T.Mesh(new T.IcosahedronGeometry(.62,1),std(0x3f7031,.95))
   bush.position.set(x,.95,z);bush.scale.y=.75;bush.castShadow=true;g.add(bush)
 }

 // ---- entrance legibility: driveway apron, blade sign, walkway lights ----
 {
   const apron=box(g,3.4,.05,27,std(0x9a968c,.95),10.6,.005,-280);apron.castShadow=false
   for(const zz of [-293.2,-266.8]){const el=box(g,3.4,.02,.14,std(0xf2f0e6,.8),10.6,.035,zz);el.castShadow=false}
   const glowMat=new T.MeshStandardMaterial({color:0xfff3d0,roughness:.4,emissive:0xffe9b0,emissiveIntensity:1.6})
   for(let i=0;i<4;i++)for(const zz of [-281.9,-278.1]){const d=cyl(g,.07,.07,.03,glowMat,15+i*3.2,.06,zz,10);d.castShadow=false}
   const header=box(g,.18,.09,3.6,trimYellow,25.62,3.32,-280);header.castShadow=false
   const doorLight=new T.PointLight(0xffd9a0,20,13,2);doorLight.position.set(24.2,3.1,-280);g.add(doorLight)
   cyl(g,.05,.05,4.3,darkMetal,15,.0,-265.2,10).position.y=2.15
   const bladeTex=canvasTex(1024,420,(gg,w,h)=>{gg.fillStyle='#f7d117';gg.fillRect(0,0,w,h);gg.fillStyle='#111';gg.textAlign='center';gg.font='900 150px Arial';gg.fillText('BODY',w/2,165);gg.fillText('MECHANICS',w/2,320);gg.fillStyle='#d90429';gg.font='900 84px Arial';gg.fillText('GYM \u2192',w/2,405)})
   const bladeMats=[std(0xf7d117,.5),new T.MeshStandardMaterial({map:bladeTex,roughness:.5}),std(0xf7d117,.5),std(0xf7d117,.5),std(0xf7d117,.5),new T.MeshStandardMaterial({map:bladeTex,roughness:.5})]
   const blade=new T.Mesh(new T.BoxGeometry(.09,1.15,2.9),bladeMats);blade.position.set(15,3.55,-265.2);blade.castShadow=true;g.add(blade)
 }
 // ---- neighbouring units (context, same strip) ----
 function neighbour(cx,cz,name,bodyCol,canopyCol,canopyMap){
   const ng=new T.Group();ng.position.set(cx,0,cz);g.add(ng)
   box(ng,15,5,11,std(bodyCol,.85),0,2.5,0)
   plane(ng,12,2.2,glassMat,-7.56,1.7,0,0,-PI/2)
   const cm=canopyMap?new T.MeshStandardMaterial({map:canopyMap,roughness:.7}):std(canopyCol,.7)
   const can=box(ng,1.8,.12,13,cm,-8.2,3.0,0);can.rotation.z=.16
   const sg=canvasTex(1024,220,(gg,w,h)=>{gg.fillStyle='#fff';gg.fillRect(0,0,w,h);gg.fillStyle='#175';gg.font='900 130px Arial';gg.textAlign='center';gg.fillText(name,w/2,h*.68,w-44)})
   plane(ng,11,1.0,new T.MeshStandardMaterial({map:sg,roughness:.6}),-7.56,3.9,0,0,-PI/2)
   return ng
 }
 neighbour(39,-306,'ROAD CAFÉ',0xd8d3c4,0x37505a,null)
 neighbour(39,-254,'FIT MART',0xc9cfc4,0x0d7a5f,shutterTexture())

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
box(g,28.2,.12,16.2,std(0xadaeae,.95),40,7.02,-280)
 // recessed ceiling lights (emissive discs) + interior point lights
 const lightDisc=std(0xfff3d0,.4,0,null,{emissive:0xffe9b0,emissiveIntensity:2.2})
 function disc(x,y,z){const d=cyl(g,.16,.16,.03,lightDisc,x,y,z,16);d.castShadow=false;return d}
 for(let ix=0;ix<4;ix++)for(let iz=0;iz<3;iz++)disc(36+ix*5.2,6.93,-284+iz*4.2)
 for(let iz=0;iz<2;iz++)disc(40,6.93,-283+iz*6)
 function point(x,y,z,i,d,col=0xffd9a0){const l=new T.PointLight(col,i,d,2);l.position.set(x,y,z);g.add(l);return l}
 point(29,3.1,-280,14,10); point(45,6.2,-280,21,16,0xfff2dc);
 for(const x of [35,41,47,53]){
   box(g,.34,.16,15.9,white,x,6.87,-280)
   box(g,.035,.032,15.8,trimYellow,x+.18,6.86,-280)
   for(const z of [-284,-276])box(g,.13,.025,3.2,lightDisc,x,6.78,z)
 }
 for(const x of [38,44,50]){
   box(g,1.24,.08,1.24,white,x,6.88,-280)
   for(let i=0;i<8;i++)box(g,.92,.04,.045,darkMetal,x,6.83,-280.36+i*.1)
 }
 for(const z of [-287,-273])box(g,.18,3.25,2.1,white,54,5.25,z)
 for(const y of [3.82,6.66])box(g,.18,.46,16,white,54,y,-280)
 for(const [x,z,w,d] of [[39.5,-279,3.7,3.1],[46.8,-279,3.5,3],[47.35,-285.9,5.25,2],[36.7,-283.75,2.6,2.25]]){
    box(g,w,.018,d,std(0x25292c),x,upY+.016,z)
    box(g,w,.008,.04,trimYellow,x,upY+.03,z+d/2)
 }
 // lobby ceiling lights over entrance (double height)
 for(let iz=0;iz<3;iz++){const d=cyl(g,.16,.16,.03,lightDisc,28,6.93,-284+iz*4,16);d.castShadow=false}
 // LED strips along gym beams
 for(const x of [40,48]){const led=box(g,.14,.07,14.5,trimYellow,x,6.85,-280);led.castShadow=false}
 // yellow columns in hall
 for(const [x,z] of [[40,-284],[48,-284],[40,-276],[48,-276]]){
   box(g,.48,3.38,.48,white,x,upY+1.69,z)
   box(g,.5,1.03,.5,darkMetal,x,upY+.51,z)
   box(g,.51,.055,.51,trimYellow,x,upY+1.045,z)
   box(g,.51,.035,.51,yellowPaint,x,upY+1.135,z)
 }
 // mirror wall (south interior wall of hall)
 const mirrorMat=new T.MeshStandardMaterial({color:0x8fa3ad,roughness:.04,metalness:1,envMapIntensity:1.35})
 for(let i=0;i<7;i++){
   const mp=plane(g,2.3,2.6,mirrorMat,36+i*2.45,upY+1.55,-272.32,0,PI)
   box(g,.08,2.7,.06,darkMetal,34.9+i*2.45,upY+1.55,-272.34)
 }
 // lobby east wall (under slab) + logo wall
 box(g,.3,3.62,2.1,white,34,1.81,-284.55)
 box(g,.3,3.62,8.9,white,34,1.81,-276.85)
 box(g,.3,1.18,2.2,white,34,upY+2.79,-282.4)
 const logoMat=new T.MeshStandardMaterial({map:logoTexture(),transparent:true,roughness:.6})
 plane(g,6.4,2.4,logoMat,30,2.1,-272.25,0,PI)
 // dressing on lobby east wall (faces lobby, normal -X)
 plane(g,4.6,1.7,logoMat,33.82,2.2,-279,0,-PI/2)
 box(g,.06,.5,8.45,yellowPaint,33.84,.85,-276.85)
 plane(g,1.5,2.1,new T.MeshStandardMaterial({map:posterTexture('MOVE\nMORE','BODY MECHANICS','#20262b','#c9a227'),roughness:.7}),33.82,2,-274.5,0,-PI/2)
 board('RECEPTION   ›',33.78,2.96,-279.15,3.5,.43,'#112529','#ffe260')
 // (north wall inner face at z=-288+.18; logo plane faces +Z (south) default rotation 0 -> plane normal +Z ✓ placed at z=-287.8)
 // wall words near mats (north-east hall wall)
 plane(g,2.2,3.2,new T.MeshStandardMaterial({map:wallWordsTexture(),roughness:.7}),52.6,upY+1.7,-287.82,0,0)

 // ---- reception desk ----
 const desk=new T.Group();desk.position.set(s.desk.x,0,s.desk.z);g.add(desk)
 box(desk,5.2,1.08,1.0,marbleMat,0,.56,0)
 box(desk,5.5,.09,1.3,std(0x2e2a26,.35,.1),0,1.14,0)
 const ledStrip=box(desk,5.2,.07,.06,trimYellow,0,1.02,-.53);ledStrip.castShadow=false
 box(desk,5.2,.06,.06,trimYellow,0,.12,-.53).castShadow=false
 // monitor + keyboard + bottle + plant
 const mon=new T.Group();mon.position.set(-.9,1.19,.12);mon.rotation.y=PI;desk.add(mon)
 box(mon,.62,.4,.04,std(0x14161a,.5,.3),0,.28,0)
 const scr=plane(mon,.56,.34,new T.MeshStandardMaterial({color:0x0c1a26,emissive:0x2a4a66,emissiveIntensity:.8,roughness:.4}),0,.28,-.025,0,PI)
 box(mon,.08,.16,.05,darkMetal,0,.06,0)
 box(desk,.55,.03,.2,std(0x22252a,.6),0,1.2,.49)
 const bottle=cyl(desk,.045,.045,.26,steel,-1.9,1.32,.25,12)
 const pot=cyl(desk,.11,.085,.17,std(0xe8e4da,.7),2.1,1.28,-.25,12)
 const leaves=new T.Mesh(new T.IcosahedronGeometry(.2,1),std(0x3f7a34,.9));leaves.position.set(2.1,1.55,-.25);leaves.castShadow=true;desk.add(leaves)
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
 // lobby poster north wall
 plane(g,1.5,2.1,new T.MeshStandardMaterial({map:posterTexture('STRONGER\nEVERY DAY','BODY MECHANICS','#20262b','#c9a227'),roughness:.7}),31,2,-287.82,0)
 // trophy shelf beside the logo (reference detail)
 for(const sx of [26.2,33.8]){
   box(g,1.7,.06,.3,darkMetal,sx,2.55,-287.7)
   for(let i=0;i<3;i++){
     const tx=sx-.55+i*.55
     cyl(g,.05,.035,.16,std(0xd8b34a,.3,.9),tx,2.66,-287.7,10)
     const cup=new T.Mesh(new T.SphereGeometry(.075,12,8),std(0xe8c860,.25,.95));cup.position.set(tx,2.8,-287.7);cup.scale.y=.8;cup.castShadow=true;g.add(cup)
   }
 }
 // hanging wayfinding sign in lobby (stairs + lift)
 {
   const signTex=canvasTex(1024,256,(gg,w,h)=>{gg.fillStyle='#10161b';gg.fillRect(0,0,w,h);gg.fillStyle='#f7d117';gg.font='900 92px Arial';gg.textAlign='center';gg.fillText('GYM FLOOR',w/2,105);gg.fillStyle='#fff';gg.font='700 62px Arial';gg.fillText('STAIRS \u2197   LIFT \u2192',w/2,195)})
   const signMats=[std(0x10161b,.6),new T.MeshStandardMaterial({map:signTex,roughness:.5}),std(0x10161b,.6),std(0x10161b,.6),std(0x10161b,.6),new T.MeshStandardMaterial({map:signTex,roughness:.5})]
   const sgn=new T.Mesh(new T.BoxGeometry(.08,.62,3.2),signMats);sgn.position.set(29.5,4.12,-282.4);sgn.castShadow=true;g.add(sgn)
   for(const zz of [-283.6,-281.2])cyl(g,.015,.015,2.55,steel,29.5,5.7,zz,8)
 }
 // floor wayfinding arrows: door -> stairs / lift
 for(const [x,z,ry] of [[27.5,-281.5,.5],[28.8,-283.2,.9],[30,-285,.4]]){
   const ar=box(g,.9,.015,.16,trimYellow,x,.045,z,ry);ar.castShadow=false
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
    c.fillStyle='#101519';c.fillRect(0,0,512,128)
    c.fillStyle=moving?'#ffca20':'#a8ffde';c.font='bold 68px Arial';c.textAlign='center';c.fillText(label,256,88,480);dial.needsUpdate=true
 }

 for(const [px,pz] of [[31.85,-283.55],[31.85,-281.25],[34.0,-283.55],[34.0,-281.25]])
   box(liftG,.13,7.1,.13,darkMetal,px,3.55,pz)
 plane(liftG,2.3,7,glassMat,32.92,3.5,-283.55,0,PI)
 plane(liftG,2.3,7,glassMat,32.92,3.5,-281.25,0,0)
 plane(liftG,2.3,4.6,glassMat,31.78,4.75,-282.4,0,-PI/2)
 box(liftG,2.7,.28,2.9,yellowPaint,32.92,7.18,-282.4)
 {
   const liftSignTex=canvasTex(512,160,(gg,w,h)=>{gg.fillStyle='#10161b';gg.fillRect(0,0,w,h);gg.fillStyle='#f7d117';gg.font='900 96px Arial';gg.textAlign='center';gg.fillText('LIFT',w/2,h*.68,w-44)})
   plane(liftG,1.5,.47,new T.MeshStandardMaterial({map:liftSignTex,emissive:0xffffff,emissiveMap:liftSignTex,emissiveIntensity:.35,roughness:.5}),31.6,3.1,-282.4,0,-PI/2)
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
   pipe.rotation.z=PI/2-ang
 }
 for(let i=0;i<8;i++)box(g,.045,.038,.41,trimYellow,30.9+1.51*i,.34+1.51*i*rise/run,-287.57)
 // AC units high on hall north wall + TV
 for(const x of [40,48]){
   box(g,1.5,.55,.28,std(0xe8eaea,.6),x,upY+2.75,-287.7)
   box(g,1.3,.3,.04,std(0x777d80,.6),x,upY+2.7,-287.54)
 }
 const tv=plane(g,2.6,1.45,new T.MeshStandardMaterial({map:tvTexture(),emissive:0xffffff,emissiveMap:tvTexture(),emissiveIntensity:.55,roughness:.4}),51,upY+2.2,-272.4,0,PI)
 // hall posters north wall
 plane(g,1.4,2,new T.MeshStandardMaterial({map:posterTexture('TRAIN\nHARD','BODY MECHANICS','#3a0d12','#8f1d2c'),roughness:.7}),44,upY+1.7,-287.8,0,0)
 plane(g,1.4,2,new T.MeshStandardMaterial({map:posterTexture('NO\nSHORTCUTS','BODY MECHANICS','#12262b','#1d6f8f'),roughness:.7}),47,upY+1.7,-287.8,0,0)

// ---------- gym equipment ----------
const frameMat=std(0x343d42,.45,.55),padMat=std(0x17191c,.85,.05),plateMat=std(0x17191b,.5,.35)
function ebox(parent,w,h,d,mat,x,y,z){return box(parent,w,h,d,mat,x,y,z)}
function ecyl(parent,r,h,mat,x,y,z,seg=12){return cyl(parent,r,r,h,mat,x,y,z,seg)}
function weightStack(parent,x,z,h=1.55){
 const g=new T.Group();g.position.set(x,0,z);parent.add(g)
 ebox(g,.58,.1,.42,frameMat,0,.12,0)
 for(const side of [-1,1]){
   ecyl(g,.023,h,steel,side*.138,h/2+.16,0)
   ebox(g,.04,h,.32,frameMat,side*.283,h/2+.16,0)
 }
 ebox(g,.61,.082,.37,frameMat,0,h+.17,0)
 ebox(g,.42,.026,.025,yellowPaint,0,h+.17,.19)
 const slide=new T.Group();g.add(slide)
 ;(parent.userData.lifts??=[]).push(slide)
 for(let tier=0;tier<2;tier++){
   const plates=new T.InstancedMesh(new T.BoxGeometry(.505,.054,.32),plateMat,6)
   for(let i=0;i<6;i++)plates.setMatrixAt(i,new T.Matrix4().makeTranslation(0,.21+(i+6*tier)*.062,0))
   plates.castShadow=true;(tier?slide:g).add(plates)
 }
 ecyl(slide,.035,.09,yellowPaint,0,.58,.19).rotation.x=PI/2
 return g
}
function pulleyDisc(parent,x,y,z){
 const d=ecyl(parent,.09,.06,darkMetal,x,y,z,16);d.rotation.x=PI/2
 const hub=ecyl(parent,.03,.1,steel,x,y,z,10);hub.rotation.x=PI/2
 return d
}
function cableLine(parent){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3))
 const line=new T.Line(geo,new T.LineBasicMaterial({color:0x11131a}))
 line.frustumCulled=false;parent.add(line);return line
}
function setCable(line,a,b){const p=line.geometry.attributes.position;p.setXYZ(0,a.x,a.y,a.z);p.setXYZ(1,b.x,b.y,b.z);p.needsUpdate=true}
function benchUnit(parent,len=1.45,y=.47){
 const g=new T.Group();parent.add(g)
 ebox(g,.55,.09,len,padMat,0,y+.045,0)
 ebox(g,.4,.06,.5,frameMat,0,y-.08,0)
 for(const sz of [-1,1]){ebox(g,.09,y-.06,.09,frameMat,-.18,(y-.06)/2,sz*(len/2-.18));ebox(g,.09,y-.06,.09,frameMat,.18,(y-.06)/2,sz*(len/2-.18));ebox(g,.5,.07,.14,frameMat,0,.035,sz*(len/2-.18))}
 return g
}
function buildBenchPress(g){
 benchUnit(g,1.23,.46).position.set(0,0,-.28)
 for(const sx of [-1,1]){
   ebox(g,.09,1.95,.09,frameMat,sx*.62,.975,-.45)
   ebox(g,.34,.09,.7,frameMat,sx*.62,.045,-.45)
   ebox(g,.07,.18,.07,steel,sx*.62,1.42,-.38) // J-hook
 }
 ebox(g,1.33,.09,.09,frameMat,0,1.95,-.45)
 const bar=makeBarbell(60,2.2);bar.position.set(0,1.5,-.45);g.add(bar)
 // Rear storage arms return to the uprights at bar height.
 for(const side of [-1,1]){
    ebox(g,.066,.066,.66,frameMat,side*.62,.55,-.74)
    ebox(g,.14,.07,.07,frameMat,side*.66,.55,-1.04)
 }
 for(const sx of [-1,1]){const peg=ecyl(g,.025,.3,steel,sx*.7,.55,-1.05);peg.rotation.x=PI/2;for(let i=0;i<2;i++){const p=new T.Mesh(new T.CylinderGeometry(.19-i*.03,.19-i*.03,.04,22),plateMat);p.rotation.x=PI/2;p.position.set(sx*.7,.55,-1.02-i*.06);p.castShadow=true;g.add(p)}}
 return {bar,barZ:-.45,rackY:1.5,lowY:1.02}
}
function buildSquat(g){
 for(const sx of [-1,1])for(const sz of [-1,1]){
   ebox(g,.1,2.35,.1,frameMat,sx*.68,1.175,sz*.55)
   ebox(g,.3,.09,1.3,frameMat,sx*.68,.045,0)
 }
 for(const sz of [-1,1])ebox(g,1.46,.09,.09,frameMat,0,2.32,sz*.55)
 for(const sx of [-1,1]){ebox(g,.08,.16,.08,steel,sx*.68,1.5,-.3);ebox(g,.07,.07,.9,frameMat,sx*.68,.82,-.1)} // hooks + spotter arms
 const bar=makeBarbell(80,2.2);bar.position.set(0,1.53,-.3);g.add(bar)
 return {bar}
}
function buildCrossover(g){
 for(const sx of [-1,1]){
   ebox(g,.14,2.75,.5,frameMat,sx*2.05,1.375,-.35)
   ebox(g,.7,.1,1.1,frameMat,sx*2.05,.05,-.2)
   weightStack(g,sx*2.05,-.75,1.7)
   pulleyDisc(g,sx*1.95,2.5,.05)
   ebox(g,.1,.35,.55,frameMat,sx*1.98,2.45,-.2)
 }
 ebox(g,4.3,.12,.14,frameMat,0,2.72,-.35)
 const cables=[cableLine(g),cableLine(g)]
 const handles=[new T.Group(),new T.Group()]
 for(const h of handles){const grip=ecyl(h,.018,.2,padMat,0,0,0,8);grip.rotation.z=PI/2;h.visible=false;g.add(h)}
 return {cables,handles,pulleys:[new T.Vector3(-1.95,2.5,.05),new T.Vector3(1.95,2.5,.05)]}
}
function buildLatPulldown(g){
 ebox(g,.12,2.3,.12,frameMat,-.55,1.15,-.55);ebox(g,.12,2.3,.12,frameMat,.55,1.15,-.55)
 ebox(g,1.3,.1,.8,frameMat,0,.05,-.3)
 ebox(g,1.2,.095,.12,frameMat,0,2.28,-.55)
 ebox(g,.09,.11,1.36,frameMat,0,.075,-.23)
 for(const sx of [-1,1])ebox(g,.05,.285,.05,frameMat,sx*.335,.648,.56)
 const boom=ebox(g,.1,.1,1.15,frameMat,0,2.28,-.05);boom.position.z=-.05
 pulleyDisc(g,0,2.22,.35)
 weightStack(g,0,-.85,1.5)
 ebox(g,.9,.08,.5,padMat,0,.52,.42) // seat top ~.56
 ebox(g,.7,.06,.3,padMat,0,.78,.62) // knee pad
 for(const sx of [-1,1])ebox(g,.07,.5,.07,frameMat,sx*.35,.26,.42)
 const bar=new T.Group();
 const grip=ecyl(bar,.022,1.1,steel,0,0,0,10);grip.rotation.z=PI/2
 for(const sx of [-1,1]){const end=ecyl(bar,.016,.24,padMat,sx*.55,0,0,8);end.rotation.z=PI/2-sx*.25}
 bar.position.set(0,1.98,.35);g.add(bar)
 const cable=cableLine(g);setCable(cable,new T.Vector3(0,2.22,.35),bar.position)
 return {bar,cable,pulley:new T.Vector3(0,2.22,.35),seatY:.56}
}
function buildSeatedRow(g){
 ebox(g,.12,1.35,.12,frameMat,-.4,.675,-.6);ebox(g,.12,1.35,.12,frameMat,.4,.675,-.6)
 ebox(g,1,.1,.7,frameMat,0,.05,-.45)
 ebox(g,.86,.08,.32,frameMat,0,.95,-.55)
 ebox(g,.13,.12,1.88,frameMat,0,.07,-.11)
 ebox(g,.22,.29,.19,frameMat,0,.17,.35)
 pulleyDisc(g,0,.95,-.35)
 weightStack(g,0,-.95,1.2)
 ebox(g,.8,.07,.42,padMat,0,.3,.35)
 ebox(g,.7,.06,.3,frameMat,0,.12,-.31) // foot plate low
 const handle=new T.Group()
 const grip=ecyl(handle,.018,.42,steel,0,0,0,10);grip.rotation.z=PI/2
 handle.position.set(0,.95,-.2);g.add(handle)
 const cable=cableLine(g);setCable(cable,new T.Vector3(0,.95,-.35),handle.position)
 return {handle,cable,pulley:new T.Vector3(0,.95,-.35)}
}
function buildLegPress(g){
 ebox(g,1.1,.14,2.4,frameMat,0,.07,.1)
 const seat=new T.Group();seat.position.set(0,.42,-.35);seat.rotation.x=.9;g.add(seat)
 ebox(seat,.58,.09,1.05,padMat,0,0,0)
 ebox(g,.58,.09,.5,padMat,0,.3,-.85)
 for(const sx of [-1,1]){
   const rail=ebox(g,.07,.07,.95,steel,sx*.42,.8,.62);rail.rotation.x=-.78
 }
 const sled=new T.Group();sled.position.set(0,.95,.72);g.add(sled)
 for(const sx of [-1,1]){const horn=ecyl(sled,.025,.34,steel,sx*.58,0,-.12,10);horn.rotation.z=PI/2}
 ebox(sled,.78,.62,.09,plateMat,0,0,0)
 ebox(sled,.7,.1,.06,yellowPaint,0,.36,0)
 for(const sx of [-1,1])for(let i=0;i<2;i++){const p=new T.Mesh(new T.CylinderGeometry(.24-i*.05,.24-i*.05,.05,24),plateMat);p.rotation.z=PI/2;p.position.set(sx*.55,0,-i*.07);p.castShadow=true;sled.add(p)}
 return {sled}
}
function buildTreadmill(g){
 const deck=ebox(g,.78,.16,2.05,frameMat,0,.12,0)
 const beltTex=canvasTex(128,256,(gg,w,h)=>{gg.fillStyle='#232527';gg.fillRect(0,0,w,h);gg.fillStyle='#34383b';gg.fillRect(18,0,10,h);gg.fillRect(w-28,0,10,h);gg.fillStyle='rgba(255,255,255,.06)';for(let y=0;y<h;y+=32)gg.fillRect(0,y,w,3)},1,5)
 const belt=plane(g,.6,1.85,new T.MeshStandardMaterial({map:beltTex,roughness:.9}),0,.205,-.05,-PI/2,0)
 ebox(g,.8,.3,.5,padMat,0,.34,.95) // motor cover
 for(const sx of [-1,1]){
   const up=ebox(g,.07,1.5,.07,frameMat,sx*.4,.85,.78);up.rotation.x=-.22
   const rail=ecyl(g,.022,.75,steel,sx*.4,1.18,.45,10);rail.rotation.x=1.15
   ebox(g,.1,.06,1.1,padMat,sx*.42,.24,-.1)
 }
 const scrTex=canvasTex(384,224,()=>{})
 let shown=-2
 function display(elapsed=-1){
   const secs=Math.floor(elapsed)
   if(secs===shown)return
   shown=secs
   const c=scrTex.image.getContext('2d')
   c.fillStyle='#07171d';c.fillRect(0,0,384,224)
   c.fillStyle='#9de5cc';c.font='bold 25px Arial';c.fillText('BM    /    '+(secs<0?'READY':'RUNNING'),22,41)
   c.fillStyle='white';c.font='bold 80px monospace'
   c.fillText(secs<0?'00:00':String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0'),22,132)
   c.fillStyle='#ffc43c';c.fillRect(22,162,340*(secs<0?0:min(1,secs/10)),10)
   c.font='bold 22px Arial';c.fillText('ECR RELAY    /    10 SEC',22,209)
   scrTex.needsUpdate=true
 }
 display()
 const scr=plane(g,.5,.32,new T.MeshStandardMaterial({map:scrTex,emissive:0xffffff,emissiveMap:scrTex,emissiveIntensity:.7,roughness:.4}),0,1.52,.864,.5,PI)
 ebox(g,.66,.45,.06,frameMat,0,1.5,.92).rotation.x=.5
 return {beltTex,display}
}
function buildBike(g){
 const lime=std(0x9ecb21,.4,.18)
 for(const x of [-.105,.105]){
   ebox(g,.045,.085,.9,lime,x,.51,.02).rotation.x=.4
   ebox(g,.048,.09,.82,lime,x,.32,-.07).rotation.x=-.37
   const ring=new T.Mesh(new T.TorusGeometry(.218,.017,8,30),lime)
   ring.rotation.y=PI/2;ring.position.set(x*.52,.34,.32);g.add(ring)
 }
 ebox(g,.5,.08,1.15,frameMat,0,.05,0)
 const wheel=new T.Group();wheel.position.set(0,.34,.32);g.add(wheel)
 const disc=new T.Mesh(new T.CylinderGeometry(.3,.3,.07,26),plateMat);disc.rotation.z=PI/2;disc.castShadow=true;wheel.add(disc)
 const crank=new T.Group();crank.position.set(0,.34,.32);g.add(crank)
 for(const sx of [-1,1]){const arm=ebox(crank,.04,.34,.04,steel,sx*.14,0,0);arm.rotation.x=sx>0?0:PI;const ped=ebox(crank,.16,.03,.1,padMat,sx*.14,sx>0?.17:-.17,0)}
 ebox(g,.07,.85,.07,frameMat,0,.55,-.38)
 ebox(g,.3,.07,.26,padMat,0,1.0,-.4)
 const post=ebox(g,.07,.8,.07,frameMat,0,.75,.5);post.rotation.x=.25
 const barH=ecyl(g,.02,.55,steel,0,1.18,.58,10);barH.rotation.z=PI/2
 const scrTex=canvasTex(200,120,(gg,w,h)=>{gg.fillStyle='#0c1a26';gg.fillRect(0,0,w,h);gg.fillStyle='#7fd4ff';gg.font='700 40px Arial';gg.textAlign='center';gg.fillText('18.5',w/2,62);gg.font='600 22px Arial';gg.fillText('KM/H',w/2,98)})
 plane(g,.34,.22,new T.MeshStandardMaterial({map:scrTex,emissive:0xffffff,emissiveMap:scrTex,emissiveIntensity:.6,roughness:.4}),0,1.28,.6,-.6,0)
 return {crank}
}
function buildElliptical(g){
 ebox(g,.62,.1,1.7,frameMat,0,.06,-.1)
 const post=ebox(g,.09,1.5,.09,frameMat,0,.8,.62);post.rotation.x=.18
 const scrTex=canvasTex(200,120,(gg,w,h)=>{gg.fillStyle='#0c1a26';gg.fillRect(0,0,w,h);gg.fillStyle='#7fd4ff';gg.font='700 40px Arial';gg.textAlign='center';gg.fillText('RPM 62',w/2,68)})
 plane(g,.36,.24,new T.MeshStandardMaterial({map:scrTex,emissive:0xffffff,emissiveMap:scrTex,emissiveIntensity:.6,roughness:.4}),0,1.58,.7,-.5,0)
 const pedals=[],arms=[]
 for(const sx of [-1,1]){
   const ped=new T.Group();g.add(ped);ebox(ped,.2,.04,.34,padMat,0,0,0);pedals.push(ped)
   const arm=new T.Group();arm.position.set(sx*.3,1.45,.55);g.add(arm)
   const rod=ecyl(arm,.018,.62,steel,0,-.31,0,8);const grip=ecyl(arm,.02,.3,padMat,0,-.64,0,8);grip.rotation.z=PI/2
   arms.push(arm)
 }
 return {pedals,arms}
}
function buildAdjustableBench(g,incline=false){
 const seat=benchUnit(g,1.3,.44)
 seat.position.set(0,0,.15)
 const back=new T.Group();back.position.set(0,.5,-.28);g.add(back)
 const padAngle=incline?-.7:0
 const bp=ebox(back,.52,.08,.75,padMat,0,.3,0);bp.rotation.x=padAngle;bp.position.set(0,.28,-.15)
 ebox(back,.4,.5,.08,frameMat,0,.22,-.04)
 return {}
}
function medicineBalls(parent){
 for(const [x,z,r] of [[-.8,.3,.16],[-.45,.55,.13],[.4,.5,.18]]){
   const b=new T.Mesh(new T.SphereGeometry(r,18,14),std(0x1d1f22,.6));b.position.set(x,r,z);b.castShadow=true;parent.add(b)
 }
}

// ---------- stations, exercise poses, sessions ----------
const _q1=new T.Quaternion()
const _t1=new T.Vector3(),_t2=new T.Vector3(),_t3=new T.Vector3(),_t4=new T.Vector3()
function LW(st,x,y,z,out){st.group.updateMatrixWorld(true);return st.group.localToWorld(out.set(x,y,z))}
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
const EX={
 benchPress(p,st,osc){
   placeRoot(p,st,0,.60,.91,0,-PI/2)
   spineAim(p,st,0,.06,-1)
   const shoulder=st.group.worldToLocal(p.boneWorld('UpperArm.L',new T.Vector3()))
   const reach=(p.segLen.get('UpperArm.L')||.2)+(p.segLen.get('LowerArm.L')||.22)-.02
   const by=shoulder.y+mix(.17,Math.sqrt(Math.max(.02,reach*reach-.18**2)),osc)
   const width=Math.abs(shoulder.x)+.18
   st.parts.bar.position.set(0,by+.035,shoulder.z)
   for(const sign of [-1,1]){
     const side=sign<0?'L':'R'
     legPose(p,st,side,sign*.37,.14,.51,[sign*.95,1,.72])
     const foot=p.bones['Foot.'+(sign<0?'R':'L')]
     if(foot)foot.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2))
     armPose(p,st,side,sign*width,by,shoulder.z,[sign,-.4,.4])
   }
 },
 dumbbellPress(p,st,osc){
   placeRoot(p,st,0,.5-(p.hipH||.98)+.06,-.05,0,0)
   spineAim(p,st,0,.82,-.57)
   legPose(p,st,'L',-.25,.145,.58,[0,.25,1]);legPose(p,st,'R',.25,.145,.58,[0,.25,1])
   const hy=mix(1.15,1.43,osc),hx=mix(.43,.26,osc)
   armPose(p,st,'L',-hx,hy,.02,[-1,-.5,-.4]);armPose(p,st,'R',hx,hy,.02,[1,-.5,-.4])
 },
 crossover(p,st,osc){
   placeRoot(p,st,0,0,.62,PI,0)
   legPose(p,st,'L',-.24,0,.62,[0,.15,-1]);legPose(p,st,'R',.26,0,.78,[0,.15,-1])
   spineAim(p,st,0,.97,-.12)
   const mixv=(a,b)=>mix(a,b,osc)
   const hxL=mixv(-.48,-.095),hxR=-hxL,hy=mixv(1.52,1.26),hz=mixv(.46,.2)
   const hL=new T.Vector3(hxL,hy,hz),hR=new T.Vector3(hxR,hy,hz)
   st.parts.handles[0].position.copy(hL);st.parts.handles[1].position.copy(hR)
   st.parts.handles[0].visible=st.parts.handles[1].visible=true
   armPose(p,st,'L',hxL,hy,hz,[-.8,-.5,.3]);armPose(p,st,'R',hxR,hy,hz,[.8,-.5,.3])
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
   armPose(p,st,'L',-x,by,z,[-.8,-.5,.25]);armPose(p,st,'R',x,by,z,[.8,-.5,.25])
   setCable(st.parts.cable,st.parts.pulley,st.parts.bar.position)
 },
 seatedRow(p,st,osc){
   placeRoot(p,st,0,.34-(p.hipH||.98)+.03,.35,PI,0)
   legPose(p,st,'L',-.18,.26,-.32,[0,.9,-.2]);legPose(p,st,'R',.18,.26,-.32,[0,.9,-.2])
   spineAim(p,st,0,.97,-.1)
   const hz=mix(-.09,.19,osc),hy=mix(.94,.87,osc)
   st.parts.handle.position.set(0,hy,hz)
   armPose(p,st,'L',-.16,hy,hz,[-.7,-.45,.4]);armPose(p,st,'R',.16,hy,hz,[.7,-.45,.4])
   setCable(st.parts.cable,st.parts.pulley,new T.Vector3(0,hy,hz))
 },
 legPress(p,st,osc){
   placeRoot(p,st,0,.5-(p.hipH||.98)+.12,-.3,0,0)
   spineAim(p,st,0,.72,-.68)
   const travel=mix(-.22,.3,osc)
   const sledY=.95+travel*.62,sledZ=.72+travel*.78
   st.parts.sled.position.set(0,sledY,sledZ)
   legPose(p,st,'L',-.19,sledY+.05,sledZ-.1,[0,.75,.45]);legPose(p,st,'R',.19,sledY+.05,sledZ-.1,[0,.75,.45])
   armPose(p,st,'L',-.42,.72,-.25,[-1,-.3,0]);armPose(p,st,'R',.42,.72,-.25,[1,-.3,0])
 },
 squat(p,st,osc,t){
   const dip=osc*.42
   placeRoot(p,st,0,-dip,.05,0,0)
   legPose(p,st,'L',-.2,.145,.05,[0,.15,1]);legPose(p,st,'R',.2,.145,.05,[0,.15,1])
   spineAim(p,st,0,.97-.32*osc,.08+.34*osc)
   p.group.updateMatrixWorld(true)
   const chest=p.boneWorld('Chest',new T.Vector3()),back=LD(st,0,0,-1,new T.Vector3()),up=new T.Vector3(0,1,0)
   const barW=chest.clone().addScaledVector(up,.155).addScaledVector(back,.115)
   const local=st.group.worldToLocal(barW.clone());st.parts.bar.position.copy(local);st.parts.bar.rotation.set(0,0,0)
   const right=LD(st,1,0,0,new T.Vector3())
   const gL=barW.clone().addScaledVector(right,-.42),gR=barW.clone().addScaledVector(right,.42)
   p.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',gR,LD(st,.8,-.5,-.3,new T.Vector3()))
   p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',gL,LD(st,-.8,-.5,-.3,new T.Vector3()))
 },
 dumbbellRow(p,st,osc){
   placeRoot(p,st,.38,.14,.18,-PI/2,0)
   spineAim(p,st,-.5,.82,.12)
   legPose(p,st,'L',-.3,.6,-.12,[-.3,.2,-1]);legPose(p,st,'R',.48,0,.42,[.2,.2,-.6])
   armPose(p,st,'L',-.28,.6,.42,[-.4,-.6,.2])
   const hy=mix(.42,1.02,osc)
   armPose(p,st,'R',.05,hy,.18,[.9,-.4,-.2])
 },
 treadmill(p,st,osc,t,dt){
   placeRoot(p,st,0,.21,.08,0,0)
   p.group.position.y+=Math.abs(Math.sin(t*4.4))*.015

 },
 bike(p,st,osc,t){
   placeRoot(p,st,0,1.02-(p.hipH||.98)+.04,-.38,0,0)
   spineAim(p,st,0,.92,.3)
   const a=t*5.2
   st.parts.crank.rotation.x=a
   legPose(p,st,'L',-.14,.34+.17*Math.cos(a),.32+.17*Math.sin(a),[0,.4,1])
   legPose(p,st,'R',.14,.34-.17*Math.cos(a),.32-.17*Math.sin(a),[0,.4,1])
   armPose(p,st,'L',-.24,1.16,.56,[-.7,-.5,.2]);armPose(p,st,'R',.24,1.16,.56,[.7,-.5,.2])
 },
 elliptical(p,st,osc,t){
   placeRoot(p,st,0,.12,-.05,0,0)
   spineAim(p,st,0,.97,.12)
   const a=t*3.4
   const fL=[-.16,.4+Math.sin(a)*.13,-.02+Math.cos(a)*.32],fR=[.16,.4-Math.sin(a)*.13,-.02-Math.cos(a)*.32]
   legPose(p,st,'L',...fL,[0,.3,1]);legPose(p,st,'R',...fR,[0,.3,1])
   st.parts.pedals[0].position.set(fL[0],fL[1]-.145,fL[2]);st.parts.pedals[1].position.set(fR[0],fR[1]-.145,fR[2])
   st.parts.arms[0].rotation.x=Math.sin(a)*.42;st.parts.arms[1].rotation.x=-Math.sin(a)*.42
   armPose(p,st,'L',-.3,.98,.52-Math.sin(a)*.16,[-.7,-.5,.2]);armPose(p,st,'R',.3,.98,.52+Math.sin(a)*.16,[.7,-.5,.2])
 },
 matCore(p,st,osc){
   placeRoot(p,st,0,.07,.78,0,-PI/2)
   legPose(p,st,'L',-.18,.16,.48,[-.6,.7,-.2]);legPose(p,st,'R',.18,.16,.48,[.6,.7,-.2])
   spineAim(p,st,0,osc*.85,-1+osc*.4)
   p.group.updateMatrixWorld(true)
   const head=p.boneWorld('Head',new T.Vector3()),right=LD(st,1,0,0,new T.Vector3()),up=new T.Vector3(0,1,0)
   const hL=head.clone().addScaledVector(right,-.17).addScaledVector(up,.09)
   const hR=head.clone().addScaledVector(right,.17).addScaledVector(up,.09)
   p.aimTwoBone('UpperArm.L','LowerArm.L','Wrist.L',hL,LD(st,-.8,-.4,-.4,new T.Vector3()))
   p.aimTwoBone('UpperArm.R','LowerArm.R','Wrist.R',hR,LD(st,.8,-.4,-.4,new T.Vector3()))
 },
 matStretch(p,st,osc,t){
   placeRoot(p,st,0,.16-(p.hipH||.98)+.02,0,0,0)
   legPose(p,st,'L',-.22,.05,.5,[-.4,.3,.8]);legPose(p,st,'R',.22,.05,.5,[.4,.3,.8])
   const sweep=Math.sin(t*.55)
   spineAim(p,st,sweep*.42,.92,.12)
   armPose(p,st,'R',.3+sweep*.28,1.52,.22,[.7,-.3,-.2])
   armPose(p,st,'L',-.38,.3,.3,[-.7,-.5,.2])
 },
}
const EX_RATE={benchPress:.45,squat:.4,crossover:.5,latPulldown:.45,seatedRow:.5,legPress:.4,dumbbellPress:.55,dumbbellRow:.55,treadmill:.25,bike:.8,elliptical:.7,matCore:.7,matStretch:.2}

const stations=[]
function toWorldVec(st,l){st.group.updateMatrixWorld(true);return new T.Vector3(l[0],l[1],l[2]).applyMatrix4(st.group.matrixWorld)}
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
station('dbpress','Dumbbell Shoulder Press','dumbbellPress','Seated incline dumbbell press.',42,-276.5,0,(grp)=>{buildAdjustableBench(grp,true);const dL=makeDumbbell(14),dR=makeDumbbell(14);dL.visible=dR.visible=false;grp.add(dL,dR);return {dL,dR}},{y:UY,block:[1.4,1.8],approachLocal:[0,0,1.9],exitLocal:[1.4,0,1.2],camLocal:[2.8,2,-2.2],camTargetLocal:[0,1.1,0],props:'dumbbells'})
station('dbrow','Dumbbell Row','dumbbellRow','One-arm dumbbell row on the flat bench.',45.5,-275.5,0,(grp)=>{const b=benchUnit(grp,1.4,.5);b.position.set(-.3,0,.2);const d=makeDumbbell(16);d.visible=false;grp.add(d);return {dR:d}},{y:UY,block:[1.8,1.8],approachLocal:[0,0,1.9],exitLocal:[1.5,0,1.4],camLocal:[2.4,1.9,-1.8],camTargetLocal:[0,.9,0],props:'dumbbellR'})
for(let i=0;i<3;i++)station('tread'+i,'Treadmill '+(i+1),'treadmill','Walk or jog facing the windows.',52.9,-282.5+i*3,PI/2,buildTreadmill,{y:UY,block:[1.1,2.4],approachLocal:[0,0,-2.2],exitLocal:[-1.2,0,-1.4],camLocal:[2.4,1.9,-2.8],camTargetLocal:[0,1,.2]})
station('bike','Exercise Bike','bike','Seated stationary bike.',52.9,-273.6,PI/2,buildBike,{y:UY,block:[1,1.6],approachLocal:[0,0,-2],exitLocal:[-1.2,0,-1.4],camLocal:[2.4,1.9,-2.8],camTargetLocal:[0,1,.2]})
station('elliptical','Elliptical','elliptical','Elliptical trainer by the windows.',52.9,-285.4,PI/2,buildElliptical,{y:UY,block:[1.1,2],approachLocal:[0,0,-2.1],exitLocal:[-1.2,0,-1.4],camLocal:[2.4,1.9,-2.8],camTargetLocal:[0,1.1,.1]})
station('matcore','Mat Core Work','matCore','Crunches on the training mat.',35.8,-276.5,0,(grp)=>{ebox(grp,1.9,.03,1.1,std(0x2b2e33,.9),0,.02,.25);medicineBalls(grp);return {}},{y:UY,approachLocal:[0,0,1.8],exitLocal:[1.4,0,1.2],camLocal:[2.4,1.8,2.6],camTargetLocal:[0,.7,0]})
station('matstretch','Stretching Mat','matStretch','Seated stretch and mobility flow.',37,-273.6,PI,(grp)=>{ebox(grp,1.9,.03,1.1,std(0x2b2e33,.9),0,.02,.2);return {}},{y:UY,approachLocal:[0,0,1.8],exitLocal:[-1.4,0,1],camLocal:[2.4,1.8,-2.2],camTargetLocal:[0,.8,0]})
// dumbbell racks along the south mirror wall (scenery +pickup visual)
{
 W.block(44,-273.1,11,.46,0,1.3)
 const rack=new T.Group();rack.position.set(44,UY,-273.1);g.add(rack)
 for(const tier of [0,1]){
   const y=.45+tier*.5
   ebox(rack,11,.07,.34,frameMat,0,y,0)
   for(let i=0;i<6;i++)ebox(rack,.09,y,.09,frameMat,-5+i*2,y/2,0)
 }
 {
   const parts=[]
   const handle=new T.CylinderGeometry(.018,.018,.36,8);handle.rotateZ(PI/2);parts.push(handle)
   for(const sx of [-1,1])for(let i=0;i<2;i++){
     const disc=new T.CylinderGeometry(.085-i*.015,.085-i*.015,.04,14);disc.rotateZ(PI/2);disc.translate(sx*(.13+i*.05),0,0);parts.push(disc)
   }
   const geo=mergeGeometries(parts)
   const inst=new T.InstancedMesh(geo,plateMat,22)
   const m4=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(0,PI/2,0)),one=new T.Vector3(1,1,1)
   for(let i=0;i<22;i++){
     const tier=i<11?0:1,idx=i%11,x=-5+idx*1.0+(tier?0.12:0),y=.45+tier*.5+.17
     const sc=.8+idx*.045
     m4.compose(new T.Vector3(x,y,.02),q,new T.Vector3(sc,sc,sc));inst.setMatrixAt(i,m4)
   }
   inst.castShadow=true;rack.add(inst)
 }
 ebox(rack,11.3,.12,.5,frameMat,0,.98,-.18)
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
  dialogue=spec
  const translation=story.translate(spec)
  if(spec.eyebrow!=='BODY MECHANICS')story.speak(spec.title,translation||spec.body,translation?'ta-IN':'en-IN')
  dialogEl.querySelector('#voiceChoice')?.remove()
  const ui=uiObj()
  if(ui&&ui.mode==='play')ui.pause('root')
  const menu=document.getElementById('menu');if(menu)menu.style.visibility='hidden'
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
  dialogue=null;dialogEl.hidden=true
  const menu=document.getElementById('menu');if(menu)menu.style.visibility=''
  if(resume){const ui=uiObj();if(ui&&ui.mode!=='play')ui.command('play')}
}
function chooseOption(i){
  const opt=dialogue.options[i];if(!opt)return
  if(opt.next){closeDialogue(false);openDialogue(typeof opt.next==='function'?opt.next():opt.next)}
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
  if(st.occupiedBy||!person.loaded||sessions.has(person)||isPlayer&&ctx.uiMode()!=="play")return false
  if(person===people.player&&exiting)return false
  st.occupiedBy=person.name;st.reps=0
  const entryPos=isPlayer?new T.Vector3(gameCtl().walk.x,W.floor(gameCtl().walk.x,gameCtl().walk.z),gameCtl().walk.z):person.group.position.clone()
  const entryQuat=isPlayer?new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),gameCtl().walk.yaw+PI):person.group.quaternion.clone()
  const s={st,person,isPlayer,t:0,cycle:0,prevCycle:0,osc:0,maxReps:opts.maxReps||0,maxTime:opts.maxTime||0,cueAt:0,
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
    person.attachToBone('Wrist.L',st.parts.dL);person.attachToBone('Wrist.R',st.parts.dR)
  }
  if(st.props==='dumbbellR'&&st.parts.dR){
    st.parts.dR.visible=true;person.attachToBone('Wrist.R',st.parts.dR)
  }
  try{ctx.audio.cue(st.type==='treadmill'?'treadmill':'plates')}catch{}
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
  }
}
function stopExercise(person,quiet=false){
  const s=sessions.get(person);if(!s)return
  const {st,isPlayer}=s
  sessions.delete(person);st.occupiedBy=null
  st.parts.display?.()
  st.group.userData.lifts?.forEach(l=>l.position.y=0)
  if(st.restBar)st.parts.bar.position.copy(st.restBar)
  if(st.type==='latPulldown')setCable(st.parts.cable,st.parts.pulley,st.restBar)
  person.detachAll()
  if(st.parts.dL){st.group.add(st.parts.dL);st.parts.dL.visible=false;st.parts.dL.position.set(0,.45,-.3)}
  if(st.parts.dR){st.group.add(st.parts.dR);st.parts.dR.visible=false;st.parts.dR.position.set(0,.45,st.props==='dumbbellR'?.4:-.3)}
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
    if(s.cycle<s.prevCycle-0.01&&st.type!=='treadmill')st.reps++
    s.prevCycle=s.cycle;s.osc=oscOf(s)
    if(st.parts.beltTex)st.parts.beltTex.offset.y=(s.t*3.5)%1
    st.parts.display?.(s.t)
    st.group.userData.lifts?.forEach(l=>l.position.y=.345*s.osc)
    if((st.type==='benchPress'||st.type==='squat')&&s.cycle>0.92&&t-s.cueAt>1.4){s.cueAt=t;try{ctx.audio.cue('rep')}catch{}}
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
const chatCounts={}
function rngFor(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return mulberry(h)}
function npcOf(id){return npcs.get(id)}
function setupNPCs(){
  if(npcs.size)return
  for(const c of CAST){
    if(c.id==='player')continue
    const person=people.persons.get(c.id);if(!person)continue
    npcs.set(c.id,{id:c.id,person,rng:rngFor(c.id),state:'idle',timer:.4+npcs.size*.64,goal:null,station:null,spotFor:null,seq:0,waitT:0,waveAt:-99})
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
  // Search a 30 cm grid. Retain only turns and the destination.
  const queue=[{x:pos.x,z:pos.z}],seen=new Set(),path=[]
  let end=null
  for(let i=0;i<queue.length&&i<5500;i++){
    const a=queue[i]
    if(Math.hypot(x-a.x,z-a.z)<.38){end=a;break}
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const X=a.x+u*.3,Z=a.z+v*.3,k=Math.round(X*10)*10000+Math.round(Z*10)
      if(seen.has(k)||X<26.6||X>53.6||Z<-287.5||Z>-272.5||W.blocked(X,Z,.34)||Math.abs(W.floor(a.x,a.z)-W.floor(X,Z))>.25)continue
      seen.add(k);queue.push({x:X,z:Z,prev:a,u,v})
    }
  }
  if(!end){npc.timer=2;npc.state='idle';npc.person.play('Idle');return}
  for(let a=end,last=null;a.prev;last=a,a=a.prev)if(!last||a.u!==last.u||a.v!==last.v)path.unshift([a.x,a.z])
  if(!path.length)path.push([end.x,end.z])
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
 memberRohan:['tread1','matcore','tread0'],
 memberKabir:['bench','dbpress'],
 memberSana:['row','lat'],
 memberVikram:['legpress','crossover'],
}
function brainTick(dt,t){
  if(!people.loaded)return
  setupNPCs()
  const player=people.player,ppos=player.group.position
  const pWalk=gameCtl().walk
  for(const npc of npcs.values()){
    const p=npc.person
    if(!p.loaded||npc.dead)continue
    if(npc.panic>0){
      npc.panic-=dt
      if(npc.state==='walk')npcMoveTick(npc,dt)
      if(npc.panic<=0&&npc.id==='receptionist'){
        p.group.position.set(28.5,.02,-273.6);npc.state='idle';p.play('Idle');setupReceptionPose(npc)
      }
      continue
    }
    if(npc.id==='receptionist'){
      const d=Math.hypot(pWalk.x-p.group.position.x,pWalk.z-p.group.position.z)
      if(d<5)faceTarget(p,pWalk.x,pWalk.z,dt,4)
      else faceTarget(p,p.group.position.x,p.group.position.z-1,dt,2)
      if(d<3.2&&t-npc.waveAt>18){
        npc.waveAt=t;p.poseFn=null;p.play('Wave')
        setTimeout(()=>{if(p.loaded&&!npc.dead&&!npc.panic){setupReceptionPose(npc);p.play('Idle')}},2400)
      }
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
function personDialogue(id){
  const npc=npcs.get(id),p=npc?npc.person:people.persons.get(id)
  const name=p?p.name:id
  chatCounts[id]=(chatCounts[id]||0)+1
  const n=chatCounts[id]
  if(id==='receptionist'){
    const result=story.reception();if(result)return result
    return {
      eyebrow:'RECEPTION',title:'Aisha',
      body:checkedInState.done?"You're checked in. The gym floor is upstairs — stairs at the back. Have a good workout.":"Welcome! Our relay runner is stuck in ECR traffic. Can you take the last leg? Ten seconds on a treadmill, then three reps on a strength machine.",
      options:[
        ...(checkedInState.done?[]:[{label:'Check in · I’m in',primary:true,run:()=>{checkedInState.done=true;story.checkIn();try{ctx.audio.cue('checkin')}catch{}}}]),
        {label:'Membership question',next:()=>({eyebrow:'MEMBERSHIP',title:'Aisha',body:'Day pass, monthly, or annual — all give full gym floor access. Personal training is booked at the desk. Cardio and strength areas are open.',options:[{label:'Ask for a trainer',run:requestTrainerToDesk},{label:'Back',next:()=>personDialogue('receptionist')}]})},
        {label:'Ask for a trainer',run:requestTrainerToDesk},
        {label:'Casual chat',run:()=>ctx.notice(n%2?'Busy morning — the treadmills by the windows are free.':'We just restocked the dumbbell racks.')},
        {label:'Leave',run:()=>{}},
      ]}
  }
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
  ctx.notice('Mira is on her way to reception')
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
  if(ctx.uiMode()!=='play'||!people.loaded||dialogue||sessions.has(people.player)||exiting)return
  const g=gameCtl()
  if(g.driving)return
  const wx=g.walk.x,wz=g.walk.z,wy=W.floor(wx,wz);if(lift.state!=="idle")return
  let best=null,bestD=1e9
  for(const st of stations){
    const d=Math.hypot(wx-st.approach.x,wz-st.approach.z)
    if(Math.abs(st.y-wy)<.45&&d<1.65&&d+(st.occupiedBy?.65:0)<bestD){best={kind:'station',st,label:st.occupiedBy?st.name+' · In use':'Use '+st.name};bestD=d+(st.occupiedBy?.65:0)}
  }
  if(people.loaded){
    for(const npc of npcs.values()){
      if(npc.id==='receptionist')continue
      const pos=npc.person.group.position
      const d=Math.hypot(wx-pos.x,wz-pos.z)
      if(!npc.dead&&Math.abs(pos.y-wy)<.65&&d<2.1&&d+(best?.kind==="station"?1:0)<bestD){best={kind:'person',id:npc.id,label:'Talk to '+npc.person.name.split(' ')[0]};bestD=d}
    }
  }
  const dd=Math.hypot(wx-deskPoint.x,wz-deskPoint.z)
  if(npcs.has("receptionist")&&!npcs.get("receptionist")?.dead&&!npcs.get("receptionist")?.panic&&dd<1.9&&dd<bestD)best={kind:'person',id:'receptionist',label:'Talk to Aisha at reception'}
  const Lz=SITE.lift
  if(wx>Lz.x0&&wx<Lz.x1&&wz>Lz.z0&&wz<Lz.z1)best={kind:'liftInside',label:lift.floor===0?'Lift \u2014 ride to gym floor':'Lift \u2014 ride down'}
  else{
    const dg=Math.hypot(wx-31.2,wz+282.4)
    if(wy<.3&&dg<1.55&&dg<bestD){best={kind:'liftCall',floor:0,label:'Lift \u2014 call / enter'};bestD=dg}
    const du=Math.hypot(wx-34.6,wz+282.4)
    if(wy>3.5&&du<1.55&&du<bestD){best={kind:'liftCall',floor:1,label:'Lift \u2014 call / enter'};bestD=du}
  }
  currentInteract=best
}
function activateInteract(){
  const c=currentInteract;if(!c)return
  if(c.kind==='station')stationDialogue(c.st)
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

 const batches=new Map()
 for(const mesh of [...g.children]){
   if(!mesh.isMesh||mesh.isInstancedMesh||Array.isArray(mesh.material)||mesh.material.transparent||fans.includes(mesh)||mesh.material.map||mesh.material.emissiveIntensity>1)continue
   const key=mesh.material.uuid
   if(!batches.has(key))batches.set(key,[])
   batches.get(key).push(mesh)
 }
 for(const list of batches.values()){
   if(list.length<5)continue
   const parts=list.map(m=>{m.updateMatrix();return m.geometry.clone().applyMatrix4(m.matrix)})
   const merged=mergeGeometries(parts)
   if(!merged)continue
   const mesh=new T.Mesh(merged,list[0].material)
   mesh.castShadow=mesh.receiveShadow=true
   g.remove(...list);g.add(mesh)
   parts.forEach(p=>p.dispose())
 }
 const shadeTex=canvasTex(128,128,c=>{
   const gradient=c.createRadialGradient(64,64,2,64,64,63)
   gradient.addColorStop(0,'rgba(15,7,4,.68)');gradient.addColorStop(.43,'rgba(22,15,12,.38)');gradient.addColorStop(1,'rgba(14,10,7,0)')
   c.fillStyle=gradient;c.fillRect(0,0,128,128)
 })
 const shade=new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const contact=new T.InstancedMesh(new T.PlaneGeometry(1,1),shade,64)
 contact.frustumCulled=false;g.add(contact)
 const patch=new T.Object3D()
 function contacts(){
   contact.count=0
   function shadow(x,y,z,w,d,yaw=0){
     patch.position.set(x,y,z);patch.scale.set(w,d,1);patch.rotation.set(-PI/2,0,yaw);patch.updateMatrix()
     contact.setMatrixAt(contact.count++,patch.matrix)
   }
   for(const st of stations)shadow(st.x,upY+.037,st.z,st.id==='crossover'?6:2.25,3,st.rotY)
   for(const x of [40,48])for(const z of [-284,-276])shadow(x,upY+.032,z,2.1,2.1)
   for(const [x,z] of [[20,-287.6],[21,-272.7],[20.7,-283.4],[23,-290],[22,-270],[24.6,-277.4],[24.6,-282.6]])shadow(x,.074,z,2.65,2.35)
   for(const p of people.persons.values()){
     if(!p.loaded||!p.group.visible)continue
     const pos=p.group.position
     shadow(pos.x,W.floor(pos.x,pos.z)+.038,pos.z,.98,.68,p.group.rotation.y)
   }
   contact.instanceMatrix.needsUpdate=true
 }
 let approached=false
 const tmpV=new T.Vector3()
 function update(dt,t,playerPos){
   // doors swing when someone is near the entrance
   const wk=ctx.game.walk
   let nearDoor=!ctx.game.driving&&Math.hypot(wk.x-25,wk.z+280)<3.2
   if(!nearDoor&&people.loaded)for(const npc of npcs.values()){const pos=npc.person.group.position;if(Math.hypot(pos.x-25,pos.z+280)<3.2){nearDoor=true;break}}
   if(nearDoor&&!doorWas){try{ctx.audio.cue('door')}catch{}}
   doorWas=!!nearDoor
   doorOpen01+=((nearDoor?1:0)-doorOpen01)*min(1,dt*5)
   for(const d of doorLeaves){
     d.angle=d.dir*1.85*doorOpen01
     d.pivot.rotation.y=d.angle
   }
   for(const f of fans)f.rotation[f===blades?"z":"y"]+=dt*9
   if(!approached){approached=true;people.ensureLoaded()}
   spawnCast()
   exerciseTick(dt,t)
   liftTick(dt)
   brainTick(dt,t)
   detectInteract()
   if(sessions.has(people.player)&&ctx.uiMode()==='play'){
     promptEl.hidden=false
     promptEl.innerHTML='<kbd>E</kbd> Finish set'
   }else if(currentInteract&&ctx.uiMode()==='play'){
     promptEl.hidden=false
     promptEl.innerHTML='<kbd>E</kbd> '+currentInteract.label
   }else promptEl.hidden=true
   if(dialogue&&ctx.uiMode()==='play')closeDialogue(false)
   people.update(dt)
   if(!ctx.game.driving && !people.exerciseActive && Math.abs(wk.x-32.92)<1.12 && Math.abs(wk.z+282.4)<1.18){
     people.player.group.visible=false
     ctx.camera.position.set(wk.x,lift.y+1.58,wk.z)
     ctx.camera.rotation.set(wk.pitch,wk.yaw,0,'YXZ')
   }
   exitingTick(dt)
   story.tick(dt);contacts()
   // Keep the player readable when a spotter passes between camera and station.
   for(const n of npcs.values()){
     const a=ctx.camera.position,b=people.player.group.position
     const dx=a.x-b.x,dz=a.z-b.z,pos=n.person.group.position
     const t=clamp(((pos.x-b.x)*dx+(pos.z-b.z)*dz)/(dx*dx+dz*dz+.001))
     n.person.group.visible=!(people.exerciseActive&&t>.1&&Math.abs(pos.y-b.y)<1.6&&Math.hypot(pos.x-b.x-dx*t,pos.z-b.z-dz*t)<.65)
   }
   return approached
 }
 return {group:g,story,update,lift,npcs,SITE,fans,doorLeaves,people,stations,startExercise:(st,per,isP)=>startExercise(st,per,isP),stopExercise:per=>stopExercise(per),get approached(){return approached}}
}
