import type {ChampionshipEdition,ChampionshipChart,ChampionshipPlay} from './championship.ts'
import {createLiveSession,type LiveStage,type LiveSession} from './live-session.ts'

const realGroups=(ed:ChampionshipEdition)=>ed.groups.filter(g=>!/^(XX!|XX!L)$/i.test(g.id))
const scheduled=(period:{startsAt:string;endsAt:string})=>Number.isFinite(Date.parse(period.startsAt))&&Number.isFinite(Date.parse(period.endsAt))&&Date.parse(period.endsAt)>=Date.parse(period.startsAt)
export function lastPublicGroup(ed:ChampionshipEdition){
 const groups=realGroups(ed)
 if(!groups.length||groups.some(g=>!scheduled(g.period)))return undefined
 return [...groups].sort((a,b)=>Date.parse(a.period.startsAt)-Date.parse(b.period.startsAt)||Date.parse(a.period.endsAt)-Date.parse(b.period.endsAt)||a.id.localeCompare(b.id)).at(-1)?.id
}
export function officialLiveId(edition:string,stage:LiveStage,group=''){
 // Encode group IDs without slashes or punctuation; IDs are stable across rounds.
 return 'official-'+edition+'-'+stage+(stage==='group'?'-'+Array.from(new TextEncoder().encode(group),b=>b.toString(16).padStart(2,'0')).join(''):'')
}
export function liveCharts(ed:ChampionshipEdition,stage:LiveStage,group=''){
 const selected=ed.groups.find(g=>g.id===group)
 if(stage==='group')return selected?ed.groupStage[ed.groupStage.enabled?selected.set:'A']:[]
 if(stage==='ultimate')return Array.from({length:6},(_,i)=>ed.finalsCharts.standard[i]??{id:'F'+(i+1),url:'',title:'',jacketUrl:''})
 return ed.finalsCharts[stage]
}
export function championshipLiveRound(edition:ChampionshipEdition,stage:LiveStage,group:string,roundIndex:number,host:string,test=false,testHandles:string[]=[]){
 if(!edition.active||(/^U\d{2}$/i.test(edition.code)!==(stage==='ultimate'))||!Number.isSafeInteger(roundIndex)||roundIndex<0)throw Error('Invalid edition or round')
 const groups=realGroups(edition),selected=edition.groups.find(g=>g.id===group)
 if(stage==='group'&&!selected)throw Error('Unknown group')
 if(stage==='group'&&!test&&selected&&!groups.includes(selected))throw Error('Test group')
 const period=stage==='group'?selected!.period:stage==='lower'?(edition.periods.finals.lowerBracket??edition.periods.finals):edition.periods.finals
 const startsAt=test?Date.now():Date.parse(period.startsAt),endsAt=test?startsAt+3600000:Date.parse(period.endsAt)
 if(!Number.isFinite(startsAt)||!Number.isFinite(endsAt)||endsAt<startsAt)throw Error('Invalid period')
 const all=liveCharts(edition,stage,group),charts=stage==='ultimate'?all:all.filter(c=>c.url),chart=charts[roundIndex]
 if(!chart||(stage!=='ultimate'&&!chart.url))throw Error('Unknown round chart')
 const handles=test?testHandles:edition.participants.filter(p=>stage==='group'?p.groupId===group:stage==='ultimate'?['X','Wildcard'].includes(p.groupId):p.finalsBracket===stage).map(p=>p.handle)
 const session=createLiveSession({edition:edition.code,stage,group:stage==='group'?group:undefined,test,public:!test&&(stage!=='group'||lastPublicGroup(edition)===group),handles,host,startsAt,round:(stage==='group'?'G':'F')+(roundIndex+1)})
 session.displayNames=Object.fromEntries(handles.map(handle=>[handle,edition.participants.find(p=>p.handle===handle)?.displayName||handle]))
 return {session,chart,endsAt,roundCount:charts.length,priorPoints:Object.fromEntries(handles.map(h=>[h,0]))}
}
export function championshipLiveEvents(edition:ChampionshipEdition,host:string,actor?:string){
 if(!edition.active)return []
 const candidates:{stage:LiveStage;group:string}[]= /^U\d{2}$/i.test(edition.code)?[{stage:'ultimate',group:''}]:[...realGroups(edition).map(g=>({stage:'group' as const,group:g.id})),{stage:'upper',group:''},{stage:'lower',group:''}]
 return candidates.flatMap(({stage,group})=>{
  try{
   const {session,endsAt}=championshipLiveRound(edition,stage,group,0,host)
   const eligible=!!actor&&session.handles.includes(actor)
   if(actor!==host&&!session.public&&!eligible)return []
   return [{id:officialLiveId(edition.code,stage,group),edition:edition.code,name:edition.name,stage,group,startsAt:session.startsAt,endsAt,public:session.public,eligible,roundCount:stage==='ultimate'?6:liveCharts(edition,stage,group).filter(c=>c.url).length}]
  }catch{return []}
 })
}
function bracket(value:string){const s=value.trim().toLowerCase().replace(/\s+bracket$/,'');return s==='u'?'upper':s==='l'?'lower':s}
function chartKey(value:string){try{const u=new URL(value.replace(/^sonolus:\/\//i,'https://'));return u.hostname+u.pathname.replace(/^\/sonolus\//,'/').replace(/\/$/,'')}catch{return ''}}
export function officialRoundPlays(edition:ChampionshipEdition,session:LiveSession,chart:ChampionshipChart):ChampionshipPlay[]{
 const chartIdentity=chartKey(chart.url)
 const matches=edition.rounds.filter(row=>session.handles.includes(row.handle)&&(session.stage==='group'?row.group===session.group:bracket(row.group)===session.stage)&&row.mode==='pp'&&row.kind!=='rewind'&&(!row.kind||row.kind==='tournament')&&Date.parse(row.endedAtUTC)>=session.startsAt&&row.chartId===chart.id&&(!row.levelUrl||chartKey(row.levelUrl)===chartIdentity))
 // Only use one recorded round UUID. Never mix attempts from separate sessions.
 const latest=[...matches].sort((a,b)=>Date.parse(b.endedAtUTC)-Date.parse(a.endedAtUTC))[0]
 return latest?matches.filter(row=>row.id===latest.id):[]
}
export function matchesOfficialReplay(row:ChampionshipPlay,score:Record<string,unknown>){
 const ended=Date.parse(row.endedAtUTC),played=Number(score.playedAt)
 return row.grade!=='X'&&Number.isFinite(ended)&&Number.isFinite(played)&&played>=ended-15*60000&&played<=ended+120000&&['noteCount','perfect','great','good','miss','combo'].every(k=>Number(score[k])===Number(row[k as keyof ChampionshipPlay]))
}
export function liveStandings(edition:ChampionshipEdition,handles:string[],group:string){
 const totals=new Map(handles.map(handle=>[handle,0]))
 for(const row of edition.rounds){
 if(row.group!==group||row.grade==='X'||!totals.has(row.handle))continue
 totals.set(row.handle,totals.get(row.handle)!+row.points)
 }
 return [...totals].map(([handle,pp])=>({handle,pp,displayName:edition.participants.find(p=>p.handle===handle)?.displayName??handle})).sort((a,b)=>b.pp-a.pp||a.handle.localeCompare(b.handle))
}
