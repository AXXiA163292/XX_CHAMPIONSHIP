import type {ChampionshipChart} from './championship.ts'
import {attachRoundReplay,type RoundReplay} from './live-replays.ts'
import {canWatchLive,requestReplayMode,type LiveSession} from './live-session.ts'
import {applyStudioAction,updateTimeline,type StudioAction,type LiveTimeline} from './live-timeline.ts'
export type BroadcastState={session:LiveSession;timeline:LiveTimeline;revision:number;replays?:Record<string,RoundReplay>;roundChart?:ChampionshipChart;roundEndsAt?:number}
export type BroadcastCommand={type:'studio';action:StudioAction}|{type:'replay'}|{type:'playback';playing?:boolean;positionMs?:number}
export interface BroadcastStorage {
 get<T>(key:string):Promise<T|undefined>
 put<T>(key:string,value:T):Promise<void>
 transaction<T>(callback:(tx:Pick<BroadcastStorage,'get'|'put'>)=>Promise<T>):Promise<T>
}
const key='broadcast'
export function initialBroadcast(session:LiveSession,durationMs:number,now:number):BroadcastState{
 if(!Number.isFinite(durationMs)||durationMs<=0||!Number.isFinite(now))throw Error('Invalid timeline')
 return {session,revision:0,timeline:{revision:0,anchorMs:now,positionMs:0,playing:false,durationMs}}
}
export async function initializeBroadcast(storage:BroadcastStorage,state:BroadcastState,actor:string){
 if(actor!==state.session.host)throw Error('Host only')
 return storage.transaction(async tx=>{
 if(await tx.get(key))throw Error('Broadcast already exists')
 await tx.put(key,state)
 return state
 })
}
export async function readBroadcast(storage:BroadcastStorage,actor?:string){
 const state=await storage.get<BroadcastState>(key)
 if(!state||!canWatchLive(state.session,actor))return null
 return state
}
export async function changeBroadcast(storage:BroadcastStorage,actor:string,revision:number,command:BroadcastCommand,now:number){
 return storage.transaction(async tx=>{
 const state=await tx.get<BroadcastState>(key)
 if(!state||!canWatchLive(state.session,actor))throw Error('Not eligible')
 if(state.revision!==revision)throw Error('Broadcast changed; refresh state')
 let {session,timeline}=state
 switch(command.type){
 case 'studio':session=applyStudioAction(session,actor,command.action);break
 case 'replay':session=requestReplayMode(session,actor,now);break
 case 'playback':
 if(actor!==session.host)throw Error('Host only')
 if(session.scene!=='gameplay'||session.mode!=='replay')throw Error('Replay gameplay not active')
 timeline=updateTimeline(timeline,now,command);break
 default:throw Error('Unknown command')
 }
 if(session.scene!=='gameplay'&&timeline.playing)timeline=updateTimeline(timeline,now,{playing:false})
 const next={...state,session,timeline,revision:revision+1}
 await tx.put(key,next)
 return next
 })
}

export async function persistRoundReplay(storage:BroadcastStorage,actor:string,revision:number,replay:RoundReplay){
 return storage.transaction(async tx=>{
 const state=await tx.get<BroadcastState>(key)
 if(!state||actor!==state.session.host)throw Error('Host only')
 if(state.revision!==revision)throw Error('Broadcast changed; refresh state')
 const session=attachRoundReplay(state.session,replay)
 const next={...state,session,replays:{...state.replays,[replay.handle]:replay},revision:state.revision+1}
 await tx.put(key,next)
 return next
 })
}

export function broadcastResults(state:BroadcastState){
 if(!['results','standings','intermission'].includes(state.session.scene))return []
 return Object.values(state.replays??{}).map(({handle,score})=>({handle,pp:score.pp,perfect:score.perfect,great:score.great,good:score.good,bad:score.bad,miss:score.miss,combo:score.combo,grade:score.grade})).sort((a,b)=>b.pp-a.pp||b.perfect-a.perfect||b.combo-a.combo)
}

export function broadcastMusic(state:BroadcastState){
 if(!['new-music','gameplay','results','standings','intermission'].includes(state.session.scene)||!state.roundChart)return null
 const {title,jacketUrl,difficulty,rating,author,artists,previewUrl}=state.roundChart
 return {title,jacketUrl,difficulty,rating,author,artists,previewUrl}
}
