import assert from 'node:assert/strict'
import {championshipLiveRound,championshipLiveEvents,officialLiveId,officialRoundPlays} from '../src/live-championship.ts'
import {canJoinLive,requestReplayMode} from '../src/live-session.ts'
import {initialBroadcast,initializeBroadcast,changeBroadcast,broadcastMusic} from '../src/live-state.ts'
import {livePage} from '../src/live-page.ts'
const start=Date.UTC(2027,11,1),host='163292'
const edition={active:true,code:'U27',name:'ULTIMATE 2027',groups:[],participants:[{handle:'1',groupId:'X'},{handle:'2',groupId:'Wildcard'},{handle:'3',groupId:''}],finalsCharts:{standard:[],upper:[],lower:[]},periods:{finals:{startsAt:new Date(start).toISOString(),endsAt:new Date(start+3600000).toISOString()}},rounds:[]}
const events=championshipLiveEvents(edition,host)
assert.equal(events.length,1);assert.equal(events[0].stage,'ultimate');assert.equal(events[0].roundCount,6);assert.equal(events[0].public,true)
const {session,chart,roundCount}=championshipLiveRound(edition,'ultimate','',0,host)
assert.equal(chart.id,'F1');assert.equal(chart.url,'');assert.equal(roundCount,6);assert.equal(session.mode,'live');assert.deepEqual(session.handles,['1','2'])
assert.equal(officialLiveId('U27','ultimate'),'official-U27-ultimate')
assert.throws(()=>championshipLiveRound(edition,'upper','',0,host))
assert.throws(()=>requestReplayMode(session,'1',start),/live only/)
assert.equal(canJoinLive(session,'1',start-1),false);assert.equal(canJoinLive(session,'3',start),false)
const map=new Map(),storage={get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),transaction:async f=>f(storage)}
let state=await initializeBroadcast(storage,{...initialBroadcast(session,120000,start),roundChart:chart,roundCount},host)
const change=(actor,command,now=start)=>changeBroadcast(storage,actor,state.revision,command,now)
await assert.rejects(change(host,{type:'studio',action:{type:'scene',scene:'gameplay'}}),/Reveal/)
const pick={id:'F1',url:'https://untitledcharts.com/levels/UnCh-test',title:'Real selection',jacketUrl:'',difficulty:'MASTER',rating:33}
await assert.rejects(change('1',{type:'ultimate-pick',chart:pick}),/Invalid/)
await assert.rejects(change(host,{type:'ultimate-pick',chart:{...pick,id:'F2'}}),/Invalid/)
state=await change(host,{type:'ultimate-pick',chart:pick})
assert.equal(state.session.scene,'song-pick');assert.equal(broadcastMusic(state).title,pick.title)
await assert.rejects(change(host,{type:'studio',action:{type:'scene',scene:'new-music'}},start+4999),/Wait/)
state=await change(host,{type:'studio',action:{type:'scene',scene:'new-music'}},start+5000)
state=await change('1',{type:'capture',id:'phone',kind:'screen'},start+5001)
state=await change(host,{type:'studio',action:{type:'scene',scene:'gameplay'}},start+6000)
const row={id:'match',handle:'1',group:'ultimate',mode:'pp',kind:'tournament',chartId:'F1',levelUrl:pick.url,endedAtUTC:new Date(start+120000).toISOString(),points:700}
edition.rounds=[row,{...row,group:'X'}]
assert.deepEqual(officialRoundPlays(edition,session,pick),[row])
assert.ok(livePage(true).includes('Reveal room song'))
assert.ok(livePage(true).includes('ULTIMATE  /  SONG PICK'))
console.log('Ultimate finals only, qualification permissions, six slots, real selection, animation, live-only and results passed')
