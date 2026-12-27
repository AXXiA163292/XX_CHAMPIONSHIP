import type {ChampionshipEdition,ChampionshipChart,ChampionshipPlay} from './championship.ts'
import type {LivePhase,LivePresentation,LivePhaseResults} from './live-state.ts'
import {createLiveSession,type LiveStage,type LiveSession} from './live-session.ts'

const realGroups=(ed:ChampionshipEdition)=>ed.groups.filter(g=>!/^(XX!|XX!L|X|L|Wildcard)$/i.test(g.id))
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
export type LiveTestPools={group:string[];finals:string[]}
export const defaultLiveTestPools:LiveTestPools={
 group:['https://untitledcharts.com/levels/UnCh-cb812753347f4e988560373ceed78811', 'https://untitledcharts.com/levels/UnCh-d924b053b2a447268dd2a16b51e31880', 'https://untitledcharts.com/levels/UnCh-858cf87ea2304dddb40e0374b5b5797d', 'https://untitledcharts.com/levels/UnCh-da01725251da46e5a886b205e4f7020b', 'https://untitledcharts.com/levels/UnCh-b0a815cc62cb4fce9a4d6c59f285a711', 'https://untitledcharts.com/levels/UnCh-2b3e47bcdef146f1a1387882f006a7c8'],
 finals:['https://untitledcharts.com/levels/UnCh-646d4286665b48d78f541e5c7831500d', 'https://untitledcharts.com/levels/UnCh-c3183142579848c298c0c38ce1cc29ef', 'https://untitledcharts.com/levels/UnCh-ac15e61edfe74e88b83764da59e5eb2d', 'https://untitledcharts.com/levels/UnCh-d3feea1515a043a99c50520a34e44599']
}
export function normalizeLiveTestPools(value:unknown):LiveTestPools{
 const raw=value as Partial<LiveTestPools>|null
 const clean=(list:unknown,max:number)=>{
  if(!Array.isArray(list)||list.length>max)throw Error('Invalid test song pool')
  const urls=list.map((item)=>{if(typeof item!=='string')throw Error('Invalid test chart');const text=item.trim();if(!text)return '';const u=new URL(text.replace(/^sonolus:\/\//i,'https://'));if(u.protocol!=='https:'||u.hostname!=='untitledcharts.com'||u.username||u.password||u.port||u.search||u.hash||!/^\/(?:sonolus\/)?levels\/[\w.-]{1,200}\/?$/.test(u.pathname))throw Error('Use public UntitledCharts level URLs');return u.href})
  return urls
 }
 return {group:clean(raw?.group??[],6),finals:clean(raw?.finals??[],6)}
}
const testQualificationUrls={
 Q3:'https://untitledcharts.com/levels/UnCh-738410af606840f39063ab3f35411dc7',
 Q4:'https://untitledcharts.com/levels/UnCh-b0a815cc62cb4fce9a4d6c59f285a711',
 Q5:'https://untitledcharts.com/levels/UnCh-9025c58359c14ef599e9697f784b4949',
 Q6:'https://untitledcharts.com/levels/UnCh-79c35c9d1ed7408096c2b99f636b9a09'
}
export function testQualificationCharts(ed:ChampionshipEdition):ChampionshipChart[]{
 const catalog=[...(ed.qualification?.A??[]),...(ed.qualification?.B??[])]
 const used=new Set(Object.values(testQualificationUrls).map(chartKey))
 const base=(id:keyof typeof testQualificationUrls):ChampionshipChart=>{
  const url=testQualificationUrls[id]
  const found=catalog.find(c=>chartKey(c.url)===chartKey(url))
  return {...(found??{title:'',jacketUrl:''}),id,url}
 }
 const alternate=(id:string,parents:ChampionshipChart[]):ChampionshipChart|undefined=>{
  for(const parent of parents){
   for(const candidate of [...(parent.alternateCharts??[]),...(parent.alternateUrls??[]).map((url):ChampionshipChart=>({url,id,title:'',jacketUrl:''}))]){
    const key=chartKey(candidate.url)
    if(!key.startsWith('untitledcharts.com/')||used.has(key)||(candidate.difficulty&&parent.difficulty&&candidate.difficulty===parent.difficulty))continue
    used.add(key)
    return {...candidate,id}
   }
  }
 }
 const q3=base('Q3'),q4=base('Q4'),q5=base('Q5'),q6=base('Q6')
 return [alternate('Q3-alt',[q3]),q6,alternate('Q4-alt',[q4]),q5,alternate('Q5-alt',[q5]),q4,alternate('Q6-alt',[q6]),q3].filter((c):c is ChampionshipChart=>!!c)
}
export function applyLiveTestPools(ed:ChampionshipEdition,pools:LiveTestPools):ChampionshipEdition{
 if(/^U\d{2}$/i.test(ed.code)){
  const standard=ed.finalsCharts.standard.slice()
  for(let i=0;i<6;i++){
   const url=pools.finals[i]||''
   if(url||!standard[i])standard[i]={id:'F'+(i+1),url,title:'',jacketUrl:''}
  }
  return {...ed,qualification:{...ed.qualification,enabled:false,A:testQualificationCharts(ed),B:[]},finalsCharts:{...ed.finalsCharts,standard}}
 }
 const charts=(urls:string[],prefix:string)=>urls.map((url,i)=>({id:prefix+(i+1),url,title:'',jacketUrl:''}))
 const group=charts(pools.group,'G'),finals=charts(pools.finals.slice(0,4),'F')
 return {...ed,qualification:{...ed.qualification,enabled:false,A:testQualificationCharts(ed),B:[]},groupStage:{...ed.groupStage,enabled:false,A:group,B:group},finalsCharts:{...ed.finalsCharts,upper:finals,lower:finals,middle:finals,standard:finals,middleEnabled:false}}
}
export function liveCharts(ed:ChampionshipEdition,stage:LiveStage,group=''){
 const selected=ed.groups.find(g=>g.id===group)
 if(stage==='group')return selected?ed.groupStage[ed.groupStage.enabled?selected.set:'A']:group==='TEST'?(ed.groupStage?.A??[]):[]
 if(stage==='ultimate')return ed.finalsCharts.standard??[]
 return (stage==='middle'&&!ed.finalsCharts.separateBrackets?ed.finalsCharts.upper:ed.finalsCharts[stage])??[]
}
export function championshipLiveRound(edition:ChampionshipEdition,stage:LiveStage,group:string,roundIndex:number,host:string,test=false,testHandles:string[]=[]){
 if((!edition.active&&!test)||(/^U\d{2}$/i.test(edition.code)!==(stage==='ultimate'))||!Number.isSafeInteger(roundIndex)||roundIndex<0)throw Error('Invalid edition or round')
 const groups=realGroups(edition),selected=edition.groups.find(g=>g.id===group)
 if(stage==='group'&&!selected&&!(test&&group==='TEST'))throw Error('Unknown group')
 if(stage==='group'&&!test&&selected&&!groups.includes(selected))throw Error('Test group')
 const period=stage==='group'?selected?.period:stage==='lower'?edition.periods.finals.lowerBracket:stage==='middle'?edition.periods.finals.middleBracket:edition.periods.finals
 const startsAt=test?Date.now():Date.parse(period?.startsAt??''),endsAt=test?startsAt+24*3600000:Date.parse(period?.endsAt??'')
 if(!Number.isFinite(startsAt)||!Number.isFinite(endsAt)||endsAt<startsAt)throw Error('Invalid period')
 const all=liveCharts(edition,stage,group);const charts=all.map((chart,index)=>({chart,label:(stage==='group'?'G':'F')+(index+1)})).filter(({chart})=>chart?.url?.trim())
 const selectedChart=charts[roundIndex],chart=selectedChart?.chart
 if(!chart)throw Error('Unknown round chart')
 const handles=test?testHandles:edition.participants.filter(p=>stage==='group'?p.groupId===group:stage==='ultimate'?['X','Wildcard'].includes(p.groupId):p.finalsBracket===stage).map(p=>p.handle)
 const session=createLiveSession({edition:edition.code,stage,group:stage==='group'?group:undefined,test,public:!test&&(stage!=='group'||lastPublicGroup(edition)===group),handles,host,startsAt,round:(stage==='group'?'G':'F')+(roundIndex+1)})
 session.roundLabel=selectedChart!.label
 session.displayNames=Object.fromEntries(handles.map(handle=>[handle,edition.participants.find(p=>p.handle===handle)?.displayName||handle]))
 return {session,chart,endsAt,roundCount:charts.length,priorPoints:Object.fromEntries(handles.map(h=>[h,0]))}
}
export function recordingLiveId(code:string,group:string){return 'video-'+officialLiveId(code,'group',group)}
export function editionLiveId(code:string){return /^U\d{2}$/i.test(code)?officialLiveId(code,'ultimate'):'official-'+code+'-edition'}
export function editionLivePlan(ed:ChampionshipEdition,host:string,test=false,testMode='edition',handles:string[]=[],recordingGroup?:string):LivePhase[]{
 const ultimate=/^U\d{2}$/i.test(ed.code)
 const groups=realGroups(ed),last=lastPublicGroup(ed)
 const group=recordingGroup??last??(test?(groups.at(-1)?.id??'TEST'):'')
 if(!test&&!ed.active)throw Error('Edition is inactive')
 if(recordingGroup&&(!groups.some(g=>g.id===recordingGroup)||recordingGroup===last))throw Error('Choose an earlier group for video production')
 const candidates:{stage:LiveStage;group:string}[]=ultimate?[{stage:'ultimate',group:''}]:recordingGroup?[{stage:'group',group}]:[
  ...(!['finals','finals-replay'].includes(testMode)&&group?[{stage:'group' as const,group}]:[]),
  ...(testMode==='replay'?[]:[{stage:'upper' as const,group:''},...(!test&&ed.finalsCharts.middleEnabled?[{stage:'middle' as const,group:''}]:[]),...([{stage:'lower' as const,group:''}])])]
 if(!test&&!ultimate&&!recordingGroup&&groups.length&&!last)throw Error('Set the schedule for all groups before creating the edition live')
 const plan=candidates.flatMap(({stage,group})=>{
  if(!liveCharts(ed,stage,group).some(c=>c?.url?.trim()))return []
  try{const r=championshipLiveRound(ed,stage,group,0,host,test,handles);return [{stage,group,startsAt:r.session.startsAt,endsAt:r.endsAt,roundCount:r.roundCount}]}
  catch(e){if(recordingGroup||!test&&stage==='group')throw e;return []}
 })
 if(!plan.length)throw Error(test?'No charts configured for this test. Add at least one chart.':'No scheduled championship rounds. Set the edition dates and song pools.')
 // Group coverage is first; finals follow their configured schedule.
 return plan.sort((a,b)=>a.stage==='group'?-1:b.stage==='group'?1:a.startsAt-b.startsAt)
}
export function livePresentation(ed:ChampionshipEdition,plan:LivePhase[],test=false,recordingGroup?:string):LivePresentation{
 const groups=realGroups(ed).filter(g=>!recordingGroup||g.id===recordingGroup).map(g=>({label:g.name||'Group '+g.id,players:ed.participants.filter(p=>p.groupId===g.id).map(p=>p.displayName||p.handle),startsAt:Date.parse(g.period.startsAt)||0}))
 const finals=plan.filter(p=>p.stage!=='group').map(p=>({label:p.stage==='ultimate'?'Ultimate Finals':(p.stage==='upper'&&!plan.some(x=>x.stage==='middle')?'Final':p.stage[0]!.toUpperCase()+p.stage.slice(1)+' Bracket Finals'),players:ed.participants.filter(x=>p.stage==='ultimate'?['X','Wildcard'].includes(x.groupId):x.finalsBracket===p.stage).map(x=>x.displayName||x.handle),startsAt:p.startsAt}))
 const pool=(label:string,charts:ChampionshipChart[],visible:boolean)=>({label,charts:charts.filter(c=>c.url||c.title).map(c=>visible?{title:c.title||'???',jacketUrl:c.jacketUrl||'',difficulty:c.difficulty||'',rating:c.rating??null}:{title:'???',jacketUrl:'',difficulty:'',rating:null})})
 const songPools=[pool('Qualifications A',(ed.qualification?.A??[]),ed.chartVisibility?.qualification===true),...(ed.qualification?.enabled?[pool('Qualifications B',ed.qualification.B,ed.chartVisibility?.qualification===true)]:[]),...plan.map(p=>pool(p.stage==='group'?'Group '+p.group:p.stage+' Finals',liveCharts(ed,p.stage,p.group),p.stage==='group'?ed.chartVisibility?.groupStage===true:ed.chartVisibility?.finals===true))].filter(p=>p.charts.length)
 const qualificationResults=ed.participants.filter(p=>p.qualificationScores?.length).map(p=>({handle:p.handle,displayName:p.displayName||p.handle,pp:(p.qualificationScores??[]).reduce((sum,s)=>sum+s.pp,0)})).sort((a,b)=>b.pp-a.pp||a.handle.localeCompare(b.handle))
 return {songPools,qualificationResults,title:ed.name,theme:ed.theme||'',groups:test?[]:[...groups,...finals],format:plan.map(p=>({label:p.stage==='group'?'Group '+p.group:(p.stage==='upper'&&!plan.some(x=>x.stage==='middle')?'Final':p.stage==='ultimate'?'Ultimate Finals':p.stage[0]!.toUpperCase()+p.stage.slice(1)+' Bracket Finals'),rounds:p.roundCount,startsAt:p.startsAt}))}
}
export function championshipLiveEvents(edition:ChampionshipEdition,host:string,actor?:string){
 if(!edition.active)return []
 const events=[]
 try{
  const plan=editionLivePlan(edition,host),first=plan[0]!
  events.push({id:editionLiveId(edition.code),edition:edition.code,name:edition.name,kind:'edition' as const,stage:first.stage,group:first.group,startsAt:first.startsAt,endsAt:Math.max(...plan.map(p=>p.endsAt)),public:true,eligible:!!actor&&edition.participants.some(p=>p.handle===actor),roundCount:plan.reduce((sum,p)=>sum+p.roundCount,0)})
 }catch{}
 if(actor===host)for(const group of realGroups(edition).filter(g=>g.id!==lastPublicGroup(edition))){
  try{const [p]=editionLivePlan(edition,host,false,'edition',[],group.id);if(p)events.push({id:recordingLiveId(edition.code,group.id),edition:edition.code,name:edition.name,kind:'recording' as const,stage:p.stage,group:p.group,startsAt:p.startsAt,endsAt:p.endsAt,public:false,eligible:false,roundCount:p.roundCount})}catch{}
 }
 return events
}
export function editionPhaseResults(ed:ChampionshipEdition,session:LiveSession,recordingOnly=false):LivePhaseResults[]{
 const groups=session.stage==='group'?(recordingOnly?[session.group??'']:realGroups(ed).map(g=>g.id)):[session.stage]
 return groups.map(group=>{
  const handles=ed.participants.filter(p=>session.stage==='group'?p.groupId===group:session.stage==='ultimate'?['X','Wildcard'].includes(p.groupId):p.finalsBracket===session.stage).map(p=>p.handle)
  const totals=new Map(handles.map(h=>[h,0]))
  const charts=liveCharts(ed,session.stage,group).filter(c=>c.url)
  for(const chart of charts){
   const phaseSession={...session,group,handles,startsAt:session.stage==='group'?Date.parse(ed.groups.find(g=>g.id===group)?.period.startsAt??''):session.startsAt}
   for(const row of officialRoundPlays(ed,phaseSession,chart))if(row.grade!=='X')totals.set(row.handle,(totals.get(row.handle)??0)+row.points)
  }
  return {label:session.stage==='group'?'Group '+group:(group==='upper'&&!ed.participants.some(p=>p.finalsBracket==='middle')?'Final':group==='ultimate'?'Ultimate Finals':group[0]!.toUpperCase()+group.slice(1)+' Bracket Finals'),players:[...totals].map(([handle,pp])=>({handle,pp,displayName:ed.participants.find(p=>p.handle===handle)?.displayName||handle})).sort((a,b)=>b.pp-a.pp||a.handle.localeCompare(b.handle))}
 })
}
function bracket(value:string){const s=value.trim().toLowerCase().replace(/\s+bracket$/,'');return s==='u'?'upper':s==='m'?'middle':s==='l'?'lower':s}
function chartKey(value:string){try{const u=new URL(value.replace(/^sonolus:\/\//i,'https://'));return u.hostname+u.pathname.replace(/^\/sonolus\//,'/').replace(/\/$/,'')}catch{return ''}}
export function officialRoundPlays(edition:ChampionshipEdition,session:LiveSession,chart:ChampionshipChart):ChampionshipPlay[]{
 const chartIdentity=chartKey(chart.url)
 const matches=edition.rounds.filter(row=>session.handles.includes(row.handle)&&(session.stage==='group'?row.group===session.group:bracket(row.group)===session.stage)&&row.mode==='pp'&&row.kind!=='rewind'&&(!row.kind||row.kind==='tournament')&&Date.parse(row.endedAtUTC)>=session.startsAt&&row.chartId===chart.id&&(!row.levelUrl||chartKey(row.levelUrl)===chartIdentity))
 // Only use one recorded round UUID. Never mix attempts from separate sessions.
 const latest=[...matches].sort((a,b)=>Date.parse(b.endedAtUTC)-Date.parse(a.endedAtUTC))[0]
 return latest?matches.filter(row=>row.id===latest.id):[]
}
// Select one best recorded qualification attempt per player for each chart.
export function qualificationHighlightRecords(ed:ChampionshipEdition){
 const registered=new Set(ed.participants.map(p=>p.handle))
 const pool=[...(ed.qualification?.A??[]),...(ed.qualification?.enabled?(ed.qualification.B??[]):[])]
 const eligible=(c:ChampionshipChart)=>{if(!c.url||/^Q[12]$/i.test(c.id))return false;try{return new URL(c.url.replace(/^sonolus:\/\//i,'https://')).hostname==='untitledcharts.com'}catch{return false}}
 const base=(id:string)=>pool.find(c=>c.id.toUpperCase()===id.toUpperCase())
 const alt=(id:string):ChampionshipChart|undefined=>{
  const stored=base(id+'-alt');if(stored&&eligible(stored))return stored
  const parent=base(id);if(!parent)return
  const candidate=[...(parent.alternateCharts??[]),...(parent.alternateUrls??[]).map((url):ChampionshipChart=>({url,id,title:'',jacketUrl:''}))].find(c=>c.url&&chartKey(c.url)!==chartKey(parent.url)&&(!c.difficulty||!parent.difficulty||c.difficulty!==parent.difficulty)&&eligible({...c,id:id+'-alt'}))
  return candidate?{...candidate,id:id+'-alt'}:undefined
 }
 const charts=[alt('Q3'),base('Q6'),alt('Q4'),base('Q5'),alt('Q5'),base('Q4'),alt('Q6'),base('Q3')].filter((c):c is ChampionshipChart=>!!c&&eligible(c))
 return charts.map(chart=>{
  const identity=chartKey(chart.url),best=new Map<string,ChampionshipPlay>()
  for(const row of ed.rounds){
   if(!registered.has(row.handle)||row.group!=='Q'||row.mode!=='pp'||row.grade==='X'||row.kind==='rewind'||!row.levelUrl||chartKey(row.levelUrl)!==identity)continue
   const prior=best.get(row.handle)
   if(!prior||row.points>prior.points||row.points===prior.points&&row.perfect>prior.perfect)best.set(row.handle,row)
  }
  return {chart,records:[...best.values()].sort((a,b)=>b.points-a.points||b.perfect-a.perfect||b.combo-a.combo||a.handle.localeCompare(b.handle)).slice(0,4)}
 })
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

// The players' room is independent of this presentation. Wait for recorded results,
// then aim for three minutes from the original gameplay start.
export function delayedReplayStart(rows:Pick<ChampionshipPlay,'endedAtUTC'>[],durationMs:number){
 const completed=rows.map(r=>Date.parse(r.endedAtUTC)).filter(Number.isFinite)
 return completed.length?Math.max(...completed)+Math.max(0,900000-durationMs):0
}
