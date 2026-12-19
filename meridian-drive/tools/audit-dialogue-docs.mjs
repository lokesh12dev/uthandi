// Counts real spoken turns in docs/voice-production and writes an index.
// Headings, metadata and delivery notes are never counted as speech.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
const dir='docs/voice-production'
const files=readdirSync(dir).filter(f=>f.endsWith('.md')).sort()
const tamil=/[\u0B80-\u0BFF]/
const turns=[]
for(const file of files){
  const lines=readFileSync(join(dir,file),'utf8').split('\n')
  for(const line of lines){
    // **SPEAKER** *(delivery)*: text   or   **SPEAKER**: text
    const m=line.match(/^\*\*([^*]+)\*\*\s*(?:\([^)]*\)\s*)?:\s*(.+)$/)
    if(!m)continue
    const speaker=m[1].trim(),text=m[2].replace(/[*_`]/g,'').trim()
    if(!text||text.length<2)continue
    turns.push({speaker,text,file,lang:tamil.test(text)?'ta':'en',
      words:text.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length})
  }
}
const seen=new Map(),dups=[]
for(const t of turns){const k=t.speaker+'|'+t.text;if(seen.has(k))dups.push({...t,also:seen.get(k)});else seen.set(k,t.file)}
const by={},lang={en:0,ta:0},words={en:0,ta:0}
for(const t of turns){by[t.speaker]=(by[t.speaker]||0)+1;lang[t.lang]++;words[t.lang]+=t.words}
const unknown=Object.keys(by).filter(k=>!/^(AISHA|MIRA|DEV|ROHAN|KABIR|SANA|VIKRAM|ARUN|NILA|ISHA|YOU)$/.test(k))
const summary={files:files.length,turns:turns.length,bySpeaker:by,byLanguage:lang,words,avgWordsPerTurn:+(Object.values(words).reduce((a,b)=>a+b,0)/turns.length).toFixed(1),duplicates:dups,unknownSpeakers:unknown}
writeFileSync(join(dir,'manifest.json'),JSON.stringify({...summary,turns},null,1)+'\n')
console.log(JSON.stringify({files:summary.files,turns:summary.turns,byLanguage:summary.byLanguage,words:summary.words,avgWordsPerTurn:summary.avgWordsPerTurn,duplicates:dups.length,unknownSpeakers:unknown,bySpeaker:by},null,1))
if(dups.length)console.log('DUPLICATES:',dups.slice(0,5).map(d=>d.speaker+': '+d.text.slice(0,50)))
if(unknown.length)process.exitCode=1
