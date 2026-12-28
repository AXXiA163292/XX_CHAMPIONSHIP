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
// A scale change must invalidate the persisted sync even if catalog ETags did not change.
sql.exec('INSERT INTO rating_sync VALUES (?,?)',now.id,[now.id,'2',version,version].join('|'))
await ranking.refreshRatings()
const pp=rating=>calculatePP({rating,noteCount:100,perfect:100,combo:100,great:0,good:0,bad:0,miss:0,difficulty:'MASTER'}).pp
assert.equal((await ranking.leaderboard()).players[0].index,Math.trunc(pp(33.3)*1.9))
assert.equal((await ranking.leaderboard(past.id)).players[0].index,1)
song.msJudgment_en='Top+';version='top-plus'
await ranking.refreshRatings()
assert.equal((await ranking.bestPerformances('1',now.id)).performances[0].baseConstant,34.0)
assert.equal((await ranking.leaderboard()).players[0].index,Math.trunc(pp(34.0)*1.9))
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
const endTime=Number(rows[0].played_at)
assert.equal((await ranking.personalImportRows('1',endTime-1,endTime)).length,rows.filter(r=>r.played_at===endTime).length)
assert.equal((await ranking.personalImportRows('1',endTime,endTime)).length,0)
const imported=bestRankedImports([{...rows[0],pp:9999,perfect:50,great:50},rows[1]],[song],[])
assert.equal(imported[0].rating,32.1)
assert.equal(imported[0].perfect,100)
assert.equal(bestRankedImports(rows,[],[]).length,0)

const html=renderSitePage({base:'https://test',config:DEFAULT_SITE_CONFIG})
assert.ok(html.includes('<progress id="scpProgress"'))
const list=Buffer.from(JSON.stringify({items:Array.from({length:8},(_,i)=>({title:'Replay '+i}))})),name=Buffer.from('sonolus/replays/list'),local=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22)
local.writeUInt32LE(0x04034b50);local.writeUInt32LE(list.length,18);local.writeUInt32LE(list.length,22);local.writeUInt16LE(name.length,26)
central.writeUInt32LE(0x02014b50);central.writeUInt32LE(list.length,20);central.writeUInt32LE(list.length,24);central.writeUInt16LE(name.length,28)
end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(46+name.length,12);end.writeUInt32LE(30+name.length+list.length,16)
const file=Object.assign(new Blob([local,name,list,central,name,end]),{name:'a.scp'})
const nodes={personalScpFile:{files:[file]},personalImportStatus:{},scpProgress:{setAttribute(){},removeAttribute(){}}}
const bar=nodes.scpProgress
const {openScp}=await import('../src/scp-import.ts')
class XHR{
 upload={};status=200;responseText=''
 open(){}setRequestHeader(){}abort(){}
 async send(body){
  const n=(await openScp(new Uint8Array(await body.arrayBuffer()))).items.length
  this.upload.onprogress({loaded:body.size/4,total:body.size});assert.equal(bar.hidden,false);this.upload.onload()
  const rejected=n===8?1:0
  this.responseText=JSON.stringify({type:'progress',processed:n,total:n,confirmed:true,added:0,updated:0,unchanged:n-rejected,rejected,reasons:rejected?['bad replay']:[]})+'\n'
  this.onprogress()
  this.responseText+=JSON.stringify({type:'complete',added:0,updated:0,unchanged:n-rejected,rejected,reasons:rejected?['bad replay']:[]})+'\n'
  this.onload()
 }
}
const script=html.slice(html.indexOf("$('personalScpFile').onchange"),html.indexOf("$('personalScoreOpen').onclick"))
const store=new Map(),checkpointStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const install=XHR=>new Function('$','XMLHttpRequest','localStorage','setTimeout',"var personalImportJob=null,personalAccount={handle:'1'},renderScoreImportControls=()=>{},loadPersonalScores=async()=>{};"+script)(id=>nodes[id],XHR,checkpointStorage,fn=>fn())
install(XHR)
await nodes.personalScpFile.onchange()
assert.match(nodes.personalImportStatus.textContent,/Import complete.*bad replay/)
assert.equal(bar.hidden,true)
console.log('Live Ranked, frozen history, B39, imports and upload progress passed')
const attempts=[]
class Dropped extends XHR{
 async send(body){
  const items=(await openScp(new Uint8Array(await body.arrayBuffer()))).items
  attempts.push(items.map(x=>x.title))
  if(attempts.length===1){
   this.responseText=JSON.stringify({type:'progress',confirmed:true,processed:3,total:8,added:3,updated:0,unchanged:0,rejected:0,reasons:[]})+'\n'
   this.onprogress();this.onerror();return
  }
  if(items[0].title==='Replay 3'){this.status=503;this.onload();return}
  return super.send(body)
 }
}
install(Dropped)
await nodes.personalScpFile.onchange()
assert.deepEqual(attempts.map(x=>x.length),[8,1,1])
assert.deepEqual(attempts.slice(1).map(x=>x[0]),['Replay 3','Replay 3'])
assert.match(nodes.personalImportStatus.textContent,/3 replays processed.*Server unavailable while importing replay 4/)
assert.equal(store.size,1)
assert.equal(JSON.parse([...store.values()][0]).next,3)
install(XHR)
await nodes.personalScpFile.onchange()
assert.match(nodes.personalImportStatus.textContent,/Import complete.*3 added.*5 unchanged.*0 rejected/)
assert.equal(store.size,0)
console.log('Partial checkpoint, fallback to remaining individual replays, and resume without false rejection: PASS')
