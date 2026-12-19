// Tamil entries in Songray's weekly South Indian chart, 7–13 Dec 2026.
// https://songray.in/trending-south-indian-songs-this-week/
export const tracks=[
 ['Veezha Veera','Operation Mole'],
 ['Aeroplane','Paal Dabba'],
 ['Ala Bolelo','Jailer 2'],
 ['Alaakaa Loova','Operation Mole'],
 ['Mutta Kalakki','Youth'],
 ['FA FA FA','Operation Mole'],
 ['Aeroplane','Scene'],
 ['Bindaas','Jailer 2'],
 ['Putaapu Gang','Jailer 2'],
 ['Love Birds','Purushan']
]

export function tamilChart(phone,choose){
 const section=document.createElement('details')
 section.open=true
 section.innerHTML='<summary>Tamil Top 10 <span>PLAYLIST</span></summary><p>7–13 DEC 2026 · OFFLINE</p>'
 const buttons=tracks.map(([title,album],i)=>{
   const button=document.createElement('button')
   button.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span><b>'+title+'</b><small>'+album+'</small>'
   button.onclick=()=>choose(i)
   section.append(button)
   return button
 })
 phone.querySelector('.cover').replaceWith(section)
 return index=>buttons.forEach((button,i)=>button.setAttribute('aria-current',String(i===index)))
}

// Persist selected files as blobs. Object URLs alone expire on reload.
export function musicLibrary(){
 let db
 function run(mode,operation){
   db??=new Promise((resolve,reject)=>{
     const req=indexedDB.open('meridian-forge',1)
     req.onupgradeneeded=()=>req.result.createObjectStore('songs')
     req.onsuccess=()=>resolve(req.result)
     req.onerror=()=>reject(req.error)
   })
   return db.then(connection=>new Promise((resolve,reject)=>{
     const transaction=connection.transaction('songs',mode)
     const request=operation(transaction.objectStore('songs'))
     transaction.oncomplete=()=>resolve(request.result)
     transaction.onabort=()=>reject(transaction.error)
   }))
 }
 return {
   load:()=>run('readonly',store=>store.getAll()),
   save:file=>run('readwrite',store=>store.put(file,file.name)),
   remove:name=>run('readwrite',store=>store.delete(name))
 }
}
