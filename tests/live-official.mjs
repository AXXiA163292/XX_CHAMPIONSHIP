import assert from 'node:assert/strict'
import {championshipLiveRound,championshipLiveEvents,lastPublicGroup,officialLiveId,officialRoundPlays,matchesOfficialReplay} from '../src/live-championship.ts'
import {broadcastResults,broadcastStandings,initialBroadcast,changeBroadcast} from '../src/live-state.ts'
import {snapshotMatches} from '../src/live-replay-snapshot.ts'
const start=Date.UTC(2027,0,1),period=(a,b)=>({startsAt:new Date(start+a).toISOString(),endsAt:new Date(start+b).toISOString()})
const chart={id:'G1',url:'https://untitledcharts.com/levels/UnCh-test',difficulty:'MASTER',rating:32,title:'Test',jacketUrl:''}
const participant=(handle,groupId,finalsBracket)=>({handle,groupId,finalsBracket,displayName:handle})
const edition={active:true,code:'W27',name:'WINTER 2027',groups:[{id:'B',set:'B',period:period(60000,120000)},{id:'XX!',set:'A',period:period(900000,1000000)},{id:'A',set:'A',period:period(0,60000)}],participants:[participant('1','A','lower'),participant('2','B','upper')],groupStage:{enabled:false,A:[chart],B:[]},finalsCharts:{separateBrackets:false,standard:[],upper:[chart],lower:[chart]},periods:{finals:{...period(180000,240000),lowerBracket:period(240000,300000)}},rounds:[]}
assert.equal(lastPublicGroup(edition),'B')
const events=championshipLiveEvents(edition,'163292')
assert.ok(!events.some(e=>e.group==='A'));assert.ok(events.some(e=>e.group==='B'))
assert.ok(!championshipLiveEvents(edition,'163292','1').some(e=>e.group==='A'))
assert.ok(!championshipLiveEvents(edition,'163292','2').some(e=>e.group==='A'))
assert.ok(championshipLiveEvents(edition,'163292','163292').some(e=>e.group==='A'))
assert.equal(officialLiveId('W27','group','A'),'official-W27-group-41')
assert.equal(championshipLiveRound(edition,'upper','',0,'163292').chart,chart)
assert.equal(championshipLiveRound(edition,'group','B',0,'163292').chart,chart)
assert.equal(championshipLiveRound(edition,'group','B',0,'163292',true,['163292']).session.public,false)
const {session}=championshipLiveRound(edition,'group','A',0,'163292')
const row={id:'round-a',handle:'1',group:'A',mode:'pp',kind:'tournament',chartId:'G1',levelUrl:chart.url,endedAtUTC:new Date(start+45000).toISOString(),grade:'FC',noteCount:100,perfect:95,great:5,good:0,miss:0,combo:100,points:100.5}
edition.rounds=[row,{...row,group:'B',id:'other',points:999},{...row,id:'wrong-chart',levelUrl:'https://untitledcharts.com/levels/other'}]
assert.deepEqual(officialRoundPlays(edition,session,chart),[row])
const score={...row,playedAt:start+44000,pp:100.5}
assert.ok(matchesOfficialReplay(row,score));assert.ok(!matchesOfficialReplay(row,{...score,perfect:96}));assert.ok(!matchesOfficialReplay(row,{...score,playedAt:start-3600000}))
const payload={saveTime:score.playedAt/1000,result:{...row,totalCount:100}}
assert.ok(snapshotMatches(payload,score));assert.ok(!snapshotMatches({...payload,saveTime:payload.saveTime+1},score))
const state={...initialBroadcast({...session,scene:'standings'},120000,start),priorPoints:{'1':123},officialResults:[{...row,pp:100.5,bad:0}]}
assert.equal(broadcastResults(state)[0].pp,100.5)
assert.equal(broadcastStandings(state)[0].pp,223.5)
assert.equal(broadcastResults({...state,session:{...state.session,scene:'gameplay'}}).length,0)
console.log('Official broadcast discovery, permissions, round identification, replay identity and PP results: PASS')
