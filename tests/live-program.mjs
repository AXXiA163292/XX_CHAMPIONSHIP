import assert from 'node:assert/strict'
import {createLiveSession} from '../src/live-session.ts'
import {initialBroadcast,initializeBroadcast,changeBroadcast,readBroadcast,broadcastResults,broadcastStandings} from '../src/live-state.ts'
import {LIVE_REPLAY_PREROLL_MS,LIVE_OUTRO_VISUAL_MS} from '../src/live-timeline.ts'
import {livePage} from '../src/live-page.ts'
const map=new Map(),storage={get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),transaction:async f=>f(storage)}
const host='163292',session=createLiveSession({edition:'W27',stage:'upper',test:false,public:false,handles:['1','2'],host,startsAt:0,round:'F1'})
let state=await initializeBroadcast(storage,initialBroadcast(session,120000,0),host)
const {persistRoundReplay}=await import('../src/live-state.ts')
await assert.rejects(changeBroadcast(storage,host,state.revision,{type:'program-published',media:{sessionId:'old',tracks:['video']}},0),/Unknown command/)
await assert.rejects(changeBroadcast(storage,'1',state.revision,{type:'capture',id:'phone',kind:'screen'},100),/Unknown command/)
assert.equal(await readBroadcast(storage,'3'),null)
for(const handle of session.handles)state=await persistRoundReplay(storage,host,state.revision,{handle,score:{pp:100}})
assert.deepEqual(state.session.slots,['replay:1','replay:2'])
state=await changeBroadcast(storage,host,state.revision,{type:'studio',action:{type:'scene',scene:'results'}},100)
state=await changeBroadcast(storage,host,state.revision,{type:'next-round',next:initialBroadcast({...session,round:'F2'},120000,100)},100)
assert.deepEqual(state.session.slots,[])
assert.equal(state.priorPoints['1'],100)
const html=livePage(true),viewer=livePage(false)
for(const text of ['programCanvas.captureStream(60)','Record ','archiveChunk','XXNativeArchive.begin','updateLocalIntro','Enable sound','syncSourceHosts(s)'])assert.ok(html.includes(text),text)
for(const text of ['getDisplayMedia','Start broadcast','Waiting for the director to start the broadcast','XXNativeCapture'])assert.ok(!html.includes(text),text)
assert.ok(viewer.includes('p.append(programCanvas);syncSourceHosts(rotatingSession(s))'))
assert.ok(!viewer.includes('p.append(studio?programCanvas:remoteVideo)'))
console.log('Studio replay streaming, private access, round continuity, synchronized preview audio and local recording passed')

// A deadline is allowed to start playback without holding the entire show.
const incomplete=initialBroadcast({...session,public:true,scene:'new-music'},180000,0)
const m=new Map(),storage2={get:async k=>m.get(k),put:async(k,v)=>m.set(k,v),transaction:async f=>f(storage2)}
let late=await initializeBroadcast(storage2,{...incomplete,durationKnown:true,durationEstimated:true},host)
await assert.rejects(changeBroadcast(storage2,host,late.revision,{type:'advance'},15000))
await assert.rejects(changeBroadcast(storage2,host,late.revision,{type:'advance',allowIncomplete:true},24999))
late=await changeBroadcast(storage2,host,late.revision,{type:'advance',allowIncomplete:true},25000)
assert.equal(late.session.scene,'gameplay')
assert.equal(late.timeline.anchorMs,25000);assert.equal(late.timeline.positionMs,-LIVE_REPLAY_PREROLL_MS)
late=await persistRoundReplay(storage2,host,late.revision,{handle:'1',score:{pp:100,grade:'allPerfect'}})
assert.deepEqual(late.session.slots,['replay:1'])
late=await changeBroadcast(storage2,host,late.revision,{type:'duration',durationMs:120000,estimated:false},40000)
assert.equal(late.timeline.anchorMs,25000);assert.equal(late.timeline.durationMs,120000)
assert.ok(html.includes('data-show-delay'));assert.ok(html.includes('Replay not received'))

// Announcement playback is a one-shot even during repeated polls, and muting
// keeps its clock running rather than creating a second audio element.
const {liveProgramOutputScript}=await import('../src/live-program-output.ts')
const {runInNewContext}=await import('node:vm')
const clip=liveProgramOutputScript.slice(liveProgramOutputScript.indexOf('let soundEnabled='),liveProgramOutputScript.indexOf('function updateProgramAudio()'))
let created=0,plays=0,seeks=0,pauses=0
class Audio{
 constructor(){created++;this.readyState=3;this.duration=2;this.paused=true;this.time=0}
 get currentTime(){return this.time} set currentTime(t){seeks++;this.time=t}
 play(){plays++;this.paused=false;return Promise.resolve()}
 pause(){pauses++;this.paused=true} removeAttribute(){} load(){}
}
const context={Audio,performance,studio:true,state:{session:{scene:'new-music',stage:'group',round:'G1',musicVolume:1},music:{previewUrl:'clip'},sceneStartedAt:Date.now()-400},id:{value:'test'},liveClockOffset:0,programStream:null,programAsset:()=>'/preview',program:{querySelectorAll:()=>[]}}
const intro=runInNewContext(clip+'\n({updateLocalIntro,releaseLocalIntro,entry:()=>localIntro,mute:()=>{soundEnabled=false},unmute:()=>{soundEnabled=true}})',context)
for(let i=0;i<50;i++)intro.updateLocalIntro()
assert.equal(created,1);assert.equal(plays,1);assert.equal(seeks,0)
intro.entry().audio.paused=true
await Promise.resolve();await Promise.resolve()
intro.updateLocalIntro();assert.equal(plays,2)
intro.mute();intro.updateLocalIntro();assert.equal(intro.entry().audio.muted,true)
intro.unmute();intro.updateLocalIntro();assert.equal(plays,2)
context.state.session.scene='gameplay';intro.updateLocalIntro();assert.equal(pauses,1);assert.equal(intro.entry(),null)
context.state.session.scene='new-music';context.state.session.round='G2';intro.updateLocalIntro();assert.equal(created,2);assert.equal(plays,3)
console.log('New Music preview retains one audio element and resumes interrupted playback')

// Gameplay holds a silent result reveal, then enters results and standings. An insufficient delay
// can hold after the announcement without replaying the preview.
const gameplayEnd=late.timeline.anchorMs+late.timeline.durationMs+LIVE_REPLAY_PREROLL_MS
await assert.rejects(changeBroadcast(storage2,host,late.revision,{type:'advance'},gameplayEnd-1),/Not ready/)
late=await changeBroadcast(storage2,host,late.revision,{type:'advance'},gameplayEnd)
assert.equal(late.session.scene,'gameplay')
assert.equal(late.timeline.playing,false)
assert.equal(late.outroStartedAt,gameplayEnd)
assert.equal(broadcastResults(late)[0].grade,'allPerfect')
await assert.rejects(changeBroadcast(storage2,host,late.revision,{type:'advance'},late.outroStartedAt+LIVE_OUTRO_VISUAL_MS-1),/Not ready/)
late=await changeBroadcast(storage2,host,late.revision,{type:'advance'},late.outroStartedAt+LIVE_OUTRO_VISUAL_MS)
assert.equal(late.session.scene,'heatmap')
assert.equal(late.outroStartedAt,undefined)
await assert.rejects(changeBroadcast(storage2,host,late.revision,{type:'advance'},gameplayEnd+LIVE_OUTRO_VISUAL_MS+9999),/Not ready/)
late=await changeBroadcast(storage2,host,late.revision,{type:'advance'},gameplayEnd+LIVE_OUTRO_VISUAL_MS+10000)
assert.equal(late.session.scene,'results')
assert.equal(broadcastStandings(late)[0].pp,100)
late=await changeBroadcast(storage2,host,late.revision,{type:'advance'},gameplayEnd+LIVE_OUTRO_VISUAL_MS+25000)
assert.equal(late.session.scene,'standings')
const next=initialBroadcast({...session,test:false,round:'F2'},120000,188000)
late=await changeBroadcast(storage2,host,late.revision,{type:'next-round',next:{...next,replayStartAt:200000}},188000)
assert.equal(late.session.scene,'new-music')
late=await changeBroadcast(storage2,host,late.revision,{type:'studio',action:{type:'scene',scene:'delay-wait'}},223000)
assert.equal(late.announcementComplete,true)
late=await changeBroadcast(storage2,host,late.revision,{type:'advance',allowIncomplete:true},225000)
assert.equal(late.session.scene,'gameplay')
console.log('Silent replay result reveal and deadline holds passed')
const gradeScript=liveProgramOutputScript.slice(liveProgramOutputScript.indexOf('function replayResultGrade'),liveProgramOutputScript.indexOf('function replayTitleCard'))
const grade=runInNewContext(gradeScript+'\nreplayResultGrade')
for(const [input,expected] of [['AP','ALL PERFECT'],['allPerfect','ALL PERFECT'],['FC','FULL COMBO'],['fullCombo','FULL COMBO'],['pass','SHOW CLEAR'],['P','SHOW CLEAR'],['fail','SHOW FAILED'],['F','SHOW FAILED'],['X',undefined],['',undefined]])assert.equal(grade(input)?.title,expected)
assert.ok(html.includes('state.outroStartedAt')&&html.includes('replayOverlay(ctx,source'))
console.log('Independent replay grade labels passed')

const previewAudio={duration:27,currentTime:0,paused:false,ended:false}
const previewState={session:{scene:'new-music'},sceneStartedAt:1000,music:{previewUrl:'test'}}
let testTime=21000
const previewReady=runInNewContext(liveProgramOutputScript.slice(liveProgramOutputScript.indexOf('function previewComplete'),liveProgramOutputScript.indexOf('function playIntroOnce'))+'\npreviewComplete',{state:previewState,Date:{now:()=>testTime},liveClockOffset:0,programStream:null,performance:{now:()=>testTime},localIntro:{audio:previewAudio,started:true,startedAt:1000}})
assert.equal(previewReady(),false)
previewAudio.ended=true
assert.equal(previewReady(),false)
previewAudio.duration=42
testTime=36000
assert.equal(previewReady(),false)
testTime=43000
assert.equal(previewReady(),true)
const labels=runInNewContext(liveProgramOutputScript.slice(liveProgramOutputScript.indexOf('function editionName'),liveProgramOutputScript.indexOf('function drawLineup'))+'\n({editionName,roundName})',{state:{}})
assert.equal(labels.editionName({edition:'W27'}),'Winter 2027')
assert.equal(labels.roundName({round:'G2'}),'Round 2')

const credit=runInNewContext(liveProgramOutputScript.slice(liveProgramOutputScript.indexOf('function chartCredit'),liveProgramOutputScript.indexOf('function musicReveal'))+'\nchartCredit')
assert.equal(credit('Chart by ARB#123, AXX!A#163292'),'Charted by ARB, AXX!A')
assert.equal(credit('AXX!A#163292'),'Charted by AXX!A')
assert.equal(credit(''),'')
assert.ok(html.includes('Seek all test replays'))

const format=runInNewContext(liveProgramOutputScript.slice(liveProgramOutputScript.indexOf('async function recordingFormat'),liveProgramOutputScript.indexOf('async function downloadMusicReveal'))+';recordingFormat')
const mp4Box=(type,payload=new Uint8Array(4))=>{const box=new Uint8Array(8+payload.length);new DataView(box.buffer).setUint32(0,box.length);box.set([...type].map(c=>c.charCodeAt(0)),4);box.set(payload,8);return box}
assert.equal(await format(new Blob([mp4Box('ftyp'),mp4Box('moov'),mp4Box('mdat')])),'mp4')
await assert.rejects(format(new Blob([mp4Box('ftyp')])),/complete movie data/)
assert.equal(await format(new Blob([Uint8Array.of(26,69,223,163),'12345678'])),'webm')
await assert.rejects(format(new Blob([])),/invalid recording/)
assert.ok(html.includes('row.append(quality,record)'))
assert.ok(html.includes('mountArtworkGallery(artwork);controls.append(broadcast)'))
assert.ok(!html.includes('actions.append(musicLabel)'))
assert.ok(html.includes('rec.start(1000)'))

// Official results take precedence, prior-round points survive and ties remain deterministic.
assert.deepEqual(broadcastStandings({session:{scene:'standings',handles:['2','1','3']},priorPoints:{'1':20,'4':75},officialResults:[{handle:'1',pp:80}],replays:{'1':{handle:'1',score:{pp:200}},'2':{handle:'2',score:{pp:100}},'3':{handle:'3',scoreUnavailable:true,score:{pp:500}}}}),[{handle:'1',pp:100},{handle:'2',pp:100},{handle:'4',pp:75},{handle:'3',pp:0}])
