import * as T from 'three'
import {resetDrive,stepDrive} from './drive.js'
import {PI,sin,cos,abs,hypot,max,min,clamp,smooth,drift,angle,depots,city,bend,outer} from './atlas.js'

export function controller({world:W,bmw,traffic,camera,audio,settings,notice}){
 const walk={x:5.4,z:1106.35,yaw:-.99,pitch:.006,speed:0,bob:0}
 const car={x:16,z:1100,yaw:PI/2,speed:0,steer:0,slip:0,braking:false,gas:0,engine:false}
 resetDrive(car)
 let lastWeather=null,boom=Infinity
 let armYaw=0,aimYaw=0,armLag=0,breath=0,lift=0,boost=0,aim=0
 let driving=false,cockpit=false,lights=null,lastLook=-100,camYaw=0,tilt=0,orbit=0,viewZoom=0,susp=0,lastImpact=-2
  let frozen=false
 const keys=new Set(),position=new T.Vector3(),tmp=new T.Vector3(),audioState={}
 const down=(...a)=>a.some(k=>keys.has(k))
 const distance=()=>hypot(car.x-walk.x,car.z-walk.z)
 function touches(x,z,r){return W.blocked(x,z,r)||traffic.blocked(x,z,r)}
 function inCar(x,z,r){
   const a=x-car.x,b=z-car.z,s=sin(car.yaw),c=cos(car.yaw)
   return abs(a*c-b*s)<1.024+r&&abs(a*s+b*c)<2.46+r
 }
 function clear(x,z){return !touches(x,z,.307)&&!inCar(x,z,.305)}
 function seat(){
   if(!driving){
     if(walk.flying||walk.air>.2){notice('Land before entering the BMW');return}
     if(distance()>4.05){notice('Walk up to the BMW');return}
     driving=true;car.engine=true;audio.cue('enter')
     boom=Infinity;camYaw=car.yaw;tilt=orbit=0;car.speed=0
   }else{
    if(abs(car.speed)>1.8){notice('Stop the car to get out');return}
    let found=false
    for(const [a,b] of [[-1.76,.12],[1.76,.12],[-2.18,.84],[2.18,.84],[0,3.16],[0,-3.25]]){
      const x=car.x+a*cos(car.yaw)+b*sin(car.yaw),z=car.z-a*sin(car.yaw)+b*cos(car.yaw)
      if(!clear(x,z)||abs(W.floor(x,z)-W.floor(car.x,car.z))>.62)continue
      walk.x=x;walk.z=z;walk.yaw=Math.atan2(x-car.x,z-car.z);walk.pitch=-.235
      walk.speed=0;found=true;break
    }
    if(!found){notice('No room to get out');return}
    driving=false;car.engine=false;car.speed=car.steer=car.gas=car.slip=0;car.braking=false
    audio.cue('exit')
   }
   resetDrive(car);keys.clear();susp=0;lastLook=-100
 }
 function key(code,held){
   if(frozen&&held)return
   if(!held){keys.delete(code);return}
   if(keys.has(code))return
   keys.add(code)
   if(code==='KeyF')seat()
   if(!driving&&code==='Space'&&!walk.flying&&(!walk.air||walk.roof&&walk.air<=walk.roof+.001))walk.vy=walk.flash?6.0:4.05
   if(code==='KeyC'&&driving){boom=Infinity;cockpit=!cockpit;tilt=orbit=0;camYaw=car.yaw;lastLook=-100}
   if(code==='KeyL')lights=!car.lights
   if(code==='KeyR'&&!driving){const dir=angle(walk.yaw,Math.atan2(walk.x-car.x,walk.z-car.z))
     const cue=abs(dir)>2.57?'behind':abs(dir)<.32?'ahead':dir>0?'on the left':'on the right'
     notice('BMW M8   ·   '+Math.round(distance())+' m   ·   '+cue)}
 }
 function arrival(index){
   const [,x,z,yaw]=depots[index]
   if(index===0)return {x,z,yaw}
   // Stay on the selected lane, including its bends. Allow room for an NPC
   // approaching either end of the car before falling back to a smaller gap.
   const across=abs(sin(yaw))>.7
   const road=abs(x)>622?t=>outer(t,Math.sign(x)):bend
   for(const gap of [16,5]){
     for(const offset of [0,8,-8,16,-16,24,-24]){
       const Z=across?z:z+offset,X=across?x+offset:x+(road(Z)-road(z))
       if(W.land(X,Z)!=='road'||!free(X,Z,yaw))continue
       let open=true
       for(let d=1.5;d<=gap+.5&&open;d+=1.5){
         const dx=d*sin(yaw),dz=d*cos(yaw)
         open=!traffic.blocked(X+dx,Z+dz,1.15)&&!traffic.blocked(X-dx,Z-dz,1.15)
       }
       if(open)return {x:X,z:Z,yaw}
     }
   }
 }
 function jump(index){
   if(frozen)return false
   const target=arrival(index)
   if(!target){notice('The road is blocked. Try again.');return false}
   const {x,z,yaw}=target
   Object.assign(car,{x,z,yaw,speed:0,steer:0,gas:0,slip:0,braking:false,engine:index!==0})
   resetDrive(car);susp=0;lastLook=-100;lastImpact=-2
   driving=index!==0;boom=Infinity;camYaw=yaw;tilt=orbit=0;keys.clear()
   if(index===0)Object.assign(walk,{x:5.4,z:1106.35,yaw:-.99,pitch:.006,speed:0,bob:0})
 }
 function look(dx,dy,t){
   const k=.00162*settings.sensitivity
   if(driving){
     if(!Number.isFinite(dx+dy))return
     orbit-=dx*k
     tilt=clamp(tilt-dy*k,cockpit?-.47:-.49,cockpit?.56:.152)
     orbit=cockpit?clamp(orbit,-1.38,1.38):angle(0,orbit)
     lastLook=t
   }else{
     if(!Number.isFinite(dx+dy))return
     walk.yaw=angle(0,walk.yaw-dx*k)
     walk.pitch=clamp(walk.pitch-dy*k,-.79,1.19)
   }
 }
 function support(x,z,y){
   const roof=W.roofAt?.(x,z)
   return roof!=null&&y>=roof-.001?roof:W.floor(x,z)
 }
 function walkStep(dt){
   const f=walk.forward||(+down('KeyW','ArrowUp')-down('KeyS','ArrowDown')),s=walk.side||(+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'))
   const norm=hypot(s,f)
   if(walk.flying){
     walk.vy=0
     const boost=down('ShiftLeft','ShiftRight','KeyX')
     const speed=(boost?24:10)/max(1,norm)
     const climb=down('Space')?1:down('ControlLeft','ControlRight','KeyC')?-1:0
     const rate=norm?6:9
     walk.flightX=drift(walk.flightX,(s*cos(walk.yaw)-f*sin(walk.yaw))*speed,rate,dt)
     walk.flightZ=drift(walk.flightZ,-(s*sin(walk.yaw)+f*cos(walk.yaw))*speed,rate,dt)
     walk.flightY=drift(walk.flightY,climb*(boost?(climb<0?16:14):9)+(climb>=0?6.67*min(1,walk.takeoff/max(dt,.0001)):0),10,dt)
     walk.takeoff=max(0,walk.takeoff-dt)
     // Preserve world height over uneven terrain. Sweep at foot height to
     // prevent skipping thin walls and allow clearance over cars and fences.
     const steps=max(1,Math.ceil(dt*hypot(walk.flightX,walk.flightZ,walk.flightY)/.22))
     const h=dt/steps
     let y=W.floor(walk.x,walk.z)+walk.air
     function open(x,z,alt){
       const above=alt-W.floor(x,z)
       return above>=0&&!W.blocked(x,z,.34,above+.0001)&&(above>2.1||!traffic.blocked(x,z,.32)&&!inCar(x,z,.32))
     }
     for(let i=0;i<steps;i++){
       const floor=support(walk.x,walk.z,y)
       const roof=W.roofAt?.(walk.x,walk.z)
       const cap=roof!=null&&y<roof-.001?(roof<=5.1?3.02:5.1):120
       const next=clamp(y+walk.flightY*h,floor,cap)
       if(next>=y||open(walk.x,walk.z,next))y=next
       else walk.flightY=0
       const x=walk.x+walk.flightX*h,z=walk.z+walk.flightZ*h
       if(open(x,walk.z,y))walk.x=x
       else walk.flightX=0
       if(open(walk.x,z,y))walk.z=z
       else walk.flightZ=0
     }
     const ground=W.floor(walk.x,walk.z)
     walk.roof=max(0,support(walk.x,walk.z,y)-ground)
     walk.air=max(walk.roof,y-ground)
     walk.speed=hypot(walk.flightX,walk.flightZ)
     return
   }
   const ground=W.floor(walk.x,walk.z),worldY=ground+(walk.air||0)
   walk.roof=max(0,support(walk.x,walk.z,worldY)-ground)
   walk.vy=(walk.vy||0)-11*dt
   walk.air=max(walk.roof,(walk.air||0)+walk.vy*dt)
   if(walk.air<=walk.roof)walk.vy=0
   const flashOn=!!walk.flash
   const brake=flashOn&&down('KeyS','ArrowDown')
   const mf=flashOn?(brake?0:(f||1)):f
   const ms=s
   const mNorm=hypot(ms,mf)
   const flashSpd=down('ShiftLeft','ShiftRight','KeyX')?38:27
   const speed=flashOn?(brake?0:flashSpd)*min(1,mNorm):(down('KeyX')?6.4:down('ShiftLeft','ShiftRight')?4.25:walk.pace||2.15)*min(1,mNorm)
   walk.speed=drift(walk.speed,mNorm?speed:0,flashOn?18:(mNorm?(speed>walk.speed?9.5:13):12),dt)
   if(!mNorm||walk.speed<.01)return
   const totalStride=dt*walk.speed/mNorm,x0=walk.x,z0=walk.z
   const sub=max(1,Math.ceil(totalStride/.22)),stride=totalStride/sub
   const dx=(ms*cos(walk.yaw)-mf*sin(walk.yaw))*stride,dz=-(ms*sin(walk.yaw)+mf*cos(walk.yaw))*stride
   for(let i=0;i<sub;i++){
     const x=walk.x,z=walk.z,xx=x+dx,zz=z+dz
     if(walk.roof||walk.air>1){
       const y=W.floor(x,z)+walk.air
       const freeAt=(ax,az)=>!W.blocked(ax,az,.31,y-W.floor(ax,az)+.0001)
       if(freeAt(xx,z))walk.x=xx
       if(freeAt(walk.x,zz))walk.z=zz
       const floor=W.floor(walk.x,walk.z)
       walk.roof=max(0,support(walk.x,walk.z,y)-floor)
       walk.air=max(walk.roof,y-floor)
     }else{
       if(clear(xx,z)&&abs(W.floor(xx,z)-W.floor(x,z))<.45)walk.x=xx
       if(clear(walk.x,zz)&&abs(W.floor(walk.x,zz)-W.floor(walk.x,z))<.45)walk.z=zz
     }
   }
   if(walk.x===x0&&walk.z===z0)walk.speed=0
   walk.bob+=hypot(walk.x-x0,walk.z-z0)*(flashOn?1.15:2.35)
 }
 function free(x,z,yaw,staticOnly=false){
  const c=cos(yaw),s=sin(yaw)
  for(const l of [-1.55,0,1.55]){
    const X=x+l*s,Z=z+l*c
    if(W.blocked(X,Z,1.028)||!staticOnly&&traffic.blocked(X,Z,1.028))return false
  }
  return true
 }
 function drive(dt,time){
  const u=abs(car.speed),hand=down('Space'),back=down('KeyS','ArrowDown')
  const nitro=down('ShiftLeft','ShiftRight')
  const gas=down('KeyW','ArrowUp')||nitro&&!back&&!hand
  const turn=walk.steer||+down('KeyA','ArrowLeft')-down('KeyD','ArrowRight')
  stepDrive(car,dt,turn,gas,back,hand,W.land(car.x,car.z),lastWeather?.wet??.4,nitro)
  const yaw=car.yaw+car.yawRate*dt*clamp(abs(car.speed)*3)
  const vx=-sin(yaw-car.slip)*car.speed,vz=-cos(yaw-car.slip)*car.speed
  const X=car.x+vx*dt,Z=car.z+vz*dt
  if(free(X,Z,yaw)){
    car.x=X;car.z=Z;car.yaw=yaw
  }else if((gas||back||u>.2)&&free(X,Z,yaw,true)&&traffic.patrol?.makeRoom?.(X,Z,yaw,u)){
    if(free(X,Z,yaw)){
      car.x=X;car.z=Z;car.yaw=yaw
      if(u>4&&time-lastImpact>.45){car.speed*=.72;susp=.04;audio.cue('bump');lastImpact=time}
    }else car.speed=0
  }else if(traffic.impact&&u>.7&&free(X,Z,yaw,true)&&hitTraffic(X,Z,yaw,vx,vz,time)){
    if(free(X,Z,yaw)){car.x=X;car.z=Z;car.yaw=yaw}
  }else if(free(X,Z,car.yaw)){
    car.x=X;car.z=Z
  }else{
    if(u>3&&time-lastImpact>.6){audio.cue('bump');lastImpact=time;susp=.062}
    car.speed=u>6?-car.speed*.078:0
    car.slip=car.yawRate=car.nitroActive=0;car.drifting=car.boosting=false
  }
 }
 function hitTraffic(x,z,yaw,vx,vz,time){
   const hit=traffic.impact(x,z,yaw,vx,vz)
   if(!hit)return false
   if(hit.impulse>.1&&time-lastImpact>.18){
     const side=hit.nx*cos(yaw)-hit.nz*sin(yaw)
     const kick=clamp(hit.impulse/18)
     car.speed*=1-.27*kick
     car.yawRate+=side*kick*.57*Math.sign(car.speed)
     susp=.025+.075*kick;lastImpact=time
     if(hit.speed>2)audio.cue('bump')
   }
   return true
 }
 function tick(dt,t){
  if(frozen)return
  for(let elapsed=0;elapsed<dt-1e-9;elapsed+=1/120){
    const h=min(dt-elapsed,1/120)
    if(driving)drive(h,t);else walkStep(h)
  }
 }
 function pose(dt,time,sky,intro=false){
   const {x,z,yaw,speed}=car
   const c=cos(yaw),s=sin(yaw)
   const y=W.floor(x,z)
   const incline=Math.atan((W.floor(x-1.48*s,z-1.48*c)-W.floor(x+1.33*s,z+1.33*c))/2.81)
   const lean=Math.atan((W.floor(x+c,z-s)-W.floor(x-c,z+s))/2)
   const inside=driving&&cockpit
   if(lastWeather&&lastWeather!==sky)lights=null
   lastWeather=sky
   car.inside=inside;car.lights=lights??(sky.night>.15||sky.rain>0)
   bmw.root.position.set(x,y+.003,z)
   bmw.root.rotation.set(incline,yaw,lean,'YXZ')
   Object.assign(car,{time,reverse:speed<-.1,night:sky.night,distance:driving?5.8:distance()})
   bmw.update(dt,car)
   const who=driving?car:walk
   position.set(who.x,W.floor(who.x,who.z),who.z)
   let lens=62
   susp*=Math.exp(-9*dt)
   if(frozen){// Exercise sessions own the camera; pose maths above still updates car/audio.
    }else if(intro){
     camera.position.set(x-6.31,1.32,z+5.17)
     camera.lookAt(x-.99,.98,z-2.08);lens=37
   }else if(!driving){
     // Weighted stride sway: low-amplitude lift plus a gentle lateral roll
     // instead of the old ~5.7 Hz vertical pogo.
     const sway=clamp(walk.speed/6.4),lift=.0095*sin(walk.bob)*clamp(walk.speed/1.87)
     camera.position.copy(position);camera.position.y+=1.623+lift+(walk.air||0)
     camera.position.x+=.013*sin(walk.bob*.5)*sway
     camera.rotation.set(walk.pitch+(walk.recoil||0)+.0035*sin(walk.bob*2)*sway,walk.yaw,.006*sin(walk.bob)*sway,'YXZ')
     lens=walk.ads?42:51.6+3.4*sway+(walk.flash?clamp((walk.speed||0)/24,0,1)*16:0)
   }else{
     if(time-lastLook>1.37&&abs(speed)>1.5){orbit=drift(angle(0,orbit),0,3.84,dt);tilt=drift(tilt,0,3.84,dt)}
     if(inside){
       camera.position.copy(bmw.eye).applyQuaternion(bmw.root.quaternion).add(bmw.root.position)
       camera.rotation.set(incline+tilt-.076+susp,yaw+orbit,lean,'YXZ')
       lens=66+car.nitroActive*5
     }else{
       // Chase camera follows the body and part of the travel heading.
       // Smooth relative offsets only: large world translations remain exact.
       const u=abs(speed),scale=clamp(u/55),fast=smooth(20,70,u)
       const travel=speed>3?clamp(-car.slip,-.9,.9)*.55*(1-.7*fast):0
       if(!Number.isFinite(boom)){
         armYaw=aimYaw=camYaw=yaw;armLag=breath=lift=boost=0;aim=2.2
       }
       const rate=4.5+2.5*smooth(5,30,u)-3.8*fast
       camYaw+=angle(camYaw,yaw+travel)*(1-Math.exp(-rate*dt))
       armYaw+=angle(armYaw,camYaw)*(1-Math.exp(-18*dt))
       aimYaw+=angle(aimYaw,camYaw)*(1-Math.exp(-14*dt))
       aim=drift(aim,(2.2+3*scale)*clamp(1-abs(orbit)*1.8),14,dt)
       armLag=drift(armLag,clamp(car.longitudinalG*.55,-.6,.8),3.5,dt)
       breath=drift(breath,scale*.6,3,dt)
       lift=drift(lift,scale*.15,10-5*fast,dt)
       boost=drift(boost,9*(scale*scale+car.nitroActive),2.5,dt)
       const a=armYaw+orbit,dist=6.21+breath+viewZoom+armLag
       const pitch=Math.atan2(.8+lift,dist)-tilt
       const reach=dist*cos(pitch)
       let end=reach,high=0
       for(let n=.6;n<=reach;n+=.22){
         const cx=x+n*sin(a),cz=z+n*cos(a)
         if(W.blocked(cx,cz,.176,1.09+n*Math.tan(pitch))){
           let lo=n-.22,hi=n
           for(let j=0;j<4;j++){
             const mid=(lo+hi)*.5
             if(W.blocked(x+mid*sin(a),z+mid*cos(a),.176,1.09+mid*Math.tan(pitch)))hi=mid
             else lo=mid
           }
           end=max(.4,lo-.065);break
         }
       }
       // Obstructions shorten the boom immediately. Damp only the return
       // stroke so thin posts don't cause repeated full-length snaps.
       boom=dt<=0||end<=boom?end:drift(boom,end,4,dt)
       end=boom
       if(end<3.45){high=1.95*(1-end/3.45)}
       camera.position.set(x+end*sin(a),y+1.03+end*Math.tan(pitch)+high+susp,z+end*cos(a))
       camera.position.y=max(camera.position.y,W.floor(camera.position.x,camera.position.z)+.27)
       tmp.set(x-aim*sin(aimYaw),y+1.026,z-aim*cos(aimYaw))
       camera.lookAt(tmp)
       if(susp>.001){
         camera.rotateX((sin(time*37.1)+sin(time*23.7))*susp*.17)
         camera.rotateY((sin(time*31.3)+sin(time*17.9))*susp*.11)
         camera.rotateZ(sin(time*29.3)*susp*.14)
       }
       lens=50+boost
     }
     if(car.nitroActive>.01){
       const m=.0035*car.nitroActive*(inside?.5:1)
       camera.rotateX((sin(time*37.1)+sin(time*23.7))*m*.5)
       camera.rotateY((sin(time*31.3)+sin(time*17.9))*m*.35)
       camera.rotateZ(sin(time*29.3)*m*.4)
     }
   }
   if(camera.fov!==lens||camera.near!==(inside?.041:.155)){camera.near=inside?.041:.155;camera.fov=lens;camera.updateProjectionMatrix()}
   camera.updateMatrixWorld(true)
   const surf=W.land(who.x,who.z)
   Object.assign(audioState,car)
   audioState.flash=!driving&&walk.flash
   audioState.airborne=!driving&&(walk.flying||walk.air>(walk.roof||0)+.1)
   audioState.sheltered=!driving&&walk.x>26&&walk.x<54&&abs(walk.z+280)<8
   audioState.speed=who.speed;audioState.driving=driving;audioState.inside=inside
   audioState.grass=surf==='grass';audioState.gravel=surf==='gravel'
   audioState.city=city(who.x,who.z);audioState.wind=sky.wind;audioState.rain=sky.rain;audioState.night=sky.night
   audio.update(dt,audioState)
 }
 return {walk,car,keys,position,distance,canStand:clear,tick,pose,jump,look,key,setFrozen(v){frozen=!!v},get frozen(){return frozen},setWalk(x,z,yaw,pitch=0){walk.roof=walk.air=walk.vy=0;walk.x=x;walk.z=z;if(yaw!==undefined)walk.yaw=yaw;walk.pitch=pitch;walk.speed=0;walk.bob=0},wheel(v){if(driving&&!cockpit)viewZoom=clamp(viewZoom+clamp(v/100,-1,1)*.33,-1.14,3.8)},get driving(){return driving},get inside(){return driving&&cockpit}}
}
