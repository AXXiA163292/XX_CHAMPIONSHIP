import type {ChampionshipChart} from './championship.ts'
import {attachRoundReplay,type RoundReplay} from './live-replays.ts'
import {canWatchLive,registerLiveSource,unregisterLiveSource,requestReplayMode,type LiveSession} from './live-session.ts'
import {applyStudioAction,positionAt,updateTimeline,type StudioAction,type LiveTimeline} from './live-timeline.ts'
export type BroadcastState={session:LiveSession;timeline:LiveTimeline;revision:number;replays?:Record<string,RoundReplay>;roundChart?:ChampionshipChart;roundEndsAt?:number;sceneStartedAt?:number;priorPoints?:Record<string,number>}
export type BroadcastCommand={type:'studio';action:StudioAction}|{type:'replay'}|{type:'media-published';sourceId:string;sessionId:string;tracks:string[]}|{type:'capture';id:string;kind:'screen'|'handcam'}|{type:'disconnect-capture';id:string}|{type:'playback';playing?:boolean;positionMs?:number}|{type:'duration';durationMs:number}|{type:'advance'}|{type:'next-round';next:BroadcastState}
export interface BroadcastStorage {
 get<T>(key:string):Promise<T|undefined>
 put<T>(key:string,value:T):Promise<void>
 transaction<T>(callback:(tx:Pick<BroadcastStorage,'get'|'put'>)=>Promise<T>):Promise<T>
}
const key='broadcast'
export function initialBroadcast(session:LiveSession,durationMs:number,now:number):BroadcastState{
 if(!Number.isFinite(durationMs)||durationMs<=0||!Number.isFinite(now))throw Error('Invalid timeline')
 return {session,sceneStartedAt:now,revision:0,timeline:{revision:0,anchorMs:now,positionMs:0,playing:false,durationMs}}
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
 case 'next-round': {
 if(actor!==session.host||!['results','standings','intermission'].includes(session.scene))throw Error('Round not finished')
 const next=command.next
 if(next.session.edition!==session.edition||next.session.stage!==session.stage||next.session.group!==session.group||next.session.host!==session.host||next.session.test!==session.test)throw Error('Invalid next round')
 const priorPoints=Object.fromEntries(session.handles.map(h=>[h,(state.priorPoints?.[h]??0)+(state.replays?.[h]?.score.pp??0)]))
 const updated={...next,priorPoints,revision:revision+1,session:{...next.session,automatic:session.automatic,musicVolume:session.musicVolume,mode:session.mode}}
 await tx.put(key,updated);return updated
 }
 case 'duration':
 if(actor!==session.host||timeline.playing||!Number.isFinite(command.durationMs)||command.durationMs<1000||command.durationMs>3600000)throw Error('Invalid duration')
 timeline={...timeline,durationMs:command.durationMs,positionMs:Math.min(timeline.positionMs,command.durationMs),revision:timeline.revision+1};break
 case 'advance': {
 if(actor!==session.host||!session.automatic||session.mode!=='replay')throw Error('Automatic replay advance unavailable')
 const elapsed=now-(state.sceneStartedAt??now)
 if(session.scene==='new-music'&&elapsed>=15000&&session.slots.length){session=applyStudioAction(session,actor,{type:'scene',scene:'gameplay'});timeline=updateTimeline(timeline,now,{playing:true,positionMs:0})}
 else if(session.scene==='gameplay'&&timeline.playing&&positionAt(timeline,now)>=timeline.durationMs)session=applyStudioAction(session,actor,{type:'scene',scene:'results'})
 else if(session.scene==='results'&&elapsed>=15000)session=applyStudioAction(session,actor,{type:'scene',scene:'standings'})
 else if(session.scene==='standings'&&elapsed>=15000)session=applyStudioAction(session,actor,{type:'scene',scene:'intermission'})
 else throw Error('Not ready to advance')
 break
 }
 case 'media-published': {
 const source=session.sources.find(x=>x.id===command.sourceId&&x.handle===actor&&x.kind!=='replay')
 if(!source||session.mode!=='live')throw Error('Capture no longer active')
 session={...session,sources:session.sources.map(x=>x.id===source.id?{...x,media:{sessionId:command.sessionId,tracks:command.tracks}}:x)};break
 }
 case 'capture':session=registerLiveSource(session,actor,command.id,command.kind,now);break
 case 'disconnect-capture':session=unregisterLiveSource(session,actor,command.id);break
 case 'replay':session=requestReplayMode(session,actor,now);break
 case 'playback':
 if(actor!==session.host)throw Error('Host only')
 if(session.scene!=='gameplay'||session.mode!=='replay')throw Error('Replay gameplay not active')
 timeline=updateTimeline(timeline,now,command);break
 default:throw Error('Unknown command')
 }
 if(session.scene==='gameplay'&&state.session.scene!=='gameplay'&&session.mode==='replay'&&!timeline.playing)timeline=updateTimeline(timeline,now,{positionMs:0,playing:false})
 if(session.scene!=='gameplay'&&timeline.playing)timeline=updateTimeline(timeline,now,{playing:false})
 const next={...state,session,timeline,sceneStartedAt:session.scene===state.session.scene?state.sceneStartedAt:now,revision:revision+1}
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
 return Object.values(state.replays??{}).map(({handle,score})=>({handle,pp:score.pp,perfect:score.perfect,great:score.great,good:score.good,bad:score.bad,miss:score.miss,combo:score.combo,grade:score.grade})).sort((a,b)=>b.pp-a.pp||Number(b.perfect)-Number(a.perfect)||Number(b.combo)-Number(a.combo))
}

export function broadcastMusic(state:BroadcastState){
 if(!['new-music','gameplay','results','standings','intermission'].includes(state.session.scene)||!state.roundChart)return null
 const {title,jacketUrl,difficulty,rating,author,artists,previewUrl}=state.roundChart
 return {title,jacketUrl,difficulty,rating,author,artists,previewUrl}
}

export function broadcastStandings(state:BroadcastState){
 if(!['standings','intermission'].includes(state.session.scene))return []
 return state.session.handles.map(handle=>({handle,pp:(state.priorPoints?.[handle]??0)+(state.replays?.[handle]?.score.pp??0)})).sort((a,b)=>b.pp-a.pp||a.handle.localeCompare(b.handle))
}
