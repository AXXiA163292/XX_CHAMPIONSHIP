import type {scanUnchScore,ReplayCapture} from './score-import.ts'
import type {ReplayFiles} from './songs.ts'
import type {LiveSession,LiveSource} from './live-session.ts'
type Song=Parameters<typeof scanUnchScore>[0]
type Score=NonNullable<Awaited<ReturnType<typeof scanUnchScore>>['score']>
export type RoundReplay={handle:string;score:Score;snapshotKey?:string;files?:ReplayFiles}
export type ReplayProgress={handle:string;nextPage:number|null;status:'ready'|'missing'|'searching'|'unsupported';replay?:RoundReplay}
export async function collectRoundReplay(s:LiveSession,song:Song,difficulty:string,handle:string,page=0,assignedRating?:number,capture?:(record:ReplayCapture)=>void):Promise<ReplayProgress>{
 if(s.mode!=='replay'||!s.handles.includes(handle))throw Error('Not eligible')
 if(!Number.isSafeInteger(page)||page<0||page>1000000)throw Error('Invalid leaderboard page')
 const {scanUnchScore}=await import('./score-import.ts')
 const result=await scanUnchScore(song,difficulty,handle,page,assignedRating,capture)
 if(result.unsupported)return {handle,nextPage:null,status:'unsupported'}
 if(!result.score)return {handle,nextPage:result.nextPage,status:result.done?'missing':'searching'}
 const score=result.score
 return {handle,nextPage:null,status:'ready',replay:{handle,score}}
}
export function attachRoundReplay(s:LiveSession,replay:RoundReplay):LiveSession{
 if(s.mode!=='replay'||!s.handles.includes(replay.handle)||!['countdown','groups','song-pick','new-music','gameplay'].includes(s.scene))throw Error('Cannot attach replay')
 const id='replay:'+replay.handle
 const previous=s.sources.find(x=>x.id===id)
 const source:LiveSource={id,handle:replay.handle,kind:'replay',volume:previous?.volume??1,muted:previous?.muted??false,offsetMs:previous?.offsetMs??0}
 return {...s,sources:[...s.sources.filter(x=>x.id!==id),source],slots:s.slots.length<6&&!s.slots.includes(id)?[...s.slots,id]:s.slots}
}
