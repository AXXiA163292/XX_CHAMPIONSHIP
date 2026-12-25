import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'
import {livePage} from '../src/live-page.ts'
import {liveProgramOutputScript as program} from '../src/live-program-output.ts'

const html=livePage(true)
test('Live controls and silent player lineup',()=>{
 assert.ok(html.includes('id="clearPools"'))
 assert.ok(program.includes("if(s.scene==='delay-wait'){drawLineup("))
 assert.ok(!program.includes('playCue('))
 for(const mode of [true,false])for(const x of livePage(mode).matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(x[1])
})
test('grids cut at each tenth, with shuffled seats, full coverage and a final top six',()=>{
 for(let count=7;count<=50;count++){
  const sources=Array.from({length:count},(_,i)=>({id:'replay:'+i,kind:'replay',handle:String(i)}))
  const session={scene:'gameplay',stage:'upper',edition:'W27',round:'F1',sources,handles:sources.map(x=>x.handle)}
  const timeline={durationMs:100000,anchorMs:0,positionMs:0,playing:true}
  const state={session,timeline,results:sources.map((x,i)=>({handle:x.handle,pp:count-i}))}
  let clock=0
  const rotate=vm.runInNewContext(html.slice(html.indexOf('function rotationPool'),html.indexOf('let rotationKey'))+';rotatingSession',{state,Date:{now:()=>clock},liveClockOffset:0})
  const grids=[]
  for(let i=0;i<10;i++){
   clock=i*10000
   const slots=rotate(session).slots
   assert.equal(new Set(slots).size,6)
   grids.push([...slots])
   clock+=9999
   assert.deepEqual([...rotate(session).slots],grids[i])
   if(i<9)assert.deepEqual([...rotate(session,1).slots],[...rotate(session,0,1).slots])
  }
  assert.equal(new Set(grids.flat()).size,count)
  assert.deepEqual(grids[9].slice().sort(),sources.slice(0,6).map(x=>x.id).sort())
  assert.ok(grids.slice(6).some(grid=>grid[1]!==grids[6][1]||grid[4]!==grids[6][4]))
  timeline.playing=false;timeline.positionMs=20500
  assert.deepEqual([...rotate(session,1400).slots],grids[2])
 }
})
test('director and viewer start at zero after decode and recover after suspension',async()=>{
 for(const studio of [true,false]){
  let clock=studio?1000:22200,loads=0
  const starts=[],stops=[]
  const context={state:'running',currentTime:0,destination:{},decodeAudioData:async()=>{clock+=300;return {duration:40}},
   createGain:()=>({gain:{},connect(){},disconnect(){}}),
   createBufferSource:()=>({connect(){},disconnect(){},start:(at,offset)=>starts.push(offset),stop:()=>stops.push(true)})}
  const state={sceneStartedAt:1000,session:{stage:'upper',round:'F1',scene:'new-music',musicVolume:1},music:{previewUrl:'clip'}}
  const sync=vm.runInNewContext(program.slice(program.indexOf('let soundEnabled='),program.indexOf('function updateProgramAudio()'))+';syncPreviewBuffer',{
   state,studio,viewerStarted:true,programAudio:studio?context:null,programMix:{},previewContext:studio?null:context,id:{value:'id'},AbortController,liveClockOffset:100,Date:{now:()=>clock},
   programSong:null,window:{AudioContext:true},programAsset:field=>'/'+field,updateProgramAudio:()=>sync(),fetch:async url=>{loads++;return {ok:url==='/preview',arrayBuffer:async()=>new ArrayBuffer(8)}}
  })
  sync();await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(starts,[0])
  clock+=500;context.currentTime+=.5;sync();sync()
  assert.equal(starts.length,1)
  context.state='suspended';sync();clock+=1000;context.state='running';sync()
  assert.equal(starts.at(-1),0)
  assert.equal(loads,2)
  state.session.scene='gameplay';sync();assert.equal(stops.length,2)
 }
})

test('viewer branches balance numeric handles and isolate a single replay',()=>{
 const api=vm.runInNewContext(html.slice(html.indexOf('function rotationPool'),html.indexOf('let rotationKey'))+';({branchRoster,branchGroups,select:(s,c)=>{branchChoice=c;return branchSession(s)}})')
 for(let count=7;count<=50;count++){
  const handles=Array.from({length:count},(_,i)=>String(i+1))
  const s={handles:handles.slice().reverse(),sources:handles.map(handle=>({id:'r'+handle,kind:'replay',handle}))}
  const groups=api.branchGroups(api.branchRoster(s))
  assert.deepEqual([...groups.flat()],handles)
  assert.ok(groups[0].length<=6&&groups[0].length-groups.at(-1).length<=1)
  if(count===15)assert.deepEqual([...groups].map(g=>g.length),[5,5,5])
  assert.deepEqual([...api.select(s,{user:'7'}).slots],['r7'])
  assert.deepEqual([...api.select(s,{index:1}).handles],[...groups[1]])
  assert.equal(api.select(s,null),s)
 }
})
