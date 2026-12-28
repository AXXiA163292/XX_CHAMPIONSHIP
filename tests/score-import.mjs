import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {bestRankedImports, saveImportedScore, scanUnchScore, scoreFromReplay, qualificationLeaderboardPage, scanLiveLeaderboard} from '../src/score-import.ts'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
const name='UnCh-b0a815cc62cb4fce9a4d6c59f285a711'
const song={id:'60017',displayTitle:'Custom example',msPlayLevel:'32',msRanked:'49',msRankedEligible:'true',msTotalNoteCount:1200,msJudgment_en:'Appropriate',msIsPlus:'true',msLevelLink:'https://untitledcharts.com/levels/'+name}
const official=[{id:'17',displayTitle:'Example',msPlayLevel:'31',msTotalNoteCount:1200,msLevelLinkSbuga:'https://sonolus.sbuga.com/levels/music-17-1-master',msLevelLink:'https://sonolus.sekai.best/levels/music-17-master'}]
const date=Date.UTC(2026,1,1,12)
const row={chart_key:'https://sonolus.sbuga.com::music-17-2-master',title:'Example',difficulty:'MASTER',pp:200,played_at:date,base_constant:31.2,play_level:31,total_count:1200,perfect:1190,great:8,good:1,miss:1,combo:800,grade:'P'}
const rows=bestRankedImports([row,{...row,chart_key:'https://sonolus.sekai.best::music-17-master',pp:300,played_at:date+1000},{...row,chart_key:'https://untitledcharts.com::'+name.toLowerCase(),pp:250},{...row,chart_key:'bad',perfect:null}],official,[song])
assert.equal(rows.length,2)
assert.equal(rows[0].chart,'custom:60017');assert.ok(rows[0].pp>rows[1].pp);rows.reverse();assert.equal(rows[0].chart,'17');assert.equal(rows[0].rating,31);assert.equal(rows[0].playedAt,date+1000)
assert.equal(rows[0].combo,800);assert.equal(rows[1].chart,'custom:60017');assert.equal(rows[1].source,'ranked')
// Android sync needs each attempt before the existing account retention policy runs.
const sessionAttempts=bestRankedImports([row,{...row,played_at:date+1},{...row,speed:1.2},{...row,miss:null}],official,[],true)
assert.deepEqual(sessionAttempts.map(x=>x.playedAt),[date,date+1])
assert.equal(sessionAttempts[1].perfect,1190)
assert.equal(sessionAttempts[1].chart,'17')
assert.equal(sessionAttempts[1].combo,800)
assert.equal(sessionAttempts[1].difficulty,'MASTER')
const records=new Map(),bucket={list:async({prefix})=>({objects:[...records.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}),get:async k=>records.has(k)?{json:async()=>JSON.parse(records.get(k))}:null,put:async(k,v)=>records.set(k,v)}
assert.equal(await saveImportedScore(bucket,'163292',rows[0]),'added')
assert.equal(await saveImportedScore(bucket,'163292',rows[0]),'unchanged')
assert.equal(await saveImportedScore(bucket,'163292',{...rows[0],pp:rows[0].pp+1}),'updated')
assert.equal(records.size,1)
assert.equal(await saveImportedScore(bucket,'2',rows[0]),'added')
assert.equal(records.size,2)
const replay={name:name+'-97842',authorUser:{handle:'163292'},data:{url:'https://cdn.untitledcharts.com/replay-data'}}
const payload={saveTime:date/1000,result:{grade:'pass',perfect:1190,great:7,good:2,miss:1,combo:800,totalCount:1200}}
assert.equal(scoreFromReplay(song,'ms',replay,payload,1.1),null)
const score=scoreFromReplay(song,'ms',replay,payload,1)
assert.equal(score.playedAt,date);assert.equal(score.combo,800);assert.equal(score.source,'sonolus');assert.equal(score.rating,32.5);assert.equal(score.speed,1)
assert.equal(score.replayUrl,'https://untitledcharts.com/replays/'+replay.name)
assert.equal(await saveImportedScore(bucket,'163292',score),'added')
assert.equal(await saveImportedScore(bucket,'163292',{...score,pp:score.pp-1,playedAt:date+1000}),'updated')
assert.equal(await saveImportedScore(bucket,'163292',score),'unchanged')
assert.equal(scoreFromReplay(song,'ms',replay,{...payload,result:{...payload.result,combo:null}}),null)
const oldFetch=globalThis.fetch,requests=[]
globalThis.fetch=async input=>{
 const u=new URL(input);requests.push(u.href)
 if(u.pathname.endsWith('/records/list')){
  const page=Number(u.searchParams.get('page'))
  return Response.json({pageCount:6,records:page===5?[{name:replay.name,player:'Same display name',playerUser:{handle:'163292'},value:'P | 123 | 1.00x'}]:[{name:'other',player:'Same display name',playerUser:{handle:'1'},value:'AP | 1000000'}]})
 }
 if(u.pathname.endsWith('/records/'+replay.name))return Response.json({replays:[replay]})
 if(u.pathname==='/replay-data')return new Response(gzipSync(JSON.stringify(payload)))
 throw Error('Unexpected request: '+u.href)
}
try{
 const first=await scanUnchScore(song,'ms','163292')
 assert.equal(first.done,false);assert.equal(first.nextPage,4)
 assert.equal(requests.length,4)
 const second=await scanUnchScore(song,'ms','163292',first.nextPage)
 assert.equal(second.done,true);assert.equal(second.score.combo,800);assert.equal(second.score.replayUrl,score.replayUrl)
 assert.equal(second.score.playedAt,date)
 assert.equal(requests.filter(u=>u.includes('/records/other')).length,0)
 const startRequests=requests.length
 const shared=await qualificationLeaderboardPage(song.msLevelLink,['1','163292'])
 assert.deepEqual([...shared.rows.keys()],['1','163292'])
 assert.equal(shared.nextPage,null)
 assert.equal(requests.length-startRequests,6)
 const listCount=requests.filter(u=>u.includes('/records/list')).length
 const live=await scanLiveLeaderboard({id:song.id,url:song.msLevelLink,difficulty:'MASTER',rating:32.5},'163292',0,shared.rows.get('163292'))
 assert.equal(live.replay.score.combo,800)
 assert.equal(requests.filter(u=>u.includes('/records/list')).length,listCount)
 const missing=await scanUnchScore(song,'ms','99',4)
 assert.equal(missing.done,true);assert.equal(missing.score,null)
 assert.equal((await scanUnchScore({...song,msLevelLink:'https://other.invalid/levels/example'},'ms','163292')).unsupported,true)
}finally{globalThis.fetch=oldFetch}
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false})
assert.ok(!html.includes('score-jacket-title'));assert.ok(html.includes('id="personalScoreSearch"'))
assert.ok(html.includes('id="personalImportRanked"'));assert.ok(html.includes('id="personalImportSonolus"'))
const importSource=html.match(/async function runScoreImport\(source\)\{[\s\S]*?\n\}/)?.[0]
assert.ok(importSource)
for(const kind of ['official','custom']){
 const requests=[],catalog=[{id:'sample',msPlayLevel:32,apPlayLevel:33,exPlayLevel:0}]
 const run=runInNewContext(importSource+';runScoreImport',{
  personalAccount:{handle:'1'},personalImportJob:null,personalScoreCatalogKind:kind,
  personalScoreCatalog:kind==='custom'?catalog:official,personalScoreModes:{ms:'MASTER',ap:'APPEND',ex:'EXPERT'},
  $:()=>({}),renderScoreImportControls(){},loadPersonalScores(){},setTimeout:f=>f(),
  async api(path){requests.push(new URL(path,'https://test.invalid'));return path.startsWith('/api/songs')?catalog:{done:true}}
 })
 await run('sonolus')
 const reads=requests.filter(u=>u.pathname==='/api/songs')
 assert.deepEqual(reads.map(u=>u.searchParams.get('kind')),kind==='custom'?[]:['custom'])
 assert.deepEqual(requests.filter(u=>u.pathname==='/api/user/scores').map(u=>[u.searchParams.get('chart'),u.searchParams.get('difficulty')]),[['sample','ms'],['sample','ap']])
}
console.log('Ranked import best per canonical chart, exact handle, paginated Sonolus replay, timestamp, PP, idempotency and compact controls: PASS')
