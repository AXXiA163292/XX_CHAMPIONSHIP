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
const url='https://holodori.best/songs/m0121'
const page=await (await fetch(url)).text()
console.log('html',page.length,page.slice(0,320),page.match(/.{0,60}\.js.{0,45}/g)?.slice(-12))
const assets=[...page.matchAll(/src="([^"]+\.js[^"]*)"/g)].map(m=>new URL(m[1],url)).filter(u=>u.origin===new URL(url).origin)
for(const asset of assets){
 const code=await (await fetch(asset)).text()
 console.log('Viewer',asset.href,code.length)
 console.log([...code.matchAll(/.{0,65}(?:songs?[-.][\w-]+\.js|chart[^ ]{0,14}\.png|music_short_|music_preview_|\/charts?\/|chorusStart|\/songs\/\$).{0,80}/ig)].slice(-30).map(m=>m[0]))
}
