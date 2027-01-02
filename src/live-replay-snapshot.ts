import {chartFetch,replayEndpoint,resolveReplay,replayFilesFromItem,resourceUrl,watchFields,watchSource,type ReplayFiles} from './songs.ts'
import {decodeReplayPayload,limitedBytes,type ReplayCapture} from './score-import.ts'
import type {RoundReplay} from './live-replays.ts'
import {hasLiveV3Background,selectLiveReplayFiles} from './live-replay-profile.ts'

export function snapshotMatches(payload:Record<string,unknown>,score:Record<string,unknown>){
 const result=payload.result as Record<string,unknown>|undefined
 let time=Number(payload.saveTime??payload.startTime)
 if(time>0&&time<1e12)time*=1000
 return !!result&&time===Number(score.playedAt)&&Number(result.totalCount)===Number(score.noteCount)&&['perfect','great','good','miss','combo'].every(k=>result[k]!=null&&Number(result[k])===Number(score[k]))
}
export async function snapshotLiveReplay(bucket:R2Bucket,key:string,origin:string,replay:RoundReplay,capture?:ReplayCapture){
 const endpoint=replayEndpoint(replay.score.replayUrl)
 if(!endpoint)throw Error('Replay unavailable')
 let files=capture?replayFilesFromItem(capture.item,capture.base):null
 if(!files)files=await resolveReplay(endpoint,origin,true)
 if(!files?.replayData||!files.replayConfiguration)throw Error('Replay resources unavailable.')
 let bytes:Uint8Array
 if(capture){
  // If the fallback record changed, never combine a different attempt's data and configuration.
  if(resourceUrl(capture.item.data,capture.base)!==files.replayData||
     (resourceUrl(capture.item.configuration,capture.base)&&resourceUrl(capture.item.configuration,capture.base)!==files.replayConfiguration))throw Error('Leaderboard replay changed before collection')
  bytes=capture.bytes
 }else{
  const data=await chartFetch(new URL(files.replayData))
  if(!data?.body)throw Error('Replay data unavailable.')
  bytes=await limitedBytes(data.body,16*1024*1024)
 }
 if(!snapshotMatches(await decodeReplayPayload(bytes),replay.score))throw Error('Leaderboard replay changed before collection')
 const config=await chartFetch(new URL(files.replayConfiguration))
 if(!config?.body)throw Error('Replay configuration unavailable.')
 const configuration=await limitedBytes(config.body,4*1024*1024)
 await bucket.put(key+'/data',bytes)
 await bucket.put(key+'/configuration',configuration)
 // Commit the manifest last; an incomplete snapshot is never served.
 await bucket.put(key+'/manifest',JSON.stringify(files))
 return {...replay,snapshotKey:key,files}
}
export async function serveLiveReplay(bucket:R2Bucket|undefined,key:string|undefined,url:URL,source?:ReplayFiles,replayUrl?:unknown){
 const field=url.searchParams.get('replay')||''
 let files=source
 if(!files&&bucket&&key){const object=await bucket.get(key+'/manifest');if(object)files=await object.json<ReplayFiles>()}
 // Old shows may contain an uploaded background or no stored replay manifest.
 // Ask UntitledCharts for its own chart-specific PJSK V3 image instead.
 if(!files||(files.assetProfile?.startsWith('unch-')&&!hasLiveV3Background(files)&&(field==='manifest'||field.startsWith('background')))){
  const endpoint=replayEndpoint(replayUrl)
  if(endpoint){
   endpoint.searchParams.set('levelbg','v3')
   const configured=await resolveReplay(endpoint,url.origin)
   if(!files)files=configured??undefined
   else if(configured&&hasLiveV3Background(configured))files={...files,backgroundImage:configured.backgroundImage,backgroundData:configured.backgroundData,backgroundConfiguration:configured.backgroundConfiguration}
  }
 }
 if(!files)return new Response(null,{status:404})
 files=selectLiveReplayFiles(files)
 const headers={'Content-Type':'application/octet-stream','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
 if(field==='manifest'){
  const src=(name:string)=>{const u=new URL(url);u.searchParams.set('replay',name);return u.pathname+u.search}
  // Opaque identities allow the client to share identical resources without exposing upstream URLs.
  const selected=files
  const identities=Object.fromEntries(await Promise.all(watchFields.filter(field=>selected[field]).map(async field=>{
   const bytes=new TextEncoder().encode(String(selected[field]))
   const digest=await crypto.subtle.digest('SHA-256',bytes)
   return [field,Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')]
  })))
  return Response.json({...watchSource(files,url,'replay'),identities,replay:{data:src('replayData'),configuration:src('replayConfiguration')}},{headers:{'Cache-Control':'private, no-store'}})
 }
 if(field==='replayBundle'){
  const read=async(name:'replayData'|'replayConfiguration',limit:number)=>{
   const saved=bucket&&key?await bucket.get(key+(name==='replayData'?'/data':'/configuration')).catch(()=>null):null
   const raw=files![name]
   const body=saved?.body??(raw?(await chartFetch(new URL(raw)))?.body:null)
   if(!body)throw Error('Replay resource unavailable')
   return limitedBytes(body,limit)
  }
  try{
   const [configuration,data]=await Promise.all([read('replayConfiguration',4*1024*1024),read('replayData',16*1024*1024)])
   const prefix=new Uint8Array(4);new DataView(prefix.buffer).setUint32(0,configuration.byteLength)
   return new Response(new Blob([prefix,configuration,data]),{headers})
  }catch{return new Response(null,{status:502})}
 }
 if(field==='replayData'||field==='replayConfiguration'){
  const saved=bucket&&key?await bucket.get(key+(field==='replayData'?'/data':'/configuration')).catch(()=>null):null
  if(saved)return new Response(saved.body,{headers})
 }else if(!watchFields.includes(field as typeof watchFields[number]))return new Response(null,{status:400})
 const raw=files[field as typeof watchFields[number]|'replayData'|'replayConfiguration']
 if(!raw)return new Response(null,{status:404})
 const response=await chartFetch(new URL(raw))
 return response?.body?new Response(response.body,{headers}):new Response(null,{status:502})
}

// Preserve the exact leaderboard resource URLs. Replays do not need an R2
// snapshot or a second external lookup before the director can use them.
export function collectLiveReplay(replay:RoundReplay,capture?:ReplayCapture){
 const files=capture&&replayFilesFromItem(capture.item,capture.base)
 if(!files)throw Error('Replay resources unavailable.')
 return {...replay,files}
}
