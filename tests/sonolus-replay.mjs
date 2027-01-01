import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {directReplay} from '../src/sonolus-replay.ts'

const db=new Map(),bucket={
 head:async k=>db.has(k)?{}:null,
 put:async(k,v,o)=>{if(o?.onlyIf?.etagDoesNotMatch==='*'&&db.has(k))return null;db.set(k,v);return {}},
 get:async k=>db.has(k)?{json:async()=>JSON.parse(db.get(k))}:null,
 list:async({prefix})=>({objects:[...db.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}),
 delete:async k=>db.delete(k),
}
const origin='https://test.invalid',handle='163292',secret='test-secret',url=origin+'/sonolus/'
const chart={id:'17',displayTitle:'Example',msPlayLevel:31,msTotalNoteCount:100,msLevelLink:'https://sonolus.sekai.best/levels/music-17-master'}
const catalogs=async()=>[[chart],[]]
const attempts=[]
const call=(path,opts,actor=handle)=>directReplay(new Request(url+path,opts),bucket,secret,actor,catalogs,async a=>attempts.push(a))
const root='levels/result/',now=Date.now()-10000
const pack=data=>gzipSync(JSON.stringify(data))
const hash=bytes=>createHash('sha1').update(bytes).digest('hex')
const data=pack({saveTime:now,result:{totalCount:100,perfect:98,great:2,good:0,miss:0,combo:100,grade:'fullCombo'}})
const config=pack({optionNames:['#SPEED'],options:[1]})
const replay={name:'play',authorUser:{handle},level:{source:'https://sonolus.sekai.best',name:'music-17-master',title:'Example'},configuration:{hash:hash(config)},data:{hash:hash(data)}}
const submit=(item=replay)=>call(root+'submit',{method:'POST',body:JSON.stringify({values:'type=xx-replay',replay:item})})
const upload=(key,route=root,bytes=data)=>{
 const form=new FormData()
 for(const file of [config,bytes])form.append('files',new Blob([file]),hash(file))
 return call(route+'upload',{method:'POST',body:form,headers:{'Sonolus-Upload-Key':key}})
}
assert.equal((await call('replays/create',{method:'POST'},'')).status,401)
assert.deepEqual((await (await call('replays/list')).json()).items,[])
const menu=await (await call('replays/info')).json()
assert.equal(menu.title,'Replays')
assert.deepEqual(menu.creates.map(c=>c.type),['xx-replay'])
assert.equal((await (await call(root+'info')).json()).submits[0].type,'xx-replay')
assert.equal((await submit({...replay,authorUser:{handle:'123'}})).status,403)
const {key,hashes}=await (await submit()).json()
assert.deepEqual(hashes,[hash(data),hash(config)])
assert.equal((await upload(key,'replays/')).status,403)
assert.equal((await upload(key,root,config)).status,400)
assert.equal((await upload(key)).status,200)
assert.equal((await upload(key)).status,200)
const saved=await call('replays/create',{method:'POST',body:JSON.stringify({values:new URLSearchParams({type:'xx-replay',replay:JSON.stringify(replay)}).toString()})})
assert.equal((await upload((await saved.json()).key,'replays/')).status,200)
const scores=[...db.keys()].filter(k=>k.includes('/scores/'))
assert.equal(scores.length,1)
assert.equal([...db.keys()].filter(k=>k.includes('/replays/')).length,1)
const score=JSON.parse(db.get(scores[0]))
assert.equal(score.playedAt,now)
assert.equal(score.chart,'17')
assert.equal(score.difficulty,'MASTER')
assert.equal(score.uploadedReplay.data.result.perfect,98)
assert.equal(score.combo,100)
assert.ok(score.pp>0)
const invalid=await call('replays/create',{method:'POST',body:JSON.stringify({values:'type=xx-scp&scp='+hash(data)})})
assert.equal(invalid.status,400)
console.log('Direct replay and collection backup checks passed')

import {qualificationAttempt,qualificationPlay} from '../src/qualification-replay.ts'
assert.equal(attempts.length,3)
const a=attempts[0],ed={active:true,periods:{qualification:{startsAt:new Date(now-1000).toISOString(),endsAt:new Date(now+60000).toISOString()}},participants:[{handle}],qualification:{A:[{id:'slot',title:'Example',url:'https://sonolus.sbuga.com/levels/sss-17-21-expert'}],B:[]}}
assert.equal(qualificationPlay(ed,a).chartId,'slot')
assert.equal(qualificationPlay(ed,{...a,handle:'99'}).handle,'99')
for(const overrides of [{playedAt:now-2000},{startedAt:now-2000},{submittedAt:now+60001},{handle:'bad'},{url:'https://sonolus.sekai.best/levels/music-170-master'},{combo:101}]){
 assert.equal(qualificationPlay(ed,{...a,...overrides}),null)
}
const attempt=(names,values,level=replay.level)=>qualificationAttempt(handle,'test',Date.now(),level,{saveTime:now,result:{totalCount:100,perfect:98,great:2,good:0,miss:0,combo:100,grade:'fullCombo'}},{optionNames:names,options:values},[chart],[])
for(const [names,values] of [[['#SPEED'],[1.1]],[['#SPEED','#RANDOM'],[1,1]],[['#SPEED','#TIMESCALE'],[1,0]],[[],[]]])assert.equal(attempt(names,values),null)
assert.ok(attempt(['#SPEED','#MIRROR'],[1,1],{source:'https://sonolus.sbuga.com',name:'sss-17-23-1-master'}))
const custom={source:'https://untitledcharts.com',name:'UnCh-a'}
const alt={url:custom.source+'/levels/'+custom.name,difficulty:'expert',rating:28,noteCount:100}
ed.qualification.A[0].alternateUrls=[alt.url]
ed.qualification.A[0].alternateCharts=[alt]
const ca=attempt(['#SPEED'],[1],custom)
assert.equal(qualificationPlay(ed,ca).difficulty,'EXPERT')
assert.equal(qualificationPlay(ed,{...ca,url:alt.url+'x'}),null)
assert.equal(qualificationPlay(ed,{...ca,submittedAt:now+70000}),null)
console.log('Qualification replay eligibility passed')
for(const [option,value] of [['Skill Mode',2],['Skill Mode',3],['#SKILL_MODE',3],['Accuracy Up',1],['Life Up',1],['Additional Speed',1.05],['Level Speed',0.95],['#SPEED',1.1]]){
 assert.equal(attempt(['#SPEED',option],[1,value]),null)
}
for(const mode of [0,1])assert.ok(attempt(['#SPEED','Skill Mode','Score Mode','#NOTE_SPEED','#MIRROR'],[1,mode,2,10.5,1]))
console.log('Qualification speed and skill restrictions passed')
const {levelLocks}=await import('../src/qualification-options.ts')
{
 const previous=globalThis.fetch
 try{
  globalThis.fetch=async()=>new Response(pack({options:[{name:'#SPEED'},{name:'#NOTE_SPEED'},{name:'Score Mode'},{name:'Skill Mode'}]}))
  const url=new URL('https://untitledcharts.com')
  assert.deepEqual(await levelLocks({url:'/sonolus/repository/test'},url),[{index:0,value:1},{index:3,value:0}])
  globalThis.fetch=async()=>Response.json({options:[{name:'#NOTE_SPEED'}]})
  assert.equal(await levelLocks({url:'/sonolus/repository/test'},url),null)
 }finally{globalThis.fetch=previous}
}
{
 const previous=globalThis.fetch
 let requests=0
 globalThis.fetch=async()=>{requests++;return new Response(null,{status:503})}
 try{
  for(const [host,hash,indices] of [
   ['untitledcharts.com','b3b2f31f29eb7039b5b9d9bccd239ea4e820135a',[0,47,50]],
   ['sonolus.sbuga.com','7f9012e72b7998b42b7f2c8169dad79d5d2079c2',[0,48,51]],
   ['sonolus.sbuga.com','c0f80ec8927b9711528f9ab6a104d1811d3dfce2',[0,48,51]],
  ]){
   const locks=await levelLocks({url:'/sonolus/repository/'+hash},new URL('https://'+host))
   assert.deepEqual(locks.map(x=>x.index),indices)
   assert.deepEqual(locks.map(x=>x.value),[1,0,0])
  }
  assert.equal(requests,0)
  assert.equal(await levelLocks({url:'/sonolus/repository/new-revision'},new URL('https://sonolus.sbuga.com')),null)
  assert.equal(requests,1)
 }finally{globalThis.fetch=previous}
}

// A B39 storage failure must never swallow the player's first qualification.
{
 const events=[]
 const unavailable={...bucket,list:async()=>{events.push('B39');throw Error('offline')}}
 const form=new FormData()
 for(const file of [config,data])form.append('files',new Blob([file]),hash(file))
 const warning=console.warn
 try{
  console.warn=()=>{}
  const res=await directReplay(new Request(url+root+'upload',{method:'POST',body:form,headers:{'Sonolus-Upload-Key':key}}),
   unavailable,secret,handle,catalogs,async attempt=>{events.push('qualified');assert.equal(attempt.handle,handle);return true})
  assert.equal(res.status,200)
  assert.deepEqual(events,['qualified','B39'])
 }finally{console.warn=warning}
}

{
 const options=menu.creates[0].options
 assert.deepEqual(options.map(x=>x.query),['replay','replay2','replay3','replay4','replay5','replay6'])
 assert.deepEqual(options.map(x=>x.required),[true,false,false,false,false,false])
 const plays=options.map((_,i)=>pack({saveTime:now-i-1,result:{totalCount:100,perfect:100-i,great:i,good:0,miss:0,combo:100,grade:'fullCombo'}}))
 const entries=Object.fromEntries(options.map(({query},i)=>[query,JSON.stringify({...replay,data:{hash:hash(plays[i])}})]))
 const create=fields=>call('replays/create',{method:'POST',body:JSON.stringify({values:new URLSearchParams({type:'xx-replay',...fields}).toString()})})
 assert.equal((await create({replay6:entries.replay6})).status,400)
 assert.equal((await create({...entries,replay7:entries.replay})).status,400)
 assert.equal((await create({...entries,replay4:JSON.stringify({...replay,authorUser:{handle:'123'}})})).status,403)
 assert.equal((await (await create({replay:entries.replay,replay2:'',replay6:entries.replay6})).json()).hashes.length,3)
 const batch=await (await create(entries)).json()
 assert.equal(batch.hashes.length,7)
 const send=files=>{
  const form=new FormData()
  for(const file of files)form.append('files',new Blob([file]),hash(file))
  return call('replays/upload',{method:'POST',body:form,headers:{'Sonolus-Upload-Key':batch.key}})
 }
 const before=attempts.length
 assert.equal((await send([...plays,plays[0]])).status,400)
 assert.equal(attempts.length,before)
 assert.equal((await send([...plays].reverse().concat(config))).status,200)
 assert.equal(attempts.length,before+6)
 assert.ok(plays.every(bytes=>[...db.keys()].some(k=>k.endsWith('/'+hash(bytes)+'-'+hash(config)+'.json'))))
 const fast=pack({optionNames:['#SPEED'],options:[1.2]})
 const mixed=await (await create({replay:entries.replay,replay6:JSON.stringify({...replay,configuration:{hash:hash(fast)}})})).json()
 const form=new FormData()
 for(const file of [fast,config,data,plays[0]])form.append('files',new Blob([file]),hash(file))
 assert.equal((await call('replays/upload',{method:'POST',body:form,headers:{'Sonolus-Upload-Key':mixed.key}})).status,200)
 assert.equal(attempts.length,before+7)
 assert.equal(attempts.at(-1).hash,hash(plays[0]))
 console.log('Six replay slots, shared settings, ownership and per-replay speed checks passed')
}
