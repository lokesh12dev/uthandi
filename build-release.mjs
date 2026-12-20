// Static output only. Keep developer files, raw model sources and test captures private to the repo.
import {cpSync, mkdirSync, existsSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for(const file of ['index.html','style.css','gym.css','touch.css','meridian.jpg','credits.html','LICENSE-three.txt','vendor','src','assets','docs','manifest.webmanifest','sw.js','download.html','icons','forge.apk']){
  cpSync('meridian-drive/'+file,'public/'+file,{recursive:true,filter:path=>!path.endsWith('/stream/m8.bin')&&!path.endsWith('/stream/traffic/interceptor.bin')&&!path.includes('/models/polyhaven')&&!/\/assets\/(?:bmw\/m8\.bin|people\/metro\/[^/]+\.glb|traffic\/interceptor\.glb|env\/[^/]+\.hdr)$/.test(path)&&!/\/people\/[^/]+\.(glb|gltf)$/.test(path)})
}
for(const path of ['index.html','src/game.js','assets/stream/m8-v2.bin','assets/stream/sky.hdr','assets/stream/metro/lucaalt.glb.bin','assets/stream/traffic/interceptor-v2.bin','assets/power-art.webp','manifest.webmanifest','sw.js','download.html','icons/icon-512.png','forge.apk']){
  if(!existsSync('public/'+path))throw Error('Missing release asset '+path)
}
