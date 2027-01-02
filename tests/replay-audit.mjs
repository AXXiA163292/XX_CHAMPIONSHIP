import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {auditReplays} from '../src/replay-audit.ts'
const objects=new Map()
const put=(key,value)=>objects.set(key,{etag:'test',key,json:async()=>value})
const key=n=>'personal/42/scores/'+String(n).padStart(36,'0')+'.json'
const score=()=>({chartUrl:'https://untitledcharts.com/levels/test',uploadedReplay:{data:{entities:[{},{}]}}})
const bucket={
 get:async k=>objects.get(k),head:async k=>objects.get(k),
 delete:async keys=>keys.forEach(k=>objects.delete(k)),
 put:async(k,v)=>put(k,JSON.parse(v)),
 list:async({prefix,startAfter,limit})=>{
  const list=[...objects.values()].filter(x=>x.key.startsWith(prefix)&&(!startAfter||x.key>startAfter)).sort((a,b)=>a.key.localeCompare(b.key))
  return {objects:list.slice(0,limit),truncated:list.length>limit}
 }
}
const data=n=>new Response(gzipSync(JSON.stringify({entities:Array(n).fill({})})))
let downloads=0
for(let n=0;n<12;n++)put(key(n),score())
put(key(12),{...score(),uploadedReplay:{data:{entities:[{}]}}})
put(key(12).replace('/scores/','/score-metadata/'),{})
put(key(13),{replayUrl:'changed'})
put(key(14),{replayUrl:'offline'})
put(key(15),{replayUrl:'broken'})
put(key(16),{...score(),chartUrl:'stale'})
const probe=async score=>{downloads++;return data(score.chartUrl==='stale'?5:2)}
const watch=async(score,field)=>{
 if(score.replayUrl==='offline')throw Error('offline')
 if(score.replayUrl==='changed')objects.get(key(13)).etag='updated'
 return data(field==='level'?2:3)
}
const run=()=>auditReplays(bucket,probe,watch)
assert.equal((await run()).opened,10)
assert.equal((await run()).removed,1)
assert.equal(downloads,1)
assert.equal(objects.has(key(12)),false)
assert.equal(objects.has(key(12).replace('/scores/','/score-metadata/')),false)
assert.equal((await run()).removed,1)
assert.equal(objects.has(key(13)),true)
assert.equal(objects.has(key(14)),true)
assert.equal(objects.has(key(15)),false)
assert.equal((await run()).done,true)
assert.equal(objects.has(key(16)),true)
assert.equal(await run(),undefined)
console.log('Replay scan resumes, shares level checks and protects changed, offline and valid scores.')
