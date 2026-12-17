import { buildCatalog, buildCustomCatalog } from '../src/songs.ts'
import assert from 'node:assert/strict'
for(const kind of ['official','custom']){
const custom=kind==='custom'
const body=Buffer.from(await (custom?buildCustomCatalog():buildCatalog()))
const index=JSON.parse(body.subarray(65536,65536+body.readUInt32LE(0)).toString())
assert(index.length>(custom?200:700))
console.log('Catalog',index.length,body.length)
for(const song of index){
 const offset=song.row*8
 const start=body.readUInt32LE(offset),length=body.readUInt32LE(offset+4)
 const detail=JSON.parse(body.subarray(start,start+length).toString())
 assert(detail.displayTitle===song.displayTitle)
 if(!custom&&song.id==='450')assert(song.game_jp)
}
if(custom){
 const s=index.find(song=>song.id==='60033')
 console.log('Grouped test',s&&['ms','ex','hr','nm','ez'].map(d=>s[d+'PlayLevel']))
}
if(process.env.RANKING_ADMIN_KEY){
 for(let attempt=0;attempt<6;attempt++){
  const r=await fetch('https://xx.axxia163292.workers.dev/refresh?part=catalog&kind='+kind,{
   method:'POST',redirect:'error',headers:{Authorization:'Bearer '+process.env.RANKING_ADMIN_KEY},body
  })
  if(r.ok&&(await r.json()).custom===custom){console.log('Published catalog');break}
  if(attempt===5)throw Error('Publish failed '+r.status)
  await new Promise(resolve=>setTimeout(resolve,20000))
 }
}
if(process.env.RANKING_ADMIN_KEY){
 const base='https://xx.axxia163292.workers.dev/api/songs?kind='+kind
 const songs=await (await fetch(base)).json()
 const sample=songs.find(song=>song.id===(custom?'60033':'450'))
 assert(custom?sample?.msPlayLevel:sample?.game_jp)
 const detail=await (await fetch(base+'&row='+sample.row)).json()
 assert(detail.game_jp===sample.game_jp && detail.displayTitle===sample.displayTitle)
 if(custom)console.log('Grouped levels', ['ms','ex','hr','nm','ez'].map(d=>detail[d+'PlayLevel']))
 console.log('Live index and song detail verified',songs.length,sample.game_jp)
}
}
