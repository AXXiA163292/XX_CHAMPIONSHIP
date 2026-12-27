import {liveForcedOptions,livePreservedOptions,liveTapIndicators} from './live-replay-profile.ts'
export const liveRendererScript=String.raw`
const livePlayers=new Map()
const liveForcedOptions=${JSON.stringify(liveForcedOptions)},livePreservedOptions=${JSON.stringify(livePreservedOptions)},liveTapIndicators=${JSON.stringify(liveTapIndicators)}
function preservedLiveOptions(recorded){
 const options={};for(const name of livePreservedOptions){const value=recorded?.[name];if(typeof value==='number'&&Number.isFinite(value))options[name]=value}return options
}
function recordedLiveOptions(configuration){
 if(!Array.isArray(configuration?.optionNames)||!Array.isArray(configuration?.options))return null
 const recorded={};for(const name of livePreservedOptions){const index=configuration.optionNames.indexOf(name);if(index>=0)recorded[name]=configuration.options[index]}
 return preservedLiveOptions(recorded)
}
async function prepareLiveReplaySettings(files,signal,bundled){

 // Pass the fetched bytes to the watch runtime, avoiding a second configuration request.
 const blob=bundled?.configuration??await liveDownload('replay-config|'+files.replay.configuration,files.replay.configuration)
 if(signal.aborted)throw new DOMException('Aborted','AbortError')
 const bytes=new Uint8Array(await blob.arrayBuffer());files.replay.configuration=bytes
 let recorded=null
 try{const json=bytes[0]===31&&bytes[1]===139?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(bytes);recorded=recordedLiveOptions(JSON.parse(json))}catch{}
 files.runtime={...files.runtime,options:{...recorded,...liveForcedOptions}}
 return recorded!==null
}
async function restoreLegacyLiveOptions(player){
 // Older replays may lack optionNames. Let the runtime decode their recorded
 // options, then change only the five supported player-specific settings.
 const recorded=preservedLiveOptions(player.getRecordedOptions?.()),available=player.getWatchOptions?.()||{},changes={}
 for(const [name,value] of Object.entries(recorded))if(Object.hasOwn(available,name)&&available[name]!==value)changes[name]=value
 if(Object.keys(changes).length)await player.setOptions(changes)
}
// Keep one browser-local URL per shared file for the lifetime of its players.
// Keep successful downloads across renderer rotations, without sharing mutable replay settings.
const liveDownloads=new Map()
const liveDownloadLimit=192*1024*1024
let liveDownloadBytes=0
function liveDownload(key,url,persistent=false){
 let entry=liveDownloads.get(key)
 if(entry){liveDownloads.delete(key);liveDownloads.set(key,entry);return entry.promise}
 entry={size:0}
 entry.promise=(async()=>{
  let cache,cacheKey,response
  if(persistent&&typeof caches!=='undefined'){
   try{cache=await caches.open('xx-live-assets-v1');cacheKey=new Request(location.origin+'/.xx-live-cache/'+encodeURIComponent(key));response=await cache.match(cacheKey)}catch{}
  }
  if(!response){
   response=await fetch(url)
   if(!response.ok)throw Error('Live resource HTTP '+response.status)
   if(cache&&cacheKey)try{await cache.put(cacheKey,response.clone())}catch{}
  }
  const blob=await response.blob()
  entry.size=blob.size;liveDownloadBytes+=entry.size
  for(const [old,item] of liveDownloads){
   if(liveDownloadBytes<=liveDownloadLimit)break
   if(!item.size||item===entry)continue
   liveDownloads.delete(old);liveDownloadBytes-=item.size
  }
  if(entry.size>liveDownloadLimit){liveDownloads.delete(key);liveDownloadBytes-=entry.size}
  return blob
 })().catch(error=>{if(liveDownloads.get(key)===entry)liveDownloads.delete(key);throw error})
 liveDownloads.set(key,entry)
 return entry.promise
}
const liveManifests=new Map()
const manifestBatches=new Map()
function requestLiveManifest(url,broadcastId,handle,round){
 const key=JSON.stringify([broadcastId,round])
 return new Promise((resolve,reject)=>{
  let batch=manifestBatches.get(key)
  if(!batch){
   batch=[];manifestBatches.set(key,batch)
   setTimeout(async()=>{
    manifestBatches.delete(key)
    for(let i=0;i<batch.length;i+=12){
     const items=batch.slice(i,i+12)
     try{
      const endpoint=new URL(items[0].url,location.origin)
      endpoint.searchParams.delete('handle')
      endpoint.searchParams.set('handles',items.map(x=>x.handle).join(','))
      const response=await fetch(endpoint)
      if(!response.ok)throw Error('Batch unavailable')
      const data=await response.json()
      await Promise.all(items.map(async item=>{
       if(data[item.handle]?.replay){item.resolve(data[item.handle]);return}
       try{const r=await fetch(item.url);if(!r.ok)throw Error('Replay manifest HTTP '+r.status);item.resolve(await r.json())}catch(e){item.reject(e)}
      }))
     }catch{
      await Promise.all(items.map(async item=>{try{const r=await fetch(item.url);if(!r.ok)throw Error('Replay manifest HTTP '+r.status);item.resolve(await r.json())}catch(e){item.reject(e)}}))
     }
    }
   },20)
  }
  batch.push({url,handle,resolve,reject})
 })
}

let liveRuntimePromise
function loadLiveRuntime(){return liveRuntimePromise??=import('/watch-runtime/index.bundle.js').catch(()=>import('/watch-runtime/index.js')).catch(error=>{liveRuntimePromise=null;throw error})}
function loadLiveManifest(broadcastId,handle,round,force){
 if(round.startsWith('qualification:')){
  const chart=round.slice(14),page=typeof qualificationRecordPages!=='undefined'?qualificationRecordPages.get(broadcastId+':'+chart+':'+handle)??0:0
  const url='/api/live/state?id='+encodeURIComponent(broadcastId)+'&qualification-assets='+encodeURIComponent(chart)+'&handle='+encodeURIComponent(handle)+'&replay=manifest&page='+page
  if(force)liveManifests.delete(url)
  if(!liveManifests.has(url))liveManifests.set(url,fetch(url).then(r=>{if(!r.ok)throw Error('Qualification replay manifest HTTP '+r.status);return r.json()}).catch(e=>{liveManifests.delete(url);throw e}))
  return liveManifests.get(url).then(files=>JSON.parse(JSON.stringify(files)))
 }
 const url='/api/live/state?id='+encodeURIComponent(broadcastId)+'&handle='+encodeURIComponent(handle)+'&round='+encodeURIComponent(round)+'&replay=manifest'
 if(force)liveManifests.delete(url)
 let pending=liveManifests.get(url)
 if(!pending){
  pending=requestLiveManifest(url,broadcastId,handle,round).catch(error=>{if(liveManifests.get(url)===pending)liveManifests.delete(url);throw error})
  liveManifests.set(url,pending)
  if(liveManifests.size>600)liveManifests.delete(liveManifests.keys().next().value)
 }
 return pending.then(files=>JSON.parse(JSON.stringify(files)))
}
const liveAssets=new Map()
 // Share the chart asset download cache across tabs using content identities.
 const liveAssetFlights=new Map()
 async function sharedLiveAsset(key,url){
  if(typeof navigator==='undefined'||!navigator.locks?.request)return liveDownload('asset|'+key,url,true)
  let pending=liveAssetFlights.get(key)
  if(!pending){
   pending=navigator.locks.request('xx-live-asset:'+key,()=>liveDownload('asset|'+key,url,true))
   liveAssetFlights.set(key,pending)
   pending.finally(()=>{if(liveAssetFlights.get(key)===pending)liveAssetFlights.delete(key)}).catch(()=>{})
  }
  return pending
 }

async function shareLiveFiles(files,entry,scope){
 const identities=files.identities
 delete files.identities
 if(!identities)return
 async function visit(obj){
  await Promise.all(Object.entries(obj).map(async ([name,value])=>{
   if(name==='replay'||!value)return
   if(typeof value==='object')return visit(value)
   if(typeof value!=='string'||!value.startsWith('/api/live/'))return
   const field=new URL(value,location.origin).searchParams.get('replay'),hash=identities[field]
   if(!hash)return
   const key=field+'|'+hash
   let asset=liveAssets.get(key)
   if(!asset){
    const controller=new AbortController()
    asset={refs:0,controller}
    liveAssets.set(key,asset)
    asset.ready=sharedLiveAsset(key,value).then(async blob=>{
     if(asset.refs)asset.url=URL.createObjectURL(blob)
     return asset.url
    })
   }
   asset.refs++
   entry.abort.signal.addEventListener('abort',()=>{
    if(--asset.refs)return
    asset.controller.abort()
    if(asset.url)URL.revokeObjectURL(asset.url)
    if(liveAssets.get(key)===asset)liveAssets.delete(key)
   },{once:true})
   try{obj[name]=await asset.ready||value}catch{if(liveAssets.get(key)===asset)liveAssets.delete(key)}
  }))
 }
 await visit(files)
}
let liveClockOffset=0
function disposeLivePlayer(key){const entry=livePlayers.get(key);if(!entry)return;livePlayers.delete(key);if(typeof releaseReplayAudio==='function')releaseReplayAudio(key);entry.abort.abort();entry.player?.dispose();entry.host.replaceChildren()}
function liveReplayCanvas(entry){
 if(!entry)return null
 if(entry.player?.canvas)return entry.player.canvas
 if(entry.canvas?.isConnected)return entry.canvas
 entry.canvas=entry.host?.querySelector('canvas')||entry.host?.querySelector('.sonolus-next-rush-preview')?.shadowRoot?.querySelector('canvas')||null
 return entry.canvas
}
function liveReplayStatus(entry){return !entry?'Not loaded':entry.error?'Failed: '+entry.error:entry.player&&liveReplayCanvas(entry)?'Ready to play':entry.status||'Loading replay'}
// Limit transient decode and GPU allocation peaks across rotations and retries.
function liveQueue(limit){
 const pending=[]
 let running=0
 function pump(){
  while(running<limit&&pending.length){
   const {signal,resolve}=pending.shift()
   if(signal.aborted){resolve(null);continue}
   running++
   resolve(()=>{running--;pump()})
  }
 }
 return signal=>new Promise(resolve=>{pending.push({signal,resolve});pump()})
}
const downloadSlot=liveQueue(4),rendererSlot=liveQueue(2)
async function preloadQualificationReplay(broadcast,handle,chart){
 const files=await loadLiveManifest(broadcast,handle,'qualification:'+chart,false);
 if(!files.replay?.data)return;
 const u=new URL(files.replay.data,location.origin);u.searchParams.set('replay','replayBundle');
 await liveDownload('replay-bundle|'+u.href,u.href,true).catch(()=>liveDownload('replay-data|'+files.replay.data,files.replay.data,true));
 const identities=files.identities||{};
 async function visit(obj){for(const [name,value] of Object.entries(obj)){if(!value||name==='replay'||name==='effect'||name==='identities')continue;if(typeof value==='object'){await visit(value);continue}if(typeof value!=='string'||!value.startsWith('/api/live/'))continue;const field=new URL(value,location.origin).searchParams.get('replay'),hash=identities[field];if(hash)await sharedLiveAsset(field+'|'+hash,value).catch(()=>{})}}
 await visit(files);
}
function mountLiveReplay(key,host,broadcastId,handle,force=false,round='',standby=false){
 const existing=livePlayers.get(key)
 if(existing&&existing.host===host&&!force&&(! (key===programMusicKey(state.session))||existing.ownsMusic||!existing.player)){if(!standby)existing.enable();return}
 disposeLivePlayer(key)
 const entry={host,abort:new AbortController(),player:null,busy:false,status:'Downloading replay'}
 const enabled=new Promise(resolve=>{entry.enable=()=>{entry.activated=true;resolve()}})
 entry.abort.signal.addEventListener('abort',entry.enable,{once:true})
 if(!standby)entry.enable()
 livePlayers.set(key,entry)
 host.textContent='Loading replay…'
 ;(async()=>{
 let player,release
 try{
 release=await downloadSlot(entry.abort.signal)
 if(!release||entry.abort.signal.aborted)return
 const [runtime,files]=await Promise.all([loadLiveRuntime(),loadLiveManifest(broadcastId,handle,round,force)])
 if(livePlayers.get(key)!==entry)return
 if(!files.replay?.data||!files.replay?.configuration)throw Error('Missing recorded gameplay data')
 // Live always mutes note sounds. Skip loading and decoding the effect bank.
 delete files.effect
 entry.status='Preparing player'
 host.replaceChildren()
 const bundle=await (async()=>{
  if(typeof files.replay.data!=='string'||!files.replay.data.startsWith('/api/live/'))return null
  try{
   const u=new URL(files.replay.data,location.origin);u.searchParams.set('replay','replayBundle')
   const blob=await liveDownload('replay-bundle|'+u.href,u.href,round.startsWith('qualification:'))
   if(blob.size<5)return null
   const size=new DataView(await blob.slice(0,4).arrayBuffer()).getUint32(0)
   if(!size||size>4*1024*1024||4+size>=blob.size)return null
   return {configuration:blob.slice(4,4+size),data:blob.slice(4+size)}
  }catch{return null}
 })()
 const [named]=await Promise.all([
  prepareLiveReplaySettings(files,entry.abort.signal,bundle),
  shareLiveFiles(files,entry,broadcastId+'|'+round),
  (bundle?Promise.resolve(bundle.data):liveDownload('replay-data|'+files.replay.data,files.replay.data)).then(async blob=>{
   files.replay.data=new Uint8Array(await blob.arrayBuffer())
   try{
    const bytes=files.replay.data
    const json=bytes[0]===31&&bytes[1]===139?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(bytes)
    const input=JSON.parse(json).inputs
    if(Array.isArray(input?.time)&&Array.isArray(input?.judgment)&&input.time.length===input.judgment.length){
     let time=0
     entry.comboBreakTime=Infinity
     for(let i=0;i<input.time.length;i++){
      if(!Number.isFinite(input.time[i]))break
      time+=input.time[i]
      if(input.judgment[i]===0||input.judgment[i]===3){entry.comboBreakTime=time;break}
     }
    }
   }catch{}

  })
 ])
 release();release=null
 entry.status='Buffered'
 await enabled
 if(entry.abort.signal.aborted)return
 release=await rendererSlot(entry.abort.signal)
 if(!release)return
 entry.status='Starting renderer'
 if(livePlayers.get(key)!==entry)return
 // Only the music source needs decoded PCM. All other players follow the timeline.
 if(files.bgm){
  if(round.startsWith('qualification:')?!key.endsWith(':music'):key!==programMusicKey(state.session))delete files.bgm
  else entry.ownsMusic=true
 }
 player=await runtime.mountWatchPreview(host,files,{controls:false,settings:false,bgmVolume:0,sfxVolume:0,maxPixelRatio:1,antialias:false,locale:'en',tapIndicators:{...liveTapIndicators,color:({U:'#f2ecff',W:'#edf4ff',P:'#eff9ec',S:'#fff5eb',F:'#fceee9'})[String(state.session.edition).charAt(0)]||'#d69ab9',outline:({U:'#30213e',W:'#22374e',P:'#2b432d',S:'#4d3728',F:'#4d3025'})[String(state.session.edition).charAt(0)]||'#382b35'},overrideReplayOptions:true,rememberReplayOverride:false})
 if(livePlayers.get(key)!==entry){player.dispose();return}
 if(!player.isReplay)throw Error('Recorded gameplay unavailable')
 if(!named)await restoreLegacyLiveOptions(player)
 const watchOptions=player.getWatchOptions?.()||{};if(Object.hasOwn(watchOptions,'#SLOT_EFFECT')&&watchOptions['#SLOT_EFFECT']!==0)await player.setOptions({'#SLOT_EFFECT':0})
 if(livePlayers.get(key)!==entry){player.dispose();return}
 entry.startTime=Number.isFinite(player.minTime)&&player.minTime<0?player.minTime:Number.isFinite(player.currentTime)?player.currentTime:0
 if(entry.startTime<0&&Math.abs(player.currentTime-entry.startTime)>.001)await player.seek(entry.startTime)
 if(livePlayers.get(key)!==entry){player.dispose();return}
 if(!liveReplayCanvas(entry))throw Error('Replay renderer has no canvas')
 if(!Number.isFinite(player.duration)||player.duration<=0)throw Error('Invalid replay duration')
 player.bgmVolume=0;player.sfxVolume=0;entry.files={bgm:files.bgm};entry.player=player;entry.status='Ready to play'
 player.addEventListener?.('error',e=>{if(livePlayers.get(key)===entry){entry.error=e.detail?.message||'Replay playback failed';player.pause()}})
 }catch(e){if(livePlayers.get(key)===entry){player?.dispose();entry.player=null;entry.error=e.message||'Replay unavailable';host.textContent=entry.error}}finally{release?.()}
 })()
}
async function syncLiveReplay(key,timeline,source,musicVolume=0){
 const entry=livePlayers.get(key),player=entry?.player
 if(!player||entry.error)return
 const audible=typeof soundEnabled==='undefined'||soundEnabled||programRecording;
 if(player.sfxVolume!==0)player.sfxVolume=0
 if(player.bgmVolume!==(audible?musicVolume:0))player.bgmVolume=audible?musicVolume:0
 if(entry.busy)return
 const elapsedMs=timeline.positionMs+(timeline.playing?Math.max(0,Date.now()+liveClockOffset-timeline.anchorMs):0)
 const chartTime=(elapsedMs+source.offsetMs)/1000
 const start=entry.startTime||0
 const position=Math.max(start,Math.min(player.duration,source.qualificationHighlight?chartTime:elapsedMs<0||chartTime<0?start:chartTime+start))
 entry.busy=true
 try{
 const active=timeline.playing&&Date.now()+liveClockOffset>=timeline.anchorMs&&elapsedMs>=0&&chartTime>=0
 // Let the engine render its natural ending before pausing or seeking.
 if(position>=player.duration&&!player.paused&&player.currentTime>=player.duration-.25&&player.currentTime<player.duration&&entry.endWaitAt===undefined){entry.endWaitAt=performance.now();return}
 if(position>=player.duration&&!player.paused&&entry.endWaitAt!==undefined&&performance.now()-entry.endWaitAt<350&&player.currentTime<player.duration)return
 if(position<player.duration)entry.endWaitAt=undefined
 if((!active||position>=player.duration)&&!player.paused)player.pause()
 const drift=Math.abs(player.currentTime-position)
 const discontinuity=(entry.wasActive!==undefined&&entry.wasActive!==active)||entry.lastAnchor!==timeline.anchorMs||entry.lastPosition!==timeline.positionMs||entry.lastOffset!==source.offsetMs||entry.lastPlaying!==timeline.playing
 entry.wasActive=active;entry.lastAnchor=timeline.anchorMs;entry.lastPosition=timeline.positionMs;entry.lastOffset=source.offsetMs;entry.lastPlaying=timeline.playing
 const now=performance.now()
 // Ignore a transient late frame. A director command still takes effect immediately.
 const recovering=active&&!discontinuity&&drift>.10
 if(!recovering)entry.driftSince=undefined
 else entry.driftSince??=now
 const sustained=recovering&&now-entry.driftSince>=(drift>.25?75:225)&&now-(entry.lastSeek??-Infinity)>600
 const atEnd=position>=player.duration
 if(!atEnd||discontinuity)entry.finalSeek=false
 if(atEnd&&!entry.finalSeek||drift>.04&&(discontinuity||!active||sustained)&&!atEnd){
  entry.lastSeek=now;entry.driftSince=undefined
  await player.seek(position)
  if(atEnd)entry.finalSeek=true
  if(livePlayers.get(key)!==entry)return
  // Seeking a cold replay can take several frames. Catch up before showing it.
  if(active&&player.paused&&position<player.duration){
   const current=Math.min(player.duration,position+(performance.now()-now)/1000)
   if(current-position>.08)await player.seek(current)
  }
 }
 if(livePlayers.get(key)!==entry)return
 if(active&&position<player.duration&&player.paused){if(player.audio?.context?.state==='suspended')player.audio.context.resume().catch(()=>{});await player.play()}
 }catch(e){if(e.name!=='NotAllowedError'&&e.name!=='AbortError')entry.error=e.message||'Replay playback failed';console.warn('Live replay synchronization',e)}finally{entry.busy=false}
}
`
