import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {LiveRoom} from '../src/live-room.ts'
import {livePage} from '../src/live-page.ts'
import {createLiveSession} from '../src/live-session.ts'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
const ctx=await browser.newContext()
const room=new LiveRoom()
const errors=[]
// Feed the real Live page repeatable moving sources and Web Audio. No accounts,
// external leaderboard or copyrighted replay files are needed on the runner.
const previewModule=`
export async function mountWatchPreview(host){
 const canvas=document.createElement('canvas')
 host.append(canvas)
 canvas.width=host.clientWidth;canvas.height=host.clientHeight
 const g=canvas.getContext('2d'),n=Number(host.dataset.replayKey.split(':')[1])
 const context=new AudioContext(),gain=context.createGain(),tone=context.createOscillator()
 gain.gain.value=0;gain.connect(context.destination)
 tone.frequency.value=400+n*25;tone.connect(gain);tone.start()
 let base=0,stamp=0,paused=true,frame
 const player={
  isReplay:true,canvas,audio:{context,gain},minTime:-4,duration:90000/1000,sfxVolume:0,
  get bgmVolume(){return gain.gain.value},set bgmVolume(v){gain.gain.value=v},
  get currentTime(){return base+(paused?0:(performance.now()-stamp)/1000)},
  get paused(){return paused},
  play(){stamp=performance.now();paused=false;return context.resume()},
  pause(){base=this.currentTime;paused=true},
  seek(position){base=position;stamp=performance.now()},
  dispose(){cancelAnimationFrame(frame);tone.stop();context.close()}
 }
 function draw(){
  const t=player.currentTime,w=canvas.width,h=canvas.height
  g.fillStyle='hsl('+n*50+' 40% 24%)';g.fillRect(0,0,w,h)
  for(let i=0;i<60;i++){
   g.fillStyle=i%3?'white':'gold'
   g.fillRect(i%10*w/10,((i*37+t*200+1000)%h),w/12,5)
  }
  frame=requestAnimationFrame(draw)
 }
 draw()
 return player
}
`

const state={session:createLiveSession({host:'1',handles:[],stage:'group',group:'A',edition:'W27',test:true,round:'G1',startsAt:Date.now()+60000}),timeline:{playing:false,positionMs:0,anchorMs:0},revision:1,roundCount:6,replays:{},standings:[],results:[]}
await ctx.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.pathname==='/live')return r.fulfill({contentType:'text/html',body:livePage(u.searchParams.has('studio'))})
 if(u.pathname==='/watch-runtime/index.js')return r.fulfill({contentType:'text/javascript',body:previewModule})
 if(u.searchParams.get('replay')==='manifest')return r.fulfill({json:{replay:{configuration:'/test-options',data:'/test-replay'},bgm:'/test-track'}})
 if(u.pathname==='/test-options')return r.fulfill({json:{optionNames:[],options:[]}})
 if(u.pathname==='/test-replay')return r.fulfill({body:'mock'})
 if(u.pathname.startsWith('/api/'))return r.fulfill({json:{events:[],editions:[],state,serverTime:Date.now()}})
 return r.abort()
})
await ctx.routeWebSocket('**/*',ws=>{
 const u=new URL(ws.url())
 const socket=new EventTarget()
 socket.send=data=>ws.send(data)
 socket.close=()=>ws.close()
 ws.onMessage(data=>socket.dispatchEvent(new MessageEvent('message',{data})))
 ws.onClose(()=>socket.dispatchEvent(new Event('close')))
 room.connect(socket,u.searchParams.get('guest'),u.searchParams.get('signal')==='studio',[],u.searchParams.get('resume')||'')
})
async function open(role){
 const p=await ctx.newPage()
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,240))})
 await p.goto('https://localhost/live?id=test&'+role+'=1')
 return p
}
try{
 const s=await open('studio')
 const v=await open('watch')
 await s.waitForFunction(()=>!!programStream,null,{timeout:10000})
 console.log(await s.evaluate(()=>[status.textContent,!!programStream,programFailure]))
 await s.evaluate(()=>{const osc=programAudio.createOscillator();osc.connect(programMix);osc.start();window.initialTone=osc})
 await v.waitForFunction(()=>remoteVideo.videoWidth>0&&!remoteVideo.paused,null,{timeout:6000})
 await v.evaluate(()=>{
  const ctx=new AudioContext(),meter=ctx.createAnalyser()
  ctx.createMediaStreamSource(remoteVideo.srcObject).connect(meter)
  window.signalMeter=meter
 })
 await v.waitForFunction(()=>{
  const samples=new Uint8Array(signalMeter.frequencyBinCount)
  signalMeter.getByteFrequencyData(samples)
  return Math.max(...samples)>50
 },null,{timeout:10000})
 await s.waitForFunction(()=>audience.value==='1')
 console.log(await v.evaluate(()=>[remoteVideo.videoWidth,remoteVideo.currentTime,remoteVideo.srcObject.getTracks().map(t=>[t.kind,t.muted]),remoteVideo.webkitAudioDecodedByteCount]))
 console.log('audience',await s.locator('#audience').innerText())
 const v2=await open('watch')
 await v2.waitForFunction(()=>remoteVideo.videoWidth>0&&!remoteVideo.paused)
 assert.equal(room.members.size,3)
 assert.equal(room.count(),1)
 console.log('duplicate tabs',room.members.size,room.count())
 // Start six simultaneous sources. Go through the same manifest, mount, canvas,
 // recording, mixing and transport paths as a normal round.
 const handles=['1','2','3','4','5','6']
 const sources=handles.map(handle=>({handle,id:'replay:'+handle,kind:'replay',offsetMs:0,volume:1,muted:false}))
 Object.assign(state.session,{handles,sources,slots:sources.map(x=>x.id),scene:'gameplay',automatic:false})
 Object.assign(state,{revision:2,durationKnown:true,sceneStartedAt:Date.now(),replays:Object.fromEntries(handles.map(h=>[h,{}]))})
 state.timeline={positionMs:-6000,playing:true,durationMs:90000,anchorMs:Date.now()}
 await s.evaluate(()=>refresh(generation))
 await s.waitForFunction(()=>livePlayers.size===6&&[...livePlayers.values()].every(e=>e.player&&!e.player.paused)&&programRecording,null,{timeout:15000})
 await s.evaluate(()=>window.initialTone.stop())
 assert.equal(await s.evaluate(()=>programReplayInputs.size),1)
 await v.waitForTimeout(4200)
 await v.waitForFunction(()=>remoteVideo.readyState>=2&&remoteVideo.videoWidth>0)
 await v.evaluate(()=>{
  const m=window.metrics={stream:remoteVideo.srcObject,frames:0,gap:0,silence:0,first:performance.now()}
  let lastFrame=m.first,lastSignal=m.first
  function frame(now){
   m.frames++
   m.gap=Math.max(m.gap,now-lastFrame);lastFrame=now
   remoteVideo.requestVideoFrameCallback(frame)
  }
  remoteVideo.requestVideoFrameCallback(frame)
  const data=new Uint8Array(signalMeter.frequencyBinCount)
  m.timer=setInterval(()=>{
   signalMeter.getByteFrequencyData(data)
   if(Math.max(...data)>50)lastSignal=performance.now()
   m.silence=Math.max(m.silence,performance.now()-lastSignal)
  },100)
 })
 const publisher=room.publisher
 const viewer=[...room.members.keys()].find(id=>id!==publisher)
 for(const id of [publisher,viewer]){
  const before=room.members.get(id).socket
  await before.close()
  for(let i=0;i<30&&(!room.members.get(id)?.socket||room.members.get(id).socket===before);i++)await v.waitForTimeout(200)
  assert.ok(room.members.get(id)?.socket&&room.members.get(id).socket!==before,'control socket did not resume')
  await v.waitForTimeout(1500)
 }
 const sample=await v.evaluate(()=>{
  const m=window.metrics
  clearInterval(m.timer)
  return {sameStream:m.stream===remoteVideo.srcObject,frames:m.frames,elapsedMs:Math.round(performance.now()-m.first),maxFrameGapMs:Math.round(m.gap),maxSilenceMs:Math.round(m.silence)}
 })
 console.log('Six-panel simulated round with recording and two viewers',JSON.stringify(sample))
 assert.ok(sample.sameStream&&sample.frames>10)
 assert.ok(sample.maxFrameGapMs<2000&&sample.maxSilenceMs<1500)
 assert.equal(await s.evaluate(()=>programFailure),'')
 assert.equal(room.count(),1)
 assert.equal(room.members.size,3)
 assert.deepEqual(errors,[])
 await v.close()
 await v2.close()
 await s.waitForFunction(()=>audience.value==='0')
 console.log('remaining',room.count())
}finally{await browser.close();clearInterval(room.timer)}
