// Generate character voice audio with Gemini TTS (Google AI Studio model).
// Usage:
//   node tools/voicegen.mjs                 # dry run unless GEMINI_API_KEY is set
//   node tools/voicegen.mjs --limit 4       # first four pending lines
//   node tools/voicegen.mjs --lang ta       # Tamil only
//   node tools/voicegen.mjs --character memberSana
// Requires GEMINI_API_KEY in the environment (never pass it on the command
// line). Model can be overridden with GEMINI_TTS_MODEL.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'

const args=process.argv.slice(2)
const opt=(name,def)=>{const i=args.indexOf('--'+name);return i>=0?args[i+1]:def}
const model=process.env.GEMINI_TTS_MODEL||'gemini-3.8-flash-tts'
const key=process.env.GEMINI_API_KEY
const root='assets/audio/voice'
const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'))
const limit=Number(opt('limit',Infinity)),lang=opt('lang',null),character=opt('character',null)
const pending=manifest.entries.filter(e=>e.status!=='ready'&&(!lang||e.lang===lang)&&(!character||e.speaker===character)).slice(0,limit)
console.log(`${manifest.entries.length} lines in manifest, ${pending.length} selected, model ${model}`)
if(!key){
  console.log('BLOCKED: GEMINI_API_KEY is not set. Manifest, voices and pipeline are ready;')
  console.log('run `GEMINI_API_KEY=... node tools/voicegen.mjs` from meridian-drive to generate.')
  process.exit(0)
}

// 24 kHz 16-bit mono PCM from the API -> WAV.
function wav(pcm,rate=24000){
  const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVE',8)
  h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22)
  h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34)
  h.write('data',36);h.writeUInt32LE(pcm.length,40)
  return Buffer.concat([h,pcm])
}
mkdirSync(root,{recursive:true})
let made=0
for(const entry of pending){
  const prompt=`Read aloud in a natural ${entry.lang==='ta'?'Tamil':'Indian English'} voice, ${entry.speaker.startsWith('trainer')?'confident trainer tone':'friendly gym tone'}, one short spoken line without narration: ${entry.text}`
  const body={contents:[{parts:[{text:prompt}]}],
    generationConfig:{responseModalities:['AUDIO'],
      speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:entry.geminiVoice||'Kore'}}}}}
  try{
    const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
      {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
    if(!res.ok){console.error(`${entry.id}: HTTP ${res.status} ${(await res.text()).slice(0,160)}`);break}
    const data=await res.json()
    const inline=data?.candidates?.[0]?.content?.parts?.find(p=>p.inlineData)?.inlineData
    if(!inline?.data){console.error(`${entry.id}: no audio in response`);continue}
    const file=entry.id.replace(/[^a-z0-9]+/gi,'_')+'.wav'
    writeFileSync(join(root,file),wav(Buffer.from(inline.data,'base64'),Number(inline.mimeType?.split('rate=')[1])||24000))
    entry.status='ready';entry.file=file
    made++
    console.log(`${entry.id} -> ${file}`)
  }catch(e){console.error(`${entry.id}: ${e.message}`);break}
  await new Promise(r=>setTimeout(r,350)) // stay under per-minute quotas
}
writeFileSync(join(root,'manifest.json'),JSON.stringify(manifest,null,1)+'\n')
const index={}
for(const e of manifest.entries)if(e.status==='ready')index[`${e.speaker}|${e.text}`]=e.file
writeFileSync(join(root,'index.json'),JSON.stringify(index,null,1)+'\n')
console.log(`generated ${made} clips; index has ${Object.keys(index).length} entries`)
