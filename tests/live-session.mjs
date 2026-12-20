import assert from 'node:assert/strict'
import {createLiveSession,canWatchLive,canJoinLive,requestReplayMode,selectLiveSlots,liveArchiveKey} from '../src/live-session.ts'
const base={edition:'WINTER 2027',stage:'upper',test:false,public:false,handles:['1','2'],host:'163292',startsAt:100,round:'F1'}
const s=createLiveSession(base)
assert.equal(canWatchLive(s,'3'),false)
assert.equal(canWatchLive(s,'1'),true)
assert.equal(canJoinLive(s,'1',99),false)
assert.equal(canJoinLive(s,'1',100),true)
assert.equal(createLiveSession({...base,stage:'group'}).mode,'replay')
assert.equal(requestReplayMode(s,'2',100).mode,'replay')
assert.throws(()=>requestReplayMode(s,'3',100))
assert.throws(()=>requestReplayMode({...s,scene:'gameplay'},'2',100))
const source={id:'a',handle:'1',kind:'replay',volume:1,muted:false,offsetMs:0}
const withSources={...s,sources:[source,{...source,id:'b',kind:'replay'}]}
assert.deepEqual(selectLiveSlots(withSources,['a']).slots,['a'])
assert.throws(()=>selectLiveSlots(withSources,['a','b']))
assert.throws(()=>selectLiveSlots(withSources,['missing']))
assert.notEqual(liveArchiveKey(s,'1'),liveArchiveKey({...s,test:true},'1'))
assert.equal(canWatchLive({...s,public:true}),true)
assert.equal(canWatchLive({...s,public:true,test:true}),false)
console.log('Live session rules passed')

assert.throws(()=>selectLiveSlots({...s,sources:[{...source,handle:'3'}]},['a']))
const replay={...requestReplayMode(s,'1',100),sources:[{...source,kind:'replay'}],slots:['a']}
assert.deepEqual(requestReplayMode(replay,'2',100).slots,['a'])

assert.throws(()=>selectLiveSlots({...s,sources:[{...source,kind:'screen'}]},['a']),/Invalid source/)
