// Pure broadcast state helpers. Transport and authenticated routes are separate.
export type LiveStage = 'group' | 'upper' | 'middle' | 'lower' | 'ultimate'
export type LiveMode = 'replay' | 'live'
export type LiveScene = 'countdown' | 'groups' | 'song-pick' | 'delay-wait' | 'new-music' | 'gameplay' | 'round-wait' | 'heatmap' | 'results' | 'standings' | 'phase-results' | 'intermission'
export type LiveSource = { id: string; handle: string; kind: 'screen' | 'handcam' | 'replay'; volume: number; muted: boolean; offsetMs: number; media?: {sessionId:string;tracks:string[]} }
export type LiveSession = {
  testViewers?:string[]; recordingOnly?:boolean; edition: string; stage: LiveStage; group?: string; test: boolean;
  public: boolean; handles: string[]; host: string; startsAt: number;
  mode: LiveMode; scene: LiveScene; automatic: boolean; round: string; roundLabel?:string;
  sources: LiveSource[]; slots: string[]; replayRequests: string[];
  musicVolume: number; bufferMs: number; replayExcluded?:string[]; displayNames?: Record<string,string>;
}
export function createLiveSession(input: Pick<LiveSession,'edition'|'stage'|'group'|'test'|'public'|'handles'|'host'|'startsAt'|'round'>): LiveSession {
  return {...input, handles: [...new Set(input.handles)], mode: 'replay', scene:'countdown', automatic:true, sources:[], slots:[], replayRequests:[], musicVolume:1, bufferMs:4000}
}
export function canWatchLive(s:LiveSession, handle?:string):boolean {
  return handle === s.host || (!s.recordingOnly && ((!s.test && s.public) || (!!handle && (s.test&&s.testViewers?s.testViewers:s.handles).includes(handle))))
}
export function canJoinLive(s:LiveSession, handle:string, now:number):boolean {
  return now >= s.startsAt && (s.handles.includes(handle) || (s.test && handle === s.host))
}
export function requestReplayMode(s:LiveSession, handle:string, now:number):LiveSession {
  if(!canJoinLive(s,handle,now)) throw new Error('Not eligible')
  if(s.scene === 'gameplay') throw new Error('Round already broadcasting')
  return {...s, mode:'replay', replayRequests:[...new Set([...s.replayRequests,handle])], slots:s.mode==='replay'?s.slots:[], sources:s.sources.filter(x=>x.kind==='replay')}
}
export function selectLiveSlots(s:LiveSession, ids:string[]):LiveSession {
  if(ids.length>6 || new Set(ids).size!==ids.length) throw new Error('Invalid slots')
  const sources=ids.map(id=>s.sources.find(x=>x.id===id))
  if(sources.some(x=>!x || (!s.handles.includes(x.handle) && !(s.test && x.handle===s.host)) || x.kind!=='replay')) throw new Error('Invalid source')
  if(new Set(sources.map(x=>x!.handle)).size!==ids.length) throw new Error('One source per player')
  return {...s,slots:[...ids]}
}
export function liveArchiveKey(s:LiveSession, handle:string):string {
  return ['xx-live',s.test?'test':'official',s.edition,s.stage,s.group??'',s.round,handle].map(encodeURIComponent).join('/')
}

