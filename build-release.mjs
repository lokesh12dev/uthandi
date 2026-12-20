// Static output only. Keep developer files, raw model sources and test captures private to the repo.
import {cpSync, mkdirSync, existsSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for(const file of ['index.html','style.css','gym.css','touch.css','meridian.jpg','credits.html','LICENSE-three.txt','vendor','src','assets','docs']){
  cpSync('meridian-drive/'+file,'public/'+file,{recursive:true,filter:path=>!path.includes('/models/polyhaven')&&!/\/people\/[^/]+\.(glb|gltf)$/.test(path)})
}
for(const path of ['index.html','src/game.js','assets/bmw/m8.bin','assets/people/metro/lucaalt.glb','assets/power-art.webp']){
  if(!existsSync('public/'+path))throw Error('Missing release asset '+path)
}
