// Sonolus Watch playback and cached chart images.
export const previewScript = String.raw`
const watchPlayers=new Set()
function pauseWatchPlayers(){for(const player of watchPlayers)player.pause()}
let preferredPreview='watch'
try{preferredPreview=localStorage.getItem('xx.chart.view')==='preview'?'preview':'watch'}catch{}
function rememberPreview(value){preferredPreview=value;try{localStorage.setItem('xx.chart.view',value)}catch{}}
const watchDefaults={speed:10.5,mirror:0,skill:0,simline:1,judgment:0}
const watchAssets={skin:'default',sfx:'default'}
try{const saved=JSON.parse(localStorage.getItem('xx.watch.assets.v1')||'{}');for(const key of Object.keys(watchAssets))if(['default','1','2'].includes(saved[key]))watchAssets[key]=saved[key]}catch{}
function rememberWatchAssets(){try{localStorage.setItem('xx.watch.assets.v1',JSON.stringify(watchAssets))}catch{}}
let watchPrefs={...watchDefaults}
try{const saved=JSON.parse(localStorage.getItem('xx.watch.options.v1')||'{}');for(const key of Object.keys(watchDefaults))if(Number.isFinite(saved[key]))watchPrefs[key]=key==='speed'?Math.max(1,Math.min(12,saved[key])):Number(!!saved[key])}catch{}
const watchAliases={speed:['#NOTE_SPEED','Note Speed'],mirror:['#MIRROR','Mirror Mode'],skill:['Skill Effect','Display Skill','Skill Display','Skill','Show Skill','Skill Effect Display'],simline:['#SIMLINE','Simultaneous Line','Multi Tap Line','Simultaneous Note Line','Simultaneous Note Connection'],judgment:['Auto Judgment Display','Auto Judgement Display','Auto Judgment','Auto Judgement','Judgment Display','Judgement Display','Display Judgment','Show Judgment','Auto Judgment Text','#AUTO_JUDGMENT','#JUDGMENT','#JUDGMENT_DISPLAY']}
const autoTagAliases=['Custom Tag','Auto Play Tag','Autoplay Tag','Auto Live Tag']
function watchOptions(){return {...Object.fromEntries(Object.entries(watchAliases).flatMap(([key,names])=>names.map(name=>[name,watchPrefs[key]]))),...Object.fromEntries(autoTagAliases.map(name=>[name,watchPrefs.judgment]))}}
let replaySfxDefault=true
try{replaySfxDefault=localStorage.getItem('xx.replay.sfx')!=='off'}catch{}
const replayPreference=globalThis.document?.getElementById?.('sbReplaySfx')
if(replayPreference){
 replayPreference.value=replaySfxDefault?'on':'off'
 replayPreference.onchange=()=>{
  replaySfxDefault=replayPreference.value==='on'
  try{localStorage.setItem('xx.replay.sfx',replayPreference.value)}catch{}
  window.dispatchEvent(new Event('xx-replay-sfx'))
 }
}
// Use a top-layer dialog on WebViews where native fullscreen is unavailable.
// Keep the original DOM parent so closing a score also disposes the player.
function closeWatchScreen(panel){
 const dialog=panel.parentElement
 if(!dialog?.classList.contains('xx-watch-screen'))return
 dialog.close();dialog.replaceWith(panel)
 window.dispatchEvent(new Event('resize'))
}
async function toggleWatchScreen(panel){
 if(panel.parentElement?.classList.contains('xx-watch-screen'))return closeWatchScreen(panel)
 if(document.fullscreenElement===panel)return document.exitFullscreen()
 // The XX! Android WebChromeClient has no onShowCustomView callback.
 if(!window.XXNativeMusic&&document.fullscreenEnabled&&panel.requestFullscreen){
  try{await panel.requestFullscreen();window.dispatchEvent(new Event('resize'));return}catch{}
 }
 if(!panel.isConnected)return
 const dialog=make('dialog','xx-watch-screen sb')
 panel.replaceWith(dialog);dialog.append(panel)
 dialog.oncancel=e=>{e.preventDefault();closeWatchScreen(panel)}
 dialog.onclick=e=>e.stopPropagation()
 dialog.showModal();window.dispatchEvent(new Event('resize'))
}
// Unmuting the mixer alone can't restore sounds the recorded engine never scheduled.
// Seed the override with this replay's settings. #SPEED is locked by the runtime.
async function prepareReplaySound(player,recorded){
 const enabled={...recorded}
 let changed=false
 for(const name of Object.keys(enabled)){
  if(!/^(?:#?effect|#?sfx|sound effects?|note sfx|sfx enabled)$/i.test(name)||enabled[name]===1)continue
  enabled[name]=1;changed=true
 }
 if(!changed)return
 delete enabled['#SPEED']
 await player.setOptions(enabled)
 if(player.optionsLocked)await player.setOverrideReplayOptions(true)
}
window.xxMountPersonalReplay=function(host,id,publicHandle,externalReplay,meta={}){
 const panel=make('div','sb-watch sb-preview-box'),viewport=make('div','sb-watch-viewport'),stage=make('div','sb-watch-stage'),status=make('div','sb-watch-status','Loading replay…'),controls=make('div','sb-watch-controls'),timeline=make('input','sb-watch-timeline'),duration=make('span','sb-watch-time','0:00 / 0:00')
 let player=null,generation=0,disposed=false,abort
 const play=btn('',()=>{if(player){if(player.paused)player.play().catch(console.warn);else player.pause()}},'sb-watch-play'),fullscreen=btn('',()=>toggleWatchScreen(panel),'sb-watch-full')
 play.append(make('span','sb-play-icon'));fullscreen.append(make('span','sb-full-icon'));play.setAttribute('aria-label','Play replay');fullscreen.setAttribute('aria-label','Fullscreen')
 play.disabled=true;timeline.type='range';timeline.min='0';timeline.max='1';timeline.step='0.01';timeline.value='0';timeline.disabled=true;timeline.setAttribute('aria-label','Replay playback position')
 const download=btn('↓',exportReplay,'sb-watch-full');download.title='Download replay as MP4';download.setAttribute('aria-label',download.title);download.disabled=true;
 controls.append(timeline,duration);controls.append(fullscreen);controls.append(download);const share=btn('',async()=>{const handle=publicHandle||window.xxReplayOwner?.();const url=externalReplay?location.origin+'/replay/unch/'+encodeURIComponent(id):handle?location.origin+'/replay/'+encodeURIComponent(handle)+'/'+encodeURIComponent(id):'';if(url)window.xxMediaNotice?.(await window.xxCopyText(url)?'Replay URL copied':'Could not copy replay URL')},'sb-watch-full');share.title='Copy replay URL';share.setAttribute('aria-label',share.title);share.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/></svg>';if(!externalReplay)controls.append(share);viewport.append(stage,play,status);panel.append(viewport,controls);host.replaceChildren(panel)
 let sfxOverride=null,hasEffects=false
 const options=make('div','sb-watch-options sb-watch-option xx-replay-options')
 const speed=make('span'),sound=make('label'),switcher=make('input')
 const speedLabel=value=>{speed.textContent='Note speed • '+(Number(value)>0?Number(value).toFixed(2):'…')}
 speedLabel(meta.noteSpeed)
 switcher.type='checkbox';switcher.checked=replaySfxDefault
 sound.append(make('span','','Note SFX'),switcher);options.append(speed,sound);host.append(options)
 function applySfx(){
  switcher.checked=(!player||hasEffects)&&(sfxOverride??replaySfxDefault)
  if(player)player.sfxVolume=switcher.checked?1:0
 }
 switcher.onchange=()=>{sfxOverride=switcher.checked;applySfx()}
 const preferenceChanged=()=>{if(sfxOverride===null)applySfx()}
 window.addEventListener('xx-replay-sfx',preferenceChanged)
 const format=s=>{const n=Math.floor(Math.abs(s||0));return (s<0?'−':'')+Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
 async function exportReplay(){
 if(!player||download.disabled)return;
 const p=player,canvas=p.canvas||stage.querySelector('canvas')||stage.querySelector('.sonolus-next-rush-preview')?.shadowRoot?.querySelector('canvas'),audio=p.audio;
 const mime=window.MediaRecorder&&['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
 if(!mime||!canvas?.captureStream||!audio?.context||!audio?.gain){alert('MP4 recording with audio is not supported on this device.');return}
 let stream,destination,rec;const chunks=[];switcher.disabled=download.disabled=true;play.disabled=timeline.disabled=true;download.textContent='0%';
 const progress=()=>{download.textContent=Math.min(100,Math.round(100*Math.max(0,p.currentTime)/p.duration))+'%'};
 try{p.pause();await audio.context.resume();await p.seek(Number.isFinite(p.minTime)?p.minTime:0);destination=audio.context.createMediaStreamDestination();audio.gain.connect(destination);stream=canvas.captureStream(30);for(const track of destination.stream.getAudioTracks())stream.addTrack(track);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000,audioBitsPerSecond:192000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 const finished=new Promise((resolve,reject)=>{rec.onstop=resolve;rec.onerror=()=>reject(Error('MP4 recording failed'))});const end=()=>{if(rec.state==='recording')rec.stop()};p.addEventListener('ended',end,{once:true});p.addEventListener('timeupdate',progress);abort.signal.addEventListener('abort',end,{once:true});rec.start(1000);try{await p.play();await finished;if(!disposed){const blob=new Blob(chunks,{type:'video/mp4'}),name='XX-replay-'+String(id).replace(/[^a-zA-Z0-9_-]/g,'_')+'.mp4';if(!await window.xxSaveMediaBlob?.(blob,name)){const url=URL.createObjectURL(blob),a=make('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}}}finally{p.removeEventListener('ended',end);p.removeEventListener('timeupdate',progress);abort.signal.removeEventListener('abort',end)}
 }catch(e){if(!disposed)alert(e.message||'MP4 export failed')}finally{if(rec?.state==='recording')rec.stop();if(destination)try{audio.gain.disconnect(destination)}catch{}stream?.getTracks().forEach(t=>t.stop());download.textContent='↓';switcher.disabled=!hasEffects;download.disabled=play.disabled=timeline.disabled=false}
 }
 function update(){if(!player)return;const total=Math.max(0,player.duration||0),time=Math.max(Number.isFinite(player.minTime)?player.minTime:0,Math.min(total,player.currentTime||0));timeline.min=String(Number.isFinite(player.minTime)?player.minTime:0);timeline.max=String(total||1);timeline.value=String(time);timeline.style.setProperty('--progress',total?100*time/total+'%':'0%');duration.textContent=format(time)+' / '+format(total);panel.classList.toggle('playing',!player.paused);play.setAttribute('aria-label',player.paused?'Play replay':'Pause replay')}
 timeline.oninput=()=>player?.seek(timeline.valueAsNumber).catch(console.warn)
 stage.onclick=()=>play.click()
 function pause(){player?.pause()}
 const onPage=()=>pause(),onHidden=()=>{if(document.hidden)pause()},onToggle=e=>{if(e.target instanceof HTMLDetailsElement&&!e.target.open&&e.target.contains(host))pause()}
 window.addEventListener('xx-page',onPage);document.addEventListener('visibilitychange',onHidden);document.addEventListener('toggle',onToggle,true)
 const observer=new MutationObserver(()=>{if(!host.isConnected)dispose()});observer.observe(document.body,{childList:true,subtree:true})
 function dispose(){if(disposed)return;disposed=true;closeWatchScreen(panel);window.removeEventListener('xx-replay-sfx',preferenceChanged);generation++;abort?.abort();observer.disconnect();window.removeEventListener('xx-page',onPage);document.removeEventListener('visibilitychange',onHidden);document.removeEventListener('toggle',onToggle,true);if(player){watchPlayers.delete(player);player.dispose();player=null}host.replaceChildren()}
 async function load(){
  switcher.disabled=download.disabled=true;status.style.pointerEvents='none'
  const token=++generation;abort?.abort();abort=new AbortController();status.textContent='Loading replay…';if(!status.isConnected)viewport.append(status);play.disabled=timeline.disabled=true
  try{
   const [runtime,files]=await Promise.all([import('/watch-runtime/index.js'),fetch(externalReplay?'/api/leaderboard/replay?id='+encodeURIComponent(id)+'&replay=manifest':(publicHandle?'/api/profile/'+encodeURIComponent(publicHandle)+'/scores':'/api/user/scores')+'?id='+encodeURIComponent(id)+'&replay=manifest',{signal:abort.signal}).then(async r=>{if(!r.ok){const detail=await r.json().catch(()=>null);throw Error(detail?.error||detail?.message||('Replay request failed ('+r.status+')'))}return r.json()})])
   if(disposed||token!==generation)return
   if(!files.replay?.data||!files.replay?.configuration)throw Error('Recorded gameplay unavailable')
   hasEffects=!!(files.effect?.audio&&files.effect?.data)
   const mounted=await runtime.mountWatchPreview(stage,files,{controls:false,settings:false,maxPixelRatio:2,locale:'en',tapIndicators:{size:1.3,opacity:0.9},overrideReplayOptions:false,rememberReplayOverride:false,sfxVolume:switcher.checked?1:0,onProgress:value=>{if(!disposed&&token===generation)status.textContent='Loading replay · '+Math.round(value*100)+'%'}})
   if(disposed||token!==generation){mounted.dispose();return}
   player=mounted;if(!player.isReplay){player.dispose();player=null;throw Error('Recorded gameplay unavailable')}
   const recorded=player.getRecordedOptions?.()??player.getOptions?.()??player.getWatchOptions?.()??{}
   if(hasEffects)await prepareReplaySound(mounted,recorded)
   if(disposed||token!==generation)return
   applySfx()
   sound.title=hasEffects?'':'No note sounds available for this engine'
   const option=aliases=>{
    const names=aliases.map(n=>n.toLowerCase().replace(/[^a-z0-9]/g,''))
    const key=Object.keys(recorded).find(k=>names.includes(k.toLowerCase().replace(/[^a-z0-9]/g,'')))
    return recorded[key]
   }
   speedLabel(option(watchAliases.speed)||meta.noteSpeed)
   if(meta.mirror===true||Number(option(watchAliases.mirror))===1){
    meta.onMirror?.()
    if(!options.querySelector('.xx-mirror-tag'))speed.after(make('span','xx-mirror-tag','MIRROR'))
   }
   watchPlayers.add(player);for(const event of ['play','pause','ended','timeupdate','seeked'])player.addEventListener(event,update)
   player.addEventListener('play',()=>{window.xxStopSorterPreview?.();window.xxPauseMusicForPreview?.();stopSongPreview();for(const audio of $('Detail').querySelectorAll('audio,video'))audio.pause();for(const other of watchPlayers)if(other!==player)other.pause()})
   if(Number.isFinite(player.minTime)&&player.minTime<0)await player.seek(player.minTime)
   if(disposed||token!==generation)return
   status.remove();switcher.disabled=!hasEffects;download.disabled=play.disabled=timeline.disabled=false;update()
  }catch(error){if(disposed||token!==generation)return;if(player){watchPlayers.delete(player);player.dispose();player=null}
   stage.replaceChildren()
   if(!externalReplay&&meta.onMismatch&&/^(?:ReplayData:\s*)?Replay entity count does not match the level\.?$/i.test(String(error.message).trim())){
    status.textContent='Checking replay…'
    try{if(await meta.onMismatch())return}catch{}
   }
   status.replaceChildren(make('span','',error.message||'Replay unavailable'),btn('Retry',()=>load()));status.style.pointerEvents='auto';console.warn('Personal replay',error)}
 }
 load();return dispose
}
function holodoriImages(id,difficulty){
 const music=encodeURIComponent(id),stem='chart_'+music+'_'+difficulty
 return ['https://cdn.holodori.dev/assets/resources/'+stem+'.sus/'+stem+'_eng.png',
         'https://holodori.best/api/chart?music_id='+music+'&difficulty='+difficulty]
}
function preview(parent,s,d,path,audio){
 const custom=kind==='custom'||!!s.externalURL
 const difficulty={ez:'easy',nm:'normal',hr:'hard',ex:'expert',ms:'master',ap:'append'}[d]
 const regions=['jp','en','tc','kr','cn'].filter(r=>s['game_'+r]||s['publishedAt_'+r])
 const officialRegions=[...new Set(['jp',...regions,'en','tc','kr','cn'])]
 const images=s.hololive?holodoriImages(s.id,difficulty):custom?[path+'&chart='+d+'&preview=1']:[...new Set([safe(s[d+'ChartPng']),...(/^\d+$/.test(s.id)&&difficulty?officialRegions.map(r=>'https://sbugaisthemostsbuga.sbuga.com/pjsk_data/'+(r==='tc'?'tw':r)+'/music/music_score/'+String(s.id).padStart(4,'0')+'_01/'+difficulty+'.png'):[])].filter(Boolean))]
 const menu=make('div','sb-actions'),screen=make('div')
 const watch=btn('3D',()=>showWatch()),flat=btn('2D',()=>showFlat())
 menu.append(watch,flat);flat.hidden=custom;parent.append(menu,screen)
 let generation=0,cleanup=()=>{}
 function clear(){generation++;cleanup();cleanup=()=>{};screen.replaceChildren()}
 function activate(mode){
  rememberPreview(mode)
  watch.setAttribute('aria-pressed',String(mode==='watch'))
  flat.setAttribute('aria-pressed',String(mode==='preview'))
 }
 async function showWatch(resume){
  clear();activate('watch');audio?.pause()
  const token=generation,abort=new AbortController()
  let player,applying=false,assetSupported={}
  const panel=make('div','sb-watch sb-preview-box'),viewport=make('div','sb-watch-viewport'),status=make('div','sb-watch-status','Loading Sonolus engine…')
  const stage=make('div','sb-watch-stage')
  const play=btn('',toggle,'sb-watch-play'),fullscreen=btn('',()=>toggleWatchScreen(panel),'sb-watch-full')
  play.append(make('span','sb-play-icon'));fullscreen.append(make('span','sb-full-icon'))
  play.setAttribute('aria-label','Play preview');play.disabled=true
  fullscreen.setAttribute('aria-label','Fullscreen')
  const controls=make('div','sb-watch-controls'),timeline=make('input','sb-watch-timeline'),duration=make('span','sb-watch-time','0:00 / 0:00')
  timeline.type='range';timeline.min='0';timeline.max='1';timeline.step='0.01';timeline.value='0';timeline.disabled=true;timeline.setAttribute('aria-label','Playback position')
  controls.append(timeline,duration);controls.append(fullscreen)
  function formatTime(seconds){const n=Math.max(0,Math.floor(Number(seconds)||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
  function updateTime(){
   if(!player)return
   const total=Math.max(0,player.duration||0),time=Math.max(0,Math.min(total,player.currentTime||0))
   timeline.max=String(total||1);timeline.value=String(time);timeline.style.setProperty('--progress',total?100*time/total+'%':'0%')
   duration.textContent=formatTime(time)+' / '+formatTime(total)
   timeline.setAttribute('aria-valuetext',formatTime(time)+' of '+formatTime(total))
  }
  timeline.oninput=()=>{if(player&&!applying){player.seek(timeline.valueAsNumber).catch(console.warn);updateTime()}}
  viewport.append(stage,play,status);panel.append(viewport,controls)
  const options=make('details','sb-watch-options'),fields=make('div','sb-watch-fields')
  options.append(make('summary','','Options'),fields);options.open=!!resume?.optionsOpen
  const inputs={},speedButtons=[],assetInputs={}
  for(const [key,label] of [['speed','Note speed'],['mirror','Mirror Mode'],['skill','Display skill'],['simline','Multi tap line'],['judgment','Auto display']]){
   const row=make('div','sb-watch-option'),input=make('input'),name=make('label','',label)
   input.type=key==='speed'?'number':'checkbox';input.disabled=true;input.setAttribute('aria-label',label)
   name.append(input)
   inputs[key]=input
   if(key==='speed'){
    input.min='1';input.max='12';input.step='0.1';input.value=watchPrefs[key].toFixed(1)
    const group=make('div','sb-speed-control')
    for(const [label,step] of [['−',-0.1],['+',0.1]]){
     const button=btn(label,()=>applyOption(key,Math.max(1,Math.min(12,Math.round((watchPrefs.speed+step)*10)/10))),'sb-speed-step')
     button.disabled=true;button.setAttribute('aria-label',step<0?'Decrease note speed':'Increase note speed');speedButtons.push(button)
    }
    group.append(speedButtons[0],input,speedButtons[1]);row.append(make('span','',label),group)
   }else{input.checked=!!watchPrefs[key];row.append(name)}
   fields.append(row)
   input.onchange=()=>applyOption(key,key==='speed'?Number(input.value):Number(input.checked))
  }
  for(const [key,label] of [['skin','Note skin'],['sfx','Note SFX']]){
   const row=make('div','sb-watch-option'),control=select(make('select'),[['default','Chart default'],['1',key==='skin'?'Skin 01':'SFX 01'],['2',key==='skin'?'Skin 02':'SFX 02']],watchAssets[key])
   control.disabled=true;control.setAttribute('aria-label',label);assetInputs[key]=control
   control.onchange=()=>{
    if(!player||applying||!assetSupported[key]||!['default','1','2'].includes(control.value))return
    const state={time:player.currentTime,playing:!player.paused,optionsOpen:true}
    watchAssets[key]=control.value;rememberWatchAssets();showWatch(state)
   }
   row.append(make('span','',label),control);fields.append(row)
  }
  async function applyOption(key,raw){
   const input=inputs[key],previous=watchPrefs[key],value=key==='speed'?Math.round(raw*10)/10:raw
   if(!player||applying||!optionName(key)||!Number.isFinite(value)||key==='speed'&&(value<1||value>12)){if(key==='speed')input.value=previous.toFixed(1);return}
   applying=true;watchPrefs[key]=value;updateInputs()
   try{
    await player.setOptions(optionChanges(key,value))
    try{localStorage.setItem('xx.watch.options.v1',JSON.stringify(watchPrefs))}catch{}
   }catch(error){watchPrefs[key]=previous;console.warn('Watch option',error)}
   finally{applying=false;updateInputs()}
  }
  function findOption(aliases,key){
   const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/judgement/g,'judgment')
   const normalized=aliases.map(normalize),actual=player?.engineOptions||[]
   const match=actual.find(o=>normalized.includes(normalize(o.name))||normalized.includes(normalize(typeof o.title==='object'?o.title.en:o.title)))||actual.find(o=>key==='judgment'&&/auto.*judg|judg.*display|display.*judg/i.test(o.name))
   return match?.name
  }
  function optionName(key){return findOption(watchAliases[key],key)}
  function optionChanges(key,value){
   const name=optionName(key),changes=name?{[name]:value}:{}
   if(key==='judgment'){const tag=findOption(autoTagAliases);if(tag&&name)changes[tag]=value}
   return changes
  }
  function updateInputs(){
   for(const key in inputs){
    const input=inputs[key],supported=!!optionName(key)
    input.disabled=applying||!supported;input.title=supported?'':'Not supported by this engine'
    if(key==='speed')input.value=watchPrefs.speed.toFixed(1);else input.checked=!!watchPrefs[key]
   }
   speedButtons[0].disabled=inputs.speed.disabled||watchPrefs.speed<=1
   speedButtons[1].disabled=inputs.speed.disabled||watchPrefs.speed>=12
   for(const key in assetInputs){assetInputs[key].disabled=applying||!player||!assetSupported[key];assetInputs[key].title=assetSupported[key]?'':'Not supported by this engine';assetInputs[key].value=assetSupported[key]?watchAssets[key]:'default'}
   play.disabled=timeline.disabled=applying||!player
  }
  function updatePlay(){const paused=!player||player.paused;panel.classList.toggle('playing',!paused);play.setAttribute('aria-label',paused?'Play preview':'Pause preview');updateTime()}
  function toggle(){if(!player||applying)return;if(player.paused)player.play().catch(console.warn);else player.pause()}
  stage.addEventListener('click',toggle)
  screen.append(panel,options)
  function pause(){player?.pause()}
  function onAudio(){pause()}
  function onPage(e){if(e.detail!=='songs')pause()}
  function onHidden(){if(document.hidden)pause()}
  cleanup=()=>{
   closeWatchScreen(panel);abort.abort()
   audio?.removeEventListener('play',onAudio)
   window.removeEventListener('xx-page',onPage)
   document.removeEventListener('visibilitychange',onHidden)
   if(player){watchPlayers.delete(player);player.dispose()}
  }
  audio?.addEventListener('play',onAudio)
  window.addEventListener('xx-page',onPage)
  document.addEventListener('visibilitychange',onHidden)
  try{
   const url=path+'&chart='+d+'&watch=manifest&server='+encodeURIComponent(sonolusSource())+'&skin='+encodeURIComponent(watchAssets.skin)+'&sfx='+encodeURIComponent(watchAssets.sfx)
   const manifest=fetch(url,{signal:abort.signal}).then(async r=>{if(!r.ok)throw Error('Sonolus Watch data unavailable');return r.json()})
   const [runtime,files]=await Promise.all([import('/watch-runtime/index.js'),manifest])
   if(token!==generation)return
   if(!files.watch||!files.configuration||!files.level)throw Error('Missing engine resources')
   assetSupported=files.assetChoices||{}
   files.runtime={...files.runtime,options:watchOptions()}
   player=await runtime.mountWatchPreview(stage,files,{controls:false,settings:false,maxPixelRatio:2,locale:'en',onProgress:value=>{if(token===generation)status.textContent='Loading chart · '+Math.round(value*100)+'%'}})
   if(token!==generation){player.dispose();return}
   watchPlayers.add(player)
   const correct=Object.fromEntries(Object.keys(inputs).flatMap(key=>Object.entries(optionChanges(key,watchPrefs[key]))).filter(([name,value])=>player.getWatchOptions()[name]!==value))
   if(Object.keys(correct).length)await player.setOptions(correct)
   if(token!==generation)return
   updateInputs();updatePlay()
   player.addEventListener('pause',updatePlay);player.addEventListener('ended',updatePlay);player.addEventListener('timeupdate',updateTime)
   player.addEventListener('play',()=>{window.xxStopSorterPreview?.();window.xxPauseMusicForPreview?.();stopSongPreview();updatePlay();audio?.pause();for(const other of watchPlayers)if(other!==player)other.pause()})
   if(resume&&Number.isFinite(resume.time))await player.seek(resume.time)
   if(token!==generation)return
   if(resume?.playing&&active&&!document.hidden)player.play().catch(console.warn)
   else if(!active||document.hidden)player.pause()
   if(files.bgm)status.remove();else{status.textContent='Audio unavailable';status.classList.add('sb-watch-warning')}
  }catch(error){
   if(token!==generation)return
   cleanup();cleanup=()=>{};screen.replaceChildren()
   const errorPanel=make('div','sb-preview-box sb-preview-error');screen.append(errorPanel);message(errorPanel,'3D Watch preview unavailable for this chart.',()=>showWatch(resume))
   if(watchAssets.skin!=='default'||watchAssets.sfx!=='default')errorPanel.querySelector('.sb-empty')?.append(btn('Use chart assets',()=>{watchAssets.skin=watchAssets.sfx='default';rememberWatchAssets();showWatch(resume)}))
   console.warn('Sonolus Watch preview',error)
  }
 }
 function showFlat(){
  clear();activate('preview')
  const token=generation
  const wrap=make('div','sb-sheet sb-preview-box')
  const img=make('img'),label=make('div','sb-sheet-loading','Loading chart…')
  let index=0
  img.alt='Full chart · '+names[d];img.hidden=true
  function failed(){
   if(token!==generation)return
   if(++index<images.length){img.src=images[index];return}
   wrap.replaceChildren();wrap.classList.add('sb-preview-error')
   message(wrap,'Chart image unavailable.',showFlat)
   if(s.hololive)addLink(wrap,'Open on Holodori','https://holodori.best/songs/'+encodeURIComponent(s.id))
  }
  img.onload=()=>{
   if(token!==generation)return
   label.remove();img.hidden=false
  }
  if(s.hololive){
   img.tabIndex=0;img.setAttribute('role','button');img.style.cursor='zoom-in'
   img.onclick=()=>window.xxOpenImageLightbox?.(img.currentSrc||img.src,img.alt)
   img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}}
  }
  img.onerror=failed
  cleanup=()=>{img.onload=null;img.onerror=null;img.removeAttribute('src')}
  wrap.append(label,img);screen.append(wrap)
  if(images.length)img.src=images[0];else failed()

 }
 const preferFlat=new URLSearchParams(location.hash.split('?')[1]||'').get('preview')==='2d'||preferredPreview==='preview'
 if(custom){const probe=new Image();probe.onload=()=>{if(!parent.isConnected)return;flat.hidden=false;if(preferFlat&&generation===1)showFlat()};probe.onerror=()=>{flat.remove()};probe.src=images[0];showWatch()}else if(preferFlat)showFlat();else showWatch()
 return clear
}
`
