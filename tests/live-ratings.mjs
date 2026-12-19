import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import {seasonAt} from '../src/ranking.ts'
import {calculatePP} from '../src/pp.ts'
import {bestRankedImports} from '../src/score-import.ts'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
registerHooks({resolve(specifier,ctx,next){
 if(specifier==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'}
 return next(specifier,ctx)
}})
const {Ranking}=await import('../src/rankma-index.ts')
const db=new DatabaseSync(':memory:')
const sql={exec(query,...args){const result=db.prepare(query).all(...args);return {toArray:()=>result}}}
const storage={sql,transactionSync:fn=>fn()}
const song={id:'42',msPlayLevel:32,msJudgment_en:'Top*',msIsPlus:true,msRanked:44,msConstant:39,msTotalNoteCount:100}
let version='v1'
const bucket={
 async head(){return {etag:version}},
 async get(key,{range}){
  const payload=Buffer.from(JSON.stringify(key.includes('official')?[song]:[]))
  const header=new ArrayBuffer(8);new DataView(header).setUint32(0,payload.length,true)
  return {etag:version,body:payload,arrayBuffer:async()=>header,json:async()=>JSON.parse(payload)}
 }
}
const ranking=new Ranking({storage},{SONOLUS_ASSETS_BUCKET:bucket})
const now=seasonAt(),past=seasonAt(now.startsAt-1)
const key='https://sonolus.sbuga.com::music-42-9-master'
for(const season of [now,past]){
 sql.exec("INSERT INTO players VALUES (?,0,'1','A',1,1,0,'[1,1]',1.9,1)",season.id)
 sql.exec("INSERT INTO performances(id,season,generation,handle,name,title,chart_key,difficulty,rating,base_constant,source,pp,grade,tier,played_at,won,perfect,great,good,miss,combo,total_count) VALUES(?,?,0,'1','A','test',?,'MASTER',20,20,'rating',1,'AP','master',?,1,100,0,0,0,100,100)",season.id,season.id,key,season.startsAt+1)
}
await ranking.refreshRatings()
const pp=rating=>calculatePP({rating,noteCount:100,perfect:100,combo:100,great:0,good:0,bad:0,miss:0,difficulty:'MASTER'}).pp
assert.equal((await ranking.leaderboard()).players[0].index,Math.trunc(pp(33.3)*1.9))
assert.equal((await ranking.leaderboard(past.id)).players[0].index,1)
song.msJudgment_en='Lower';version='v2'
await ranking.refreshRatings()
for(const season of [now,past]){
 const b39=await ranking.bestPerformances('1',season.id)
 assert.equal(b39.performances.length,2)
 assert.equal(b39.performances[0].baseConstant,32.1)
 assert.equal(b39.performances[0].pp,pp(32.1))
}
assert.equal(db.prepare('SELECT base_constant FROM performances WHERE season=?').get(past.id).base_constant,20)
assert.equal((await ranking.leaderboard()).players[0].index,Math.trunc(pp(32.1)*1.9))
const rows=await ranking.personalImportRows('1')
assert.equal(rows.length,2)
const imported=bestRankedImports([{...rows[0],pp:9999,perfect:50,great:50},rows[1]],[song],[])
assert.equal(imported[0].rating,32.1)
assert.equal(imported[0].perfect,100)
assert.equal(bestRankedImports(rows,[],[]).length,0)

const html=renderSitePage({base:'https://test',config:DEFAULT_SITE_CONFIG})
assert.ok(html.includes('<progress id="scpProgress"'))
const nodes={personalScpFile:{files:[Object.assign(new Blob([new Uint8Array(200)]),{name:'a.scp'})]},personalImportStatus:{},scpProgress:{setAttribute(){},removeAttribute(){}}}
const bar=nodes.scpProgress
class XHR{
 upload={};status=200;responseText=''
 open(){}setRequestHeader(){}
 send(){
  this.upload.onprogress({loaded:50,total:200});assert.equal(bar.value,25);assert.equal(bar.hidden,false)
  this.upload.onload()
  this.responseText='{"type":"progress","processed":3,"total":8,"added":1,"updated":0,"unchanged":1,"rejected":1}\n{"type":"comp'
  this.onprogress();assert.equal(bar.value,3);assert.equal(bar.max,8)
  this.responseText+='lete","added":1,"updated":0,"unchanged":6,"rejected":1,"reasons":["bad replay"]}\n'
  this.onload()
 }
}
const script=html.slice(html.indexOf("$('personalScpFile').onchange"),html.indexOf("$('personalScoreOpen').onclick"))
new Function('$','XMLHttpRequest',"var personalImportJob=null,personalAccount={handle:'1'},renderScoreImportControls=()=>{},loadPersonalScores=async()=>{};"+script)(id=>nodes[id],XHR)
await nodes.personalScpFile.onchange()
assert.match(nodes.personalImportStatus.textContent,/Import complete.*bad replay/)
assert.equal(bar.hidden,true)
console.log('Live Ranked, frozen history, B39, imports and upload progress passed')
let attempts=0
class Dropped extends XHR{
 send(){
  if(++attempts>1)return super.send()
  this.responseText='{"type":"progress","processed":1,"total":8}\n'
  this.onload()
 }
}
new Function('$','XMLHttpRequest','setTimeout',"var personalImportJob=null,personalAccount={handle:'1'},renderScoreImportControls=()=>{},loadPersonalScores=async()=>{};"+script)(id=>nodes[id],Dropped,fn=>fn())
await nodes.personalScpFile.onchange()
assert.equal(attempts,2)
assert.match(nodes.personalImportStatus.textContent,/Import complete.*bad replay/)
