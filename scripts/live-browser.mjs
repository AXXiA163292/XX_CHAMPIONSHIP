import {readFileSync} from 'node:fs'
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
 if(['/watch-runtime/index.js','/watch-runtime/index.bundle.js'].includes(u.pathname))return r.fulfill({contentType:'text/javascript',body:previewModule})
 if(u.searchParams.get('replay')==='manifest'){const manifest={replay:{configuration:'/test-options',data:'/test-replay'},bgm:'/test-track'};return r.fulfill({json:u.searchParams.has('handles')?Object.fromEntries(u.searchParams.get('handles').split(',').map(h=>[h,manifest])):manifest})}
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
 await v.waitForFunction(()=>programCanvas.isConnected&&state?.revision===1,null,{timeout:10000})
 await v.getByRole('button',{name:'Start live with sound'}).click()
 await v.getByRole('button',{name:'Fullscreen'}).click()
 const fillsScreen=()=>{
  const rect=programCanvas.getBoundingClientRect()
  return document.fullscreenElement===program&&Math.abs(rect.width-innerWidth)<1&&Math.abs(rect.height-innerHeight)<1&&Math.abs(rect.left)<1&&Math.abs(rect.top)<1
 }
 await v.waitForFunction(fillsScreen,null,{timeout:5000})
 const handles=Array.from({length:9},(_,i)=>String(i+1))
 const sources=handles.map(handle=>({handle,id:'replay:'+handle,kind:'replay',offsetMs:0,volume:1,muted:false}))
 Object.assign(state.session,{handles,displayNames:Object.fromEntries(handles.map(h=>[h,'Player '+h])),sources,slots:sources.slice(0,6).map(x=>x.id),scene:'gameplay',automatic:false})
 Object.assign(state,{revision:2,durationKnown:true,sceneStartedAt:Date.now(),replays:Object.fromEntries(handles.map(h=>[h,{}]))})
 state.timeline={positionMs:12000,playing:true,durationMs:90000,anchorMs:Date.now()}
 room.notifyRevision(state.revision,state)
 const ready=()=>{
  if(state?.session.scene!=='gameplay')return false
  const slots=rotatingSession(state.session).slots
  const target=rotatingSession(state.session,0,0,true).slots
  // Buffered and offscreen players need not be playing.
  if(new Set(slots).size!==6||slots.some((key,i)=>key!==target[i]))return false
  const visible=slots.map(key=>livePlayers.get(key))
  if(!visible.every(e=>e?.player&&!e.error&&!e.player.paused&&liveReplayCanvas(e)))return false
  return {times:visible.map(e=>e.player.currentTime),expected:(state.timeline.positionMs+Date.now()+liveClockOffset-state.timeline.anchorMs)/1000-4,canvas:programCanvas.isConnected,remote:!!remoteVideo.srcObject}
 }
 await Promise.all([s,v].map(async page=>{try{await page.waitForFunction(ready,null,{timeout:20000})}catch(e){console.log(await page.evaluate(()=>({studio,scene:state?.session.scene,revision:state?.revision,started:viewerStarted,players:[...livePlayers].map(([key,e])=>({key,status:e.status,error:e.error,paused:e.player?.paused}))})));throw e}}))
 await v.waitForFunction(fillsScreen,null,{timeout:5000})
 await v.getByRole('button',{name:'Fullscreen'}).click()
 await v.waitForFunction(()=>!document.fullscreenElement&&!program.classList.contains('live-wide'))
 const v2=await open('watch')
 await v2.getByRole('button',{name:/^Main Stage/}).click()
 for(const page of [s,v,v2]){
  const sample=await (await page.waitForFunction(ready,null,{timeout:20000})).jsonValue()
  assert.ok(sample.canvas)
  assert.ok(!sample.remote)
  assert.equal(sample.times.length,6)
  assert.ok(sample.times.every(t=>Math.abs(t-sample.expected)<1.5),JSON.stringify(sample))
 }
 assert.equal(await v2.evaluate(()=>programCanvas.height),1080)
 await v2.getByRole('button',{name:'Stages'}).click()
 await v2.getByRole('button',{name:/^Stage 2\b/}).click()
 await v2.waitForFunction(()=>{const slots=rotatingSession(state.session).slots;return slots.length===4&&slots.every(k=>livePlayers.get(k)?.player)&&livePlayers.size<=7},null,{timeout:20000})
 await v2.getByRole('button',{name:'Stages'}).click()
 await v2.getByRole('button',{name:'Focus Stage',exact:true}).click()
 assert.equal(await v2.locator('.focus-grid button').first().innerText(),'Player 1')
 await v2.locator('.focus-grid button').first().click()
 await v2.getByRole('button',{name:'Done (1/6)',exact:true}).click()
 await v2.waitForFunction(()=>{const slots=rotatingSession(state.session).slots;return slots.length===1&&slots.every(k=>livePlayers.get(k)?.player)&&livePlayers.size<=4},null,{timeout:20000})
 await s.waitForFunction(()=>!!programRecording,null,{timeout:10000})
 assert.equal(await s.evaluate(()=>programFailure),'')
 // Exercise the UI, persistence and playback, including the final chunk.
 await s.getByRole('button',{name:'Stop & save recording'}).click()
 await s.waitForFunction(()=>!recordingBusy&&!programRecording&&(recordingDownloads.length||programFailure))
 assert.equal(await s.evaluate(()=>programFailure),'')
 const sample=await s.evaluate(async()=>{
  const item=recordingDownloads.at(-1)
  const raw=await archiveChunks(item.chunkKey,item.mime)
  const blob=item.mime==='video/mp4'?await editableMp4(raw):raw
  const video=document.createElement('video')
  video.muted=true
  video.src=URL.createObjectURL(blob)
  try{
   await video.play()
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('No advancing video frames')),10000)
    video.ontimeupdate=()=>{if(video.currentTime>.2){clearTimeout(timer);resolve()}}
   })
   const tracks=video.captureStream().getTracks().map(t=>t.kind)
   return {type:await recordingFormat(blob),duration:video.duration,tracks,bytes:blob.size,width:video.videoWidth,height:video.videoHeight}
  }finally{video.pause();URL.revokeObjectURL(video.src)}
 })
 if(sample.type==='mp4')assert.ok(Number.isFinite(sample.duration)&&sample.duration>0)
 assert.deepEqual([sample.width,sample.height],[1920,1080])
 assert.ok(sample.tracks.includes('audio')&&sample.tracks.includes('video'),JSON.stringify(sample))
 const saved=s.waitForEvent('download')
 await s.getByRole('link',{name:/Download (MP4|WEBM)/}).first().click()
 const file=await saved
 assert.ok(file.suggestedFilename().endsWith('.'+sample.type))
 assert.equal(await file.failure(),null)
 console.log('Saved recording decoded',sample)
 // A short, silent WAV exercises chart export without external media.
 const wav=Buffer.alloc(44+32000)
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
 wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
 wav.write('data',36);wav.writeUInt32LE(wav.length-44,40)
 await s.route('**/*artworkPreview=*',r=>r.fulfill({contentType:'audio/wav',body:wav}))
 await s.route('**/*artworkJacket=*',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#05ffff"/></svg>'}))
 const reveal=await s.evaluate(async()=>{
  const tile=document.createElement('div'),caption=document.createElement('span')
  tile.append(caption);document.body.append(tile)
  await exportArtworkVideo('test',{index:4,label:'F5',chart:{ultimateSlot:5,title:'Test',difficulty:'MASTER',rating:33}},caption)
  const link=tile.querySelector('a')
  if(!link)throw Error(caption.textContent)
  const video=document.createElement('video'),canvas=document.createElement('canvas'),g=canvas.getContext('2d')
  video.src=link.href;video.muted=true
  const samples=[]
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Chart export did not play')),10000)
   video.ontimeupdate=()=>{g.drawImage(video,0,0,1,1);samples.push(g.getImageData(0,0,1,1).data.join(','))}
   video.onended=()=>{clearTimeout(timer);resolve()}
   video.play().catch(reject)
  })
  return {name:link.download,format:await recordingFormat(await (await fetch(link.href)).blob()),frames:new Set(samples).size}
 })
 assert.ok(['mp4','webm'].includes(reveal.format))
 assert.equal(reveal.name,'F5.'+reveal.format)
 assert.ok(reveal.frames>1,'Expected an animated chart reveal')
 console.log('Chart video played with changing frames',reveal)
 // Live card artwork must remain reachable from Users while Home is hidden.
 const picker=await browser.newPage({viewport:{width:376,height:740},hasTouch:true})
 const source=readFileSync(new URL('../src/frontend.ts',import.meta.url),'utf8')
 const fragment=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)))
 const dialogs=fragment('<dialog id="artEditor"','<main class="shell">')
 assert.ok(dialogs.includes('id="artCardBrowser"'))
 await picker.route('**/*',route=>route.fulfill({contentType:'text/html',body:
  '<meta name="viewport" content="width=device-width">'+dialogs+
  '<main hidden id="homePage"></main><dialog id="publicPlayer"></dialog><dialog data-user-edit><input value="draft"><button>Choose artwork</button></dialog>'}))
 await picker.goto('https://localhost/users')
 await picker.addScriptTag({content:[
  'const $=id=>document.getElementById(id),profilePath=()=>false,setPage=()=>{},loadArtCards=()=>{};let artManagedOwner,artAvatarMode;',
  fragment('var dialogs=Array.from','function buildWatermark'),
  fragment('function openManagedArt','function updateArtPreview'),
  fragment("$('closeArtCards').onclick=","$('artCardBrowser').addEventListener"),
  fragment("$('cancelArt').onclick=",'async function updateArt'),
  "document.querySelector('[data-user-edit]').id='edit';document.querySelector('#edit button').onclick=()=>openManagedArt({});$('edit').showModal()"
 ].join('\n')})
 for(const action of ['close','back','editor']){
  await picker.getByText('Choose artwork').tap()
  await picker.locator('#artCardBrowser').waitFor({state:'visible',timeout:3000})
  if(action==='close')await picker.locator('#closeArtCards').tap()
  if(action==='back')await picker.goBack()
  if(action==='editor'){
   await picker.evaluate(()=>document.getElementById('artEditor').showModal())
   await picker.locator('#cancelArt').tap()
  }
  await picker.waitForFunction(()=>!history.state?.xxDialogs?.length&&document.querySelectorAll('dialog[open]').length===1)
  await picker.locator('#edit input').tap()
  assert.equal(await picker.locator('#edit input').inputValue(),'draft')
 }
 await picker.close()
 assert.deepEqual(errors,[])
 console.log('Six visible replays from a nine-player pool, synchronized late join and Studio recording passed')
}finally{await browser.close();clearInterval(room.timer)}
