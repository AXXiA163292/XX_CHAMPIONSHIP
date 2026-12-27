import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {liveTransportScript as transport} from '../src/live-transport.ts'
import {liveProgramOutputScript as program} from '../src/live-program-output.ts'
import {livePage} from '../src/live-page.ts'

const controls=runInNewContext(transport.slice(transport.indexOf('const videoProfiles'),transport.indexOf('let stopTransport'))+';({liveVideoLimits,observePressure,configureSender})')
test('share upload across senders and reduce only the constrained stream',()=>{
 const {liveVideoLimits:limits,observePressure:observe}=controls
 const busy={pressure:0,bad:0,good:0},healthy={...busy}
 assert.equal(limits(1,0,720).scaleResolutionDownBy,1)
 for(const n of [1,2,3,4,6,9,12]){
  const p=limits(n,0,1080)
  assert.ok((p.maxBitrate+100000)*n<=6000000)
  assert.ok(p.maxFramerate<=30)
  assert.ok(p.scaleResolutionDownBy>=1)
 }
 observe(busy,'cpu')
 assert.equal(busy.pressure,0)
 observe(busy,'bandwidth')
 assert.ok(limits(2,busy.pressure,720).maxBitrate<limits(2,healthy.pressure,720).maxBitrate)
 for(let i=0;i<4;i++)observe(busy,'none')
 assert.equal(busy.pressure,1)
 observe(busy,'none')
 assert.equal(busy.pressure,0)
})
test('unsupported encoder preferences fall back without restarting media',async()=>{
 const applied=[]
 const sender={track:{kind:'video'},getParameters:()=>({encodings:[{}]}),setParameters:async p=>{
  if(p.degradationPreference)throw Error('unsupported')
  applied.push(p.encodings[0].maxBitrate)
 }}
 assert.ok(await controls.configureSender(sender,controls.liveVideoLimits(1,0,720)))
 assert.deepEqual(applied,[2600000])
 assert.equal(await controls.configureSender({},{}),false)
})


test('late arrivals do not switch the music and a failed player can be replaced',()=>{
 const livePlayers=new Map()
 const available=()=>({files:{bgm:'same-song'},player:{},ownsMusic:true})
 const state={standings:[{handle:'b'}],session:{sources:['a','b','c'].map(id=>({id,handle:id,kind:'replay'}))}}
 const source=runInNewContext(program.slice(program.indexOf('let musicSource='),program.indexOf('function syncFallbackSong'))+';programMusicKey',{livePlayers,state})
 const s={scene:'gameplay',mode:'replay',slots:['a','b','c']}
 livePlayers.set('b',available())
 assert.equal(source(s),'b')
 livePlayers.set('a',{...available(),ownsMusic:false})
 assert.equal(source(s),'b')
 livePlayers.get('b').error='failed'
 assert.equal(source(s),'a')
 assert.equal(source({...s,scene:'results'}),null)
})
test('fallback audio corrects drift without seeking except for a timeline jump',()=>{
 const sync=runInNewContext(program.slice(program.indexOf('function syncFallbackSong'),program.indexOf('function updateProgramAudio'))+';syncFallbackSong')
 const audio={paused:false,readyState:4,currentTime:8.6,duration:150,playbackRate:1}
 const entry={audio,anchor:1000,position:0}
 sync(entry,{playing:true,anchorMs:1000,positionMs:0},10000)
 assert.equal(audio.currentTime,8.6)
 assert.ok(audio.playbackRate>1&&audio.playbackRate<=1.03)
 sync(entry,{playing:true,anchorMs:10000,positionMs:45000},10000)
 assert.equal(audio.currentTime,45)
 assert.equal(audio.playbackRate,1)
})
test('stills cost fewer draws, transitions and playback retain their cadence',()=>{
 const period=runInNewContext(program.slice(program.indexOf('function framePeriod'),program.indexOf('let nextFrameAt'))+';framePeriod')
 assert.equal(period('gameplay',30000,false,60),1000/60)
 assert.equal(period('new-music',300,false,30),250)
 assert.equal(period('new-music',300,true,30),1000/30)
 assert.equal(period('results',12200,false,30),1000/30)
 assert.equal(period('results',5000,false,30),250)
 assert.equal(period('results',5000,false,30,true),1000/15)
 assert.equal(period('gameplay',5000,false,60,true),1000/60)
 assert.ok(livePage(false).includes('rel="modulepreload" href="/watch-runtime/index.bundle.js"'))
})
test('a clock-only poll neither rebuilds the scene nor overwrites a newer command',()=>{
 const html=livePage(true)
 const state={revision:12,session:{scene:'gameplay'}}
 const receive=runInNewContext(html.slice(html.indexOf('function applyStudioState'),html.indexOf('let refreshFlight='))+';applyStudioState',{generation:2,state})
 receive({revision:12,replayStartAt:123},2)
 receive({revision:11,replayStartAt:7},2)
 receive({revision:12,replayStartAt:5},1)
 assert.equal(state.session.scene,'gameplay')
 assert.equal(state.replayStartAt,123)
})
