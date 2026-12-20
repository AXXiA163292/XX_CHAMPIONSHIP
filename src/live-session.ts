// Pure broadcast state helpers. Transport and authenticated routes are separate.
export type LiveStage = 'group' | 'upper' | 'middle' | 'lower' | 'ultimate'
export type LiveMode = 'replay' | 'live'
export type LiveScene = 'countdown' | 'groups' | 'song-pick' | 'new-music' | 'gameplay' | 'round-wait' | 'results' | 'standings' | 'phase-results' | 'intermission'
export type LiveSource = { id: string; handle: string; kind: 'screen' | 'handcam' | 'replay'; volume: number; muted: boolean; offsetMs: number; media?: {sessionId:string;tracks:string[]} }
export type LiveSession = {
  testViewers?:string[]; recordingOnly?:boolean; edition: string; stage: LiveStage; group?: string; test: boolean;
  public: boolean; handles: string[]; host: string; startsAt: number;
  mode: LiveMode; scene: LiveScene; automatic: boolean; round: string;
  sources: LiveSource[]; slots: string[]; replayRequests: string[];
  musicVolume: number; bufferMs: number; replayExcluded?:string[]; displayNames?: Record<string,string>;
}
export function createLiveSession(input: Pick<LiveSession,'edition'|'stage'|'group'|'test'|'public'|'handles'|'host'|'startsAt'|'round'>): LiveSession {
  return {...input, handles: [...new Set(input.handles)], mode: input.stage === 'group' ? 'replay' : 'live', scene:'countdown', automatic:true, sources:[], slots:[], replayRequests:[], musicVolume:1, bufferMs:4000}
}
export function canWatchLive(s:LiveSession, handle?:string):boolean {
  return handle === s.host || (!s.recordingOnly && ((!s.test && s.public) || (!!handle && (s.test&&s.testViewers?s.testViewers:s.handles).includes(handle))))
}
export function canJoinLive(s:LiveSession, handle:string, now:number):boolean {
  return now >= s.startsAt && (s.handles.includes(handle) || (s.test && handle === s.host))
}
export function requestReplayMode(s:LiveSession, handle:string, now:number):LiveSession {
  if(s.stage==='ultimate')throw new Error('Ultimate is live only')
  if(!canJoinLive(s,handle,now)) throw new Error('Not eligible')
  if(s.scene === 'gameplay') throw new Error('Round already broadcasting')
  return {...s, mode:'replay', replayRequests:[...new Set([...s.replayRequests,handle])], slots:s.mode==='replay'?s.slots:[], sources:s.sources.filter(x=>x.kind==='replay')}
}
export function selectLiveSlots(s:LiveSession, ids:string[]):LiveSession {
  if(ids.length>6 || new Set(ids).size!==ids.length) throw new Error('Invalid slots')
  const sources=ids.map(id=>s.sources.find(x=>x.id===id))
  if(sources.some(x=>!x || (!s.handles.includes(x.handle) && !(s.test && x.handle===s.host)) || (s.mode==='replay') !== (x.kind==='replay'))) throw new Error('Invalid source')
  if(new Set(sources.map(x=>x!.handle)).size!==ids.length) throw new Error('One source per player')
  return {...s,slots:[...ids]}
}
export function liveArchiveKey(s:LiveSession, handle:string):string {
  return ['xx-live',s.test?'test':'official',s.edition,s.stage,s.group??'',s.round,handle].map(encodeURIComponent).join('/')
}

export function registerLiveSource(s:LiveSession,handle:string,id:string,kind:'screen'|'handcam',now:number):LiveSession{
 if(!canJoinLive(s,handle,now)||s.stage==='group'||s.mode!=='live'||!['countdown','groups','song-pick','new-music','gameplay','round-wait','results','standings','phase-results','intermission'].includes(s.scene))throw Error('Live capture unavailable')
 if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||!['screen','handcam'].includes(kind))throw Error('Invalid capture source')
 const key='capture:'+handle+':'+id
 const previous=s.sources.find(x=>x.handle===handle)
 const source:LiveSource={id:key,handle,kind,volume:previous?.volume??1,muted:previous?.muted??false,offsetMs:previous?.offsetMs??0}
 return {...s,sources:[...s.sources.filter(x=>x.handle!==handle),source],slots:s.slots.map(x=>x===previous?.id?key:x)}
}
export function unregisterLiveSource(s:LiveSession,handle:string,id:string):LiveSession{
 const key='capture:'+handle+':'+id
 return {...s,sources:s.sources.filter(x=>x.id!==key||x.handle!==handle),slots:s.slots.filter(x=>x!==key)}
}
