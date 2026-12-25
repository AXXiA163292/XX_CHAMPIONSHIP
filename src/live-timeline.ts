import {selectLiveSlots,type LiveSession,type LiveScene} from './live-session.ts'
export const RESULT_PAGE_MS=12000
export function resultsDuration(count:number){
 return Math.max(15000,Math.ceil(count/6)*RESULT_PAGE_MS)
}
export const LIVE_REPLAY_PREROLL_MS=8000
export const LIVE_INTRO_VISUAL_MS=4200
export const LIVE_OUTRO_LEAD_MS=200
export const LIVE_OUTRO_VISUAL_MS=4200
export type LiveTimeline = {revision:number; anchorMs:number; positionMs:number; playing:boolean; durationMs:number}
export function positionAt(t:LiveTimeline,now:number):number {
 return Math.max(-LIVE_REPLAY_PREROLL_MS,Math.min(t.durationMs,t.positionMs+(t.playing?Math.max(0,now-t.anchorMs):0)))
}
export function updateTimeline(t:LiveTimeline,now:number,action:{playing?:boolean;positionMs?:number}):LiveTimeline {
 const p=action.positionMs??positionAt(t,now)
 if(!Number.isFinite(p)||!Number.isFinite(now))throw Error('Invalid timeline')
 return {...t,revision:t.revision+1,anchorMs:now,positionMs:Math.max(-LIVE_REPLAY_PREROLL_MS,Math.min(t.durationMs,p)),playing:action.playing??t.playing}
}
export function clockOffset(sent:number,received:number,server:number):number {
 return server-(sent+received)/2
}
export function replayCorrection(actual:number,target:number):{seek?:number;rate:number} {
 const delta=target-actual
 if(Math.abs(delta)>250)return {seek:target,rate:1}
 return {rate:Math.abs(delta)<25?1:Math.max(.95,Math.min(1.05,1+delta/2000))}
}
export type StudioAction={type:'test-exclude';handle:string;excluded:boolean}|{type:'buffer';milliseconds:number}|{type:'scene';scene:LiveScene;allowIncomplete?:boolean}|{type:'slots';ids:string[]}|{type:'mix';id:string;volume:number;muted:boolean;offsetMs:number}|{type:'music';volume:number}|{type:'automatic';enabled:boolean}
function volume(n:number){if(!Number.isFinite(n)||n<0||n>1)throw Error('Invalid volume');return n}
export function applyStudioAction(s:LiveSession,actor:string,a:StudioAction):LiveSession {
 if(actor!==s.host)throw Error('Host only')
 switch(a.type){case 'buffer':if(!Number.isFinite(a.milliseconds)||a.milliseconds<0||a.milliseconds>4000)throw Error('Invalid buffer');return {...s,bufferMs:a.milliseconds};
 case 'scene': if(a.scene==='gameplay'&&!a.allowIncomplete&&s.mode==='replay'&&(!s.handles.length||!s.handles.every(h=>s.replayExcluded?.includes(h)||s.sources.some(x=>x.handle===h&&x.kind==='replay'))))throw Error('Waiting for replays');return {...s,scene:a.scene}
 case 'test-exclude':if(!s.test||s.mode!=='replay'||s.scene==='gameplay'||!s.handles.includes(a.handle))throw Error('Test replay exclusion unavailable');return {...s,replayExcluded:a.excluded?[...new Set([...(s.replayExcluded??[]),a.handle])]:s.replayExcluded?.filter(h=>h!==a.handle)}
 case 'slots':return selectLiveSlots(s,a.ids)
 case 'music':return {...s,musicVolume:volume(a.volume)}
 case 'automatic':return {...s,automatic:a.enabled}
 case 'mix':if(!s.sources.some(x=>x.id===a.id)||!Number.isFinite(a.offsetMs)||Math.abs(a.offsetMs)>30000)throw Error('Invalid source or offset');return {...s,sources:s.sources.map(x=>x.id===a.id?{...x,volume:volume(a.volume),muted:a.muted,offsetMs:a.offsetMs}:x)}
 }
}
export function nextLiveScene(scene:LiveScene):LiveScene {
 const order:LiveScene[]=['countdown','groups','new-music','gameplay','heatmap','results','standings','phase-results']
 return order[Math.min(order.indexOf(scene)+1,order.length-1)]
}

export const QUALIFICATION_COUNTDOWN_MS=900000
export type QualificationHighlightTiming={id:string;previewStartMs:number;chartDurationMs:number}
export type QualificationCountdownSegment={kind:'slideshow'|'highlight';id:string;startMs:number;endMs:number;replayStartMs?:number}
export function qualificationCountdownTimeline(highlights:QualificationHighlightTiming[]):QualificationCountdownSegment[]{
 if(highlights.length>6||new Set(highlights.map(h=>h.id)).size!==highlights.length)throw Error('Invalid qualification highlights')
 const clips=highlights.map(h=>{
  if(!Number.isFinite(h.previewStartMs)||!Number.isFinite(h.chartDurationMs)||h.previewStartMs<0||h.chartDurationMs<=h.previewStartMs)throw Error('Invalid highlight timing')
  const replayStartMs=Math.max(0,Math.round(h.previewStartMs)-1000)
  return {...h,replayStartMs,durationMs:Math.round(h.chartDurationMs)-replayStartMs+LIVE_OUTRO_VISUAL_MS}
 })
 const remaining=QUALIFICATION_COUNTDOWN_MS-clips.reduce((sum,h)=>sum+h.durationMs,0)
 if(remaining<0)throw Error('Qualification highlights exceed countdown duration')
 if(!clips.length)return [{kind:'slideshow',id:'slides-1',startMs:0,endMs:QUALIFICATION_COUNTDOWN_MS}]
 const segments:QualificationCountdownSegment[]=[]
 let cursor=0
 clips.forEach((clip,i)=>{
  const slideMs=Math.floor(remaining*(i+1)/clips.length)-Math.floor(remaining*i/clips.length)
  if(slideMs>0){segments.push({kind:'slideshow',id:'slides-'+(i+1),startMs:cursor,endMs:cursor+slideMs});cursor+=slideMs}
  segments.push({kind:'highlight',id:clip.id,startMs:cursor,endMs:cursor+clip.durationMs,replayStartMs:clip.replayStartMs})
  cursor+=clip.durationMs
 })
 return segments
}
export function qualificationCountdownPosition(segments:QualificationCountdownSegment[],elapsedMs:number){
 const elapsed=Math.max(0,Math.min(QUALIFICATION_COUNTDOWN_MS,elapsedMs))
 const segment=segments.find(s=>elapsed>=s.startMs&&elapsed<s.endMs)
 return segment?{segment,positionMs:elapsed-segment.startMs+(segment.replayStartMs??0),remainingMs:QUALIFICATION_COUNTDOWN_MS-elapsed}:null
}
