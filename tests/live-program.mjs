import assert from 'node:assert/strict'
import {createLiveSession} from '../src/live-session.ts'
import {initialBroadcast,initializeBroadcast,changeBroadcast,readBroadcast} from '../src/live-state.ts'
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
for(const text of ['programCanvas.captureStream(30)','Record ','archiveChunk','XXNativeArchive.begin','updateLocalIntro','Enable sound','syncSourceHosts(s)'])assert.ok(html.includes(text),text)
for(const text of ['RTCPeerConnection','Start broadcast','Waiting for the director to start the broadcast','XXNativeCapture'])assert.ok(!html.includes(text),text)
assert.ok(viewer.includes('p.append(programCanvas);syncSourceHosts(s)'))
console.log('Replay-only viewing, private access, round continuity, synchronized preview audio and local recording passed')

// A deadline is allowed to start playback without holding the entire show.
const incomplete=initialBroadcast({...session,public:true,scene:'new-music'},180000,0)
const m=new Map(),storage2={get:async k=>m.get(k),put:async(k,v)=>m.set(k,v),transaction:async f=>f(storage2)}
let late=await initializeBroadcast(storage2,{...incomplete,durationKnown:true,durationEstimated:true},host)
await assert.rejects(changeBroadcast(storage2,host,late.revision,{type:'advance'},15000))
late=await changeBroadcast(storage2,host,late.revision,{type:'advance',allowIncomplete:true},15000)
assert.equal(late.session.scene,'gameplay')
assert.equal(late.timeline.anchorMs,18000)
late=await persistRoundReplay(storage2,host,late.revision,{handle:'1',score:{pp:100}})
assert.deepEqual(late.session.slots,['replay:1'])
late=await changeBroadcast(storage2,host,late.revision,{type:'duration',durationMs:120000,estimated:false},20000)
assert.equal(late.timeline.anchorMs,18000);assert.equal(late.timeline.durationMs,120000)
assert.ok(html.includes('data-show-delay'));assert.ok(html.includes('Replay not received'))
