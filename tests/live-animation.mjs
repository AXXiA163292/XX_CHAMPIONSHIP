import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {liveProgramOutputScript as script} from '../src/live-program-output.ts'
import {resultsDuration,LIVE_REPLAY_PREROLL_MS} from '../src/live-timeline.ts'

function frame(){
 const calls=[],stack=[]
 const ctx=new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()}},{
  get(target,key){
   if(key in target)return target[key]
   return (...args)=>{calls.push({key,args,alpha:target.globalAlpha});return {addColorStop(){}}}
  }
 })
 return {ctx,calls}
}
test('white frame precedes outward gameplay tiles',()=>{
 const draw=runInNewContext(script.slice(script.indexOf('function gameplayReveal'),script.indexOf('function sceneCut'))+';gameplayReveal',{previousFrame:{}})
 const at=ms=>{const {ctx,calls}=frame();draw(ctx,ms,'#abcdff');return calls}
 assert.equal(at(120).find(c=>c.key==='fillRect').alpha,.5)
 assert.equal(at(240).filter(c=>c.key==='fillRect').length,16*9)
 const tiles=at(510).filter(c=>c.key==='fillRect');const center=tiles.find(c=>c.args[0]===560&&c.args[1]===320),edge=tiles.find(c=>c.args[0]===0&&c.args[1]===0)
 assert.ok(center.alpha<edge.alpha)
 const later=at(760).filter(c=>c.key==='fillRect')
 assert.equal(later.length,16*9)
 assert.ok(later.every((c,i)=>c.alpha<=tiles[i].alpha))
 assert.equal(at(1100).length,0)
})
test('difficulty backing slides from cover before the delayed replay reveal',()=>{
 const timeline={durationMs:120000,playing:false}
 const draw=runInNewContext(script.slice(script.indexOf('function replayOverlay'),script.indexOf('function renderProgramFrame'))+';replayOverlay',{
  state:{timeline,music:{difficulty:'MASTER'}},liveClockOffset:0,calmMotion:{matches:false},liveReplayCanvas:()=>null,
  livePlayers:new Map(),difficultyColor:()=>'',programJacket:null,imageCard(){},ptext(){},chartCredit(){}
 })
 function at(ms){
  timeline.positionMs=ms-LIVE_REPLAY_PREROLL_MS
  const {ctx,calls}=frame();draw(ctx,{},0,0,1000,600,'#fff')
  return calls.filter(c=>c.key==='fillRect').at(-1)
 }
 assert.equal(at(1050).args[0],75)
 assert.ok(at(1400).args[0]<75&&at(1400).args[0]>at(1900).args[0])
 assert.equal(at(4100).alpha,1)
 assert.ok(at(4600).alpha<1)
 assert.equal(at(5200),undefined)
})
test('both All Perfect outlines fade while central text stays visible',()=>{
 const draw=runInNewContext(script.slice(script.indexOf('function replayTitleCard'),script.indexOf('function replayOverlay'))+';replayTitleCard',{calmMotion:{matches:false}})
 function at(p){const {ctx,calls}=frame();draw(ctx,0,0,640,360,'ALL PERFECT','#fff','#fff',p);return calls}
 assert.equal(at(.3).filter(c=>c.key==='strokeText'&&c.alpha>0).length,2)
 assert.equal(at(.45).filter(c=>c.key==='strokeText'&&c.alpha>0).length,0)
 assert.equal(at(.45).find(c=>c.key==='fillText').alpha,1)
})

test('standings shuffle in lineup order and lock together on broadcast time',()=>{
 const labels=[]
 const draw=runInNewContext(script.slice(script.indexOf('function standingsRoll'),script.indexOf('function renderProgramFrame'))+';standingsIntro',{
  surface(){},roundRect(){},playerBadge(){},drawStandingArt(){return false},livePortrait(){},playerName:h=>h,ptext:(_,label,x,y,size,color)=>labels.push([label,color])
 })
 const players=[{handle:'B',pp:12647},{handle:'A',pp:80}]
 function at(ms){labels.length=0;draw(frame().ctx,players,['A','B'],ms,'#fff');return labels.slice()}
 const text=ms=>at(ms).map(([v])=>v).join('')
 assert.equal(text(499),'A00000B00000')
 assert.notDeepEqual(at(500),at(565))
 assert.deepEqual(at(1200),at(1200))
 assert.notDeepEqual(at(4999),at(5000))
 assert.equal(text(5000),'A00080B12647')
 assert.deepEqual(at(5000).slice(1,6).map(v=>v[1]),['#a1a1aa','#a1a1aa','#a1a1aa','#f5b5d8','#f5b5d8'])
 assert.deepEqual(at(7950),at(5000))
 assert.equal(players[0].handle,'B')
})

test('each results page gets reading time',()=>{
 assert.deepEqual([1,6,7,12,13,60].map(resultsDuration),[15000,15000,24000,24000,36000,120000])
})

test('stage selection only changes gameplay and rotations cut directly',()=>{
 assert.ok(!script.includes('gridShutter'))
 assert.ok(!script.includes('branchView'))
 assert.ok(script.includes("typeof rotatingSession==='function'?rotatingSession(s):s"))
})
test('persistent 150 ms replay drift is corrected while a single slow frame is ignored',async()=>{
 const {liveRendererScript}=await import('../src/live-renderer.ts')
 let now=0
 const player={duration:90,currentTime:3.85,paused:false,seek:async t=>{player.currentTime=t}}
 const livePlayers=new Map([['a',{player,lastAnchor:0,lastPosition:0,lastOffset:0,lastPlaying:true}]])
 const sync=runInNewContext(liveRendererScript.slice(liveRendererScript.indexOf('async function syncLiveReplay'))+';syncLiveReplay',{livePlayers,liveClockOffset:0,Date:{now:()=>now},performance:{now:()=>now}})
 const tick=()=>sync('a',{positionMs:0,anchorMs:0,playing:true},{offsetMs:0})
 await tick()
 assert.equal(player.currentTime,3.85)
 now=250;player.currentTime=4.10
 await tick()
 assert.equal(player.currentTime,4.25)
})

test('KINGWORLD modified speeds are excluded from Live',async()=>{
 const {liveLeaderboardSpeed}=await import('../src/score-import.ts')
 assert.deepEqual(['P | 948985 | 1.05x','P | 988573 | 1.1x','AP | 1000000','P | 940000 | 1.00x'].map(value=>liveLeaderboardSpeed({value})),[1.05,1.1,1,1])
})

test('short replays seek to their own final frame once and restart on director seek',async()=>{
 const {liveRendererScript}=await import('../src/live-renderer.ts')
 let now=0
 const seeks=[]
 const player={duration:10,currentTime:9.99,paused:false,pause(){this.paused=true},play(){this.paused=false},seek:async t=>{seeks.push(t);player.currentTime=t}}
 const livePlayers=new Map([['a',{player,startTime:-4}]])
 const sync=runInNewContext(liveRendererScript.slice(liveRendererScript.indexOf('async function syncLiveReplay'))+';syncLiveReplay',{livePlayers,liveClockOffset:0,Date:{now:()=>now},performance:{now:()=>now}})
 const timeline={positionMs:0,anchorMs:0,playing:true}
 now=10000;await sync('a',timeline,{offsetMs:0})
 now=12000;await sync('a',timeline,{offsetMs:0})
 assert.deepEqual(seeks,[10])
 assert.equal(player.currentTime,10)
 assert.equal(player.paused,true)
 await sync('a',{positionMs:5000,anchorMs:now,playing:true},{offsetMs:0})
 assert.equal(player.currentTime,5)
 assert.equal(player.paused,false)
})
test('broadcast panels use rounded solid outlines and preserve full replay frames',()=>{
 assert.ok(!script.includes('function spectrum('))
 assert.ok(!script.includes('function mark('))
 assert.ok(!script.includes('function drawFinishedReplay('))
 assert.ok(!script.includes('presentation.theme'))
 assert.ok(script.includes("ctx.drawImage(im,x,y,rw,rh)"))
 assert.ok(script.includes("if(!replayFinished(livePlayers.get(source.id)))return"))
})

test('positive replay offsets cannot start a player during the intro',async()=>{
 const {liveRendererScript}=await import('../src/live-renderer.ts')
 let now=0
 const player={duration:90,currentTime:-4,paused:true,seek:async t=>{player.currentTime=t},play(){player.paused=false}}
 const livePlayers=new Map([['a',{player,startTime:-4}]])
 const sync=runInNewContext(liveRendererScript.slice(liveRendererScript.indexOf('async function syncLiveReplay'))+';syncLiveReplay',{livePlayers,liveClockOffset:0,Date:{now:()=>now},performance:{now:()=>now}})
 const tick=()=>sync('a',{positionMs:-8000,anchorMs:0,playing:true},{offsetMs:250})
 for(now of [0,4000,7999]){await tick();assert.equal(player.paused,true);assert.equal(player.currentTime,-4)}
 now=8000;await tick();assert.equal(player.paused,false);assert.equal(player.currentTime,.25)
})
