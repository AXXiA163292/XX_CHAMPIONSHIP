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
assert.equal(broadcastResults({...state,session:{...state.session,scene:'gameplay'}})[0].pp,100.5)
console.log('Official broadcast discovery, permissions, round identification, replay identity and PP results: PASS')

// An unlisted chart is reachable by its exact leaderboard link even if the global
// replay endpoint is unavailable. Snapshot the verified response without fetching
// the same replay again or relying on a public replay listing.
const {collectRoundReplay}=await import('../src/live-replays.ts')
const {snapshotLiveReplay,serveLiveReplay,collectLiveReplay}=await import('../src/live-replay-snapshot.ts')
const {gzipSync}=await import('node:zlib')
const name='UnCh-unlisted',recordName=name+'-123',base='https://untitledcharts.com',cdn='https://cdn.untitledcharts.com/'
const asset=key=>({url:cdn+key})
const unlistedLevel={name,tags:[{title:'Unlisted'}],data:asset('level'),bgm:asset('bgm'),engine:{name:'NextRUSH_P',watchData:asset('watch'),configuration:asset('engine-config'),skin:{data:asset('skin-data'),texture:asset('skin-texture')}}}
const replayItem={name:recordName,authorUser:{handle:'1'},level:unlistedLevel,data:asset('replay-data'),configuration:asset('replay-config')}
const recorded={saveTime:Date.now()-1000,result:{grade:'allPerfect',perfect:924,great:0,good:0,miss:0,combo:924,totalCount:924}}
const bytes=gzipSync(JSON.stringify(recorded)),requests=[],stored=new Map(),fetchBefore=globalThis.fetch
let replayDataUnavailable=false
const testBucket={put:async(k,v)=>stored.set(k,v),get:async k=>stored.has(k)?{json:async()=>JSON.parse(stored.get(k)),body:new Response(stored.get(k)).body}:null}
globalThis.fetch=async input=>{
 const u=new URL(input);requests.push(u.pathname)
 if(u.pathname.endsWith('/records/list'))return Response.json({pageCount:1,records:[{name:recordName,playerUser:{handle:'1'},value:'AP | 1000000'}]})
 if(u.pathname.endsWith('/records/'+recordName)){assert.equal(u.searchParams.get('levelbg'),'v3');return Response.json({replays:[{...replayItem,name:'other'},replayItem]})}
 if(u.pathname==='/replay-data')return replayDataUnavailable?new Response(null,{status:503}):new Response(bytes)
 if(u.pathname==='/replay-config')return new Response(gzipSync('{}'))
 return new Response(null,{status:404})
}
try{
 let capture
 const testSession={...session,test:false,startsAt:Date.now()+86400000,handles:['1']}
 const chartSong={id:'G1',title:'Unlisted example',url:'sonolus://untitledcharts.com/levels/'+name,rating:30,difficulty:'MASTER'}
 const progress=await collectRoundReplay(testSession,chartSong,'1',0,r=>capture=r)
 assert.equal(progress.status,'ready')
 assert.equal(progress.replay.score.noteCount,924)
 assert.ok(capture)
 const direct=collectLiveReplay(progress.replay,capture)
 assert.ok(direct.files&&!direct.snapshotKey)
 const snapshot=await snapshotLiveReplay(testBucket,'live-replays/test','https://xx.example',progress.replay,capture)
 assert.equal(snapshot.snapshotKey,'live-replays/test')
 assert.equal(requests.filter(p=>p==='/replay-data').length,1)
 assert.equal(requests.some(p=>p.startsWith('/sonolus/replays/')),false)
 const request=new URL('https://xx.example/api/live/state?id=test&handle=1&replay=manifest')
 const manifest=await (await serveLiveReplay(testBucket,snapshot.snapshotKey,request)).json()
 const directManifest=await (await serveLiveReplay(undefined,undefined,request,direct.files)).json()
 assert.deepEqual(directManifest,manifest)
 assert.equal((await serveLiveReplay(undefined,undefined,new URL(directManifest.replay.data,request),direct.files)).status,200)
 assert.ok(manifest.replay.data&&manifest.replay.configuration&&manifest.level&&manifest.watch)
 assert.equal((await serveLiveReplay(testBucket,snapshot.snapshotKey,new URL(manifest.replay.data,request))).status,200)
 const unknown=await collectRoundReplay(testSession,{id:'G1',url:chartSong.url},'1',0,r=>capture=r)
 assert.equal(unknown.status,'ready');assert.equal(unknown.replay.scoreUnavailable,true);assert.ok(collectLiveReplay(unknown.replay,capture).files)
 replayDataUnavailable=true
 const unavailable=await collectRoundReplay(testSession,chartSong,'1',0,r=>capture=r)
 assert.equal(unavailable.status,'ready');assert.equal(unavailable.replay.scoreUnavailable,true);assert.ok(collectLiveReplay(unavailable.replay,capture).files)
 replayDataUnavailable=false
 await collectRoundReplay(testSession,chartSong,'1',0,r=>capture=r)
 await assert.rejects(snapshotLiveReplay(testBucket,'wrong','https://xx.example',{...progress.replay,score:{...progress.replay.score,noteCount:925}},capture),/changed before collection/)
}finally{globalThis.fetch=fetchBefore}
console.log('Unlisted exact leaderboard lookup, verified replay snapshot, no duplicate replay download, and changed-attempt rejection passed')
