import {execFileSync} from 'node:child_process'
import { buildCatalog, buildCustomCatalog, pack } from '../src/songs.ts'
import assert from 'node:assert/strict'
const modes=['ap','ms','ex','hr','nm','ez']
const hasRankedChart=s=>modes.some(d=>s[d+'PlayLevel']&&s[d+'RankedEligible']==='true')&&modes.every(d=>!s[d+'PlayLevel']||s[d+'RankedEligible']==='true'||(s[d+'RankedEligible']==='false'&&Number.isSafeInteger(Number(s[d+'TotalNoteCount']))&&Number(s[d+'TotalNoteCount'])>0))
const sources=[]
const candidates=[]
for(const kind of ['official','custom']){
 const body=Buffer.from(await (kind==='custom'?buildCustomCatalog():buildCatalog()))
 const index=JSON.parse(body.subarray(65536,65536+body.readUInt32LE(0)))
 sources.push({kind,body,index})
 for(const song of index){
  if(!song.jacketUrl||!modes.some(d=>Number(song[d+'PlayLevel'])>0))continue
  const titles=Object.entries(song).filter(([k,v])=>typeof v==='string'&&/^(displayTitle|title_[a-z]+|romanizedTitle|translatedTitle|chineseTitle|hangulTitle)$/i.test(k)).map(([,v])=>v)
  candidates.push({id:kind+':'+song.id,titles,url:song.jacketUrl})
 }
}
let pairs=[]
try{
 pairs=JSON.parse(execFileSync('python3',['scripts/match-jackets.py'],{input:JSON.stringify(candidates),timeout:180000,env:{PATH:process.env.PATH,HOME:process.env.HOME}}))
}catch{
 console.warn('::warning::Jacket comparison failed. Only identical asset links will be matched.')
}
console.log('Matching jacket pairs',pairs.length)
for(const source of sources){
 const {kind,index:entries}=source, custom=kind==='custom'
 const chunks=[]
 for(let i=1;i<8192;i++){
  const start=source.body.readUInt32LE(i*8),size=source.body.readUInt32LE(i*8+4)
  if(size)chunks[i]=source.body.subarray(start,start+size)
 }
 for(const s of entries){
  const id=kind+':'+s.id
  const matches=pairs.filter(pair=>pair.includes(id)).flat().filter(k=>k!==id)
  if(matches.length)s.favoriteMatches=matches.join(',')
 }
 if(!custom)chunks[8191]=Buffer.from(JSON.stringify(entries.filter(s=>s.hololive)))
 const body=Buffer.from(pack(entries,chunks))
 const index=JSON.parse(body.subarray(65536,65536+body.readUInt32LE(0)).toString())
 const start=body.readUInt32LE(8),size=body.readUInt32LE(12)
 const stats=JSON.parse(body.subarray(start,start+size))
 console.log('Catalog',kind,index.length,body.length,'measured charts',Object.keys(stats).length)
 if(!Object.keys(stats).length)console.warn('::warning::No measured charts in this snapshot')
 // The ranked-only custom catalog may legitimately have far fewer than 200 songs.
 assert(index.length>(custom?0:700),'Unexpected empty or incomplete '+kind+' catalog')
 if(!custom){
  const dream=stats['696/ms']
  assert.deepEqual([dream?.feverChanceNotes,dream?.feverNotes,Math.round(dream?.feverWeight*10)],[115,79,115],'Unexpected Dream Kiss Fever metrics')
  const view=slot=>JSON.parse(body.subarray(body.readUInt32LE(slot*8),body.readUInt32LE(slot*8)+body.readUInt32LE(slot*8+4)))
  const hololive=index.filter(s=>s.hololive==='true'),dead=hololive.find(s=>s.id==='m0302')
  assert(index.some(s=>!s.hololive&&['ex','ms','ap'].some(d=>s[d+'Judgment_en']?.endsWith('**'))),'Missing XX! judgments')
  assert(hololive.some(s=>s.exJudgment_en?.endsWith('**')),'Missing Hololive judgments')
  assert.deepEqual(view(8191),hololive)
  assert.deepEqual(view(8190)['m0302/ex'],stats['m0302/ex'])
  console.log('Hololive',hololive.length,'songs',hololive.reduce((n,s)=>n+modes.filter(d=>s[d+'RankedEligible']==='true').length,0),'measured charts')
  assert(hololive.length>=260&&dead?.exPlayLevel==='29'&&Number(dead.exTotalNoteCount)>0&&stats['m0302/ex']?.totalNoteCount===Number(dead.exTotalNoteCount),'Incomplete Hololive source')
 }
 for(const song of index){
  const offset=song.row*8
  const start=body.readUInt32LE(offset),length=body.readUInt32LE(offset+4)
  const detail=JSON.parse(body.subarray(start,start+length).toString())
  assert(detail.displayTitle===song.displayTitle)
  if(custom){assert(hasRankedChart(song));assert(hasRankedChart(detail))}
 }
 const target=index.find(s=>custom?!/^[WPSFU]\d{2}/i.test(s.id)&&hasRankedChart(s):s.game_jp)
 assert(target,'No public sample chart')
 if(process.env.RANKING_ADMIN_KEY){
  for(let attempt=0;attempt<6;attempt++){
   const r=await fetch('https://xx.axxia163292.workers.dev/refresh?part=catalog&kind='+kind,{
    method:'POST',redirect:'error',headers:{Authorization:'Bearer '+process.env.RANKING_ADMIN_KEY},body
   })
   if(r.ok&&(await r.json()).custom===custom){console.log('Published catalog');break}
   if(attempt===5)throw Error('Publish failed '+r.status)
   await new Promise(resolve=>setTimeout(resolve,20000))
  }
  const base='https://xx.axxia163292.workers.dev/api/songs?kind='+kind
  const songs=await (await fetch(base)).json()
  const sample=songs.find(song=>song.id===target.id)
  assert(custom?sample&&hasRankedChart(sample):sample?.game_jp)
  if(custom)assert(songs.every(hasRankedChart))
  const detail=await (await fetch(base+'&row='+sample.row+'&id='+encodeURIComponent(sample.id))).json()
  assert(detail.game_jp===sample.game_jp && detail.displayTitle===sample.displayTitle)
  if(custom)assert(hasRankedChart(detail))
  if(!custom){
   const ref=songs.find(s=>s.id==='m0302')
   if(ref){
    const row=await (await fetch(base+'&row='+ref.row+'&id=m0302')).json()
    assert.equal(row.exLevelLink,'https://sonolus.holodori.best/levels/holodori-m0302-expert')
    assert.equal(row.exRanked,ref.exRanked)
    console.log('Live reference',row.displayTitle,row.exPlayLevel,row.exTotalNoteCount,row.exRanked)
   }
   const liveStats=await (await fetch(base+'&measurements=1')).json()
   assert.deepEqual(liveStats['696/ms'],stats['696/ms'])
   console.log('Verified Dream Kiss Master',liveStats['696/ms'].feverChanceNotes,liveStats['696/ms'].feverNotes,liveStats['696/ms'].feverWeight)
  }
  // Verify a bounded sample of each source without downloading full tracks.
  const groups=custom?[['custom',songs]]:[['official',songs.filter(s=>!s.hololive)],['hololive',songs.filter(s=>s.hololive)]]
  for(const [source,items] of groups){
   for(const song of items.filter(s=>s.jacketUrl).slice(0,3)){
    const endpoint='https://xx.axxia163292.workers.dev/api/songs?kind='+source+'&row='+song.row+'&id='+encodeURIComponent(song.id)
    for(const [flag,type] of [['cover','image/'],['audioPreview','audio/']]){
     try{
      const response=await fetch(endpoint+'&'+flag+'=1',{signal:AbortSignal.timeout(30000)})
      const valid=response.ok&&response.headers.get('content-type')?.startsWith(type)
      await response.body?.cancel()
      if(!valid)console.warn('::warning::'+source+' '+song.id+' '+flag+' unavailable: '+response.status)
      else console.log('Verified asset',source,song.id,flag)
     }catch(error){console.warn('::warning::'+source+' '+song.id+' '+flag+' '+error.message)}
    }
   }
  }
  console.log('Live index and song detail verified',songs.length,sample.game_jp)
 }
}
