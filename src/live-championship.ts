import type {ChampionshipEdition} from './championship.ts'
import {createLiveSession,type LiveStage} from './live-session.ts'
export function championshipLiveRound(edition:ChampionshipEdition,stage:LiveStage,group:string,roundIndex:number,host:string,test=false,testHandles:string[]=[]){
 if(!edition.active||!Number.isSafeInteger(roundIndex)||roundIndex<0)throw Error('Invalid edition or round')
 const groups=edition.groups.filter(g=>!/^(XX!|XX!L)$/i.test(g.id))
 const selected=edition.groups.find(g=>g.id===group)
 if(stage==='group'&&!selected)throw Error('Unknown group')
 if(stage==='group'&&!test&&selected&&!groups.includes(selected))throw Error('Test group')
 const period=stage==='group'?selected!.period:stage==='lower'?(edition.periods.finals.lowerBracket??edition.periods.finals):edition.periods.finals
 const startsAt=test?Date.now():Date.parse(period.startsAt),endsAt=test?startsAt+3600000:Date.parse(period.endsAt)
 if(!Number.isFinite(startsAt)||!Number.isFinite(endsAt)||endsAt<startsAt)throw Error('Invalid period')
 const charts=stage==='group'?edition.groupStage[selected!.set]:edition.finalsCharts.separateBrackets?edition.finalsCharts[stage]:edition.finalsCharts.standard
 const chart=charts[roundIndex]
 if(!chart)throw Error('Unknown round chart')
 const handles=test?testHandles:edition.participants.filter(p=>stage==='group'?p.groupId===group:p.finalsBracket===stage).map(p=>p.handle)
 const session=createLiveSession({edition:edition.code,stage,group:stage==='group'?group:undefined,test,public:!test&&(stage!=='group'||groups.at(-1)?.id===group),handles,host,startsAt,round:(stage==='group'?'G':'F')+(roundIndex+1)})
 session.displayNames=Object.fromEntries(handles.map(handle=>[handle,edition.participants.find(p=>p.handle===handle)?.displayName||handle]))
 const priorPoints=Object.fromEntries(handles.map(handle=>[handle,test?0:edition.rounds.filter(row=>row.handle===handle&&row.grade!=='X'&&row.group!=='Q'&&row.chartId!==chart.id&&(stage==='group'?row.group===group:row.group.toLowerCase()===stage)).reduce((sum,row)=>sum+row.points,0)]))
 return {session,chart,endsAt,priorPoints}
}
export function liveStandings(edition:ChampionshipEdition,handles:string[],group:string){
 const totals=new Map(handles.map(handle=>[handle,0]))
 for(const row of edition.rounds){
 if(row.group!==group||row.grade==='X'||!totals.has(row.handle))continue
 totals.set(row.handle,totals.get(row.handle)!+row.points)
 }
 return [...totals].map(([handle,pp])=>({handle,pp,displayName:edition.participants.find(p=>p.handle===handle)?.displayName??handle})).sort((a,b)=>b.pp-a.pp||a.handle.localeCompare(b.handle))
}
