// Sonolus Watch playback and cached chart images.
export const previewScript = String.raw`
const watchPlayers=new Set()
function pauseWatchPlayers(){for(const player of watchPlayers)player.pause()}
let preferredPreview='watch'
try{preferredPreview=localStorage.getItem('xx.chart.view')==='preview'?'preview':'watch'}catch{}
function rememberPreview(value){preferredPreview=value;try{localStorage.setItem('xx.chart.view',value)}catch{}}
const watchDefaults={speed:10.5,mirror:0,skill:0,simline:1,judgment:0}
let watchPrefs={...watchDefaults}
try{const saved=JSON.parse(localStorage.getItem('xx.watch.options.v1')||'{}');for(const key of Object.keys(watchDefaults))if(Number.isFinite(saved[key]))watchPrefs[key]=key==='speed'?Math.max(1,Math.min(12,saved[key])):Number(!!saved[key])}catch{}
const watchAliases={speed:['#NOTE_SPEED','Note Speed'],mirror:['#MIRROR','Mirror Mode'],skill:['Skill Effect','Display Skill','Skill Display','Skill','Show Skill','Skill Effect Display'],simline:['#SIMLINE','Simultaneous Line','Multi Tap Line','Simultaneous Note Line','Simultaneous Note Connection'],judgment:['Auto Judgment Display','Auto Judgement Display','Auto Judgment','Auto Judgement','Judgment Display','Judgement Display','Display Judgment','Show Judgment','Auto Judgment Text','#AUTO_JUDGMENT','#JUDGMENT','#JUDGMENT_DISPLAY']}
function watchOptions(){return Object.fromEntries(Object.entries(watchAliases).flatMap(([key,names])=>names.map(name=>[name,watchPrefs[key]])))}
function preview(parent,s,d,path,audio){
 const custom=kind==='custom'
 const difficulty={ez:'easy',nm:'normal',hr:'hard',ex:'expert',ms:'master',ap:'append'}[d]
 const regions=['jp','en','tc','kr','cn'].filter(r=>s['game_'+r]||s['publishedAt_'+r])
 const officialRegions=[...new Set(['jp',...regions,'en','tc','kr','cn'])]
 const images=custom?[path+'&chart='+d+'&preview=1']:[...new Set([safe(s[d+'ChartPng']),...(/^\d+$/.test(s.id)&&difficulty?officialRegions.map(r=>'https://sbugaisthemostsbuga.sbuga.com/pjsk_data/'+(r==='tc'?'tw':r)+'/music/music_score/'+String(s.id).padStart(4,'0')+'_01/'+difficulty+'.png'):[])].filter(Boolean))]
 const menu=make('div','sb-actions'),screen=make('div')
 const watch=btn('3D',()=>showWatch()),flat=btn('2D',()=>showFlat())
 menu.append(watch,flat);parent.append(menu,screen)
 let generation=0,cleanup=()=>{}
 function clear(){generation++;cleanup();cleanup=()=>{};screen.replaceChildren()}
 function activate(mode){
  rememberPreview(mode)
  watch.setAttribute('aria-pressed',String(mode==='watch'))
  flat.setAttribute('aria-pressed',String(mode==='preview'))
 }
 async function showWatch(){
  clear();activate('watch');audio?.pause()
  const token=generation,abort=new AbortController()
  let player,applying=false
  const panel=make('div','sb-watch'),status=make('div','sb-watch-status','Loading Sonolus engine…')
  const stage=make('div','sb-watch-stage')
  const play=btn('▶',toggle,'sb-watch-play'),fullscreen=btn('⛶',()=>document.fullscreenElement?document.exitFullscreen():panel.requestFullscreen?.().catch(()=>{}),'sb-watch-full')
  play.setAttribute('aria-label','Play preview');play.disabled=true
  fullscreen.setAttribute('aria-label','Fullscreen')
  panel.append(stage,play);if(panel.requestFullscreen)panel.append(fullscreen)
  const options=make('details','sb-watch-options'),fields=make('div','sb-watch-fields')
  options.append(make('summary','','Options'),fields)
  const inputs={}
  for(const [key,label] of [['speed','Note speed'],['mirror','Mirror Mode'],['skill','Display skill'],['simline','Multi tap line'],['judgment','Auto Judgement display']]){
   const row=make('label','sb-watch-option'),input=make('input'),name=make('span','',label)
   input.type=key==='speed'?'number':'checkbox';input.disabled=true
   if(key==='speed'){input.min='1';input.max='12';input.step='0.1';input.value=String(watchPrefs[key])}else input.checked=!!watchPrefs[key]
   inputs[key]=input;row.append(name,input);fields.append(row)
   input.onchange=async()=>{
    if(!player||applying)return
    const previous=watchPrefs[key],value=key==='speed'?Number(input.value):Number(input.checked)
    if(!Number.isFinite(value)||key==='speed'&&(value<1||value>12)){input.value=String(previous);return}
    const name=optionName(key);if(!name)return
    applying=true;watchPrefs[key]=value;updateInputs()
    try{await player.setOptions({[name]:value});try{localStorage.setItem('xx.watch.options.v1',JSON.stringify(watchPrefs))}catch{}}
    catch(error){watchPrefs[key]=previous;if(key==='speed')input.value=String(previous);else input.checked=!!previous;console.warn('Watch option',error)}
    finally{applying=false;updateInputs()}
   }
  }
  function optionName(key){
   const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/judgement/g,'judgment')
   const aliases=watchAliases[key].map(normalize),actual=player?.engineOptions||[]
   const match=actual.find(o=>aliases.includes(normalize(o.name))||aliases.includes(normalize(typeof o.title==='object'?o.title.en:o.title)))||actual.find(o=>key==='judgment'&&/auto.*judg|judg.*display|display.*judg/i.test(o.name))
   return match?.name
  }
  function updateInputs(){for(const key in inputs){inputs[key].disabled=applying||!optionName(key);inputs[key].title=!optionName(key)?'Not supported by this engine':''}play.disabled=applying||!player}
  function updatePlay(){const paused=!player||player.paused;panel.classList.toggle('playing',!paused);play.textContent=paused?'▶':'Ⅱ';play.setAttribute('aria-label',paused?'Play preview':'Pause preview')}
  function toggle(){if(!player||applying)return;if(player.paused)player.play().catch(console.warn);else player.pause()}
  stage.addEventListener('click',toggle)
  screen.append(panel,status,options)
  function pause(){player?.pause()}
  function onAudio(){pause()}
  function onPage(e){if(e.detail!=='songs')pause()}
  function onHidden(){if(document.hidden)pause()}
  cleanup=()=>{
   abort.abort()
   audio?.removeEventListener('play',onAudio)
   window.removeEventListener('xx-page',onPage)
   document.removeEventListener('visibilitychange',onHidden)
   if(player){watchPlayers.delete(player);player.dispose()}
  }
  audio?.addEventListener('play',onAudio)
  window.addEventListener('xx-page',onPage)
  document.addEventListener('visibilitychange',onHidden)
  try{
   const url=path+'&chart='+d+'&watch=manifest&server='+encodeURIComponent(sonolusSource())
   const manifest=fetch(url,{signal:abort.signal}).then(async r=>{if(!r.ok)throw Error('Sonolus Watch data unavailable');return r.json()})
   const [runtime,files]=await Promise.all([import('/watch-runtime/index.js'),manifest])
   if(token!==generation)return
   if(!files.watch||!files.configuration||!files.level)throw Error('Missing engine resources')
   files.runtime={...files.runtime,options:watchOptions()}
   player=await runtime.mountWatchPreview(stage,files,{controls:false,settings:false,maxPixelRatio:2,locale:'en',onProgress:value=>{if(token===generation)status.textContent='Loading chart · '+Math.round(value*100)+'%'}})
   if(token!==generation){player.dispose();return}
   watchPlayers.add(player)
   const correct=Object.fromEntries(Object.keys(inputs).map(key=>[optionName(key),watchPrefs[key]]).filter(([name,value])=>name&&player.getWatchOptions()[name]!==value))
   if(Object.keys(correct).length)await player.setOptions(correct)
   if(token!==generation)return
   updateInputs();updatePlay()
   player.addEventListener('pause',updatePlay);player.addEventListener('ended',updatePlay)
   player.addEventListener('play',()=>{updatePlay();audio?.pause();for(const other of watchPlayers)if(other!==player)other.pause()})
   if(!active||document.hidden)player.pause()
   if(files.bgm)status.remove();else status.textContent='Audio unavailable from this chart source.'
  }catch(error){
   if(token!==generation)return
   cleanup();cleanup=()=>{};screen.replaceChildren()
   message(screen,'3D Watch preview unavailable for this chart.',showWatch)
   console.warn('Sonolus Watch preview',error)
  }
 }
 function showFlat(){
  clear();activate('preview')
  const token=generation
  const wrap=make('div','sb-sheet'),tools=make('div','sb-actions')
  const img=make('img'),zoom=select(make('select'),[25,50,75,100,125,150,200].map(z=>[String(z),z+'%']),'50')
  const label=make('div','sb-muted','Loading chart…')
  let index=0
  img.alt='Full chart · '+names[d];img.hidden=true
  zoom.setAttribute('aria-label','Chart zoom')
  zoom.disabled=true
  function resize(){const height=img.naturalHeight*Number(zoom.value)/100;img.style.height=Math.round(height)+'px';img.style.width='auto'}
  function failed(){
   if(token!==generation)return
   if(++index<images.length){img.src=images[index];return}
   wrap.replaceChildren();tools.replaceChildren()
   message(wrap,'Chart image unavailable.',showFlat)
  }
  img.onload=()=>{
   if(token!==generation)return
   label.remove();img.hidden=false;zoom.disabled=false;resize()
  }
  img.onerror=failed;zoom.onchange=resize
  window.addEventListener('resize',resize)
  cleanup=()=>{window.removeEventListener('resize',resize);img.onload=null;img.onerror=null;img.removeAttribute('src')}
  tools.append(zoom);wrap.append(label,img);screen.append(tools,wrap)
  if(images.length)img.src=images[0];else failed()
 }
 if(preferredPreview==='preview')showFlat();else showWatch()
 return clear
}
`
