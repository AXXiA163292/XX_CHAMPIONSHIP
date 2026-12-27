import assert from 'node:assert/strict'
import {championshipLiveRound,championshipLiveEvents,officialLiveId,officialRoundPlays} from '../src/live-championship.ts'
import {canJoinLive,requestReplayMode} from '../src/live-session.ts'
import {initialBroadcast,initializeBroadcast,changeBroadcast,broadcastMusic} from '../src/live-state.ts'
import {livePage} from '../src/live-page.ts'
const start=Date.UTC(2027,11,1),host='163292'
const edition={active:true,code:'U27',name:'ULTIMATE 2027',groups:[],participants:[{handle:'1',groupId:'X'},{handle:'2',groupId:'Wildcard'},{handle:'3',groupId:''}],finalsCharts:{standard:Array.from({length:6},(_,i)=>({id:'F'+(i+1),url:'https://untitledcharts.com/levels/UnCh-test'+i,title:'Configured song '+i,jacketUrl:''})),upper:[],lower:[]},periods:{finals:{startsAt:new Date(start).toISOString(),endsAt:new Date(start+3600000).toISOString()}},rounds:[]}
const events=championshipLiveEvents(edition,host)
assert.equal(events.length,1);assert.equal(events[0].stage,'ultimate');assert.equal(events[0].roundCount,6);assert.equal(events[0].public,true)
const {session,chart,roundCount}=championshipLiveRound(edition,'ultimate','',0,host)
assert.equal(chart.id,'F1');assert.ok(chart.url);assert.equal(roundCount,6);assert.equal(session.mode,'replay');assert.deepEqual(session.handles,['1','2'])
assert.equal(officialLiveId('U27','ultimate'),'official-U27-ultimate')
assert.throws(()=>championshipLiveRound(edition,'upper','',0,host))
assert.equal(requestReplayMode(session,'1',start).mode,'replay')
assert.equal(canJoinLive(session,'1',start-1),false);assert.equal(canJoinLive(session,'3',start),false)
const map=new Map(),storage={get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),transaction:async f=>f(storage)}
let state=await initializeBroadcast(storage,{...initialBroadcast(session,120000,start),roundChart:chart,roundCount},host)
const change=(actor,command,now=start)=>changeBroadcast(storage,actor,state.revision,command,now)
await assert.rejects(change(host,{type:'studio',action:{type:'scene',scene:'gameplay'}}),/Reveal/)
const pick=chart
await assert.rejects(change('1',{type:'ultimate-pick',chart:pick}),/Invalid/)
await assert.rejects(change(host,{type:'ultimate-pick',chart:{...pick,id:'F2'}}),/Invalid/)
state=await change(host,{type:'ultimate-pick',chart:pick})
assert.equal(state.session.scene,'song-pick');assert.equal(broadcastMusic(state).title,pick.title)
await assert.rejects(change(host,{type:'studio',action:{type:'scene',scene:'new-music'}},start+4999),/Wait/)
state=await change(host,{type:'studio',action:{type:'scene',scene:'new-music'}},start+5000)
await assert.rejects(change('1',{type:'capture',id:'phone',kind:'screen'},start+5001),/Unknown command/); const {persistRoundReplay}=await import('../src/live-state.ts'); for(const handle of session.handles)state=await persistRoundReplay(storage,host,state.revision,{handle,score:{pp:100}})
await assert.rejects(change(host,{type:'studio',action:{type:'scene',scene:'gameplay'}},start+6000),/Round status/)
state=await change(host,{type:'studio',action:{type:'scene',scene:'gameplay'}},start+40000)
const row={id:'match',handle:'1',group:'ultimate',mode:'pp',kind:'tournament',chartId:'F1',levelUrl:pick.url,endedAtUTC:new Date(start+120000).toISOString(),points:700}
edition.rounds=[row,{...row,group:'X'}]
assert.deepEqual(officialRoundPlays(edition,session,pick),[row])
assert.ok(livePage(true).includes('Reveal song'))
const html=livePage(true)
const reel=html.slice(html.indexOf('function drawSeasonReel'),html.indexOf('function seasonDrift'))
const drawn=[],winner={naturalWidth:512},other={naturalWidth:512}
const draw=Function('state','chartThemes','countdownJackets','shuffleSeconds','programJacket','calmMotion','imageCard','championshipSky',reel+';return drawSeasonReel')(
 {music:{title:'Winner',pickPool:[{jacketUrl:'other'}]}},[['WINTER','#2869ad','#c3e3ff']],new Map([['other',other]]),()=>2,winner,null,(_,image)=>drawn.push(image),()=>{})
const ctx={save(){},restore(){},translate(){},fillRect(){}}
for(const ms of [0,105,5000])draw(ctx,{round:'F1'},ms)
assert.equal(drawn[0],other)
assert.equal(drawn[1],winner)
assert.equal(drawn[2],winner)
const {applyLiveTestPools,normalizeLiveTestPools}=await import('../src/live-championship.ts')
const extras=['Loved','Ultimate'].map(key=>'https://untitledcharts.com/levels/UnCh-'+key)
const custom=applyLiveTestPools(edition,normalizeLiveTestPools({finals:['','','','',...extras]}))
assert.deepEqual(custom.finalsCharts.standard.slice(4).map(c=>c.url),extras)
assert.ok(html.includes('id="testF5"')&&html.includes('id="testF6"'))
console.log('Ultimate finals only, qualification permissions, six slots, real selection, animation, replay-only and results passed')

const {livePickPool}=await import('../src/ultimate-pool.ts')
const makeChart=(name,rating=32)=>({id:name,title:name,rating,url:'https://example.org/levels/'+name,jacketUrl:'/jacket/'+name})
const seasons=['W','P','S','F'].map(k=>({
 code:k+'27',groupStage:{enabled:true,A:[makeChart(k+'1'),makeChart('low',31),makeChart('LOVED')],B:[makeChart(k+'2'),makeChart(k+'1')]},
 finalsCharts:{separateBrackets:true,upper:[makeChart(k+'3')],middle:[makeChart(k+'4')],lower:[makeChart(k+'5')]}
}))
for(const [i,prefix] of ['W','P','S','F'].entries()){
 const candidates=livePickPool(seasons,edition,'F'+(i+1))
 assert.deepEqual(candidates.map(x=>x.title),[1,2,3,4,5].map(v=>prefix+v))
 assert.ok(candidates.every(c=>!('url' in c)))
}
const prior={...edition,finalsCharts:{standard:[makeChart('P1'),makeChart('P2')]}}
assert.deepEqual(livePickPool(seasons,prior,'F2').map(x=>x.title),['P3','P4','P5'])
for(const slot of [5,6]){
 const selected={...edition.finalsCharts.standard[slot-1],previewUrl:'/sample'}
 const data=new Map(),db={get:async k=>data.get(k),put:async(k,v)=>data.set(k,v),transaction:async f=>f(db)}
 const emptySlots={...session,round:'F1',roundLabel:'F'+slot}
 const show=await initializeBroadcast(db,{...initialBroadcast(emptySlots,90000,start),roundChart:selected},host)
 const revealed=await changeBroadcast(db,host,show.revision,{type:'ultimate-pick',chart:selected},start)
 assert.equal(revealed.session.scene,'new-music')
 assert.equal(broadcastMusic(revealed).ultimateSlot,slot)
 assert.equal(broadcastMusic(revealed).previewUrl,'/sample')
 assert.deepEqual(livePickPool(seasons,edition,'F'+slot),[])
 const skipped=await changeBroadcast(db,host,revealed.revision,{type:'skip-intro'},start+500)
 assert.equal(skipped.session.scene,'delay-wait');assert.ok(skipped.announcementComplete)
}
console.log('Seasonal draws, explicit slots, exclusions and direct Loved / Ultimate previews passed')

{
 const dbData=new Map(),db={get:async k=>dbData.get(k),put:async(k,v)=>dbData.set(k,v),transaction:async f=>f(db)}
 let show=await initializeBroadcast(db,initialBroadcast({...session,test:true,scene:'countdown'},90000,start),host)
 show=await changeBroadcast(db,host,show.revision,{type:'qualification-countdown',highlights:[]},start)
 assert.equal(show.qualificationCountdown.startsAt,start+60000)
 show=await changeBroadcast(db,host,show.revision,{type:'bed-fade',target:'primary',duration:3000},start+57000)
 assert.deepEqual(show.bedFade,{target:'primary',duration:3000})
 show=await changeBroadcast(db,host,show.revision,{type:'qualification-seek',positionMs:0},start+58000)
 assert.equal(show.bedFade,undefined)
 assert.equal(show.qualificationCountdown.startsAt,start+58000)
}

{
 const dbData=new Map(),db={get:async k=>dbData.get(k),put:async(k,v)=>dbData.set(k,v),transaction:async f=>f(db)}
 let show=await initializeBroadcast(db,{...initialBroadcast({...session,round:'F6',scene:'results'},90000,start),roundCount:6},host)
 show=await changeBroadcast(db,host,show.revision,{type:'standings-seek',positionMs:8000,prepare:true},start)
 assert.equal(show.preparingAt,start)
 await assert.rejects(changeBroadcast(db,host,show.revision,{type:'section-ready',at:start-1},start+5000),/Section changed/)
 show=await changeBroadcast(db,host,show.revision,{type:'section-ready',at:start},start+5000)
 assert.equal(show.preparingAt,undefined)
 assert.equal(start+5000-show.sceneStartedAt,8000)
}
