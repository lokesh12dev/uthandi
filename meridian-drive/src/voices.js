// Character voice registry. Runtime uses system speech synthesis; recorded
// Gemini TTS clips (tools/voicegen.mjs) take precedence when present.
// `voice` is a preference list matched against installed voices by name; the
// first match wins, and used voices are avoided so the cast stays distinct.
export const VOICES={
 receptionist:{name:'Aisha',voice:['Samantha','Karen','Moira','Tessa'],pitch:1.06,rate:.95,gemini:'Aoede',tamil:'Vani',style:'warm, professional, attentive'},
 trainerMira:{name:'Mira',voice:['Karen','Moira','Samantha','Tessa'],pitch:.98,rate:1.0,gemini:'Kore',tamil:'Vani',style:'confident, motivating'},
 trainerDev:{name:'Dev',voice:['Daniel','Fred','Ralph','Rishi'],pitch:.9,rate:1.02,gemini:'Orus',tamil:'Vani',style:'dry, practical'},
 memberRohan:{name:'Rohan',voice:['Rishi','Junior','Ralph','Daniel'],pitch:.97,rate:1.08,gemini:'Puck',tamil:'Vani',style:'friendly, energetic'},
 memberKabir:{name:'Kabir',voice:['Fred','Ralph','Daniel','Rishi'],pitch:.88,rate:.97,gemini:'Charon',tamil:'Vani',style:'relaxed, wry'},
 memberSana:{name:'Sana',voice:['Moira','Tessa','Karen','Samantha'],pitch:1.05,rate:1.0,gemini:'Leda',tamil:'Vani',style:'focused, athlete'},
 memberVikram:{name:'Vikram',voice:['Ralph','Daniel','Fred','Rishi'],pitch:.92,rate:.96,gemini:'Fenrir',tamil:'Vani',style:'experienced, direct'},
 memberArun:{name:'Arun',voice:['Junior','Rishi','Ralph','Daniel'],pitch:1.1,rate:1.05,gemini:'Achird',tamil:'Vani',style:'curious, beginner'},
 memberNila:{name:'Nila',voice:['Tessa','Samantha','Karen','Moira'],pitch:1.12,rate:.93,gemini:'Callirrhoe',tamil:'Vani',style:'warm, practical'},
 memberIsha:{name:'Isha',voice:['Kathy','Samantha','Tessa','Karen'],pitch:1.02,rate:1.1,gemini:'Autonoe',tamil:'Vani',style:'chatty, upbeat'},
}

// speak() uses display names; the registry is keyed by roster ids.
const ALIAS={Aisha:'receptionist',Mira:'trainerMira',Dev:'trainerDev',Rohan:'memberRohan',
 Kabir:'memberKabir',Sana:'memberSana',Vikram:'memberVikram',Arun:'memberArun',
 Nila:'memberNila',Isha:'memberIsha'}
// Curated pool: exclude novelty voices (Bahh, Bells, Boing, Bad News, ...) that
// macOS also installs. Order is a quality preference, not alphabet.
const QUALITY=['Samantha','Karen','Daniel','Moira','Tessa','Rishi','Kathy','Ralph','Fred','Junior','Flo','Sandy','Shelley','Reed','Rocko','Grandma (English (United States))','Grandpa (English (United States))']

// Map a character id to voice settings, choosing a distinct installed voice.
export function voiceFor(id,lang,available,used=new Set()){
 id=ALIAS[id]||id
 const v=VOICES[id]
 const english=!lang||lang.startsWith('en')
 const all=available.filter(a=>a.lang.replace('_','-').startsWith(english?'en':'ta'))
 const ranked=[...all].sort((a,b)=>{const ia=QUALITY.indexOf(a.name),ib=QUALITY.indexOf(b.name);return (ia<0?99:ia)-(ib<0?99:ib)})
 const pool=ranked.filter(a=>QUALITY.includes(a.name))
 const candidates=pool.length?pool:ranked
 const pref=v?english?v.voice:v.tamil?[v.tamil]:[]:['Rishi']
 let pick=null
 for(const name of pref){const a=candidates.find(a=>a.name===name&&!used.has(a.name));if(a){pick=a;break}}
 if(!pick)pick=candidates.find(a=>!used.has(a.name))||candidates[0]
 const pitch=v?.pitch??1,rate=v?.rate??1
 return {voice:pick,pitch,rate,style:v?.style||''}
}

// Recorded lines. tools/voicegen.mjs writes entries here via the manifest at
// assets/audio/voice/index.json ({ "id": "relative/file.wav" }).
export const recorded={}
// One controlled playback queue: a new line cancels the old one, and the
// sentences of a multi-line body play in order instead of overlapping.
let queue=[],current=null
export function stopRecorded(){
 if(current){current.onended=null;current.onerror=null;try{current.pause()}catch{}}
 queue=[];current=null
}
export function playRecorded(files,volume=.63,base='../assets/audio/voice/'){
 stopRecorded()
 queue=files.slice()
 const next=()=>{
  const f=queue.shift()
  if(!f)return
  const a=new Audio(new URL(base+f,import.meta.url))
  a.volume=volume;current=a
  const advance=()=>{
    if(current!==a)return
    a.onended=a.onerror=null
    current=null
    next()
  }
  a.onended=a.onerror=advance
  a.play().catch(advance)
 }
 next()
}
export async function loadRecorded(base='../assets/audio/voice/'){
 try{
  const res=await fetch(new URL(base+'index.json',import.meta.url))
  if(!res.ok)return 0
  Object.assign(recorded,await res.json())
  return Object.keys(recorded).length
 }catch{return 0}
}
