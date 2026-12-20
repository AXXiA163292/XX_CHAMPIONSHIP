export const liveRendererScript=String.raw`
const livePlayers=new Map()
let liveClockOffset=0
function disposeLivePlayer(key){const entry=livePlayers.get(key);if(!entry)return;livePlayers.delete(key);entry.abort.abort();entry.player?.dispose();entry.host.replaceChildren()}
function liveReplayCanvas(entry){return entry?.player?.canvas||entry?.host.querySelector('canvas')||entry?.host.querySelector('.sonolus-next-rush-preview')?.shadowRoot?.querySelector('canvas')||null}
function liveReplayStatus(entry){return !entry?'Not loaded':entry.error?'Failed: '+entry.error:entry.player&&liveReplayCanvas(entry)?'Ready to play':entry.status||'Loading replay'}
function mountLiveReplay(key,host,broadcastId,handle,force=false,round=''){
 const existing=livePlayers.get(key)
 if(existing&&existing.host===host&&!force)return
 disposeLivePlayer(key)
 const entry={host,abort:new AbortController(),player:null,busy:false,status:'Downloading replay'}
 livePlayers.set(key,entry)
 host.textContent='Loading replay…'
 ;(async()=>{
 let player
 try{
 const [runtime,files]=await Promise.all([import('/watch-runtime/index.js'),fetch('/api/live/state?id='+encodeURIComponent(broadcastId)+'&handle='+encodeURIComponent(handle)+'&round='+encodeURIComponent(round)+'&replay=manifest',{signal:entry.abort.signal}).then(async r=>{if(!r.ok){const body=await r.json().catch(()=>({}));throw Error(body.message||'Replay manifest HTTP '+r.status)}return r.json()})])
 if(livePlayers.get(key)!==entry)return
 if(!files.replay?.data||!files.replay?.configuration)throw Error('Missing recorded gameplay data')
 entry.status='Preparing player'
 host.replaceChildren()
 files.runtime={...files.runtime,options:{'Skill Effect':0,'Fever Effect':2,'Forced Fever Chance':0,'Custom Score Indicator':0,'Custom Tag':0,'#EFFECT':0,'#EFFECT_AUTO':0}}
 player=await runtime.mountWatchPreview(host,files,{controls:false,settings:false,bgmVolume:0,sfxVolume:0,maxPixelRatio:1,locale:'en',tapIndicators:{size:1.3,opacity:0.9},overrideReplayOptions:true,rememberReplayOverride:false})
 if(livePlayers.get(key)!==entry){player.dispose();return}
 if(!player.isReplay)throw Error('Recorded gameplay unavailable')
 entry.player=player
 if(!liveReplayCanvas(entry))throw Error('Replay renderer has no canvas')
 if(!Number.isFinite(player.duration)||player.duration<=0)throw Error('Invalid replay duration')
 player.bgmVolume=0;player.sfxVolume=0;entry.files=files;entry.status='Ready to play'
 player.addEventListener?.('error',e=>{if(livePlayers.get(key)===entry){entry.error=e.detail?.message||'Replay playback failed';player.pause()}})
 }catch(e){if(livePlayers.get(key)===entry){player?.dispose();entry.player=null;entry.error=e.message||'Replay unavailable';host.textContent=entry.error}}
 })()
}
async function syncLiveReplay(key,timeline,source,musicVolume=0){
 const entry=livePlayers.get(key),player=entry?.player
 if(!player||entry.error)return
 const audible=typeof soundEnabled==='undefined'||soundEnabled||programRecording;
 if(player.sfxVolume!==0)player.sfxVolume=0
 if(player.bgmVolume!==(audible?musicVolume:0))player.bgmVolume=audible?musicVolume:0
 if(entry.busy)return
 const position=Math.max(0,Math.min(player.duration,(timeline.positionMs+(timeline.playing?Math.max(0,Date.now()+liveClockOffset-timeline.anchorMs):0)+source.offsetMs)/1000))
 entry.busy=true
 try{
 const active=timeline.playing&&Date.now()+liveClockOffset>=timeline.anchorMs
 if(!active||position>=player.duration)player.pause()
 const drift=Math.abs(player.currentTime-position)
 const discontinuity=entry.lastAnchor!==timeline.anchorMs||entry.lastPosition!==timeline.positionMs||entry.lastOffset!==source.offsetMs||entry.lastPlaying!==timeline.playing
 entry.lastAnchor=timeline.anchorMs;entry.lastPosition=timeline.positionMs;entry.lastOffset=source.offsetMs;entry.lastPlaying=timeline.playing
 const now=performance.now()
 if(drift>(active&&!discontinuity ? .75 : .08)&&(discontinuity||!active||now-(entry.lastSeek||-Infinity)>2000)){entry.lastSeek=now;await player.seek(position)}
 if(active&&position<player.duration&&player.paused)await player.play()
 }catch(e){entry.error=e.message||'Replay playback failed';console.warn('Live replay synchronization',e)}finally{entry.busy=false}
}
`
