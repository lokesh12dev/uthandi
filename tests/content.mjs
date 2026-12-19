// Content and audio-manifest integrity. Run: node tests/content.cjs
// Pure Node: no browser, no server.
import {TOPICS,OPENINGS,EXTRA_OPENINGS,SPEAKERS,validate} from '../meridian-drive/src/dialogue.js'
import {VOICES} from '../meridian-drive/src/voices.js'
import {readFileSync,existsSync,statSync,readdirSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=join(dirname(fileURLToPath(import.meta.url)),'..','meridian-drive')
const failures=[]
const check=(ok,msg)=>{if(!ok)failures.push(msg)}

// --- dialogue graph ---
for(const issue of validate())check(false,'dialogue: '+issue)
let turns=0,en=0,ta=0
for(const [id,topics] of Object.entries(TOPICS)){
 check(!!SPEAKERS[id],'unknown speaker '+id)
 check(topics.length>=9,id+' has only '+topics.length+' topics')
 const ids=new Set()
 for(const t of topics){
  check(!ids.has(t.id),id+': duplicate topic '+t.id);ids.add(t.id)
  check(t.lines.en.length===t.lines.ta.length,id+'/'+t.id+': EN/TA mismatch')
  check(t.lines.en.every(l=>l&&l.length>3),id+'/'+t.id+': empty EN line')
  check(t.lines.ta.every(l=>l&&l.length>3),id+'/'+t.id+': empty TA line')
  check(!t.lines.ta.some(l=>t.lines.en.includes(l)),id+'/'+t.id+': Tamil repeats English')
  turns+=t.lines.en.length;en+=t.lines.en.length;ta+=t.lines.ta.length
 }
 const openings=(OPENINGS[id]||[]).length+ (EXTRA_OPENINGS[id]?1:0)
 check(openings>=4,id+': few openings ('+openings+')')
}
const allOpen=Object.values(OPENINGS).flat().length+Object.keys(EXTRA_OPENINGS).length
console.log(`dialogue: ${Object.keys(TOPICS).length} characters, ${Object.values(TOPICS).flat().length} topics, ${turns} topic turns + ${allOpen} openings, ${en} EN / ${ta} TA lines`)

// --- voice registry ---
const ids=Object.keys(VOICES)
check(ids.length===10,'voice registry has '+ids.length+' characters')
check(new Set(ids.map(i=>VOICES[i].gemini)).size===ids.length,'Gemini voice ids are not unique')
for(const id of ids){
 check(!!VOICES[id].pitch&&!!VOICES[id].rate,id+': missing pitch/rate')
 check(!!VOICES[id].tamil,id+': missing Tamil voice')
}

// --- voice manifest and audio files ---
const voiceDir=join(root,'assets/audio/voice')
const manifestPath=join(voiceDir,'manifest.json')
if(existsSync(manifestPath)){
 const manifest=JSON.parse(readFileSync(manifestPath,'utf8'))
 const seen=new Set()
 for(const e of manifest.entries){
  check(!seen.has(e.id),'duplicate manifest id '+e.id);seen.add(e.id)
  check(!!e.speaker&&!!e.lang&&!!e.text,'manifest entry incomplete '+e.id)
  if(e.status==='ready'){
   const f=join(voiceDir,e.file)
   check(existsSync(f),'missing audio file '+e.file)
   if(existsSync(f)){
    const size=statSync(f).size
    check(size>2000,'audio too small '+e.file+' ('+size+' B)')
    const buf=readFileSync(f).subarray(0,12)
    const mp3=buf.subarray(0,3).toString('latin1')==='ID3'||buf[0]===0xFF
    const wav=buf.subarray(0,4).toString('latin1')==='RIFF'
    check(mp3||wav,'unknown audio format '+e.file)
    check(e.durationSec>.3,'audio too short '+e.file+' ('+e.durationSec+'s)')
    if(wav){
     const all=readFileSync(f)
     const rate=all.readUInt32LE(24),ch=all.readUInt16LE(22),bits=all.readUInt16LE(34),data=all.readUInt32LE(40)
     const sec=data/(rate*ch*(bits/8))
     check(Math.abs(sec-(e.durationSec||sec))<.1,'WAV duration disagrees for '+e.file)
     let peak=0,sum=0,n=0
     for(let i=44;i+1<all.length;i+=2){const v=Math.abs(all.readInt16LE(i));peak=Math.max(peak,v);sum+=v*v;n++}
     check(peak>300,'WAV is silent '+e.file)
     check(peak<32760,'WAV clips '+e.file+' peak '+peak)
     check(Math.sqrt(sum/n)>120,'WAV RMS too low '+e.file)
    }
   }
  }
 }
 const ready=manifest.entries.filter(e=>e.status==='ready')
 console.log(`manifest: ${manifest.entries.length} lines, ${ready.length} GENERATED, ${manifest.entries.length-ready.length} PENDING`)
 const indexPath=join(voiceDir,'index.json')
 if(existsSync(indexPath)){
  const index=JSON.parse(readFileSync(indexPath,'utf8'))
  const keys=Object.keys(index)
  const expected=new Set(ready.map(e=>`${SPEAKERS[e.speaker]||e.speaker}|${e.text}`))
  check(keys.length===expected.size,'index has '+keys.length+' entries, expected '+expected.size+' unique')
  for(const k of keys)check(expected.has(k),'index key not in manifest: '+k)
  for(const [k,f] of Object.entries(index)){
   check(k.includes('|'),'index key lacks speaker separator: '+k)
   check(existsSync(join(voiceDir,f)),'index points to missing file '+f)
  }
  const orphans=readdirSync(voiceDir).filter(f=>/\.(mp3|wav)$/.test(f)&&!Object.values(index).includes(f)&&!ready.some(e=>e.file===f))
  check(orphans.length===0,'orphan audio files: '+orphans.slice(0,3).join(', '))
  console.log(`index: ${keys.length} playable lines`)
 }
}else console.log('manifest: none yet (run tools/export-dialogue.mjs)')

if(failures.length){console.error('FAILED:\n'+failures.join('\n'));process.exit(1)}
console.log('PASS: dialogue graph, voice registry and audio manifest are consistent')
