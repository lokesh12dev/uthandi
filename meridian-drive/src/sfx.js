// Decode once, overlap independent one-shots and keep the procedural bank
// available for blocked audio, a cold cache or a missing sample.
let ctx=null,master=null,channels={},volume=.63,muted=false
const buffers=new Map()
const files=['pistol','smg','rifle','carbine','shotgun','impact','swing','draw','fall']
const levels={pistol:1.14,smg:1.06,rifle:1.12,carbine:1.12,shotgun:1.22,impact:.88,swing:.47,draw:.49,fall:.82}
async function preload(c){
 await Promise.all(files.map(async name=>{
   try{
     const response=await fetch(new URL('../assets/audio/combat/'+name+'.wav',import.meta.url))
     if(!response.ok)throw Error(response.statusText)
     buffers.set(name,await c.decodeAudioData(await response.arrayBuffer()))
   }catch(error){console.warn('SFX fallback',name,error)}
 }))
}
function unlock(){ensure()}
for(const type of ['pointerdown','keydown','touchend'])window.addEventListener(type,unlock,{capture:true,once:true})
const last={}
function ensure(){
 const AC=window.AudioContext||window.webkitAudioContext
 if(!AC)return null
 if(!ctx){
  ctx=new AC({latencyHint:'interactive'})
  preload(ctx)
  master=ctx.createGain();master.gain.value=muted?0:volume
  const rumble=ctx.createBiquadFilter()
  rumble.type='highpass';rumble.frequency.value=42;rumble.Q.value=.7
  master.connect(rumble);rumble.connect(ctx.destination)
  // Peak control when automatic fire overlaps impacts and tails.
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-4;limiter.knee.value=3;limiter.ratio.value=16
  limiter.attack.value=.001;limiter.release.value=.09;limiter.connect(master)
  for(const [name,level] of Object.entries({voice:1,ambience:.28,equipment:.6,footsteps:.45,combat:.72,ui:.48})){
   const gn=ctx.createGain();gn.gain.value=level;gn.connect(name==='combat'?limiter:master);channels[name]=gn
  }
 }
 if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
 return ctx
}
function out(name='ui'){return channels[name]||master}
function variation(v=1){return 1+(Math.random()-.5)*.16*v}
// Filtered noise burst.
const noiseBuffers=new Map()
function noise(dur,{freq=1200,q=.7,type='lowpass',gain=.12,decay=7,delay=0,attack=.003}={}){
 const c=ensure();if(!c)return
 const t0=c.currentTime+delay
 const key=dur+'/'+decay
 let buf=noiseBuffers.get(key)
 if(!buf){
 const fresh=c.createBuffer(1,Math.max(1,Math.round(c.sampleRate*dur)),c.sampleRate),data=fresh.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-decay*i/data.length)
 buf=fresh;noiseBuffers.set(key,buf)
 }
 const src=c.createBufferSource(),f=c.createBiquadFilter(),gn=c.createGain()
 f.type=type;f.frequency.value=freq*variation();f.Q.value=q
 gn.gain.setValueAtTime(0,t0)
 gn.gain.linearRampToValueAtTime(gain*variation(.5),t0+attack)
 gn.gain.setTargetAtTime(0,t0+dur*.84,dur*.035)
 src.buffer=buf;src.connect(f);f.connect(gn);gn.connect(out('combat'))
 src.start(t0)
}
// Pitched body with a falling envelope.
function tone(from,to,dur,{type='sine',gain=.15,delay=0,channel='combat'}={}){
 const c=ensure();if(!c)return
 const t0=c.currentTime+delay
 const osc=c.createOscillator(),gn=c.createGain()
 osc.type=type
 osc.frequency.setValueAtTime(from*variation(),t0)
 osc.frequency.exponentialRampToValueAtTime(Math.max(20,to),t0+dur)
 gn.gain.setValueAtTime(.0001,t0)
 gn.gain.exponentialRampToValueAtTime(gain,t0+.008)
 gn.gain.exponentialRampToValueAtTime(.0001,t0+dur)
 osc.connect(gn);gn.connect(out(channel));osc.start(t0);osc.stop(t0+dur+.02)
}
function sample(name,fallback,rate=1){
 const c=ensure(),clip=buffers.get(name)
 if(!c||!clip)return fallback()
 const src=c.createBufferSource(),level=c.createGain()
 src.buffer=clip;src.playbackRate.value=rate*variation(.36)
 level.gain.value=levels[name];src.connect(level);level.connect(out('combat'));src.start()
}
function report(){
 noise(.26,{freq:6200,gain:.94,decay:12})
 noise(.36,{freq:1700,gain:.7,decay:8})
 tone(196,42,.22,{gain:.6})
}
// A single band-limited airflow loop crossfades continuously with speed.
// One sustained beam. Schedule fades on the audio clock even if a frame stalls.
let beam=null
export function beamSound(on){
 if(Boolean(beam)===on)return
 if(!on){
   const {voices,level}=beam,t=ctx.currentTime
   level.gain.setTargetAtTime(0,t,.025)
   for(const voice of voices)voice.stop(t+.2)
   beam=null
   return
 }
 const c=ensure()
 if(!c)return
 const level=c.createGain(),t=c.currentTime
 level.gain.value=0
 level.gain.setTargetAtTime(.035,t,.035)
 level.connect(out('combat'))
 const voices=[196,393,586].map((hz,i)=>{
   const voice=c.createOscillator(),gain=c.createGain()
   voice.frequency.value=hz
   gain.gain.value=[.68,.22,.1][i]
   voice.connect(gain);gain.connect(level);voice.start()
   return voice
 })
 beam={voices,level}
}
window.addEventListener('blur',()=>beamSound(false))
let wind=null
export function flightSound(speed=null){
 if(!wind&&speed===null)return
 const c=ctx
 if(!c)return
 if(!wind){
   const buf=c.createBuffer(1,2*c.sampleRate,c.sampleRate)
   const values=buf.getChannelData(0)
   for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1
   const source=c.createBufferSource(),band=c.createBiquadFilter(),level=c.createGain()
   source.buffer=buf;source.loop=true
   band.type='bandpass';band.Q.value=.48;level.gain.value=0
   source.connect(band);band.connect(level);level.connect(out('ambience'))
   source.start();wind={source,band,level,step:-2}
 }
 const step=speed===null?-1:Math.round(Math.min(1,Math.max(0,speed)/26)*24)
 if(wind.step===step)return
 wind.step=step
 const k=Math.max(step,0)/24,t=c.currentTime
 wind.band.frequency.setTargetAtTime(250+k*470,t,.17)
 wind.level.gain.setTargetAtTime(step<0?0:.017+.21*k*k,t,step<0?.05:.16)
}
window.addEventListener('blur',()=>flightSound(null))
document.addEventListener('visibilitychange',()=>{if(document.hidden)flightSound(null)})
const BANK={
 lift:()=>{tone(130,510,.38,{gain:.053});noise(.54,{freq:960,gain:.09,decay:3})},
 crush:()=>{tone(165,56,.32,{gain:.31});noise(.31,{freq:1550,gain:.43,decay:5});noise(.53,{freq:3900,gain:.12,delay:.075})},
 phase:()=>{tone(830,255,.31,{gain:.09});tone(370,750,.26,{gain:.07,delay:.05})},
 mend:()=>{[392,494,587].forEach((f,i)=>tone(f,f,.32,{gain:.063,delay:i*.08}))},
 windup:()=>{tone(92,520,.24,{type:'triangle',gain:.14});noise(.22,{freq:1250,gain:.13,decay:2})},
 hurl:()=>{noise(.36,{freq:1650,gain:.38,decay:4});tone(310,48,.30,{gain:.19})},
 whirl:()=>{noise(.46,{freq:560,gain:.074,decay:2,attack:.085})},
 thunder:()=>{noise(.10,{freq:5400,gain:.48,decay:7});noise(.72,{freq:420,gain:.36,decay:3.5,delay:.025});tone(108,28,.62,{gain:.36});tone(240,62,.18,{type:'sawtooth',gain:.09})},
 parry:()=>{noise(.08,{freq:5800,gain:.20});tone(1620,1240,.42,{gain:.14});tone(588,480,.48,{gain:.11})},
 catchHammer:()=>{tone(112,44,.16,{gain:.26});tone(940,860,.25,{gain:.08});noise(.13,{freq:860,gain:.28})},
 gun:report,
 beam:()=>{tone(218,195,.19,{type:'triangle',gain:.065});tone(895,750,.16,{gain:.03});noise(.14,{freq:3500,gain:.046,decay:2})},
 ricochet:()=>{tone(1640,480,.20,{gain:.09});tone(980,740,.22,{gain:.06});noise(.09,{freq:4800,gain:.09})},
 ...Object.fromEntries(['pistol','rifle','smg','carbine','shotgun'].map(name=>[name,()=>{
   sample(name,report)
   const heavy=name==='shotgun'||name==='rifle'
   tone(heavy?108:150,44,.13,{gain:heavy?.17:.085})
   noise(.1,{freq:2700,gain:.05,delay:.061,decay:8})
   noise(.26,{freq:860,gain:.045,delay:.12,decay:6})
 }])),
 draw:()=>sample('draw',()=>noise(.1,{gain:.22})),
 swing:()=>sample('swing',()=>noise(.14,{gain:.16})),
 fall:()=>sample('fall',()=>tone(118,42,.32,{gain:.42})),
 punch:()=>sample('impact',()=>tone(145,42,.11,{gain:.42}),1.12),
 kick:()=>sample('impact',()=>tone(105,42,.18,{gain:.52}),.83),
 bat:()=>sample('impact',()=>tone(270,60,.15,{gain:.49}),.71),
 chappal:()=>sample('chappal',()=>{noise(.08,{freq:3800,type:'highpass',gain:.12,decay:12});tone(430,90,.06,{gain:.1})}),
 hit:()=>{tone(90,55,.05,{gain:.1});noise(.04,{freq:2000,gain:.05,decay:16})},
 // superhero powers
 whoosh:()=>{noise(.3,{freq:900,q:.6,gain:.16,decay:4});tone(120,42,.26,{type:'sine',gain:.09})},
 boom:()=>{tone(70,26,.5,{type:'sine',gain:.5});noise(.42,{freq:260,gain:.34,decay:5});noise(.18,{freq:3400,gain:.12,decay:14})},
 charge:()=>{for(let i=0;i<4;i++)tone(180+i*90,260+i*120,.18,{type:'triangle',gain:.05,delay:i*.07});noise(.4,{freq:1600,gain:.05,decay:3})},
 // equipment
 plates:()=>sample('plates',()=>{for(const [i,f] of [820,1180,1560].entries())tone(f,f*.62,.05,{gain:.05,delay:i*.028,channel:'equipment'});noise(.06,{freq:2400,type:'bandpass',q:1.4,gain:.07,decay:20})}),
 treadmill:()=>sample('treadmill',()=>{for(let i=0;i<4;i++)noise(.05,{freq:260,gain:.04,decay:10,delay:i*.08});tone(96,72,.3,{type:'triangle',gain:.035,channel:'equipment'})}),
 bike:()=>sample('bike',()=>{for(let i=0;i<3;i++)tone(150,120,.08,{type:'triangle',gain:.03,delay:i*.11,channel:'equipment'})}),
 clank:()=>sample('clank',()=>{tone(640,320,.09,{type:'square',gain:.035,channel:'equipment'});noise(.07,{freq:1800,gain:.05,decay:14})}),
 // environment
 siren:()=>{for(let i=0;i<3;i++){tone(640,960,.28,{type:'triangle',gain:.032,delay:i*.56,channel:'ambience'});tone(960,640,.28,{type:'triangle',gain:.032,delay:i*.56+.28,channel:'ambience'})}},
 ding:()=>{tone(880,880,.5,{type:'sine',gain:.09,channel:'ambience'});tone(660,660,.6,{gain:.06,delay:.18,channel:'ambience'})},
 door:()=>{noise(.16,{freq:300,gain:.06,decay:9});tone(120,80,.18,{type:'triangle',gain:.04,channel:'ambience'})},
 step:()=>{noise(.05,{freq:520+Math.random()*260,gain:.035,decay:18})},
 // interface
 uiOpen:()=>{tone(520,700,.07,{gain:.05,channel:'ui'})},
 uiClose:()=>{tone(700,520,.07,{gain:.05,channel:'ui'})},
 uiSelect:()=>{tone(760,760,.035,{gain:.035,channel:'ui'})},
 uiConfirm:()=>{tone(620,930,.08,{gain:.05,channel:'ui'})},
 uiError:()=>{tone(220,160,.11,{type:'square',gain:.05,channel:'ui'})},
 relayStart:()=>{tone(440,660,.12,{gain:.06,channel:'ui'});tone(660,880,.14,{gain:.05,delay:.13,channel:'ui'})},
 relayDone:()=>{[523,659,784].forEach((f,i)=>tone(f,f*1.01,.16,{gain:.055,delay:i*.11,channel:'ui'}))},
}
try{window.addEventListener('volumechange',e=>setVolume(e.detail))}catch{}
export function play(name,opts={}){
 if(document.documentElement.dataset.macApp&&['uiOpen','uiClose','uiSelect','uiConfirm'].includes(name))return false
 const fn=BANK[name]
 if(!fn)return false
 const now=performance.now()
 if(last[name]&&now-last[name]<28&&!opts.force)return false
 last[name]=now
 try{fn();return true}catch{return false}
}
export function setVolume(v){
 volume=Math.max(0,Math.min(1,v))
 if(master)master.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,.025)
}
export function mute(on){muted=on;if(master)master.gain.setTargetAtTime(on?0:volume,ctx.currentTime,.025)}
export const channelLevels=()=>Object.fromEntries(Object.entries(channels).map(([k,g])=>[k,g.gain.value]))
export const soundNames=Object.keys(BANK)
