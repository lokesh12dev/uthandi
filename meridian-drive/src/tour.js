// Each shot is a live view of the same persistent training floor.
const shots=[
 [[4,2.8,-284],[7,3.7,-279],[26,5,-280],'Uthandi','Aisha','Early shift on East Coast Road. We’re one runner short.'],
 [[29.85,1.73,-277.55],[27.43,1.71,-276.8],[28.5,1.58,-273.6],'Reception','Aisha','Welcome to Body Mechanics. The training floor is upstairs.'],
 [[29,1.38,-286.3],[32.4,1.88,-286.4],[40,4.1,-286.5],'The climb','Vikram','The lift’s on the right. Me? I count the stairs as my warm-up.'],
 [[42,5.66,-281.8],[46,5.19,-281.9],[52.5,4.86,-279.5],'Window row','Mira','Ten seconds on the belt. I’ll keep time.'],
 [[51.1,5.1,-285],[51.3,4.99,-282.8],[52.9,4.78,-278],'Cardio','Rohan','If you beat my split, I’m buying breakfast.'],
 [[42,5.1,-280.9],[42,5.35,-282.4],[38.7,4.9,-279.3],'Strength floor','Dev','Three clean reps to finish. Make each one count.'],
 [[40.7,5.33,-282],[40.2,4.91,-281],[36.6,4.74,-283.5],'Final set','Sana','That’s the last one! Go tell Aisha.'],
 [[27.8,1.63,-276.9],[29.1,1.69,-276.2],[28.5,1.51,-273.6],'The handoff','Aisha','Clock stopped. Same team tomorrow?']
]
export function direct(api){
 const {camera,gym,time}=api
 gym.people.player.group.visible=false
 const t=api.touring?Math.max(0,time-api.tourStart):0
 const index=Math.floor(t/5)%shots.length
 const [from,to,target,place,speaker,line]=shots[index]
 if(api.touring&&index!==api.shot){
   api.shot=index
   const pools={4:['treadmill','elliptical','bike'],5:['benchPress','dumbbellPress','dumbbellRow'],6:['latPulldown','seatedRow','legPress','crossover']}
   api.subject=gym.stations.find(s=>s.occupiedBy&&pools[index]?.includes(s.type))
   document.getElementById('tourLocation').textContent='0'+(index+1)+'   /   '+place
   document.getElementById('tourLine').textContent=speaker+'  ·  '+line
   gym.story.speak(speaker,line)
 }
 let fov=47
 if(api.touring){
   const a=.5-.5*Math.cos(Math.PI*(t%5)/5)
   camera.position.set(...from.map((v,i)=>v+(to[i]-v)*a))
   if(api.subject){
     camera.position.copy(api.subject.camPos).lerp(api.subject.camTgt,.09*a)
     camera.lookAt(api.subject.camTgt)
   }else camera.lookAt(...target)
   if(index>0)fov=59
   if(index===1||index===7)fov=47
 }else{
   camera.position.set(4,2.65,-275+Math.sin(time*.14)*1.55)
   camera.lookAt(26,4.4,-286)
   if(innerWidth<innerHeight)fov=67
 }
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
 camera.updateMatrixWorld(true)
}
