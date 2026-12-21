import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {liveProgramOutputScript as script} from '../src/live-program-output.ts'
import {LIVE_REPLAY_PREROLL_MS} from '../src/live-timeline.ts'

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
 assert.equal(at(75).find(c=>c.key==='fillRect').alpha,.5)
 assert.equal(at(150).filter(c=>c.key==='fillRect').length,16*9)
 const tiles=at(260).filter(c=>c.key==='fillRect');const center=tiles.find(c=>c.args[0]===560&&c.args[1]===320),edge=tiles.find(c=>c.args[0]===0&&c.args[1]===0)
 assert.ok(center.alpha<edge.alpha)
 const later=at(350).filter(c=>c.key==='fillRect')
 assert.equal(later.length,16*9)
 assert.ok(later.every((c,i)=>c.alpha<=tiles[i].alpha))
 assert.equal(at(500).length,0)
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
  surface(){},roundRect(){},playerBadge(){},livePortrait(){},playerName:h=>h,ptext:(_,label)=>labels.push(label)
 })
 const players=[{handle:'B',pp:4880},{handle:'A',pp:4876}]
 function at(ms){labels.length=0;draw(frame().ctx,players,['A','B'],ms,'#fff');return labels.slice()}
 assert.deepEqual(at(499),['A','','B',''])
 assert.notDeepEqual(at(500),at(565))
 assert.deepEqual(at(1200),at(1200))
 assert.notDeepEqual(at(2599),at(2600))
 assert.deepEqual(at(2600),['A','4876','B','4880'])
 assert.deepEqual(at(3950),at(2600))
 assert.equal(players[0].handle,'B')
})
