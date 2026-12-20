// Build the browser and APK independently so neither can inherit stale downloads.
import {cpSync, mkdirSync, existsSync, rmSync, readFileSync, writeFileSync} from 'node:fs'
import {offlineAssets} from './tools/offline-assets.mjs'
const mac=process.argv.includes('--mac')
const app=mac||process.argv.includes('--android')
const out=mac?'outputs/macos/game':app?'outputs/android-content':'public'
rmSync(out,{recursive:true,force:true})
mkdirSync(out,{recursive:true})
function include(path){
  return !path.endsWith('.DS_Store')&&!path.endsWith('/stream/m8.bin')&&!path.endsWith('/stream/traffic/interceptor.bin')&&!path.includes('/models/polyhaven')&&!/\/assets\/(?:bmw\/m8\.bin|people\/metro\/[^/]+\.glb|traffic\/interceptor\.glb)$/.test(path)&&!/\/people\/[^/]+\.(glb|gltf)$/.test(path)
}
for(const file of ['style.css','gym.css','touch.css','credits.html','LICENSE-three.txt','vendor','src','assets']){
  cpSync('meridian-drive/'+file,out+'/'+file,{recursive:true,filter:include})
}
cpSync('meridian-drive/index.html',out+(app?'/index.html':'/play.html'))
if(app)offlineAssets(out,mac)
if(!app){
  for(const file of ['icons','sw.js'])cpSync('meridian-drive/'+file,out+'/'+file,{recursive:true})
  const html=readFileSync('meridian-drive/download.html','utf8')
  writeFileSync(out+'/index.html',html)
}
for(const path of ['index.html','src/game.js','src/power-dial.js','assets/stream/m8-v2.bin','assets/stream/sky.hdr','assets/stream/metro/lucaalt.glb.bin','assets/stream/traffic/interceptor-v2.bin','assets/power-art.webp']){
  if(!existsSync(out+'/'+path))throw Error('Missing release asset '+path)
}
