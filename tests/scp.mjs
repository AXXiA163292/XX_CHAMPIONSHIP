import {directReplay} from '../src/sonolus-replay.ts'
import assert from 'node:assert/strict'
import { gzipSync, deflateRawSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { openScp, readScp, createScpMatcher } from '../src/scp-import.ts'
import { importScpScores } from '../src/scp-run.ts'
import { uploadedReplayRoute } from '../src/songs.ts'
import { saveImportedScore } from '../src/score-import.ts'

// Minimal ZIP fixture with both stored and deflated entries and inner gzip resources.
function archive(entries){
    const files=[],directory=[];let offset=0
    for(const [name,value] of entries){
        const n=Buffer.from(name),raw=Buffer.from(value),method=files.length%2?8:0,body=method?deflateRawSync(raw):raw
        const local=Buffer.alloc(30),central=Buffer.alloc(46)
        local.writeUInt32LE(0x04034b50);local.writeUInt16LE(method,8);local.writeUInt32LE(body.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(n.length,26)
        central.writeUInt32LE(0x02014b50);central.writeUInt16LE(method,10);central.writeUInt32LE(body.length,20);central.writeUInt32LE(raw.length,24);central.writeUInt16LE(n.length,28);central.writeUInt32LE(offset,42)
        files.push(local,n,body);directory.push(central,n);offset+=local.length+n.length+body.length
    }
    const dir=Buffer.concat(directory),end=Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.size,8);end.writeUInt16LE(entries.size,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16)
    return Buffer.concat([...files,dir,end])
}
function fixtures(handle='123'){
    const entries=new Map(),items=[]
    const resource=value=>{
        const bytes=gzipSync(JSON.stringify(value)),hash=createHash('sha1').update(bytes).digest('hex')
        entries.set('sonolus/repository/'+hash,bytes);return {hash,url:'/sonolus/repository/'+hash}
    }
    const config=resource({optionNames:['#SPEED'],options:[1]})
    const faster=resource({optionNames:['#SPEED'],options:[1.1]})
    const legacy=resource({options:[1,...Array(24).fill(0)]})
    const missing={hash:'0'.repeat(40),url:'/sonolus/repository/'+'0'.repeat(40)}
    const base={source:'https://untitledcharts.com',name:'UnCh-a',engine:{name:'NextRUSH_P',version:13}}
    const time=Date.UTC(2025,0,1)
    const result={totalCount:100,perfect:95,great:5,good:0,miss:0,combo:100}
    const add=(title,level,configuration,data)=>items.push({title,author:'Player#'+handle,level,configuration,data})
    add('Valid',base,config,resource({result,saveTime:time,events:[1,2,3]}))
    add('Better',base,legacy,resource({result:{...result,perfect:100,great:0},saveTime:time+1,events:[4,5]}))
    add('Lower',base,config,resource({result,saveTime:time+2}))
    add('Official',{source:'https://sonolus.sekai.best',name:'music-42-master'},config,resource({result,saveTime:time}))
    add('Speed',base,faster,missing)
    add('Unknown chart',{...base,name:'UnCh-unknown'},missing,missing)
    add('Incomplete',base,config,resource({result:{...result,perfect:90},saveTime:time}))
    add('Wrong count',base,config,resource({result:{...result,totalCount:99,perfect:94,combo:99},saveTime:time}))
    add('Timestamp',base,config,resource({result,saveTime:1}))
    add('Bad combo',base,config,resource({result:{...result,perfect:94,good:1},saveTime:time}))
    add('Missing resource',base,config,missing)
    for(let i=0;i<300;i++)add('Unsupported '+i,{...base,source:'https://other.invalid'},missing,missing)
    entries.set('sonolus/replays/list',JSON.stringify({items}))
    return archive(entries)
}
function bucket(){
    const objects=new Map(),ops={list:0,get:0,put:0,delete:0}
    return {objects,ops,
        async list({prefix}){ops.list++;return {objects:[...objects.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},
        async get(key){ops.get++;return objects.has(key)?{json:async()=>JSON.parse(objects.get(key))}:null},
        async put(key,value){ops.put++;objects.set(key,value)},
        async delete(keys){ops.delete++;for(const key of [keys].flat())objects.delete(key)}
    }
}
const custom=[{id:'a',displayTitle:'Custom',msLevelLink:'https://untitledcharts.com/levels/UnCh-a',msRankedEligible:true,msTotalNoteCount:100,msPlayLevel:32}]
const official=[{id:'42',displayTitle:'Official',msTotalNoteCount:100,msPlayLevel:30}]
const bytes=fixtures(),opened=await openScp(bytes)
assert.equal(opened.items.length,311)
{
    const storage=bucket()
    const originalGet=storage.get
    storage.get=async(k,opts)=>opts?.range?{arrayBuffer:async()=>storage.objects.get(k).subarray(opts.range.offset,opts.range.offset+opts.range.length)}:originalGet(k)
    storage.createMultipartUpload=async k=>{
        const parts=[]
        return {uploadPart:async(n,data)=>{parts.push(Buffer.from(data));return {partNumber:n}},complete:async()=>storage.objects.set(k,Buffer.concat(parts)),abort:async()=>{}}
    }
    crypto.DigestStream=class extends WritableStream{
        constructor(algorithm){
            const digest=createHash(algorithm)
            super({write(chunk){digest.update(chunk)}})
            Object.defineProperty(this,'digest',{get:()=>Promise.resolve(digest.digest())})
        }
    }
    const hash=createHash('sha1').update(bytes).digest('hex')
    const send=(path,opts)=>directReplay(new Request('https://test.invalid/sonolus/replays/'+path,opts),storage,'secret','123',async()=>[official,custom])
    const ticket=await (await send('create',{method:'POST',body:JSON.stringify({values:'type=xx-scp&scp='+hash})})).json()
    assert.deepEqual(ticket.hashes,[hash])
    const body=new FormData()
    body.append('files',new Blob([bytes]),hash)
    const result=await send('upload',{method:'POST',body,headers:{'Sonolus-Upload-Key':ticket.key}})
    assert.equal(result.status,200)
    delete crypto.DigestStream
    assert.deepEqual(storage.objects.get('personal/123/sonolus-inbox/collections/'+hash+'.scp'),bytes)
    assert.ok([...storage.objects.keys()].some(key=>key.startsWith('personal/123/scores/')))
}
assert.strictEqual(await opened.configuration(opened.items[0]),await opened.configuration(opened.items[2]))
assert.equal((await opened.data(opened.items[0])).events.length,3)
const match=createScpMatcher(official,custom)
assert.equal(match('https://untitledcharts.com','UnCh-a',100).song.id,'a')
assert.equal(match('https://untitledcharts.com','UnCh-a',99),null)
assert.equal(match('https://sonolus.sekai.best/sonolus','music-42-master',100).song.id,'42')
assert.equal(match('https://sonolus.sekai.best:123','music-42-master',100),null)
const b=bucket(),progress=[]
const result=await importScpScores(bytes,false,official,custom,b,'123',async value=>{progress.push(value)})
assert.deepEqual([result.added,result.updated,result.unchanged,result.rejected],[2,1,1,307])
assert.equal(result.reasons.length,result.rejected)
for(const reason of ['Playback speed','Chart unavailable','Incomplete attempt','note count mismatch','timestamp','combo','Invalid replay resource','Unsupported 299'])assert.ok(result.reasons.some(x=>x.includes(reason)),reason)
assert.equal(progress[0].processed,0)
assert.ok(progress.every((p,i)=>!i||p.processed>=progress[i-1].processed))
assert.equal(progress.at(-1).processed,311)
assert.equal(b.ops.list,1)
assert.equal(b.ops.get,0)
assert.equal(b.ops.put,3)
const stored=[...b.objects.values()].map(JSON.parse)
const best=stored.find(s=>s.chart==='custom:a')
assert.deepEqual(best.uploadedReplay.data.events,[4,5])
assert.equal(best.uploadedReplay.configuration.options[0],1)
for(const [field,payload] of [['replayData',best.uploadedReplay.data],['replayConfiguration',best.uploadedReplay.configuration]]){
    const response=await uploadedReplayRoute(new URL('https://xx.example/api/user/scores?replay='+field),best,{},'ms')
    assert.equal(response.status,200)
    assert.deepEqual(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json(),payload)
}
const foreign=bucket(),foreignResult=await importScpScores(bytes,false,official,custom,foreign,'999')
assert.equal(foreignResult.rejected,311)
assert.equal(foreign.ops.put,0)
assert.ok(foreignResult.reasons.every(x=>x.includes('author handle does not match')))
const second=await importScpScores(bytes,false,official,custom,b,'123')
assert.equal(second.unchanged,4);assert.equal(b.ops.put,3);assert.equal(b.ops.list,2);assert.equal(b.ops.get,2)
const admin=bucket(),adminResult=await importScpScores(fixtures('163292'),true,official,custom,admin,'163292')
assert.equal(adminResult.rejected,307);assert.equal(admin.ops.list,1);assert.equal(admin.ops.get,0)
assert.deepEqual([adminResult.added,adminResult.updated,adminResult.unchanged],[4,0,0]);assert.equal(admin.objects.size,4);assert.equal((await importScpScores(fixtures('163292'),true,official,custom,admin,'163292')).unchanged,4);assert.equal(admin.objects.size,4)

// A stronger manual PB must never be overwritten by a weaker import.
// Compare optimized storage decisions with the unmodified single-save path.
const old=bucket(),optimized=bucket(),manual={...best,id:'manual',source:'manual',pp:best.pp+100}
for(const storage of [old,optimized])await storage.put('personal/123/scores/manual.json',JSON.stringify(manual))
const reference=await saveImportedScore(old,'123',{...best,pp:best.pp-1})
const {createScpScoreSaver}=await import('../src/score-import.ts')
assert.equal(await createScpScoreSaver(optimized,'123').save({...best,pp:best.pp-1}),reference)
assert.deepEqual([...optimized.objects.entries()],[...old.objects.entries()])
assert.equal(optimized.ops.put,1)
console.log('SCP validation, 307 complete rejection logs, lazy resources, progress, replay payloads, reimports and storage batching passed')

import {scpBatchScript} from '../src/scp-batches.ts'
import {isDefaultScpSpeed} from '../src/scp-import.ts'
const batches=new Function(scpBatchScript+';return scpBatches')()
const resources=new Map([['unused',Buffer.alloc(5*1024*1024)]])
for(const item of opened.items.slice(0,4)){
 for(const key of ['data','configuration']){
  const value=await opened[key](item)
  resources.set(item[key].url.slice(1),gzipSync(JSON.stringify(value)))
 }
}
resources.set('sonolus/replays/list',gzipSync(JSON.stringify({items:opened.items})))
const large=new Blob([archive(resources)])
const gathered=[]
for await(const batch of batches(large)){
 assert.equal(batch.start,gathered.length)
 assert.equal(batch.total,311)
 assert.ok(batch.count<=100)
 if(!batch.start){
  const split=[]
  for await(const sub of batches(batch.body,8)){
   assert.ok(sub.count<=8)
   split.push(...(await openScp(new Uint8Array(await sub.body.arrayBuffer()))).items)
  }
  assert.deepEqual(split,opened.items.slice(0,batch.count))
 }
 assert.ok(batch.body.size<4*1024*1024)
 const part=await openScp(new Uint8Array(await batch.body.arrayBuffer()))
 for(const item of part.items){
  if(gathered.length<4){
   assert.deepEqual(await part.data(item),await opened.data(item))
   assert.deepEqual(await part.configuration(item),await opened.configuration(item))
  }
  gathered.push(item)
 }
}
assert.deepEqual(gathered,opened.items)
const host='https://sonolus.sekai.best'
assert.equal(match(host,'sekai-best-42-557-master',100).song.id,'42')
assert.equal(match(host,'sekai-best-42-557-master',101),null)
for(const [name,count] of [['next-sekai',25],['next-sekai',23],['pjsekai',23]]){
 const level={source:host,engine:{name,version:13}}
 const options=Array(count).fill(0);options[0]=1
 assert.equal(isDefaultScpSpeed(undefined,options,level),true)
 assert.equal(isDefaultScpSpeed(undefined,options,{...level,engine:{name,version:12}}),false)
 options[0]=0.75
 assert.equal(isDefaultScpSpeed(undefined,options,level),false)
}
console.log('Large SCP splitting, payload integrity and legacy speed checks passed')

// Etag verification makes existing score metadata reusable, but never stale.
const versioned=new Map(),reads=[];let version=0
const indexedBucket={
 async list({prefix}){return {objects:[...versioned.entries()].filter(([key])=>key.startsWith(prefix)).map(([key,v])=>({key,etag:v.etag})),truncated:false}},
 async get(key){reads.push(key);const v=versioned.get(key);return v?{etag:v.etag,size:v.value.length,json:async()=>JSON.parse(v.value)}:null},
 async put(key,value,options){const existing=versioned.get(key);if(options?.onlyIf?.etagMatches&&existing?.etag!==options.onlyIf.etagMatches)return null;if(options?.onlyIf?.etagDoesNotMatch==='*'&&existing)return null;const etag=String(++version);versioned.set(key,{etag,value});return {etag}},
 async delete(keys){for(const key of [keys].flat())versioned.delete(key)}
}
await importScpScores(bytes,false,official,custom,indexedBucket,'123')
assert.equal([...versioned.keys()].filter(k=>k.includes('/scores/')).length,2)
assert.ok(versioned.has('personal/123/scp-metadata-v1.json'))
reads.length=0
await importScpScores(bytes,false,official,custom,indexedBucket,'123')
assert.deepEqual(reads,['personal/123/scp-metadata-v1.json'])
const key=[...versioned.keys()].find(k=>k.includes('/scores/'))
const storedScore=JSON.parse(versioned.get(key).value)
await indexedBucket.put(key,JSON.stringify({...storedScore,comment:'edited separately'}))
reads.length=0
await importScpScores(bytes,false,official,custom,indexedBucket,'123')
assert.ok(reads.includes(key));assert.equal(JSON.parse(versioned.get(key).value).comment,'edited separately')
console.log('Versioned metadata cache uses fresh ETags and avoids reading replay payloads again: PASS')

// Holodori uses the same score store but has its own level IDs and engine layout.
import {hololiveRows,hololiveConstant} from '../src/hololive.ts'
import {ratingIndex,catalogScore} from '../src/chart-ratings.ts'
assert.deepEqual([27,28,29,30].map(l=>hololiveConstant(l)),[29,30.6,32.3,34.2])
const hs={id:'m0302',displayTitle:'Dead Ma’am’s Chest'}
const hsource='https://sonolus.holodori.best'
for(const [d,mode] of Object.entries({ez:'easy',nm:'normal',hr:'hard',ex:'expert'})){
    hs[d+'PlayLevel']='29'
    hs[d+'TotalNoteCount']='1242'
    hs[d+'LevelLink']=hsource+'/levels/holodori-m0302-'+mode
}
const sheet=[Object.keys(hs),Object.values(hs)]
const holo=hololiveRows(sheet)
assert.equal(hololiveRows(sheet,[['id','exJudgment'],['m0302','High']])[0].exRanked,'32.7')
const hm=createScpMatcher(holo,[])
assert.equal(hm(hsource,'holodori-m0302-expert',1241),null)
assert.equal(hm('https://other.invalid','holodori-m0302-expert',1242),null)
assert.equal(hm(hsource,'holodori-m0302-master',1242),null)
const holostore=bucket(),files=new Map()
function packed(value){
    const bytes=gzipSync(JSON.stringify(value)),hash=createHash('sha1').update(bytes).digest('hex')
    files.set('sonolus/repository/'+hash,bytes)
    return {hash,url:'/sonolus/repository/'+hash}
}
const hitems=[1,1.1].map(speed=>({title:'HD',author:'Player#123',level:{source:hsource+'/sonolus',name:'holodori-m0302-expert',engine:{name:'holodori',version:13}},
    configuration:packed({options:[speed,...Array(27).fill(0)]}),
    data:packed({saveTime:Date.UTC(2026,10,1),result:{totalCount:1242,perfect:1242,great:0,good:0,miss:0,combo:1242}})}))
files.set('sonolus/replays/list',JSON.stringify({items:hitems}))
const report=await importScpScores(archive(files),false,holo,[],holostore,'123')
assert.equal(report.added,1,JSON.stringify(report))
assert.equal(report.rejected,1)
assert.match(report.reasons[0],/speed/)
const hscore=[...holostore.objects.values()].map(JSON.parse).find(s=>s.chart==='m0302')
assert.equal(hscore.rating,32.3)
assert.equal(catalogScore(ratingIndex(holo,[])(hs.exLevelLink,'EXPERT'),hscore),true)
