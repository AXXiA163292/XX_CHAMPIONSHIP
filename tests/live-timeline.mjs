import assert from 'node:assert/strict'
import {createLiveSession} from '../src/live-session.ts'
import {positionAt,updateTimeline,clockOffset,replayCorrection,applyStudioAction,nextLiveScene} from '../src/live-timeline.ts'
const t={revision:0,anchorMs:1000,positionMs:0,playing:true,durationMs:5000}
assert.equal(positionAt(t,2000),1000)
assert.equal(positionAt(t,9000),5000)
assert.equal(positionAt(updateTimeline(t,2000,{playing:false}),4000),1000)
assert.equal(clockOffset(100,200,180),30)
assert.deepEqual(replayCorrection(0,500),{seek:500,rate:1})
assert.equal(replayCorrection(100,100).rate,1)
const s=createLiveSession({edition:'W27',stage:'group',test:true,public:false,handles:['1'],host:'163292',startsAt:0,round:'G1'})
assert.throws(()=>applyStudioAction(s,'1',{type:'music',volume:0}))
assert.throws(()=>applyStudioAction(s,s.host,{type:'scene',scene:'gameplay'}))
assert.throws(()=>applyStudioAction(s,s.host,{type:'music',volume:2}))
assert.equal(applyStudioAction(s,s.host,{type:'music',volume:.5}).musicVolume,.5)
assert.equal(nextLiveScene('gameplay'),'heatmap')
assert.equal(nextLiveScene('heatmap'),'results')
console.log('Live timeline rules passed')
