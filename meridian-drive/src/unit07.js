import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

function label(words,width,height,background,accent=false){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=128
  const c=canvas.getContext('2d')
  c.clearRect(0,0,512,128)
  if(background){c.fillStyle=background;c.fillRect(0,0,512,128)}
  if(accent){
    c.fillStyle='#e8b84b'
    c.fillRect(0,18,512,6)
    c.fillRect(0,104,512,6)
    // Subtle chevron tips
    c.fillRect(16,32,8,64)
    c.fillRect(488,32,8,64)
  }
  c.fillStyle='#f4f7fb';c.font='900 72px Arial';c.textAlign='center';c.textBaseline='middle'
  c.fillText(words,256,64,432)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.Mesh(
    new T.PlaneGeometry(width,height),
    new T.MeshStandardMaterial({map,transparent:!background,roughness:.36,metalness:.12,polygonOffset:true,polygonOffsetFactor:-1})
  )
}

function buildPeakedCap(cloth,patent,brass){
  const cap=new T.Group()
  // Fitted navy band (matches Rocketbox head bounds: ±0.087m X, -0.099..+0.143m Z)
  const band=new T.Mesh(new T.CylinderGeometry(0.096,0.093,0.036,28),cloth)
  band.scale.set(1.0,1.0,1.15);band.position.set(0,0.018,0);band.castShadow=true;cap.add(band)
  // Crisp gold braid strap around lower front rim
  const braid=new T.Mesh(new T.TorusGeometry(0.0965,0.0042,8,28),brass)
  braid.rotation.x=Math.PI/2;braid.scale.set(1.0,1.15,1.0);braid.position.set(0,0.006,0.002);cap.add(braid)
  // Sculpted flared & domed peaked crown (LatheGeometry, tilted higher at front)
  const pts=[[0.094,0.030],[0.104,0.044],[0.118,0.068],[0.114,0.084],[0.084,0.094],[0.038,0.098],[0,0.099]]
  const crownGeo=new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),28)
  const pos=crownGeo.attributes.position
  for(let i=0;i<pos.count;i++){
    const z=pos.getZ(i),y=pos.getY(i)
    if(y>0.036){
      const lift=Math.max(0,z/0.118)*0.022*(y-0.036)/0.063
      pos.setY(i,y+lift)
    }
  }
  crownGeo.computeVertexNormals()
  const crown=new T.Mesh(crownGeo,cloth)
  crown.scale.set(1.0,1.0,1.16);crown.castShadow=true;cap.add(crown)
  // Curved glossy patent-leather visor pitched cleanly above the brow
  const visorGeo=new T.CylinderGeometry(0.095,0.101,0.009,24,1,false,-Math.PI/2,Math.PI)
  const visor=new T.Mesh(visorGeo,patent)
  visor.scale.set(1.02,1.0,0.88);visor.position.set(0,0.001,0.068);visor.rotation.x=0.18;visor.castShadow=true;cap.add(visor)
  // Compact 3D brass police shield badge on front crown
  const shield=new T.Shape()
  shield.moveTo(0,0.022);shield.lineTo(0.017,0.015);shield.lineTo(0.015,-0.007);shield.quadraticCurveTo(0.012,-0.018,0,-0.023);shield.quadraticCurveTo(-0.012,-0.018,-0.015,-0.007);shield.lineTo(-0.017,0.015);shield.closePath()
  const badge=new T.Mesh(new T.ExtrudeGeometry(shield,{depth:0.006,bevelEnabled:true,bevelThickness:0.0015,bevelSize:0.0015,bevelSegments:2}),brass)
  badge.position.set(0,0.064,0.123);badge.rotation.x=-0.22;cap.add(badge)
  return cap
}

const touch=matchMedia('(pointer:coarse)').matches
let interceptor
export async function loadCruiser(group,number='07'){
  interceptor??=fetch(new URL(touch?'../assets/stream/traffic/interceptor-mobile.bin':'../assets/stream/traffic/interceptor-v2.bin',import.meta.url),{priority:'low'})
    .then(async response=>{
      if(!response.ok)throw Error('Cruiser download '+response.status)
      const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      return new GLTFLoader().parseAsync(data,'')
    })
    .catch(error=>{interceptor=null;throw error})
  const scene=(await interceptor).scene.clone(true)
  scene.rotation.y=Math.PI
  scene.scale.setScalar(.96)
  const wheels=[],lamps=[],paint=new Map()
  scene.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=true;o.receiveShadow=true
    const original=o.material
    if(!paint.has(original))paint.set(original,original.clone())
    const m=o.material=paint.get(original)
    if(m.name.startsWith('Paint ')){
      m.color.setHex(m.name.includes('Paint 1')?0x0d2038:0xc2ced8)
      m.metalness=.48;m.roughness=.22;m.clearcoat=1
    }
    if(m.name==='Glass'){
      m.transmission=0;m.transparent=true;m.forceSinglePass=true;m.opacity=.72;m.color.setHex(0x1f3242);m.depthWrite=false
    }
    if(m.name==='Headlight')m.emissiveIntensity=1.5
  })
  group.add(scene);group.updateMatrixWorld(true)
  for(const axle of ['Front','Rear'])for(const side of ['L','R']){
    const wheel=scene.getObjectByName('Wheel'+axle+side)
    const pivot=new T.Group()
    pivot.position.copy(group.worldToLocal(wheel.getWorldPosition(new T.Vector3())))
    group.add(pivot);pivot.attach(wheel)
    const front=axle==='Front'
    if(front)wheel.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/6))
    wheels.push({pivot,front})
  }
  // Low-profile aerodynamic lightbar with smoked bezel and dual roof stanchions
  const metal=new T.MeshStandardMaterial({color:0x0f151c,metalness:.62,roughness:.32})
  const bezel=new T.MeshStandardMaterial({color:0x1b2430,metalness:.25,roughness:.18,transparent:true,opacity:.78})
  const bar=new T.Mesh(new T.BoxGeometry(1.06,.042,.23),metal)
  bar.position.set(0,1.132,.08);group.add(bar)
  for(const side of [-1,1]){
    const foot=new T.Mesh(new T.BoxGeometry(.09,.03,.16),metal)
    foot.position.set(side*.39,1.106,.08);group.add(foot)
    const panel=label('POLICE  '+number,1.16,.185,'',true)
    panel.rotation.y=side*Math.PI/2;panel.position.set(side*1.074,.622,-.115)
    group.add(panel)
    const cover=new T.Mesh(new T.BoxGeometry(.48,.058,.205),bezel)
    cover.position.set(side*.255,1.178,.08);group.add(cover)
    for(let j=0;j<4;j++){
      const light=new T.Mesh(new T.BoxGeometry(.098,.044,.168),new T.MeshStandardMaterial({color:0x0c1c32,emissive:side===1?0xf01c36:0x1270ff,roughness:.25}))
      light.position.set(side*(.078+j*.116),1.176,.08);lamps.push(light);group.add(light)
    }
  }
  const shade=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x09101a,transparent:true,opacity:.42,depthWrite:false}))
  shade.rotation.x=-Math.PI/2;shade.scale.set(1.03,2.21,1);shade.position.y=.015;group.add(shade)
  const finishes=[...paint.values()].map(m=>[m,m.color.clone(),m.roughness,m.emissiveIntensity])
  let burnt=false
  return (roll,steer,time,wreck=false)=>{
    if(burnt!==wreck){
      burnt=wreck
      for(const [m,color,rough,light] of finishes){
        m.color.copy(color).multiplyScalar(wreck?.09:1)
        m.roughness=wreck?.94:rough
        m.emissiveIntensity=wreck?0:light
      }
    }
    for(const {pivot,front} of wheels)pivot.rotation.set(-roll,front?steer:0,0,'YXZ')
    lamps.forEach((l,i)=>l.material.emissiveIntensity=wreck?0:(Math.floor(time*5)%2===(i>>2))?3.2:.18)
  }
}

// Fit in unscaled bind space, then let the skeleton carry each item.
export function uniform(p){
  const root=p.group
  root.scale.setScalar(1);root.updateMatrixWorld(true)
  p.model.traverse(m=>{
    if(!m.isMesh)return
    const color={Top_shirt:0x3f5d7c,Trousers:0x132237,Skin:0xad6b48,Suit:0x2d4660,White:0x96b3c7,Tie:0x111b2a,Grey:0x152234,Hair:0x151312}[m.material.name]
    if(color)m.material.color.setHex(color)
    if(m.material.name==='Hair')m.visible=false
  })
  const cloth=new T.MeshStandardMaterial({color:0x0f1e31,roughness:.78})
  const patent=new T.MeshStandardMaterial({color:0x0a0d12,roughness:.2,metalness:.18})
  const webbing=new T.MeshStandardMaterial({color:0x1f3042,roughness:.72})
  const brass=new T.MeshStandardMaterial({color:0xe8bc4e,metalness:.68,roughness:.28})
  function pin(bone,obj,x,y,z){
    if(bone==='Head'){
      obj.position.set(x,y,z);obj.castShadow=true
      p.bones[bone].attach(obj)
      return obj
    }
    z-=bone==='Chest'?.071:.049
    if(bone==='Chest')y+=.035
    obj.position.set(x,y,z);obj.castShadow=true
    p.bones[bone].attach(obj)
    return obj
  }
  function kit(bone,geo,mat,x,y,z){
    return pin(bone,new T.Mesh(geo,mat),x,y,z)
  }
  const oval=(bone,mat,x,y,z,w,h,d)=>{
    const m=kit(bone,new T.CylinderGeometry(1,.96,1,28),mat,x,y,z)
    m.scale.multiply(new T.Vector3(w,h,d))
    return m
  }
  // Fitted peaked police cap replacing the oversized cylinder
  const cap=buildPeakedCap(cloth,patent,brass)
  pin('Head',cap,0,1.720,0.025)
  // Tapered ballistic vest, shoulder epaulets, radio mic, belt & badge
  oval('Chest',cloth,0,1.27,.071,.192,.295,.164)
  for(const side of [-1,1]){
    kit('Chest',new T.BoxGeometry(.064,.122,.186),webbing,.106*side,1.383,.083)
    kit('Chest',new T.BoxGeometry(.054,.012,.062),brass,.106*side,1.448,.088)
    kit('Torso',new T.BoxGeometry(.072,.092,.064),cloth,.129*side,1.013,.164)
  }
  // Shoulder radio clip on officer's left lapel
  kit('Chest',new T.BoxGeometry(.032,.048,.024),patent,-.096,1.402,.188)
  pin('Chest',label('POLICE',.175,.048,'#0f1c2d'),0,1.29,.238)
  const rear=label('POLICE',.218,.062,'#0f1c2d')
  rear.rotation.y=Math.PI;pin('Chest',rear,0,1.295,-.096)
  kit('Chest',new T.CircleGeometry(.026,6),brass,.09,1.366,.225)
  oval('Torso',webbing,0,1.123,.049,.152,.128,.115)
  oval('Torso',cloth,0,1.042,.047,.191,.062,.158)
  kit('Torso',new T.BoxGeometry(.06,.042,.02),brass,0,1.044,.211)
  root.scale.setScalar(p.height);root.updateMatrixWorld(true)
}
