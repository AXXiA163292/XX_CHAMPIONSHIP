// Watch playback and Sbuga chart images. No local note renderer.
export const previewScript = String.raw`
const watchPlayers=new Set()
function pauseWatchPlayers(){for(const player of watchPlayers)player.pause()}
let preferredPreview='watch'
try{preferredPreview=localStorage.getItem('xx.chart.view')==='preview'?'preview':'watch'}catch{}
function rememberPreview(value){preferredPreview=value;try{localStorage.setItem('xx.chart.view',value)}catch{}}
function preview(parent,s,d,path,audio){
 const custom=kind==='custom'
 const difficulty={ez:'easy',nm:'normal',hr:'hard',ex:'expert',ms:'master',ap:'append'}[d]
 const regions=['jp','en','tc','kr','cn'].filter(r=>s['game_'+r]||s['publishedAt_'+r])
 const officialRegions=[...new Set(['jp',...regions,'en','tc','kr','cn'])]
 const images=custom?[path+'&chart='+d+'&preview=1']:/^\d+$/.test(s.id)&&difficulty?
  officialRegions.map(r=>'https://sbugaisthemostsbuga.sbuga.com/pjsk_data/'+(r==='tc'?'tw':r)+'/music/music_score/'+String(s.id).padStart(4,'0')+'_01/'+difficulty+'.png'):[]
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
  let player,observer
  const panel=make('div','sb-watch'),status=make('div','sb-watch-status','Loading Sonolus engine…'),tools=make('div','sb-watch-tools')
  const fullscreen=btn('Fullscreen',()=>document.fullscreenElement?document.exitFullscreen():panel.requestFullscreen?.().catch(()=>{}))
  if(panel.requestFullscreen)tools.append(fullscreen)
  const stage=make('div','sb-watch-stage')
  panel.append(stage,status,tools);screen.append(panel)
  function pause(){player?.pause()}
  function onAudio(){pause()}
  function onPage(e){if(e.detail!=='songs')pause()}
  function onHidden(){if(document.hidden)pause()}
  cleanup=()=>{
   abort.abort();observer?.disconnect()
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
   player=await runtime.mountWatchPreview(stage,files,{maxPixelRatio:2,locale:'en',onProgress:value=>{if(token===generation)status.textContent='Loading chart · '+Math.round(value*100)+'%'}})
   if(token!==generation){player.dispose();return}
   watchPlayers.add(player)
   player.addEventListener('play',()=>{audio?.pause();for(const other of watchPlayers)if(other!==player)other.pause()})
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
  const img=make('img'),zoom=select(make('select'),[['fit','Fit'],...([25,50,75,100,125,150,200].map(z=>[String(z),z+'%']))],'fit')
  const label=make('div','sb-muted','Loading chart…')
  let index=0
  img.alt='Full chart · '+names[d];img.hidden=true
  zoom.setAttribute('aria-label','Chart zoom')
  const open=btn('Open PNG',()=>window.open(images[index],'_blank','noopener'))
  open.disabled=true;zoom.disabled=true
  function resize(){const height=zoom.value==='fit'?Math.max(260,Math.min(700,window.innerHeight*.62)):img.naturalHeight*Number(zoom.value)/100;img.style.height=Math.round(height)+'px';img.style.width='auto'}
  function failed(){
   if(token!==generation)return
   if(++index<images.length){img.src=images[index];return}
   wrap.replaceChildren();tools.replaceChildren()
   message(wrap,'Sbuga chart image unavailable.',showFlat)
  }
  img.onload=()=>{
   if(token!==generation)return
   label.remove();img.hidden=false;open.disabled=false;zoom.disabled=false;resize()
  }
  img.onerror=failed;zoom.onchange=resize
  window.addEventListener('resize',resize)
  cleanup=()=>{window.removeEventListener('resize',resize);img.onload=null;img.onerror=null;img.removeAttribute('src')}
  tools.append(zoom,open);wrap.append(label,img);screen.append(tools,wrap)
  if(images.length)img.src=images[0];else failed()
 }
 if(preferredPreview==='preview')showFlat();else showWatch()
 return clear
}
`
