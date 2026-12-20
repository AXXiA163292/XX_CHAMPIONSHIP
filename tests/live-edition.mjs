import assert from 'node:assert/strict'
import {championshipLiveEvents,editionLivePlan,editionLiveId,recordingLiveId,championshipLiveRound,livePresentation,editionPhaseResults} from '../src/live-championship.ts'
import {initialBroadcast,initializeBroadcast,changeBroadcast,readBroadcast} from '../src/live-state.ts'
import {canJoinLive} from '../src/live-session.ts'
import {livePage} from '../src/live-page.ts'
const start=Date.UTC(2027,0,1),host='163292',period=(a,b)=>({startsAt:new Date(start+a).toISOString(),endsAt:new Date(start+b).toISOString()})
const chart=(id)=>({id,url:'https://untitledcharts.com/levels/UnCh-'+id,title:id,jacketUrl:'',difficulty:'MASTER',rating:32})
const edition={active:true,code:'W27',name:'WINTER 2027',theme:'Winter',groups:[{id:'A',set:'A',period:period(0,1000)},{id:'B',set:'A',period:period(2000,3000)}],participants:[{handle:'1',groupId:'A',finalsBracket:'lower'},{handle:'2',groupId:'B',finalsBracket:'upper'}],groupStage:{enabled:false,A:[chart('G1')],B:[]},finalsCharts:{upper:[chart('F1')],lower:[chart('F1')],standard:[],middle:[]},periods:{finals:{...period(4000,5000),lowerBracket:period(6000,7000)}},rounds:[]}
const plan=editionLivePlan(edition,host)
assert.deepEqual(plan.map(p=>[p.stage,p.group]),[['group','B'],['upper',''],['lower','']])
const events=championshipLiveEvents(edition,host)
assert.deepEqual(events.map(e=>e.id),[editionLiveId('W27')])
const hostEvents=championshipLiveEvents(edition,host,host)
assert.deepEqual(hostEvents.map(e=>e.id),[editionLiveId('W27'),recordingLiveId('W27','A')])
assert.equal(editionLivePlan({...edition,active:false,groups:[]},host,true,'replay',[host])[0].group,'TEST')
assert.equal(editionLivePlan({...edition,active:false,groups:[],groupStage:{A:[],B:[]},finalsCharts:{upper:[],lower:[],middle:[],standard:[]}},host,true,'finals',[host])[0].stage,'upper')
const storageMap=new Map(),storage={get:async k=>storageMap.get(k),put:async(k,v)=>storageMap.set(k,v),transaction:async f=>f(storage)}
const build=(phase)=>{const r=championshipLiveRound(edition,phase.stage,phase.group,0,host);return {...initialBroadcast({...r.session,public:true},3600000,start),roundChart:r.chart,roundCount:r.roundCount,durationKnown:false,priorPoints:r.priorPoints}}
const setup={...build(plan[0]),plan,phaseIndex:0,presentation:livePresentation(edition,plan)}
let state=await initializeBroadcast(storage,setup,host)
assert.equal((await initializeBroadcast(storage,setup,host)).revision,0)
const change=(c,now=start+10000)=>changeBroadcast(storage,host,state.revision,c,now)
await assert.rejects(change({type:'next-phase',next:build(plan[1])}))
state=await change({type:'program-published',media:{sessionId:'same-program',tracks:['video']}})
state=await change({type:'studio',action:{type:'scene',scene:'groups'}})
state=await change({type:'studio',action:{type:'scene',scene:'new-music'}})
await assert.rejects(change({type:'studio',action:{type:'scene',scene:'gameplay'}}),/duration/)
state=await change({type:'duration',durationMs:120000})
state=await change({type:'studio',action:{type:'scene',scene:'results'},officialResults:[{handle:'2',pp:200,grade:'FC'}]})
state=await change({type:'studio',action:{type:'scene',scene:'standings'}})
state=await change({type:'studio',action:{type:'scene',scene:'intermission'}})
state=await change({type:'studio',action:{type:'scene',scene:'phase-results'},phaseResults:editionPhaseResults(edition,state.session)})
await assert.rejects(change({type:'next-phase',next:build(plan[1])}),/Finish/)
state=await change({type:'studio',action:{type:'scene',scene:'intermission'}})
state=await change({type:'next-phase',next:build(plan[1])})
assert.equal(state.phaseIndex,1);assert.equal(state.session.stage,'upper');assert.equal(state.session.mode,'live');assert.equal(state.priorPoints['2'],0);assert.equal(state.programMedia.sessionId,'same-program');assert.equal(state.phaseComplete,undefined);assert.equal(canJoinLive(state.session,'2',start+5000),true);assert.equal(canJoinLive(state.session,'1',start+5000),false)
const videoStorageMap=new Map(),videoStorage={get:async k=>videoStorageMap.get(k),put:async(k,v)=>videoStorageMap.set(k,v),transaction:async f=>f(videoStorage)}
const earlier=championshipLiveRound(edition,'group','A',0,host)
await initializeBroadcast(videoStorage,initialBroadcast({...earlier.session,recordingOnly:true},3600000,start),host)
assert.equal(await readBroadcast(videoStorage,'1'),null)
await assert.rejects(changeBroadcast(videoStorage,host,0,{type:'program-published',media:{sessionId:'no',tracks:['video']}},start),/video production/)
const html=livePage(true)
for(const text of ['Waiting artwork','Groups / finalists','Waiting for results','Phase results overview','Next phase','Record group video','Earlier group videos','SCHEDULE & SONG POOL FORMAT'])assert.ok(html.includes(text),text)
assert.ok(!html.includes('id="duration"'));assert.ok(!html.includes('id="group"'))
console.log('Edition stream continuity, phase eligibility, earlier group recording privacy, test setup and waiting scenes passed')
