import assert from 'node:assert/strict'

// Read only public page markup and catalog JSON. No account or media needed.
const base='https://xx.axxia163292.workers.dev'
async function get(path){
 const r=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(20000)})
 assert.ok(r.ok,path+' returned '+r.status)
 return path.startsWith('/api/')?r.json():r.text()
}
async function check(){
 const page=await get('/songs/hololive/m0302')
 assert.match(page,/data-kind="hololive"/)
 const songs=await get('/api/songs?kind=hololive')
 assert.ok(songs.length>=261&&songs.every(s=>s.hololive==='true'),'Hololive catalog is not isolated')
 const ref=songs.find(s=>s.id==='m0302')
 const detail=await get('/api/songs?kind=hololive&id=m0302&row='+ref.row)
 const metrics=await get('/api/songs?kind=hololive&measurements=1')
 assert.equal(detail.exLevelLink,'https://sonolus.holodori.best/levels/holodori-m0302-expert')
 assert.equal(detail.title_jp,'幽霊船戦')
 assert.equal(Number(detail.exPlayLevel),29)
 assert.equal(Number(detail.exTotalNoteCount),metrics['m0302/ex'].totalNoteCount)
 console.log('Verified Hololive page, catalog, song and measurements',songs.length,detail.displayTitle,detail.exTotalNoteCount,detail.exRanked)
}
for(let n=0;;n++){
 try{await check();break}
 catch(error){
  if(n>=4)throw error
  console.warn(error.message)
  await new Promise(resolve=>setTimeout(resolve,20000))
 }
}
const reference=await get('/api/songs?kind=hololive&id=m0121&row=2')
const seconds=v=>Number(String(v).replace(',','.'))
assert.ok(seconds(reference.chorusEnd)>seconds(reference.chorusStart))
console.log('PSYCHO chorus',reference.chorusStart,reference.chorusEnd)
for(const mode of ['ez','nm','hr','ex']){
 const r=await fetch(base+'/api/songs?kind=hololive&id=m0121&row=2&chart='+mode)
 assert.ok(r.ok,'Chart HTTP '+r.status)
 const data=Buffer.from(await r.arrayBuffer())
 const {previewScript}=await import('../src/songs-preview.ts')
 const {runInNewContext}=await import('node:vm')
 let panels=0,marks=0
 const ctx={scale(){},fillText(){},save(){},restore(){},clip(){},rect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(x,y,w,h){if(h===5&&Number.isFinite(x+y+w))marks++}}
 const make=()=>({style:{},append(){panels++},getContext:()=>ctx})
 const draw=runInNewContext(previewScript.slice(previewScript.indexOf('async function drawHololiveChart'),previewScript.indexOf('function preview(parent'))+';drawHololiveChart',{fetch:async()=>new Response(data),Response,Blob,DecompressionStream,make})
 await draw({replaceChildren(){}},'fixture',mode,new AbortController().signal)
 assert.ok(panels>0&&marks>0)
 console.log('PSYCHO',mode,panels,'columns',marks,'note markers')
}
