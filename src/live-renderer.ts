export const liveRendererScript=String.raw`
const livePlayers=new Map()
let liveClockOffset=0
function disposeLivePlayer(key){const entry=livePlayers.get(key);if(!entry)return;livePlayers.delete(key);entry.abort.abort();entry.player?.dispose()}
function mountLiveReplay(key,host,broadcastId,handle){
 const existing=livePlayers.get(key)
 if(existing&&existing.host===host)return
 disposeLivePlayer(key)
 const entry={host,abort:new AbortController(),player:null,busy:false}
 livePlayers.set(key,entry)
 host.textContent='Loading replay…'
 ;(async()=>{
 try{
 const [runtime,files]=await Promise.all([import('/watch-runtime/index.js'),fetch('/api/live/state?id='+encodeURIComponent(broadcastId)+'&handle='+encodeURIComponent(handle)+'&replay=manifest',{signal:entry.abort.signal}).then(r=>{if(!r.ok)throw Error('Replay unavailable');return r.json()})])
 if(livePlayers.get(key)!==entry)return
 if(!files.replay?.data||!files.replay?.configuration)throw Error('Recorded gameplay unavailable')
 host.replaceChildren()
 const player=await runtime.mountWatchPreview(host,files,{controls:false,settings:false,maxPixelRatio:1,locale:'en',tapIndicators:{size:1.3,opacity:0.9},overrideReplayOptions:false})
 if(livePlayers.get(key)!==entry){player.dispose();return}
 if(!player.isReplay){player.dispose();throw Error('Recorded gameplay unavailable')}
 player.bgmVolume=0;player.sfxVolume=0;entry.player=player;entry.files=files
 }catch(e){if(livePlayers.get(key)===entry)host.textContent='Replay unavailable'}
 })()
}
async function syncLiveReplay(key,timeline,source,musicVolume=0){
 const entry=livePlayers.get(key),player=entry?.player
 if(!player)return
 const effects=programStream?0:source.muted?0:source.volume
 if(player.sfxVolume!==effects)player.sfxVolume=effects
 if(player.bgmVolume!==musicVolume)player.bgmVolume=musicVolume
 if(entry.busy)return
 const position=Math.max(0,Math.min(player.duration,(timeline.positionMs+(timeline.playing?Math.max(0,Date.now()+liveClockOffset-timeline.anchorMs):0)+source.offsetMs)/1000))
 entry.busy=true
 try{
 const active=timeline.playing&&Date.now()+liveClockOffset>=timeline.anchorMs
 if(!active||position>=player.duration)player.pause()
 if(Math.abs(player.currentTime-position)>.25)await player.seek(position)
 if(active&&position<player.duration&&player.paused)await player.play()
 }catch(e){console.warn('Live replay synchronization',e)}finally{entry.busy=false}
}
`
