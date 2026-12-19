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
  master.connect(ctx.destination)
  // Peak control when automatic fire overlaps impacts and tails.
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-4;limiter.knee.value=3;limiter.ratio.value=16
  limiter.attack.value=.001;limiter.release.value=.09;limiter.connect(master)
  for(const [name,level] of Object.entries({voice:1,ambience:.28,equipment:.6,footsteps:.45,combat:1,ui:.6})){
   const gn=ctx.createGain();gn.gain.value=level;gn.connect(name==='combat'?limiter:master);channels[name]=gn
  }
 }
 if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
 return ctx
}
function out(name='ui'){return channels[name]||master}
function variation(v=1){return 1+(Math.random()-.5)*.16*v}
// Filtered noise burst.
function noise(dur,{freq=1200,q=.7,type='lowpass',gain=.12,decay=7,delay=0}={}){
 const c=ensure();if(!c)return
 const t0=c.currentTime+delay
 const buf=c.createBuffer(1,Math.max(1,Math.round(c.sampleRate*dur)),c.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-decay*i/data.length)
 const src=c.createBufferSource(),f=c.createBiquadFilter(),gn=c.createGain()
 f.type=type;f.frequency.value=freq*variation();f.Q.value=q
 gn.gain.value=gain*variation(.5)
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
const BANK={
 gun:report,
 ...Object.fromEntries(['pistol','rifle','smg','carbine','shotgun'].map(name=>[name,()=>sample(name,report)])),
 draw:()=>sample('draw',()=>noise(.1,{gain:.22})),
 swing:()=>sample('swing',()=>noise(.14,{gain:.16})),
 fall:()=>sample('fall',()=>tone(118,42,.32,{gain:.42})),
 punch:()=>sample('impact',()=>tone(145,42,.11,{gain:.42}),1.12),
 kick:()=>sample('impact',()=>tone(105,42,.18,{gain:.52}),.83),
 bat:()=>sample('impact',()=>tone(270,60,.15,{gain:.49}),.71),
 chappal:()=>sample('chappal',()=>{noise(.08,{freq:3800,type:'highpass',gain:.12,decay:12});tone(430,90,.06,{gain:.1})}),
 hit:()=>{tone(90,55,.05,{gain:.1});noise(.04,{freq:2000,gain:.05,decay:16})},
 // equipment
 plates:()=>sample('plates',()=>{for(const [i,f] of [820,1180,1560].entries())tone(f,f*.62,.05,{gain:.05,delay:i*.028,channel:'equipment'});noise(.06,{freq:2400,type:'bandpass',q:1.4,gain:.07,decay:20})}),
 treadmill:()=>sample('treadmill',()=>{for(let i=0;i<4;i++)noise(.05,{freq:260,gain:.04,decay:10,delay:i*.08});tone(96,72,.3,{type:'triangle',gain:.035,channel:'equipment'})}),
 bike:()=>sample('bike',()=>{for(let i=0;i<3;i++)tone(150,120,.08,{type:'triangle',gain:.03,delay:i*.11,channel:'equipment'})}),
 clank:()=>sample('clank',()=>{tone(640,320,.09,{type:'square',gain:.035,channel:'equipment'});noise(.07,{freq:1800,gain:.05,decay:14})}),
 // environment
 siren:()=>{for(let i=0;i<3;i++){tone(640,960,.28,{type:'triangle',gain:.055,delay:i*.56,channel:'ambience'});tone(960,640,.28,{type:'triangle',gain:.055,delay:i*.56+.28,channel:'ambience'})}},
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
 const fn=BANK[name]
 if(!fn)return false
 const now=performance.now()
 if(last[name]&&now-last[name]<28&&!opts.force)return false
 last[name]=now
 try{fn();return true}catch{return false}
}
export function setVolume(v){
 volume=Math.max(0,Math.min(1,v))
 if(master)master.gain.value=muted?0:volume
}
export function mute(on){muted=on;if(master)master.gain.value=on?0:volume}
export const channelLevels=()=>Object.fromEntries(Object.entries(channels).map(([k,g])=>[k,g.gain.value]))
export const soundNames=Object.keys(BANK)
