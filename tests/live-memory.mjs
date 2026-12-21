import {livePage} from '../src/live-page.ts'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const html=livePage(true)
for(const height of [720,900])for(const count of [7,10,35,48,49,50]){
 const sources=Array.from({length:count},(_,i)=>({id:String(i),handle:String(i),kind:'replay'}))
 const session={scene:'new-music',sources,handles:sources.map(x=>x.id),slots:[]}
 const state={session,timeline:{durationMs:100000,positionMs:0},results:sources.map((x,i)=>({...x,pp:count-i}))}
 const livePlayers=new Map()
 const api=runInNewContext(html.slice(html.indexOf('function rotationPool'),html.indexOf('function hasOpeningReplay'))+';({syncSourceHosts,refreshRotation,rotatingSession})',{
  state,programCanvas:{height},studio:true,livePlayers,sourceHosts:new Map(),sourceLayer:{append(){}},id:{},node:()=>({dataset:{},style:{},remove(){}}),
  programMusicKey:()=> '0',disposeLivePlayer:k=>livePlayers.delete(k),
  mountLiveReplay(k,h,id,handle,force,round,standby){
   assert.equal(h.style.width,height===900?'352px':'288px')
   if(!livePlayers.has(k))livePlayers.set(k,{})
   if(!standby)livePlayers.get(k).activated=true
  }
 })
 api.syncSourceHosts(session)
 assert.equal(livePlayers.size,6)
 for(const e of livePlayers.values())e.player=true
 state.results.forEach((r,i)=>r.pp=i)
 session.scene='gameplay'
 const seen=new Set()
 for(let step=0;step<10;step+=count===49&&(step===5||step===5.5) ? 0.5 : 1){
  state.timeline.positionMs=step*10000
  for(let tick=0;tick<14;tick++){
   api.refreshRotation()
   const active=[...livePlayers.values()].filter(e=>e.activated)
   assert.ok(active.length<=8,active.length)
   const slots=api.rotatingSession(session).slots
   assert.equal(new Set(slots).size,6)
   assert.deepEqual(slots,api.rotatingSession(session,0,0,true).slots)
   assert.ok(slots.every(k=>livePlayers.get(k)?.activated))
   if(tick>0)assert.ok(slots.every(k=>livePlayers.get(k)?.player))
   for(const e of active){e.player=true;e.lastAnchor=0}
  }
  const slots=api.rotatingSession(session).slots
  assert.deepEqual(slots,api.rotatingSession(session,0,0,true).slots)
  if(step>=6)assert.ok(+slots[4]>=count-3||+slots[1]>=count-3)
  slots.forEach(k=>seen.add(k))
 }
 assert.equal(seen.size,count)
}
