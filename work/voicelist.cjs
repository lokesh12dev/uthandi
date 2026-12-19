const {chromium}=require('playwright')
;(async()=>{const b=await chromium.launch({executablePath:process.env.HS});const p=await b.newPage();await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>window.speechSynthesis&&speechSynthesis.getVoices().length>0,null,{timeout:60000}).catch(async()=>{await p.evaluate(()=>new Promise(r=>speechSynthesis.addEventListener('voiceschanged',r,{once:true})))})
console.log((await p.evaluate(()=>speechSynthesis.getVoices().map(v=>[v.name,v.lang,v.localService]))).filter(v=>/^en|^ta/.test(v[1])).map(v=>v.join(' | ')).join('\n'));await b.close()})()
