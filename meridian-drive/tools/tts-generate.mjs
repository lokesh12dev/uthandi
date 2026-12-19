// Generate the full voice library with edge-tts (Microsoft neural voices,
// free public endpoint, no API key). Gemini TTS remains the preferred
// provider when a GEMINI_API_KEY exists; tools/voicegen.mjs handles that.
// Usage: TTS_BIN=/abs/edge-tts node tools/tts-generate.mjs [--limit N] [--lang en|ta]
import {readFileSync,writeFileSync,existsSync,mkdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'

const args=process.argv.slice(2)
const opt=(n,d)=>{const i=args.indexOf('--'+n);return i>=0?args[i+1]:d}
const bin=process.env.TTS_BIN||'edge-tts'
const root='assets/audio/voice'
mkdirSync(root,{recursive:true})
const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'))
const limit=Number(opt('limit',Infinity)),lang=opt('lang',null)

// Gender-matched, distinct neural voices. Tamil has two voices total, so
// Tamil lines alternate between them by character gender.
const VOICE={
 receptionist:{en:'en-IN-NeerjaNeural',ta:'ta-IN-PallaviNeural'},
 trainerMira:{en:'en-US-AriaNeural',ta:'ta-IN-PallaviNeural'},
 trainerDev:{en:'en-IN-PrabhatNeural',ta:'ta-IN-ValluvarNeural'},
 memberRohan:{en:'en-US-GuyNeural',ta:'ta-IN-ValluvarNeural'},
 memberKabir:{en:'en-GB-RyanNeural',ta:'ta-IN-ValluvarNeural'},
 memberSana:{en:'en-US-JennyNeural',ta:'ta-IN-PallaviNeural'},
 memberVikram:{en:'en-GB-ThomasNeural',ta:'ta-IN-ValluvarNeural'},
 memberArun:{en:'en-AU-WilliamNeural',ta:'ta-IN-ValluvarNeural'},
 memberNila:{en:'en-IN-NeerjaExpressiveNeural',ta:'ta-IN-PallaviNeural'},
 memberIsha:{en:'en-US-MichelleNeural',ta:'ta-IN-PallaviNeural'},
}
// Only keep voices this installation actually offers.
const available=new Set(execFileSync(bin,['--list-voices'],{encoding:'utf8'}).split('\n').map(l=>l.trim().split(/\s+/)[0]))
const english=[...available].filter(v=>/^en-/.test(v))
for(const [id,v] of Object.entries(VOICE)){
 if(!available.has(v.en)) v.en = v.en.includes('Female')||/Neerja|Jenny|Aria|Michelle/.test(v.en) ? english.find(x=>/NeerjaNeural$/.test(x))||english[0] : english.find(x=>/PrabhatNeural$/.test(x))||english[0]
 if(!available.has(v.ta)) v.ta='ta-IN-ValluvarNeural'
}
const duration=file=>{
 try{const info=execFileSync('afinfo',[file],{encoding:'utf8'});const m=info.match(/estimated duration:\s*([\d.]+)/);return m?Number(m[1]):0}catch{return 0}
}
const todo=manifest.entries.filter(e=>e.status!=='ready'&&(!lang||e.lang===lang)).slice(0,limit)
console.log(`voices: ${Object.entries(VOICE).map(([k,v])=>k+'='+v.en+'/'+v.ta).join(', ')}`)
console.log(`generating ${todo.length} of ${manifest.entries.length} lines with ${bin}`)
let made=0,failed=0
for(const [i,e] of todo.entries()){
 const voice=VOICE[e.speaker]?.[e.lang]||VOICE.receptionist.en
 const file=e.id.replace(/[^a-z0-9]+/gi,'_')+'.mp3'
 const path=join(root,file)
 // Resume: an earlier run may have been interrupted mid-way.
 if(existsSync(path)&&statSync(path).size>2000){
  const sec=duration(path)
  if(sec>.3){Object.assign(e,{status:'ready',file,provider:'Microsoft Edge TTS (edge-tts)',model:voice,durationSec:+sec.toFixed(2),fallback:'SYSTEM_TTS'});made++;continue}
 }
 try{
  execFileSync(bin,['--voice',voice,'--text',e.text,'--write-media',path],{stdio:'ignore',timeout:60000})
  const sec=duration(path)
  if(!existsSync(path)||statSync(path).size<2000||sec<.3)throw new Error('invalid output')
  Object.assign(e,{status:'ready',file,provider:'Microsoft Edge TTS (edge-tts)',model:voice,durationSec:+sec.toFixed(2),fallback:'SYSTEM_TTS'})
  made++
  if(i%20===0)console.log(`${i+1}/${todo.length} ${e.id} ${voice} ${sec.toFixed(1)}s`)
 }catch(err){failed++;e.status='pending';e.error=String(err.message).slice(0,120)}
}
writeFileSync(join(root,'manifest.json'),JSON.stringify(manifest,null,1)+'\n')
const index={}
for(const e of manifest.entries)if(e.status==='ready')index[`${e.speakerName||e.speaker}|${e.text}`]=e.file
// index keys use display names to match the runtime's speak(name,line)
const NAME={receptionist:'Aisha',trainerMira:'Mira',trainerDev:'Dev',memberRohan:'Rohan',memberKabir:'Kabir',memberSana:'Sana',memberVikram:'Vikram',memberArun:'Arun',memberNila:'Nila',memberIsha:'Isha'}
const idx={}
for(const e of manifest.entries)if(e.status==='ready')idx[`${NAME[e.speaker]||e.speaker}|${e.text}`]=e.file
writeFileSync(join(root,'index.json'),JSON.stringify(idx,null,1)+'\n')
console.log(`generated ${made}, failed ${failed}, index entries ${Object.keys(idx).length}`)
