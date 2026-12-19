// Route to a usable side of a station, including turns around the machine frames.
export function guidance(world,walk,stations){
 const distance=p=>Math.hypot(p.x-walk.x,p.z-walk.z)
 const point=(name,x,z)=>({name,x,z})
 function target(stage){
   const {x,z}=walk,upper=stage===1||stage===2
   if(x<26.6)return point('Entrance',27.1,-280)
   if(x>31.7&&x<34.12&&Math.abs(z+282.4)<1.15){
     const out=world.floor(x,z)>3
     if(out===upper)return point('Leave lift',out?35:30.8,-282.4)
     return point(upper?'Ride up':'Ride down',32.92,-282.4)
   }
   if(z<-285.55&&x>29.55&&x<43.1)return point(upper?'Climb stairs':'Downstairs',upper?43.6:29,-286.4)
   if((world.floor(x,z)>3)!==upper)return point('Lift',upper?31:34.9,-282.4)
   if(!upper)return point('Reception',28.5,-276.1)
   const free=stations.filter(s=>!s.occupiedBy&&(stage===1?s.type==='treadmill':
      !['bike','elliptical','matCore','matStretch','treadmill'].includes(s.type)))
   free.sort((a,b)=>distance(a.approach)-distance(b.approach))
   const s=free[0]
   return s&&point(s.name,s.approach.x,s.approach.z)
 }
 function clear(a,b){
   const count=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.17)
   for(let i=1;i<=count;i++)if(world.blocked(a.x+(b.x-a.x)*i/count,a.z+(b.z-a.z)*i/count,.32))return false
   return true
 }
 function route(dest){
   if(walk.x<26.6||clear(walk,dest))return dest
   const queue=[{x:walk.x,z:walk.z,i:0,j:0}],seen=new Set([0])
   for(let idx=0;idx<queue.length&&idx<3800;idx++){
     const a=queue[idx]
     if(Math.hypot(a.x-dest.x,a.z-dest.z)<.38){
       let b=a
       while(b.prev&&!clear(walk,b))b=b.prev
       return b.prev?b:dest
     }
     for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
       const i=a.i+dx,j=a.j+dz,k=i*200+j
       if(seen.has(k))continue
       seen.add(k)
       const x=walk.x+i*.32,z=walk.z+j*.32
       if(x<26.5||x>53.55||z< -287.45||z> -272.45||world.blocked(x,z,.32))continue
       if(Math.abs(world.floor(x,z)-world.floor(a.x,a.z))>.35)continue
       queue.push({i,j,x,z,prev:a})
     }
   }
   return dest
 }
 let goal,via,ttl=0,prev=-1
 return (stage,dt,arrow,label)=>{
   ttl-=dt
   if(ttl<=0||stage!==prev){
     goal=target(stage);via=goal&&route(goal)
     ttl=.33;prev=stage
   }
   if(!goal){arrow.hidden=true;label.textContent='Waiting for a free station';return}
   const d=distance(goal)
   arrow.hidden=d<1.05
   const yaw=Math.atan2(via.x-walk.x,walk.z-via.z)+walk.yaw
   arrow.style.transform='rotate('+yaw+'rad)'
   const text=goal.name+(d>=1.05?'   ·   '+Math.round(d)+' m':'')
   if(label.textContent!==text)label.textContent=text
 }
}
