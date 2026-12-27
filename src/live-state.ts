import {combineLiveHeatmaps} from './live-heatmap.ts'
import type {LiveTestPools} from './live-championship.ts'
import type {ChampionshipChart} from './championship.ts'
import {attachRoundReplay,type RoundReplay} from './live-replays.ts'
import {canWatchLive,type LiveSession,type LiveStage} from './live-session.ts'
import {resultsDuration,LIVE_REPLAY_PREROLL_MS,LIVE_OUTRO_VISUAL_MS,applyStudioAction,positionAt,updateTimeline,qualificationCountdownTimeline,QUALIFICATION_COUNTDOWN_MS,type QualificationHighlightTiming,type QualificationCountdownSegment,type StudioAction,type LiveTimeline} from './live-timeline.ts'
export type LiveResult={handle:string;pp:number;perfect:number;great:number;good:number;bad:number;miss:number;combo:number;grade:string}
export type LivePhase={stage:LiveStage;group:string;startsAt:number;endsAt:number;roundCount:number}
export type LivePresentation={songPools?:{label:string;charts:{title:string;jacketUrl:string;difficulty:string;rating:number|null}[]}[];qualificationResults?:{handle:string;displayName:string;pp:number}[];title:string;theme:string;groups:{label:string;players:string[];startsAt:number}[];format:{label:string;rounds:number;startsAt:number}[]}
export type LivePhaseResults={label:string;players:{handle:string;pp:number;displayName:string}[]}
export type BroadcastState={preparingAt?:number;bedFade?:{target:string;duration:number};qualificationCountdown?:{segments:QualificationCountdownSegment[];startsAt:number};countdownUntil?:number;testPools?:LiveTestPools;testMode?:string;testHandles?:string[];plan?:LivePhase[];phaseIndex?:number;presentation?:LivePresentation;phaseResults?:LivePhaseResults[];phaseComplete?:boolean;announcementComplete?:boolean;roundComplete?:boolean;durationKnown?:boolean;durationEstimated?:boolean;replayStartAt?:number;roundCount?:number;officialResults?:LiveResult[];session:LiveSession;timeline:LiveTimeline;revision:number;replays?:Record<string,RoundReplay>;roundChart?:ChampionshipChart & {pickPool?:Pick<ChampionshipChart,'title'|'jacketUrl'|'difficulty'|'rating'|'isPlus'>[]};roundEndsAt?:number;sceneStartedAt?:number;outroStartedAt?:number;priorPoints?:Record<string,number>}
function ultimateScene(session:LiveSession) {
 return session.stage==='ultimate' && /^F[1-4]$/.test(session.roundLabel??session.round) ? 'song-pick' as const : 'new-music' as const
}
export type BroadcastCommand={prepare?:boolean}&({type:'section-ready';at:number}|{type:'standings-seek';positionMs:number}|{type:'qualification-countdown';highlights:QualificationHighlightTiming[]}|{type:'skip-intro'}|{type:'bed-fade';target:string;duration:number}|{type:'qualification-seek';positionMs:number}|{type:'ultimate-pick';chart:ChampionshipChart}|{type:'studio';action:StudioAction;officialResults?:LiveResult[];phaseResults?:LivePhaseResults[]}|{type:'playback';playing?:boolean;positionMs?:number}|{type:'duration';durationMs:number;replayStartAt?:number;estimated?:boolean}|{type:'advance';officialResults?:LiveResult[];allowIncomplete?:boolean}|{type:'next-round'|'next-phase';next:BroadcastState})
export interface BroadcastStorage {
 get<T>(key:string):Promise<T|undefined>
 put<T>(key:string,value:T):Promise<void>
 transaction<T>(callback:(tx:Pick<BroadcastStorage,'get'|'put'>)=>Promise<T>):Promise<T>
}
const key='broadcast'
function replayOnly(state:BroadcastState):BroadcastState{
 const session=state.session,sources=session.sources.filter(x=>x.kind==='replay'),slots=session.slots.filter(id=>sources.some(x=>x.id===id))
 const {programMedia:_,...clean}=state as BroadcastState&{programMedia?:unknown}
 return {...clean,session:{...session,mode:'replay',sources,slots,replayRequests:[]}}
}
export function initialBroadcast(session:LiveSession,durationMs:number,now:number):BroadcastState{
 if(!Number.isFinite(durationMs)||durationMs<=0||!Number.isFinite(now))throw Error('Invalid timeline')
 return {session,sceneStartedAt:now,revision:0,timeline:{revision:0,anchorMs:now,positionMs:0,playing:false,durationMs}}
}
export async function initializeBroadcast(storage:BroadcastStorage,state:BroadcastState,actor:string){
 if(actor!==state.session.host)throw Error('Host only')
 return storage.transaction(async tx=>{
 const existing=await tx.get<BroadcastState>(key);if(existing){if(existing.session.host!==actor)throw Error('Host only');return replayOnly(existing)}
 await tx.put(key,state)
 return state
 })
}
export async function readBroadcast(storage:BroadcastStorage,actor?:string){
 const state=await storage.get<BroadcastState>(key)
 if(!state||!canWatchLive(state.session,actor))return null
 return replayOnly(state)
}
export async function changeBroadcast(storage:BroadcastStorage,actor:string,revision:number,command:BroadcastCommand,now:number){
 return storage.transaction(async tx=>{
 const stored=await tx.get<BroadcastState>(key)
 const state=stored&&replayOnly(stored)
 if(!state||!canWatchLive(state.session,actor))throw Error('Not eligible')
 if(state.revision!==revision)throw Error('Broadcast changed; refresh state')
 let {session,timeline,outroStartedAt}=state
 if((command.type==='studio'||command.type==='advance')&&command.officialResults)session={...session,replayExcluded:command.officialResults.filter(r=>r.grade==='X').map(r=>r.handle)}
 const preparingAt=command.prepare&&actor===session.host?now:undefined
 switch(command.type){
 case 'section-ready': {
  if(actor!==session.host||state.preparingAt===undefined||state.preparingAt!==command.at)throw Error('Section changed')
  const delay=Math.max(0,now-state.preparingAt)
  const countdown=session.scene==='countdown'&&state.qualificationCountdown
  const next:BroadcastState={...state,preparingAt:undefined,revision:revision+1,
   sceneStartedAt:(state.sceneStartedAt??state.preparingAt)+delay,
   ...(countdown?{qualificationCountdown:{...countdown,startsAt:countdown.startsAt+delay},countdownUntil:countdown.startsAt+delay+QUALIFICATION_COUNTDOWN_MS}:{}),
   ...(session.scene==='gameplay'?{timeline:{...timeline,anchorMs:now,revision:timeline.revision+1}}:{})}
  await tx.put(key,next);return next
 }
 case 'standings-seek': {
  if(actor!==session.host||!['results','standings'].includes(session.scene)||!broadcastStandings(state).length)throw Error('Standings unavailable')
  const final=session.stage!=='group'&&Number(session.round.slice(1))===state.roundCount
  if(![0,8000,...(final?[18000]:[])].includes(command.positionMs))throw Error('Invalid standings section')
  const next:BroadcastState={...state,preparingAt,bedFade:undefined,session:{...session,scene:'standings'},sceneStartedAt:now-command.positionMs,revision:revision+1}
  await tx.put(key,next);return next
 }
 case 'qualification-countdown': {
 if(actor!==session.host||session.scene!=='countdown')throw Error('Countdown configuration unavailable')
 const segments=qualificationCountdownTimeline(command.highlights)
 const startsAt=state.qualificationCountdown?.startsAt??Math.max(now+4000,session.test?(state.sceneStartedAt??now)+60000:session.startsAt)
 const next={...state,qualificationCountdown:{segments,startsAt},countdownUntil:startsAt+QUALIFICATION_COUNTDOWN_MS,revision:revision+1}
 await tx.put(key,next);return next
 }
 case 'skip-intro':
 if(actor!==session.host||session.scene!=='new-music')throw Error('Song intro unavailable')
 session={...session,scene:'delay-wait'}
 break
 case 'bed-fade': {
 if(actor!==session.host||!['primary','secondary','theme'].includes(command.target)||!Number.isFinite(command.duration))throw Error('Invalid music fade')
 const next={...state,bedFade:{target:command.target,duration:Math.min(5000,Math.max(100,command.duration))},revision:revision+1}
 await tx.put(key,next);return next
 }
 case 'qualification-seek': {
 if(actor!==session.host||session.scene!=='countdown'||!state.qualificationCountdown||!Number.isFinite(command.positionMs))throw Error('Countdown seeking unavailable')
 const startsAt=now-Math.max(-60000,Math.min(QUALIFICATION_COUNTDOWN_MS,command.positionMs))
 const next={...state,preparingAt,bedFade:undefined,qualificationCountdown:{segments:state.qualificationCountdown?.segments??qualificationCountdownTimeline([]),startsAt},countdownUntil:startsAt+QUALIFICATION_COUNTDOWN_MS,revision:revision+1}
 await tx.put(key,next);return next
 }
 case 'ultimate-pick': {
 if(actor!==session.host||session.stage!=='ultimate'||session.mode!=='replay'||!['countdown','groups','delay-wait','song-pick','intermission'].includes(session.scene)||command.chart.id!==state.roundChart?.id||!command.chart.url)throw Error('Invalid Ultimate pick')
 const next={...state,preparingAt,bedFade:undefined,session:{...session,scene:ultimateScene(session)},sceneStartedAt:now,revision:revision+1}
 await tx.put(key,next);return next
 }
 case 'studio':
 if(command.action.type==='scene'){
 if(session.scene==='new-music'&&['gameplay','delay-wait'].includes(command.action.scene)&&now-(state.sceneStartedAt??now)<25000)throw Error('Round status still in progress')
 if(command.action.scene==='phase-results'&&(state.plan&&!state.roundComplete||Number(session.round.slice(1))!==state.roundCount||!['results','standings','intermission','phase-results'].includes(session.scene)))throw Error('Finish the phase first')
 if(command.action.scene==='gameplay'&&state.durationKnown===false)throw Error('Waiting for replay duration')
 if(command.action.scene==='song-pick')throw Error('Use Ultimate song picker')
 if(session.stage==='ultimate'&&['new-music','gameplay'].includes(command.action.scene)&&(!state.roundChart?.url||!['song-pick','new-music','delay-wait','gameplay'].includes(session.scene)))throw Error('Reveal the configured song first')
 if(session.stage==='ultimate'&&session.scene==='song-pick'&&now-(state.sceneStartedAt??now)<5000&&['new-music','gameplay'].includes(command.action.scene))throw Error('Wait for song reveal')
 }
 if(command.action.type==='scene'&&command.action.scene==='results'&&session.scene==='gameplay'&&session.mode==='replay'&&(outroStartedAt!==undefined||positionAt(timeline,now)>=timeline.durationMs)){
  if(actor!==session.host)throw Error('Host only')
  if(outroStartedAt===undefined){outroStartedAt=now;timeline=updateTimeline(timeline,now,{playing:false,positionMs:timeline.durationMs});break}
  if(now<outroStartedAt+LIVE_OUTRO_VISUAL_MS)throw Error('Wait for replay result reveal')
 }
 session=applyStudioAction(session,actor,command.action);break
 case 'next-phase':
 case 'next-round': {
 if(actor!==session.host||!['results','standings','intermission','phase-results'].includes(session.scene))throw Error('Round not finished')
 const next=command.next
 if(next.session.edition!==session.edition||next.session.host!==session.host||next.session.test!==session.test)throw Error('Invalid next round')
 const phaseChange=command.type==='next-phase'
 if(phaseChange){
  const phase=state.plan?.[(state.phaseIndex??0)+1]
  if(!state.phaseComplete||!['phase-results','intermission'].includes(session.scene)||!phase||next.session.stage!==phase.stage||(next.session.group??'')!==phase.group||Number(next.session.round.slice(1))!==1)throw Error('Finish the current phase first')
 }else if(state.plan&&!state.roundComplete||next.session.stage!==session.stage||next.session.group!==session.group||Number(next.session.round.slice(1))!==Number(session.round.slice(1))+1)throw Error('Invalid next round')
 const priorPoints=phaseChange?Object.fromEntries(next.session.handles.map(h=>[h,0])):Object.fromEntries([...new Set([...Object.keys(state.priorPoints??{}),...session.handles,...next.session.handles])].map(h=>[h,(state.priorPoints?.[h]??0)+(roundResults(state).find(r=>r.handle===h)?.pp??0)]))
 const nextScene=phaseChange?'countdown':(next.session.test||session.recordingOnly||next.replayStartAt&&now>=next.replayStartAt-25000)?ultimateScene(next.session):'delay-wait'
 const updated:BroadcastState={...next,preparingAt,sceneStartedAt:now,countdownUntil:phaseChange?Math.max(next.session.startsAt,now+60000):undefined,testPools:state.testPools,testMode:state.testMode,testHandles:state.testHandles,plan:state.plan,phaseIndex:(state.phaseIndex??0)+(phaseChange?1:0),presentation:state.presentation,priorPoints,revision:revision+1,session:{...next.session,scene:nextScene,displayNames:phaseChange?next.session.displayNames:{...session.displayNames,...next.session.displayNames},recordingOnly:session.recordingOnly,automatic:session.automatic,musicVolume:session.musicVolume,bufferMs:session.bufferMs,mode:'replay' as const}}
 await tx.put(key,updated);return updated
 }
 case 'duration':
 if(actor!==session.host||timeline.playing&&(command.estimated||!state.durationEstimated&&command.durationMs<=timeline.durationMs)||outroStartedAt!==undefined||!Number.isFinite(command.durationMs)||command.durationMs<1000||command.durationMs>3600000)throw Error('Invalid duration')
 timeline={...timeline,durationMs:command.durationMs,positionMs:Math.min(timeline.positionMs,command.durationMs),revision:timeline.revision+1};break
 case 'advance': {
 if(actor!==session.host||!session.automatic||session.mode!=='replay')throw Error('Automatic replay advance unavailable')
 const elapsed=now-(state.sceneStartedAt??now)
 if((session.scene==='new-music'&&elapsed>=25000||session.scene==='delay-wait'&&state.announcementComplete)&&(session.slots.length||command.allowIncomplete)&&state.durationKnown!==false){session=applyStudioAction(session,actor,{type:'scene',scene:'gameplay',allowIncomplete:command.allowIncomplete});timeline=updateTimeline(timeline,now,{playing:true,positionMs:-LIVE_REPLAY_PREROLL_MS})}
 else if(session.scene==='gameplay'&&outroStartedAt!==undefined&&now>=outroStartedAt+LIVE_OUTRO_VISUAL_MS)session=applyStudioAction(session,actor,{type:'scene',scene:'heatmap'})
 else if(session.scene==='heatmap'&&elapsed>=10000)session=applyStudioAction(session,actor,{type:'scene',scene:'results'})
 else if(session.scene==='gameplay'&&outroStartedAt===undefined&&timeline.playing&&positionAt(timeline,now)>=timeline.durationMs){outroStartedAt=now;timeline=updateTimeline(timeline,now,{playing:false,positionMs:timeline.durationMs})}
 else if(session.scene==='round-wait')session=applyStudioAction(session,actor,{type:'scene',scene:'results'})
 else if(session.scene==='results'&&elapsed>=resultsDuration(new Set([...roundResults(state).map(r=>r.handle),...session.sources.filter(r=>r.kind==='replay'&&!session.replayExcluded?.includes(r.handle)).map(r=>r.handle)]).size))session=applyStudioAction(session,actor,{type:'scene',scene:'standings'})
 else throw Error('Not ready to advance')
 break
 }
 case 'playback':
 if(actor!==session.host)throw Error('Host only')
 if(session.scene!=='gameplay'||session.mode!=='replay')throw Error('Replay gameplay not active')
 outroStartedAt=undefined;timeline=updateTimeline(timeline,command.playing&&!timeline.playing?now+3000:now,command);break
 default:throw Error('Unknown command')
 }
 if(session.scene==='gameplay'&&state.session.scene!=='gameplay'&&session.mode==='replay'&&!timeline.playing)timeline=updateTimeline(timeline,now,{positionMs:-LIVE_REPLAY_PREROLL_MS,playing:true})
 if(session.scene!=='gameplay'&&timeline.playing)timeline=updateTimeline(timeline,now,{playing:false})
 const officialResults=(command.type==='studio'||command.type==='advance')?command.officialResults??state.officialResults:state.officialResults
 const next={...state,preparingAt:session.scene!==state.session.scene||command.type==='playback'?preparingAt:state.preparingAt,bedFade:session.scene===state.session.scene?state.bedFade:undefined,outroStartedAt:session.scene==='gameplay'?outroStartedAt:undefined,announcementComplete:state.announcementComplete||state.session.scene==='new-music'&&session.scene!=='new-music',officialResults,durationEstimated:command.type==='duration'?!!command.estimated:state.durationEstimated,replayStartAt:command.type==='duration'?command.replayStartAt:state.replayStartAt,durationKnown:command.type==='duration'?true:command.type==='studio'&&command.action.type==='slots'&&session.mode==='replay'&&session.scene!=='gameplay'?false:state.durationKnown,roundComplete:['results','standings'].includes(session.scene)||state.roundComplete,phaseComplete:session.scene==='phase-results'||state.phaseComplete,phaseResults:command.type==='studio'?command.phaseResults??state.phaseResults:state.phaseResults,session,timeline,sceneStartedAt:session.scene===state.session.scene?state.sceneStartedAt:now,revision:revision+1}
 await tx.put(key,next)
 return next
 })
}

export async function persistRoundReplay(storage:BroadcastStorage,actor:string,revision:number,replay:RoundReplay){
 return storage.transaction(async tx=>{
 const stored=await tx.get<BroadcastState>(key)
 const state=stored&&replayOnly(stored)
 if(!state||actor!==state.session.host)throw Error('Host only')
 if(state.revision!==revision)throw Error('Broadcast changed; refresh state')
 const session=attachRoundReplay(state.session,replay)
 const next={...state,session,replays:{...state.replays,[replay.handle]:replay},revision:state.revision+1}
 await tx.put(key,next)
 return next
 })
}

function roundResults(state:BroadcastState):LiveResult[]{
 const collected=Object.values(state.replays??{}).filter(r=>!r.scoreUnavailable).map(({handle,score})=>({handle,pp:score.pp,perfect:Number(score.perfect),great:Number(score.great),good:Number(score.good),bad:Number(score.bad??0),miss:Number(score.miss),combo:Number(score.combo),grade:String(score.grade)}))
 const official=state.officialResults??[]
 const officialHandles=new Set(official.map(r=>r.handle))
 return [...official,...collected.filter(row=>!officialHandles.has(row.handle))]
}
export function broadcastResults(state:BroadcastState){
 if(!['results','round-wait','standings','intermission'].includes(state.session.scene)&&state.session.scene!=='gameplay')return []
 return [...roundResults(state)].sort((a,b)=>b.pp-a.pp||b.perfect-a.perfect||b.combo-a.combo)
}

export function broadcastMusic(state:BroadcastState){
 if(!['song-pick','new-music','gameplay','heatmap','results','standings'].includes(state.session.scene)||!state.roundChart?.url)return null
 const {title,jacketUrl,difficulty,rating,author,artists,previewUrl}=state.roundChart
 const {stage,roundLabel,round,scene}=state.session
 return {title,jacketUrl,difficulty,rating,author,artists,previewUrl,isPlus:state.roundChart.isPlus,
  ...(stage==='ultimate'?{ultimateSlot:Number((roundLabel??round).slice(1)),pickPool:scene==='song-pick'?state.roundChart.pickPool:undefined}:{})}
}

export function broadcastStandings(state:BroadcastState){
 if(!['results','standings','intermission','phase-results'].includes(state.session.scene))return []
 const points=new Map<string,number>()
 for(const row of roundResults(state))if(!points.has(row.handle))points.set(row.handle,row.pp)
 return [...new Set([...Object.keys(state.priorPoints??{}),...state.session.handles])].map(handle=>({handle,pp:(state.priorPoints?.[handle]??0)+(points.get(handle)??0)})).sort((a,b)=>b.pp-a.pp||a.handle.localeCompare(b.handle))
}

export function broadcastHeatmap(state:BroadcastState){
 const excluded=new Set(state.session.replayExcluded??[])
 return combineLiveHeatmaps(Object.values(state.replays??{}).flatMap(r=>r.heatmap&&!excluded.has(r.handle)?[r.heatmap]:[]))
}
