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
const call=(path,opts,actor=handle)=>directReplay(new Request(url+path,opts),bucket,secret,actor,catalogs)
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
assert.equal(menu.creates[1].options[0].type,'file')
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
const form=new FormData()
form.append('files',new Blob([data]),hash(data))
assert.equal((await call('replays/upload',{method:'POST',body:form,headers:{'Sonolus-Upload-Key':(await invalid.json()).key}})).status,400)
console.log('Direct replay and collection backup checks passed')
