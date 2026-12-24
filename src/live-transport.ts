export const liveTransportScript=String.raw`
const remoteVideo=document.createElement('video'), audience=document.getElementById('audience')
remoteVideo.playsInline=true
remoteVideo.autoplay=true
remoteVideo.style.cssText='display:block;width:100%;height:100%;object-fit:contain;background:black'
const playLive=node('button','Tap to play with sound')
playLive.hidden=true
playLive.onclick=()=>remoteVideo.play().catch(e=>status.textContent=e.message)
const resumeSound=node('button','Tap to start broadcast audio')
resumeSound.hidden=true
if(studio){
 document.querySelector('.live-header').append(resumeSound)
 resumeSound.onclick=()=>programAudio?.resume()
 setInterval(()=>{
  resumeSound.hidden=!programAudio||programAudio.state==='running'&&!introBlocked
 },500)
}
// Each viewer has a separate encoder and shares the same Studio uplink.
// Keep the recording at the chosen dimensions; adjust the RTP senders only.
const videoProfiles=[
 {height:720,fps:30,bps:2600000},
 {height:540,fps:30,bps:1550000},
 {height:360,fps:24,bps:850000},
 {height:270,fps:20,bps:450000}
]
function liveVideoLimits(viewers,pressure,height){
 const share=Math.max(200000,Math.floor(6000000/Math.max(1,viewers))-100000)
 const base=videoProfiles.findIndex(p=>p.bps<=share)
 const index=base<0?videoProfiles.length-1:Math.min(videoProfiles.length-1,base+pressure)
 const profile=videoProfiles[index]
 return {maxBitrate:Math.min(share,profile.bps),maxFramerate:profile.fps,scaleResolutionDownBy:Math.max(1,height/profile.height)}
}
async function configureSender(sender,settings){
 if(!sender?.getParameters||!sender.setParameters)return false
 try{
  const parameters=sender.getParameters()
  if(parameters.encodings?.length!==1)return false
  Object.assign(parameters.encodings[0],settings)
  if(sender.track?.kind==='video')parameters.degradationPreference='maintain-framerate'
  await sender.setParameters(parameters)
  return true
 }catch{
  // Older WebViews may accept only the bitrate limit.
  if(!settings.maxBitrate)return false
  try{
   const parameters=sender.getParameters()
   parameters.encodings[0].maxBitrate=settings.maxBitrate
   await sender.setParameters(parameters)
   return true
  }catch{return false}
 }
}
function observePressure(entry,reason){
 // Two consecutive constrained samples to reduce quality, five good ones to recover.
 if(reason==='cpu'||reason==='bandwidth'){
  entry.good=0
  if(++entry.bad>=2){entry.bad=0;entry.pressure=Math.min(videoProfiles.length-1,entry.pressure+1)}
 }else if(reason==='none'){
  entry.bad=0
  if(++entry.good>=5){entry.good=0;entry.pressure=Math.max(0,entry.pressure-1)}
 }
}
let stopTransport=null,replacedShow='',stateSocketSeen=0
function stateSocketMessage(msg){
 stateSocketSeen=Date.now()
 if(msg.state?.session&&state&&msg.state.revision>state.revision){
 const next=msg.state;const changed=next.session.round!==state.session.round||next.session.stage!==state.session.stage||next.session.group!==state.session.group;
 if(!changed){next.originalStartAt=state.originalStartAt;next.originalEndAt=state.originalEndAt;next.replayStartAt=state.replayStartAt;applyStudioState(next,generation);return}
 }
 if(msg.iceServers||Number.isFinite(msg.stateRevision)&&(!state||msg.stateRevision>state.revision||msg.stateRevision<0))queueLiveRefresh()
}
function startLocalPresence(){
 if(stopTransport)return
 const endpoint=new URL('/api/live/state',location.href);endpoint.protocol=location.protocol==='https:'?'wss:':'ws:'
 let guest=crypto.randomUUID();try{guest=localStorage.xxLiveGuest||guest;localStorage.xxLiveGuest=guest}catch{}
 endpoint.search=new URLSearchParams({id:id.value,signal:studio?'studio':'viewer',guest})
 let socket,timer,retry,stopped=false,token='',backoff=1000
 const send=data=>{if(socket?.readyState===1)socket.send(JSON.stringify(data))}
 const ping=()=>send({ping:true,playing:!studio&&viewerStarted&&!!state})
 function connect(){if(stopped)return;if(token)endpoint.searchParams.set('resume',token);socket=new WebSocket(endpoint.href);socket.onopen=()=>{backoff=1000;ping()};socket.onmessage=e=>{const m=JSON.parse(e.data);stateSocketMessage(m);if(m.token)token=m.token;if(m.count!==undefined&&audience)audience.textContent=String(m.count);if(m.replaced)stopTransport?.()};socket.onclose=()=>{stateSocketSeen=0;if(!stopped){retry=setTimeout(connect,backoff);backoff=Math.min(15000,backoff*2)}}}
 timer=setInterval(ping,30000);connect()
 stopTransport=()=>{stopped=true;stateSocketSeen=0;send({bye:true});clearInterval(timer);clearTimeout(retry);socket?.close();stopTransport=null;if(audience)audience.textContent='0'}
}
function startTransport(){
 if(stopTransport||replacedShow===id.value)return
 if(!window.RTCPeerConnection){status.textContent='WebRTC unavailable. Update your browser or Android WebView.';return}
 const endpoint=new URL('/api/live/state',location.href)
 endpoint.protocol=location.protocol==='https:'?'wss:':'ws:'
 let guest=crypto.randomUUID()
 try{guest=localStorage.xxLiveGuest||guest;localStorage.xxLiveGuest=guest}catch{}
 endpoint.search=new URLSearchParams({id:id.value,signal:studio?'studio':'viewer',guest})
 let socket,retry,backoff=400,last=0,iceServers=[],connected=false,stopped=false
 let nextOffer=0,lastFrameTime=0,stalled=0,reconfigure
 const peers=new Map()
 async function tune(entry,sample){
  if(!entry.video||entry.tuning||entry.pc.signalingState!=='stable'||!entry.pc.remoteDescription)return
  entry.tuning=true
  try{
   if(sample&&entry.video.getStats){
    const reports=await entry.video.getStats()
    reports.forEach(r=>{if(r.type==='outbound-rtp')observePressure(entry,r.qualityLimitationReason)})
   }
   const limits=liveVideoLimits(peers.size,entry.pressure,programCanvas.height)
   const key=JSON.stringify(limits)
   if(key!==entry.profile&&await configureSender(entry.video,limits))entry.profile=key
  }catch{}finally{entry.tuning=false}
 }
 function rebalance(){
  if(!studio||stopped)return
  clearTimeout(reconfigure)
  reconfigure=setTimeout(()=>{for(const entry of peers.values())void tune(entry,false)},200)
 }
 function drop(key){
  const entry=peers.get(key)
  if(!entry)return
  peers.delete(key)
  clearTimeout(entry.timeout)
  entry.pc.close()
  if(!studio){remoteVideo.srcObject=null;playLive.hidden=true;stalled=0;lastFrameTime=0}
  rebalance()
 }
 function send(data){
  if(!connected||socket?.readyState!==1)return
  try{socket.send(JSON.stringify(data))}catch{reconnect()}
 }
 function closeSignal(){
  stateSocketSeen=0
  connected=false
  if(socket){socket.onclose=socket.onmessage=null;socket.close();socket=null}
  clearTimeout(retry)
 }
 function reconnect(){
  if(stopped)return
  // Losing the signaling socket alone is no reason to tear down a working call.
  closeSignal()
  if(!studio&&!remoteVideo.srcObject)status.textContent='Reconnecting to Live…'
  retry=setTimeout(connect,backoff)
  backoff=Math.min(5000,backoff*2)
 }
 function retryViewer(){
  if(studio||!connected||Date.now()<nextOffer)return
  nextOffer=Date.now()+4000
  send({retry:true})
 }
 function ping(){
  const playing=!!remoteVideo.srcObject&&!remoteVideo.paused
  send({ping:true,playing:playing&&remoteVideo.readyState>=2})
 }
 remoteVideo.onplaying=()=>{status.textContent='';playLive.hidden=true;ping()}
 remoteVideo.onpause=ping
 const heartbeat=setInterval(()=>{
  if(!socket)return
  if(Date.now()-last>=11000){reconnect();return}
  if(!connected)return
  ping()
  if(studio){for(const entry of peers.values())void tune(entry,true);return}
  if(nextOffer&&Date.now()>=nextOffer){retryViewer();return}
  if(!remoteVideo.srcObject||remoteVideo.paused||(document.hidden&&!document.pictureInPictureElement&&!document.body.classList.contains('live-pip')))return
  const frames=remoteVideo.getVideoPlaybackQuality?.().totalVideoFrames||remoteVideo.currentTime
  stalled=frames===lastFrameTime?stalled+1:0
  lastFrameTime=frames
  if(stalled>=2)retryViewer()
 },4000)
 function online(){if(!connected){closeSignal();connect()}else ping()}
 window.addEventListener('online',online)
 stopTransport=()=>{
  stopped=true
  send({bye:true})
  clearInterval(heartbeat);clearTimeout(reconfigure)
  window.removeEventListener('online',online)
  remoteVideo.onplaying=remoteVideo.onpause=null
  closeSignal()
  for(const key of peers.keys())drop(key)
  if(audience)audience.textContent='0'
  stopTransport=null
  if(studio)window.XXNativeLivePip?.broadcast?.(false)
 }
 if(studio)window.XXNativeLivePip?.broadcast?.(true)
 function peer(key){
  drop(key)
  const pc=new RTCPeerConnection({iceServers})
  const entry={pc,queue:Promise.resolve(),pending:[],timeout:null,bad:0,good:0,pressure:0}
  peers.set(key,entry)
  const current=()=>peers.get(key)===entry
  const failed=()=>{if(current())retryViewer()}
  if(!studio)entry.timeout=setTimeout(failed,12000)
  pc.onconnectionstatechange=()=>{
   if(!current())return
   clearTimeout(entry.timeout)
   if(pc.connectionState==='connected'){
    if(!studio){nextOffer=0;stalled=0}
    else void tune(entry,false)
   }else if(!studio){
    const delay=pc.connectionState==='failed'?300:pc.connectionState==='disconnected'?3000:10000
    entry.timeout=setTimeout(failed,delay)
   }
  }
  pc.onicecandidate=e=>{if(e.candidate&&current())send({peer:key,candidate:e.candidate})}
  if(studio){
   for(const track of programStream.getTracks()){
    const sender=pc.addTrack(track,programStream)
    entry[track.kind]=sender
    const transceiver=pc.getTransceivers().find(t=>t.sender===sender)
    if(transceiver)transceiver.direction='sendonly'
   }
   rebalance()
  }else pc.ontrack=e=>{
   if(!current()||remoteVideo.srcObject===e.streams[0])return
   remoteVideo.srcObject=e.streams[0]
   remoteVideo.play().catch(()=>{if(current()&&remoteVideo.paused)playLive.hidden=false})
  }
  return entry
 }
 function signal(msg){
  const key=msg.join||msg.peer
  const entry=msg.join||msg.sdp?.type==='offer'?peer(key):peers.get(key)
  if(!entry)return
  const {pc,pending}=entry
  entry.queue=entry.queue.then(async()=>{
   if(peers.get(key)!==entry)return
   if(msg.candidate){
    if(!pc.remoteDescription)pending.push(msg.candidate)
    else await pc.addIceCandidate(msg.candidate)
    return
   }
   if(msg.sdp){
    await pc.setRemoteDescription(msg.sdp)
    for(const candidate of pending.splice(0))await pc.addIceCandidate(candidate)
    if(studio){
     void configureSender(entry.audio,{priority:'high'})
     void tune(entry,false)
    }
   }
   if(msg.join||msg.sdp?.type==='offer'){
    await pc.setLocalDescription(msg.join?await pc.createOffer():await pc.createAnswer())
    if(peers.get(key)===entry)send({peer:key,sdp:pc.localDescription})
   }
  }).catch(()=>{
   if(peers.get(key)!==entry||pc.connectionState==='connected')return
   if(studio)drop(key);else retryViewer()
  })
 }
 function connect(){
  if(stopped)return
  last=Date.now()
  const ws=socket=new WebSocket(endpoint.href)
  ws.onclose=()=>{if(socket===ws)reconnect()}
  ws.onmessage=({data})=>{
   if(socket!==ws)return
   const msg=JSON.parse(data)
   stateSocketMessage(msg)
   last=Date.now()
   if(Number.isFinite(msg.stateRevision))return
   if(msg.replaced){replacedShow=id.value;stopTransport?.();status.textContent='Another Studio took over';return}
   if(msg.iceServers){
    connected=true;iceServers=msg.iceServers;backoff=400
    if(msg.token)endpoint.searchParams.set('resume',msg.token)
    if(!msg.resumed){
     for(const key of peers.keys())drop(key)
     nextOffer=0
    }else if(studio){
     const roster=new Set(msg.roster)
     for(const key of peers.keys())if(!roster.has(key))drop(key)
     for(const key of roster)if(!peers.has(key))signal({join:key})
    }else if(peers.get('studio')?.pc.connectionState!=='connected')retryViewer()
    ping()
    return
   }
   if(msg.pong)return
   if(msg.count!==undefined){audience.textContent=String(msg.count);return}
   if(msg.waiting){nextOffer=0;drop('studio');status.textContent='Waiting for Studio…';return}
   if(msg.leave){drop(msg.leave);return}
   if(msg.sdp?.type==='offer')nextOffer=0
   signal(msg)
  }
 }
 connect()
}
window.addEventListener('pagehide',()=>stopTransport?.())
window.addEventListener('pageshow',e=>{if(e.persisted&&id.value&&(!studio||state))startTransport()})
`
