import {entityCount,confirmedMismatch} from './replay-check.ts'

type Score=Record<string,unknown>
type Source=(score:Score,field:string)=>Promise<Response>
type State={after?:string;next?:number;levels?:[string,number,number][]}
const checkpoint='maintenance/replay-audit-v1.json'
const day=86400000

// The cache can skip work, never authorize a removal. Confirm against the same
// resources the player currently uses, and leave concurrent replacements alone.
export async function removeMismatch(bucket:R2Bucket,key:string,etag:string,score:Score,source:Source){
 if(!etag||!await confirmedMismatch(score,field=>source(score,field)))return false
 if((await bucket.head(key))?.etag!==etag)return false
 await bucket.delete([key,key.replace('/scores/','/score-metadata/')])
 return true
}

export async function auditReplays(bucket:R2Bucket,probe:Source,playback:Source,now=Date.now()){
 const obj=await bucket.get(checkpoint)
 const state:State=await obj?.json<State>()||{}
 if(state.next&&state.next>now)return
 const levels=new Map((state.levels||[]).filter(([,at])=>now-at<day).map(([link,at,n])=>[link,{at,n}]))
 const page=await bucket.list({prefix:'personal/',startAfter:state.after,limit:500})
 let opened=0,probes=0,removed=0,after=state.after
 const began=Date.now()
 for(const entry of page.objects){
  if(opened>=10||probes>=3||removed||Date.now()-began>35000)break
  after=entry.key
  if(!/^personal\/[^/]+\/scores\/[a-f0-9-]{36}\.json$/i.test(entry.key))continue
  opened++
  try{
   const original=await bucket.get(entry.key)
   if(!original||original.etag!==entry.etag)continue
   const score=await original.json<Score>()
   if(!score.uploadedReplay&&!score.replayUrl)continue
   if(score.uploadedReplay){
    const saved=(score.uploadedReplay as {data?:{entities?:unknown}}).data?.entities
    if(!Array.isArray(saved)||!saved.length)continue
    const link=String(score.chartUrl||'')
    let count=levels.get(link)?.n
    if(!count){
     probes++
     const n=await entityCount(await probe(score,'level'))
     if(!n)continue
     count=n
     if(link)levels.set(link,{at:now,n})
    }
    if(count===saved.length)continue
   }else probes++
   if(await removeMismatch(bucket,entry.key,entry.etag,score,playback))removed++
  }catch{ /* Missing, malformed and transiently unreachable data are never evidence. */ }
 }
 const done=!page.truncated&&(!page.objects.length||after===page.objects.at(-1)?.key)
 const next:State={after:done?undefined:after,next:done?now+day:0,levels:[...levels].slice(-512).map(([k,v])=>[k,v.at,v.n])}
 await bucket.put(checkpoint,JSON.stringify(next),{onlyIf:obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'}})
 return {opened,probes,removed,done}
}
