// Export every spoken line to a production manifest for the TTS pipeline.
// Usage: node tools/export-dialogue.mjs
import {readFileSync,existsSync,writeFileSync,mkdirSync} from 'node:fs'
import {TOPICS,OPENINGS,EXTRA_OPENINGS,SPEAKERS,validate} from '../src/dialogue.js'
import {VOICES} from '../src/voices.js'

const issues=validate()
if(issues.length){console.error('Dialogue graph invalid:\n'+issues.join('\n'));process.exit(1)}

const entries=[]
const add=(id,speaker,lang,text,style)=>entries.push({id,speaker,lang,text,style,
  geminiVoice:VOICES[speaker]?.voice?VOICES[speaker].gemini:undefined,
  status:'pending',file:null})

for(const [id,lines] of Object.entries(OPENINGS)){
  lines.forEach((text,i)=>add(`open:${id}:${i}`,id,'en',text,VOICES[id]?.style))
  ;[].concat(EXTRA_OPENINGS[id]||[]).forEach((text,i)=>add(`open:${id}:x${i}`,id,'en',text,VOICES[id]?.style))
}
for(const [id,topics] of Object.entries(TOPICS)){
  for(const t of topics){
    for(const lang of ['en','ta']){
      t.lines[lang].forEach((text,i)=>add(`topic:${id}:${t.id}:${i}:${lang}`,id,lang,text,VOICES[id]?.style))
    }
  }
}
// Preserve verified recordings across text exports, including the tour and
// relay cues that live outside the topic graph. Never match by id alone.
const previous='assets/audio/voice/manifest.json'
if(existsSync(previous)){
 const saved=JSON.parse(readFileSync(previous,'utf8')).entries.filter(e=>e.status==='ready'&&existsSync('assets/audio/voice/'+e.file))
 for(const take of saved){
  const i=entries.findIndex(e=>e.id===take.id&&e.text===take.text&&e.speaker===take.speaker&&e.lang===take.lang)
  if(i>=0)entries[i]=take
  else if(take.id.startsWith('studio:'))entries.push(take)
 }
}
const manifest={generated:new Date().toISOString(),model:'gemini-3.8-flash-tts',
  sampleRate:24000,encoding:'PCM16 mono WAV',
  characters:Object.fromEntries(Object.entries(VOICES).map(([id,v])=>[id,{name:v.name,gemini:v.gemini,style:v.style,pitch:v.pitch,rate:v.rate}])),
  counts:{total:entries.length,en:entries.filter(e=>e.lang==='en').length,ta:entries.filter(e=>e.lang==='ta').length,
    speakers:new Set(entries.map(e=>e.speaker)).size},
  entries}
mkdirSync('assets/audio/voice',{recursive:true})
writeFileSync('assets/audio/voice/manifest.json',JSON.stringify(manifest,null,1)+'\n')
console.log(`manifest: ${manifest.counts.total} lines (${manifest.counts.en} EN, ${manifest.counts.ta} TA) from ${manifest.counts.speakers} speakers`)
console.log('GEMINI TTS voices:',Object.entries(VOICES).map(([id,v])=>`${SPEAKERS[id]}=${v.gemini}`).join(', '))
