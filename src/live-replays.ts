import type {scanLiveLeaderboard,ReplayCapture} from './score-import.ts'
import {buildLiveHeatmap,type HeatmapInput} from './live-heatmap.ts'
import type {ReplayFiles} from './songs.ts'
import type {LiveSession,LiveSource} from './live-session.ts'
type Chart=Parameters<typeof scanLiveLeaderboard>[0]
type Score=NonNullable<Awaited<ReturnType<typeof scanLiveLeaderboard>>['replay']>['score']
export type RoundReplay={handle:string;score:Score;scoreUnavailable?:boolean;snapshotKey?:string;files?:ReplayFiles;heatmap?:ReturnType<typeof buildLiveHeatmap>}
export type ReplayProgress={handle:string;nextPage:number|null;status:'ready'|'missing'|'searching'|'unsupported';replay?:RoundReplay}
export async function collectRoundReplay(s:LiveSession,chart:Chart,handle:string,page=0,capture?:(record:ReplayCapture)=>void):Promise<ReplayProgress>{
 if(s.mode!=='replay'||!s.handles.includes(handle))throw Error('Not eligible')
 if(!Number.isSafeInteger(page)||page<0||page>1000000)throw Error('Invalid leaderboard page')
 const {scanLiveLeaderboard,decodeReplayPayload}=await import('./score-import.ts')
 const result=await scanLiveLeaderboard(chart,handle,page)
 if(result.unsupported)return {handle,nextPage:null,status:'unsupported'}
 if(!result.replay)return {handle,nextPage:result.nextPage,status:result.nextPage===null?'missing':'searching'}
 const {capture:record,...replay}=result.replay;capture?.(record)
 try{
  const payload=await decodeReplayPayload(record.bytes) as unknown as HeatmapInput
  const times=payload.inputs?.time
  if(Array.isArray(times)&&times.length&&times.every(t=>Number.isFinite(t))){
   const duration=Math.ceil(times.reduce((sum,t)=>sum+t,0)*2)/2
   if(duration>0&&duration<=2048){
    const heatmap=buildLiveHeatmap([payload],duration,Math.round(duration*2))
    if(heatmap.players) return {handle,nextPage:null,status:'ready',replay:{...replay,heatmap}}
   }
  }
 }catch{/* Unsupported replay input must not block playback. */}
 return {handle,nextPage:null,status:'ready',replay}
}
export function attachRoundReplay(s:LiveSession,replay:RoundReplay):LiveSession{
 if(s.mode!=='replay'||!s.handles.includes(replay.handle)||!['countdown','groups','delay-wait','song-pick','new-music','gameplay'].includes(s.scene))throw Error('Cannot attach replay')
 const id='replay:'+replay.handle
 const previous=s.sources.find(x=>x.id===id)
 const source:LiveSource={id,handle:replay.handle,kind:'replay',volume:previous?.volume??1,muted:previous?.muted??false,offsetMs:previous?.offsetMs??0}
 return {...s,sources:[...s.sources.filter(x=>x.id!==id),source],slots:s.slots.length<6&&!s.slots.includes(id)?[...s.slots,id].sort((a,b)=>s.handles.indexOf(a.slice(7))-s.handles.indexOf(b.slice(7))):s.slots}
}

/** Qualification highlights have an independent roster for each chart. */
export async function collectQualificationHighlight(chart:Chart,registeredHandles:string[],rankedHandles?:string[],capture?:(handle:string,record:ReplayCapture)=>void){
 const registered=new Set(registeredHandles)
 if(!registered.size)return []
 const {registeredQualificationLeaderboard}=await import('./score-import.ts')
 const ranked=rankedHandles??await registeredQualificationLeaderboard(chart.url,registeredHandles,4)
 const roster=[...new Set(ranked)].filter(handle=>registered.has(handle)).slice(0,4)
 const results=await Promise.allSettled(roster.map(async handle=>{
  let page=0
  for(let batch=0;batch<15;batch++){
   const {scanLiveLeaderboard}=await import('./score-import.ts')
   const result=await scanLiveLeaderboard(chart,handle,page)
   if(result.replay){
    const {capture:record,...replay}=result.replay
    capture?.(handle,record)
    let recordedEndMs:number|undefined
    try{const {decodeReplayPayload}=await import('./score-import.ts');const payload=await decodeReplayPayload(record.bytes) as unknown as HeatmapInput;const times=payload.inputs?.time;if(Array.isArray(times)&&times.length&&times.every(t=>Number.isFinite(t)&&t>=0)){const end=times.reduce((sum,t)=>sum+t,0);if(end>0&&end<=2048)recordedEndMs=Math.round(end*1000)}}catch{}
    return {...replay,recordedEndMs}
   }
   if(result.nextPage===null||result.unsupported)return null
   page=result.nextPage
  }
  return null
 }))
 return results.flatMap(result=>result.status==='fulfilled'&&result.value?[result.value]:[])
}
