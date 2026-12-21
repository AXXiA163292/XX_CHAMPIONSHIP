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
let stopTransport=null
function startTransport(){
 if(stopTransport)return
 if(!window.RTCPeerConnection){status.textContent='WebRTC unavailable. Update your browser or Android WebView.';return}
 const endpoint=new URL('/api/live/state',location.href)
 endpoint.protocol=location.protocol==='https:'?'wss:':'ws:'
 let guest=crypto.randomUUID()
 try{guest=localStorage.xxLiveGuest||guest;localStorage.xxLiveGuest=guest}catch{}
 endpoint.search=new URLSearchParams({id:id.value,signal:studio?'studio':'viewer',guest})
 let socket,retry,heartbeat,backoff=500
 const peers=new Map()
 function drop(key){
  const entry=peers.get(key)
  if(!entry)return
  peers.delete(key)
  clearTimeout(entry.timeout)
  entry.pc.close()
  if(!studio){remoteVideo.srcObject=null;playLive.hidden=true}
 }
 function reset(){
  clearInterval(heartbeat)
  clearTimeout(retry)
  for(const key of peers.keys())drop(key)
  if(socket){socket.onclose=socket.onmessage=null;socket.close();socket=null}
  if(audience)audience.textContent='0'
 }
 stopTransport=()=>{reset();stopTransport=null;window.XXNativeLivePip?.broadcast?.(false)}
 if(studio)window.XXNativeLivePip?.broadcast?.(true)
 function connect(){
  const ws=socket=new WebSocket(endpoint)
  let last=Date.now(),iceServers=[],lastFrameTime=0,stalled=0
  function send(data){if(ws.readyState===1)ws.send(JSON.stringify(data))}
  function ping(){
   const playing=!!remoteVideo.srcObject&&!remoteVideo.paused
   if(playing){
    const frames=remoteVideo.getVideoPlaybackQuality?.().totalVideoFrames??remoteVideo.currentTime
    stalled=frames===lastFrameTime?stalled+1:0
    lastFrameTime=frames
    if(stalled>=3){reconnect();return}
   }
   send({ping:true,playing:playing&&remoteVideo.readyState>=2})
  }
  remoteVideo.onplaying=()=>{status.textContent='';playLive.hidden=true;ping()}
  remoteVideo.onpause=ping
  function reconnect(){
   if(socket!==ws)return
   reset()
   status.textContent='Reconnecting to Live…'
   retry=setTimeout(connect,backoff)
   backoff=Math.min(8000,backoff*2)
  }
  ws.onclose=reconnect
  heartbeat=setInterval(()=>{if(Date.now()-last>=15000)reconnect();else ping()},4000)
  function peer(key){
   drop(key)
   const pc=new RTCPeerConnection({iceServers})
   const entry={pc,queue:Promise.resolve(),pending:[],timeout:null}
   peers.set(key,entry)
   const current=()=>peers.get(key)===entry
   function failed(){if(current()){if(studio)drop(key);else reconnect()}}
   if(!studio)entry.timeout=setTimeout(failed,18000)
   pc.onconnectionstatechange=()=>{
    if(!current())return
    clearTimeout(entry.timeout)
    if(pc.connectionState==='failed')failed()
    else if(pc.connectionState!=='connected')entry.timeout=setTimeout(failed,10000)
   }
   pc.onicecandidate=e=>{if(e.candidate&&current())send({peer:key,candidate:e.candidate})}
   if(studio){
    for(const track of programStream.getTracks()){
     const sender=pc.addTrack(track,programStream)
     pc.getTransceivers().find(t=>t.sender===sender).direction='sendonly'
    }
   }else pc.ontrack=e=>{
    if(!current()||remoteVideo.srcObject===e.streams[0])return
    remoteVideo.srcObject=e.streams[0]
    remoteVideo.play().catch(()=>{if(current()&&remoteVideo.paused)playLive.hidden=false})
   }
   return entry
  }
  ws.onmessage=({data})=>{
   const msg=JSON.parse(data)
   last=Date.now()
   if(msg.iceServers){iceServers=msg.iceServers;backoff=500;ping();return}
   if(msg.replaced){stopTransport?.();status.textContent='Another Studio took over';return}
   if(msg.pong)return
   if(msg.count!==undefined){audience.textContent=String(msg.count);return}
   if(msg.waiting){drop('studio');status.textContent='Waiting for Studio…';return}
   if(msg.leave){drop(msg.leave);return}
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
    }
    if(msg.join||msg.sdp?.type==='offer'){
     await pc.setLocalDescription(msg.join?await pc.createOffer():await pc.createAnswer())
     if(peers.get(key)===entry)send({peer:key,sdp:pc.localDescription})
    }
   }).catch(()=>{if(peers.get(key)===entry){if(studio)drop(key);else reconnect()}})
  }
 }
 connect()
}
window.addEventListener('pagehide',()=>stopTransport?.())
window.addEventListener('pageshow',e=>{if(e.persisted&&id.value&&(!studio||state))startTransport()})
`
