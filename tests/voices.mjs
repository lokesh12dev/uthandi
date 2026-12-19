// No speech provider or network required. Simulate interrupted audio events.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {playRecorded,stopRecorded} from '../meridian-drive/src/voices.js'
const get=file=>readFileSync(new URL('../meridian-drive/'+file,import.meta.url),'utf8')
const manifest=JSON.parse(get('assets/audio/voice/manifest.json'))
const index=JSON.parse(get('assets/audio/voice/index.json'))
const takes=manifest.entries.filter(e=>e.provider==='Google AI Studio (Chrome)')
assert.equal(new Set(takes.map(e=>e.speaker)).size,10)
for(const e of takes){
 assert.equal(index[manifest.characters[e.speaker].name+'|'+e.text],e.file)
 assert(e.durationSec>.5 && e.sourceSHA256.length===64)
}
const shots=get('src/tour.js').split('export function')[0]
const lines=[...shots.matchAll(/,'([^']+)','([^']+)'\]/g)]
assert.equal(lines.length,8)
for(const [,who,text] of lines)assert.match(index[who+'|'+text],/^studio_.*\.wav$/)
const log=[]
globalThis.Audio=class{
 constructor(file){this.file=file.pathname.split('/').pop();log.push(this)}
 play(){return new Promise((_,reject)=>this.reject=reject)}
 pause(){this.paused=true}
}
playRecorded(['old','obsolete'])
playRecorded(['next','last'])
assert(log[0].paused)
log[0].reject()
await Promise.resolve()
assert.equal(log.length,2)
log[1].onended()
assert.equal(log[2].file,'last')
stopRecorded()
assert(log[2].paused&&log[2].onended===null)
console.log('Passed studio voice mapping, all tour lines and interrupted playback')
