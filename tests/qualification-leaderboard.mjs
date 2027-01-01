import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {leaderboardLevels,scanLeaderboard} from '../src/qualification-leaderboard.ts'
import {qualificationPlay} from '../src/qualification-replay.ts'
const now=Date.now(),start=now-300000,end=now+60000
const stamp=t=>new Date(t).toISOString()
const source='https://untitledcharts.com',name='UnCh-'+'a'.repeat(32),url=source+'/levels/'+name
const other='UnCh-'+'b'.repeat(32)
const edition={active:true,rounds:[],participants:[],periods:{qualification:{startsAt:stamp(start),endsAt:stamp(end)}},
 qualification:{A:[{id:'slot',title:'Song',url:source+'/levels/'+other,alternateUrls:[url],alternateCharts:[{url,difficulty:'EXPERT',rating:30,noteCount:100}]}],enabled:false,B:[{url:source+'/levels/UnCh-'+'d'.repeat(32)}]}}
assert.deepEqual(leaderboardLevels(edition),[other,name])
const catalog=async()=>[{id:'song',exPlayLevel:'30',exJudgment_en:'Last Place',exTotalNoteCount:'100',exRankedEligible:'false',exLevelLink:url}]
const files=new Map(),records=[],details=new Map()
function resource(body,ts=now-10000){
 const bytes=gzipSync(JSON.stringify(body)),hash=createHash('sha1').update(bytes).digest('hex')
 const url='https://cdn.untitledcharts.com/'+hash
 files.set(url,()=>new Response(bytes,{headers:{'Last-Modified':new Date(ts).toUTCString()}}))
 return {url,hash}
}
function add(handle,{speed=1,skill=0,value='FC | 999000',owner=handle,chart=name,time=now-15000,upload=now-10000,combo=100,great=2}={}){
 const id=name+'-'+handle
 records.push({name:id,value,playerUser:{handle,title:'Player '+handle}})
 const configuration=resource({optionNames:['#SPEED','Skill Mode','#NOTE_SPEED'],options:[speed,skill,11]})
 const data=resource({id,startTime:time-20000,saveTime:time,result:{grade:'fullCombo',totalCount:100,perfect:100-great,great,good:0,miss:0,combo}},upload)
 details.set(id,{name:id,level:{name:chart,source},authorUser:{handle:owner},data,configuration})
}
add('100')
add('101',{skill:2})
add('102',{skill:3})
add('103',{speed:1.15})
add('104',{owner:'999'})
add('105',{time:start-1})
add('106',{value:'FC | 999000 | 1.15x'})
add('107',{chart:other})
add('108',{combo:105})
add('109',{skill:1})
add('110')
details.get(name+'-110').data.hash='0'.repeat(40)
let fetched=0
globalThis.fetch=async input=>{
 const u=new URL(input)
 if(files.has(u.href))return files.get(u.href)()
 if(u.pathname.endsWith('/list')){
  if(u.pathname.includes(other))return Response.json({pageCount:0,records:[]})
  const page=Number(u.searchParams.get('page'))
  return Response.json({pageCount:2,records:records.slice(page*8,(page+1)*8)})
 }
 const item=details.get(u.pathname.split('/').pop())
 if(!item)throw Error('Unexpected request')
 fetched++
 return Response.json({replays:[item]})
}
let state,all=[]
for(let i=0;i<3;i++){
 const result=await scanLeaderboard(edition,catalog,state)
 assert.ok(result.records<=6)
 state=result.state
 all.push(...result.attempts)
}
assert.deepEqual(all.map(a=>a.handle),['100','109'])
const play=qualificationPlay(edition,all[0])
assert.equal(play.chartId,'slot')
assert.equal(play.kind,'leaderboard')
assert.equal(play.constant,29.6)
assert.equal(play.player,'Player 100')
assert.equal(play.difficulty,'EXPERT')
const before=fetched
await scanLeaderboard(edition,catalog,state)
assert.equal(fetched,before+1,'only the failed hash check should be retried')
edition.rounds=[play]
assert.equal((await scanLeaderboard(edition,catalog)).attempts.length,0)
const real=Date.now
try{
 Date.now=()=>end+30000
 edition.rounds=[]
 records.length=0
 add('111',{upload:end+5000})
 add('112',{upload:end-5000})
 const final=await scanLeaderboard(edition,catalog)
 assert.deepEqual(final.attempts.map(a=>a.handle),['112'])
}finally{Date.now=real}
console.log('Verified leaderboard imports, time window, alternate chart, retries and duplicate suppression passed')
