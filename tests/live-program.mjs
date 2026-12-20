import assert from 'node:assert/strict'
import {createLiveSession} from '../src/live-session.ts'
import {initialBroadcast,initializeBroadcast,changeBroadcast,readBroadcast} from '../src/live-state.ts'
import {livePage} from '../src/live-page.ts'
const map=new Map(),storage={get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),transaction:async f=>f(storage)}
const host='163292',session=createLiveSession({edition:'W27',stage:'upper',test:false,public:false,handles:['1','2'],host,startsAt:0,round:'F1'})
let state=await initializeBroadcast(storage,initialBroadcast(session,120000,0),host)
const media={sessionId:'program-session',tracks:['video','audio']}
await assert.rejects(changeBroadcast(storage,'1',state.revision,{type:'program-published',media},0),/Host only/)
state=await changeBroadcast(storage,host,state.revision,{type:'program-published',media},0)
assert.deepEqual(state.programMedia,media);assert.equal(await readBroadcast(storage,'3'),null)
state=await changeBroadcast(storage,'1',state.revision,{type:'capture',id:'phone',kind:'screen'},100)
state=await changeBroadcast(storage,host,state.revision,{type:'studio',action:{type:'slots',ids:['capture:1:phone']}},100)
state=await changeBroadcast(storage,host,state.revision,{type:'studio',action:{type:'scene',scene:'results'}},100)
state=await changeBroadcast(storage,host,state.revision,{type:'next-round',next:initialBroadcast({...session,round:'F2'},120000,100)},100)
assert.deepEqual(state.programMedia,media);assert.deepEqual(state.session.slots,['capture:1:phone'])
await assert.rejects(changeBroadcast(storage,'1',state.revision,{type:'program-stopped'},100),/Host only/)
state=await changeBroadcast(storage,host,state.revision,{type:'program-stopped'},100)
assert.equal(state.programMedia,undefined)
const html=livePage(true)
for(const text of ['programCanvas.captureStream(30)','Record full broadcast','archiveChunk','XXNativeCapture.requestCapture','XXNativeArchive.begin','waitIce(pc)','program:true','30000'])assert.ok(html.includes(text),text)
console.log('Single host program, private viewing, round continuity, native bridge and recording controls passed')
