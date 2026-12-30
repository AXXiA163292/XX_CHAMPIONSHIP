import {songTitlesScript} from './song-titles.ts'
import {liveTransportScript} from './live-transport.ts'
import {defaultLiveTestPools} from './live-championship.ts'
import {liveProgramOutputScript} from './live-program-output.ts'
import {liveRendererScript} from './live-renderer.ts'
import {liveStudioStyle} from './live-studio.ts'
import {RESULT_PAGE_MS,LIVE_OUTRO_VISUAL_MS} from './live-timeline.ts'
export function livePage(studio:boolean){
 return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="modulepreload" href="/watch-runtime/index.bundle.js"><title>XX! Live</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&family=Space+Grotesk:wght@500;600;700&family=Red+Hat+Display:wght@400;500;600;700;800;900&display=swap"><style>${liveStudioStyle}.live-intro{position:relative;overflow:hidden;isolation:isolate;min-height:220px;display:grid;place-items:center;text-align:center;padding:20px}.live-intro-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(20px) brightness(.35);z-index:-2}.live-intro-type{position:absolute;inset:0;overflow:hidden;font-size:clamp(36px,8vw,100px);font-weight:900;line-height:.9;opacity:.22;z-index:-1;animation:live-type 8s linear infinite}.live-intro-card{animation:live-reveal .8s .4s both}.live-intro-card img{width:min(28vw,180px);border-radius:8px}.live-intro-card h2{margin:8px}.live-intro-card p{margin:4px}@keyframes live-type{from{transform:translateY(-10%)}to{transform:translateY(10%)}}@keyframes live-reveal{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}[data-round-status]{padding-bottom:9px;background:linear-gradient(90deg,var(--accent,#8ad9f8) var(--ready,0%),#80808030 0) bottom/100% 3px no-repeat;font-variant-numeric:tabular-nums}
.director-actions button{min-height:42px;border-radius:10px}.director-actions button:active{transform:scale(.98)}
.live-program canvas{box-shadow:0 10px 32px #0002}
.branch-menu{position:absolute;inset:0;z-index:6;overflow:auto;background:linear-gradient(155deg,#15172af5,#34233af7);color:white;display:flex;flex-direction:column;align-items:center;padding:clamp(8px,2vw,24px);gap:10px;overscroll-behavior:contain}
.branch-menu .branch-list{display:flex;justify-content:center;flex-wrap:wrap;width:100%;gap:10px}
.branch-menu button{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:7px;flex:none;min-height:44px;background:#ffffff10;color:white;border:1px solid #ffffff36;border-radius:16px;padding:10px 14px;font-weight:800;font-size:16px;max-width:100%;cursor:pointer}
.branch-menu button:is(:hover,:focus-visible){background:#ffffff24;border-color:#ffc1df}
.branch-menu button.primary{background:#ffbbda;color:#321b33;width:min(92%,780px);min-height:clamp(92px,17vw,184px);font-size:clamp(30px,5vw,58px)}
.branch-menu small{font-size:12px;opacity:.85}
.branch-people{display:flex;flex-wrap:wrap;justify-content:center;gap:5px}
.branch-member{display:grid;justify-items:center;gap:3px;font-size:11px;font-variant-numeric:tabular-nums;min-width:40px}
.branch-member img{width:clamp(30px,4vw,48px);aspect-ratio:1;border-radius:50%;object-fit:cover;background:#ffffff19}
.branch-menu .focus-grid{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:clamp(2px,.55vw,10px);min-width:620px}
.branch-menu:has(.focus-grid){align-items:safe center}
.branch-menu .focus-grid button{padding:5px 1px;min-width:0;border-radius:10px}
.focus-grid .branch-people,.focus-grid .branch-member{width:100%;min-width:0}
.focus-grid .branch-member img{width:min(80%,8vh,84px)}
.branch-member span{max-width:92px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.focus-grid .branch-member span{width:100%;max-width:100%;font-size:clamp(10px,1vw,15px)}
#program.live-wide,#program.live-wide>.live-program,#program.live-wide>.live-program>canvas{display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-height:none!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;aspect-ratio:auto!important;background:#101018;object-fit:fill!important}
#program.live-wide{position:fixed!important;z-index:2147483647;overflow:hidden}
#program.live-wide>.live-controls{display:none!important}
#program.live-wide .viewer-actions{right:max(12px,env(safe-area-inset-right))!important;bottom:max(12px,env(safe-area-inset-bottom))!important}
@media(orientation:portrait){#program.live-wide>.live-program{width:100dvh!important;height:100dvw!important;transform-origin:top left;transform:translateX(100dvw) rotate(90deg)}}
body.live-pip .live-header,body.live-pip #events,body.live-pip #idPanel,body.live-pip #status,body.live-pip .viewer-actions{display:none!important}body.live-pip .live-wrap,body.live-pip #program,body.live-pip .live-program{margin:0!important;padding:0!important;width:100vw!important;max-width:none!important;height:100vh!important}body.live-pip canvas{width:100%!important;height:100%!important;object-fit:contain}body.live-pip .live-controls,body.live-pip #collection{display:none!important}body.live-pip .live-studio .live-program{position:fixed!important;inset:0!important;max-height:none!important;width:100vw!important}body.live-pip #program{display:block!important}.live-header{flex-wrap:wrap}</style></head><body><header class="live-header"><a class="live-brand" href="/">XX!</a><h1>${studio?'LIVE STUDIO':'Live'}</h1>${studio?'<span title="Spectators" style="display:inline-flex;align-items:center;gap:5px"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><output id="audience" aria-label="Spectators">0</output></span>':''}<a class="live-button" href="/live" id="backLive" hidden>All shows</a><a class="live-button" href="/">Home</a></header><div class="live-wrap"><section id="events" class="live-panel" hidden></section><div id="idPanel" hidden><input id="id" type="hidden"><button id="open" hidden>Open</button></div><section id="create" class="live-panel" hidden><h2>Test replay show</h2><div class="live-create"><label>Edition <select id="edition" aria-label="Edition"></select></label><label>Test format <select id="testMode"><option value="edition-replay">Group + finals replays</option><option value="replay">Group replays only</option><option value="finals-replay">Finals replays only</option></select></label><label>Test spectator handles <input id="handles" placeholder="Optional handles, comma-separated"></label></div><div class="test-pools"><section id="testGroups"><h3>Group stage</h3>${Array.from({length:6},(_,i)=>'<label>G'+(i+1)+'<input type="url" id="testG'+(i+1)+'" value="'+defaultLiveTestPools.group[i]+'" placeholder="UntitledCharts level URL"></label>').join('')}</section><section id="testFinals"><h3>Finals</h3>${Array.from({length:4},(_,i)=>'<label>F'+(i+1)+'<input type="url" id="testF'+(i+1)+'" value="'+defaultLiveTestPools.finals[i]+'" placeholder="UntitledCharts level URL"></label>').join('')}<div id="ultimateTests" hidden><label>Loved chart<input type="url" id="testF5" placeholder="UntitledCharts level URL"></label><label>Ultimate chart<input type="url" id="testF6" placeholder="UntitledCharts level URL"></label></div></section></div><div class="director-actions"><button id="launch" class="primary">Create test</button><button type="button" id="clearPools">Clear URLs</button><button id="resetPools">Restore default charts</button></div></section><p id="status"></p><section id="collection" hidden></section><main id="program"></main></div><script>
${liveRendererScript}
try{const theme=localStorage.getItem('xx_theme')||'system',color=localStorage.getItem('xx_color')||'default',month=new Date().getMonth();document.documentElement.dataset.theme=theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):theme;document.documentElement.dataset.season=color==='seasonal'?(month<2||month===11?'WINTER':month<5?'SPRING':month<8?'SUMMER':'FALL'):color}catch{}
const studio=${JSON.stringify(studio)},id=document.getElementById('id'),status=document.getElementById('status'),program=document.getElementById('program');if(studio)program.className='live-studio';id.value=new URLSearchParams(location.search).get('id')||'';if(id.value){document.body.classList.add('broadcast-open');document.getElementById('backLive').hidden=false;}let state=null,timer=null,generation=0,scanTimer=null,scanBusy=false;const progress=new Map(),collection=document.getElementById('collection');
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function playerName(handle){return state?.session.displayNames?.[handle]||handle}
const sourceLayer=node('div',''),sourceHosts=new Map(),openDetails=new Set();
sourceLayer.className='live-source-layer';sourceLayer.setAttribute('aria-hidden','true');document.body.append(sourceLayer);
function rotationPool(s){return s.sources.filter(x=>x.kind==='replay'&&!s.replayExcluded?.includes(x.handle)).slice(0,50)}
let branchChoice=null,branchMenu=false,choosingUser=false,focusDraft=[]
function branchRoster(s){
 return [...new Set([...s.handles,...rotationPool(s).map(x=>x.handle)])].filter(h=>!s.replayExcluded?.includes(h)).sort((a,b)=>Number(a)-Number(b))
}
function branchGroups(handles){
 const n=Math.ceil(handles.length/6),groups=[]
 for(let i=0,start=0;i<n;i++){
  const size=Math.floor(handles.length/n)+(i<handles.length%n?1:0)
  groups.push(handles.slice(start,start+size));start+=size
 }
 return groups
}
const viewCache=new WeakMap()
function branchSession(s){
 if(!branchChoice||s.branchView)return s
 const cached=viewCache.get(s)
 if(cached?.choice===branchChoice)return cached.session
 const handles=branchChoice.users?branchChoice.users.filter(h=>branchRoster(s).includes(h)):branchChoice.user?[branchChoice.user]:branchGroups(branchRoster(s))[branchChoice.index]||[]
 const sources=handles.flatMap(h=>rotationPool(s).filter(x=>x.handle===h))
 const session={...s,branchView:true,handles,sources,slots:sources.map(x=>x.id)}
 viewCache.set(s,{choice:branchChoice,session})
 return session
}
let displayedGrid=null
const gridPlans=new WeakMap()
function rotatingSession(s,aheadMs=0,steps=0,raw=false){
 s=branchSession(s)
 if(s.scene!=='gameplay'||!state)return s;
 const t=state.preparingAt!=null?{...state.timeline,playing:false}:state.timeline,p=Math.max(0,Math.min(1,(t.positionMs+(t.playing?Math.max(0,Date.now()+liveClockOffset+aheadMs-t.anchorMs):0))/Math.max(1,t.durationMs)));
 const tenth=Math.floor(p*10+1e-8)
 const step=Math.min(9,tenth+steps)
 let plans=gridPlans.get(s)
 if(!plans){plans=new Map();gridPlans.set(s,plans)}
 if(!plans.has(step))plans.set(step,planGrid(s,step))
 const target=plans.get(step)
 if(raw||aheadMs||steps||!displayedGrid)return target
 return {...target,slots:displayedGrid.slots}
}
function planGrid(s,step){
 if(s.branchView)return {...s,slots:s.slots.slice()}
 const pool=rotationPool(s).sort((a,b)=>Number(a.handle)-Number(b.handle))
 // The same round seed gives every viewer the same draw before the top three are pinned at 60%.
 let seed=Array.from([s.edition,s.stage,s.group,s.round].join(':')).reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,0)
 function shuffle(items){
  for(let i=items.length-1;i>0;i--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const j=Math.floor(seed*(i+1)/4294967296)
   ;[items[i],items[j]]=[items[j],items[i]]
  }
  return items
 }
 shuffle(pool)
 if(pool.length<=6)return {...s,slots:pool.map(x=>x.id)}
 const scores=new Map((state.results||[]).map(r=>[r.handle,r]))
 const finalists=pool.slice().sort((a,b)=>{
  const x=scores.get(a.handle)||{},y=scores.get(b.handle)||{}
  return (y.pp||0)-(x.pp||0)||(y.perfect||0)-(x.perfect||0)||(y.combo||0)-(x.combo||0)||Number(a.handle)-Number(b.handle)
 }).slice(0,6)
 const nonFinalists=pool.filter(x=>!finalists.includes(x)),ordered=[...nonFinalists,...finalists];
 if(step>=6){const pinned=finalists.slice(0,3),rest=ordered.filter(x=>!pinned.includes(x));const rotating=step===9?finalists.slice(3):Array.from({length:3},(_,i)=>rest[(36+(step-6)*3+i)%rest.length]);return {...s,slots:[...pinned,...rotating].map(x=>x.id)}}
 const draw=Array.from({length:6},(_,i)=>ordered[(step*6+i)%ordered.length])
 seed=(seed+Math.imul(step,2654435761))>>>0
 return {...s,slots:shuffle(draw).map(x=>x.id)}
}
let rotationKey='';
let rotationPrewarming=false;
function rotationPrewarmDue(){const t=state.timeline;const position=t.positionMs+(t.playing?Math.max(0,Date.now()+liveClockOffset-t.anchorMs):0);const segment=Math.max(1,t.durationMs/10);return t.playing&&position<segment*9&&position%segment>=segment/2}
function refreshRotation(){
 if(typeof studio!=='undefined'&&!studio&&!viewerStarted)return
 if(!state||state.session.scene!=='gameplay')return
 const s=rotatingSession(state.session,0,0,true)
 const key=s.slots.join('|')
 if(key!==rotationKey||displayedGrid?.pending||rotationPrewarming!==rotationPrewarmDue())syncSourceHosts(s)
}
function syncSourceHosts(s){
 s=branchSession(s)
 if(!studio&&!viewerStarted&&branchRoster(state.session).length>6)return
 const preload=studio?['countdown','groups','delay-wait','song-pick','new-music','gameplay']:['new-music','gameplay',...(state.announcementComplete?['delay-wait']:[])]
 const pool=rotationPool(s)
 // Keep renderers for the current and upcoming grids, with only two extra engines.
 const wanted=new Set(s.scene!=='gameplay'&&preload.includes(s.scene)?planGrid(s,0).slots:[])
 const start=new Set(wanted)
 if(s.scene==='gameplay'){
  const target=rotatingSession(state.session,0,0,true).slots
  const previous=displayedGrid?.slots||target
  const music=programMusicKey(state.session)
  const ready=key=>{const e=livePlayers.get(key);return !!(e?.error||e?.player&&e.lastAnchor!==undefined&&!e.busy)}
  const pending=target.some(key=>!ready(key))
  const slots=pending?previous:target
  rotationKey=target.join('|')
  displayedGrid={slots,target:rotationKey,pending}
  wanted.clear();start.clear()
  for(const key of [...slots,...target])start.add(key)
  if(music)start.add(music)
  for(const key of start)wanted.add(key)
  rotationPrewarming=rotationPrewarmDue()
  if(pool.length>6&&!pending&&rotationPrewarming){
   const upcoming=rotatingSession(state.session,0,1).slots.filter(key=>!start.has(key))
   for(const key of upcoming)wanted.add(key)
   for(const key of upcoming.slice(0,2))start.add(key)
  }
 }else{displayedGrid=null;rotationKey='';if(preload.includes(s.scene)){const music=programMusicKey(state.session);if(music){wanted.add(music);start.add(music)}}}
 // Retain at most two recently used, paused renderers for quick stage returns.
 const parked=[]
 for(const [key,host] of sourceHosts)if(!wanted.has(key)){
  const e=livePlayers.get(key)
  if(s.scene==='gameplay'&&e?.player&&!e.error&&!e.ownsMusic&&state.session.sources.some(x=>x.id===key)){
   e.parkedAt??=Date.now();e.player.bgmVolume=0;parked.push([key,host,e.parkedAt])
  }else{disposeLivePlayer(key);host.remove();sourceHosts.delete(key)}
 }
 parked.sort((a,b)=>b[2]-a[2])
 for(const [key,host] of parked.slice(2)){disposeLivePlayer(key);host.remove();sourceHosts.delete(key)}
 for(const [key] of parked.slice(0,2)){const player=livePlayers.get(key)?.player;if(player&&!player.paused)player.pause()}
 // Keep only the visible grid, audio owner, and limited warm renderers.
 for(const key of wanted){const e=livePlayers.get(key);if(e)e.parkedAt=undefined}
 // Size hidden renderers to the output grid instead of drawing nine full-size previews.
 const count=Math.min(6,Math.max(s.slots.length,s.handles.filter(h=>!s.replayExcluded?.includes(h)).length))
 const width=programCanvas.height===1080?(count>4?384:count>2?576:count>1?864:1248):programCanvas.height>720?(count>4?352:count>2?528:800):(count>4?288:count>2?448:640)
 for(const key of wanted){const source=state.session.sources.find(x=>x.id===key);if(!source)continue;let host=sourceHosts.get(key);if(!host){host=node('div','');host.dataset.replayKey=key;sourceLayer.append(host);sourceHosts.set(key,host)}
 if(host.style.width!==width+'px'){
  host.style.width=width+'px';host.style.height=width*9/16+'px'
 }
 if(source.kind==='replay')mountLiveReplay(key,host,id.value,source.handle,false,s.stage+':'+s.round,!start.has(key));

 }

}
function hasOpeningReplay(s){
 return planGrid(s,0).slots.some(key=>{
  const entry=livePlayers.get(key)
  return entry?.player&&!entry.error&&liveReplayCanvas(entry)
 })
}
function replayReady(s){return !!(s.handles.length&&s.handles.every(h=>s.replayExcluded?.includes(h)||progress.get(h)?.status==='disqualified'||s.sources.some(x=>x.handle===h&&x.kind==='replay'))&&s.slots.length&&planGrid(s,0).slots.every(key=>{const e=livePlayers.get(key);return e?.player&&!e.error&&liveReplayCanvas(e)}))}
const sceneNames={countdown:'Opening countdown',groups:'Groups / finalists','delay-wait':'Player lineup','song-pick':'Song picker','new-music':'New music',gameplay:'Gameplay',heatmap:'Heatmap','round-wait':'Results',results:'Results',standings:'Standings',intermission:'Standings','phase-results':'Phase results overview'};
function directorNext(s){
 const scene=({countdown:'groups',groups:s.stage==='ultimate'?'song-pick':'new-music','delay-wait':state.announcementComplete?'gameplay':s.stage==='ultimate'?'song-pick':'new-music','song-pick':'new-music','new-music':'gameplay',gameplay:'heatmap',heatmap:'results','round-wait':'results',results:'standings'})[s.scene];
 if(scene)return {label:scene==='song-pick'?'Reveal song':'Next: '+sceneNames[scene],action:scene==='song-pick'?{type:'ultimate-pick'}:{type:'studio',action:{type:'scene',scene}},gate:scene==='gameplay'&&s.mode==='replay'?'replays':scene==='heatmap'&&state.outroStartedAt!==undefined?'outro':''};
 if(['standings','intermission'].includes(s.scene)&&state.roundComplete){if(Number(s.round.slice(1))<state.roundCount)return {label:'Next round',action:{type:'next-round'}};if(!state.phaseComplete)return {label:'Phase results overview',action:{type:'studio',action:{type:'scene',scene:'phase-results'}}}}
 if((s.scene==='phase-results'||s.scene==='intermission')&&state.phaseComplete&&(state.phaseIndex??0)+1<(state.plan?.length??0))return {label:'Next phase',action:{type:'next-phase'}}
 return null
}
function setDirectorText(element,value){if(element.textContent!==value)element.textContent=value}
function directorStatus(){
 if(state?.session.scene==='groups'&&state.session.stage!=='group'){
  const label=program.querySelector('[data-final-phase]')
  if(label)label.textContent=finalsOpening(state.session)?'Finals opening':'Finalists'
 }
 program.querySelector('[data-pre-show]')?.syncClock?.()

 if(!studio||!state)return;const s=rotatingSession(state.session),ready=s.slots.filter(k=>{const e=livePlayers.get(k);return e?.player&&!e.error&&liveReplayCanvas(e)}).length;
 const postPlay=s.mode==='replay'&&['heatmap','results','round-wait','standings','phase-results','intermission'].includes(s.scene)
 const summary=program.querySelector('[data-round-status]')
 if(summary){
  const required=postPlay?s.handles.filter(h=>!s.replayExcluded?.includes(h)):s.slots
  const count=postPlay?required.filter(h=>state.replays?.[h]).length:ready
  summary.style.setProperty('--ready',100*count/Math.max(1,required.length)+'%')
  setDirectorText(summary,'Round '+Number(s.round.slice(1))+'/'+(state.roundCount||'?')+' · '+count+'/'+required.length+(postPlay?' replays collected':' screens ready'))
 }
 for(const next of program.querySelectorAll('[data-next-gate=outro]'))next.disabled=Date.now()+liveClockOffset<state.outroStartedAt+${LIVE_OUTRO_VISUAL_MS};for(const next of program.querySelectorAll('[data-next-gate=replays]'))next.disabled=!previewComplete()||!state.durationKnown||(!s.test&&!s.recordingOnly&&state.replayStartAt?Date.now()+liveClockOffset<state.replayStartAt||!hasOpeningReplay(s):!replayReady(s));
 const lineup=s.scene==='new-music'&&introPosition()>=15
 for(const step of program.querySelectorAll('[data-announcement]'))setDirectorText(step,lineup?'Round status':'New music')
 const hint=program.querySelector('[data-ready-hint]');if(hint)hint.hidden=postPlay;if(hint&&!postPlay)setDirectorText(hint,state.session.scene==='gameplay'?(state.outroStartedAt!==undefined?'Replay result reveal':'Replay playback synchronized'):replayReady(s)?state.durationKnown?'Replays ready · '+(state.replayStartAt&&Date.now()+liveClockOffset<state.replayStartAt?'Gameplay in '+Math.ceil((state.replayStartAt-Date.now()-liveClockOffset)/1000)+'s':s.test?'Test playback':'Ready for playback'):'Preparing synchronized timeline…':'Collecting replays · late replays will not stop the show.');
 const lag=program.querySelector('[data-show-delay]');if(lag){const fmt=ms=>{const sec=Math.max(0,Math.round(ms/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};setDirectorText(lag,s.test?'Test · no delay':s.recordingOnly?'Local video':state.originalStartAt?'Delay: '+fmt(s.scene==='gameplay'?Date.now()+liveClockOffset-Math.max(0,state.timeline.positionMs+(state.timeline.playing?Date.now()+liveClockOffset-state.timeline.anchorMs:0))-state.originalStartAt:state.replayStartAt-state.originalStartAt)+' / 3:00 target':'Delay: 3:00 target · waiting for room start')}
 const clock=program.querySelector('[data-replay-clock]');if(clock){const t=state.timeline,seconds=Math.max(0,Math.min(t.durationMs,t.positionMs+(t.playing?Math.max(0,Date.now()+liveClockOffset-t.anchorMs):0))/1000);const fmt=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');const seek=program.querySelector('[data-test-seek]')
 if(seek){
  seek.max=String(t.durationMs)
  if(!seek.dataset.dragging)seek.value=String(Math.round(seconds*1000))
  else return
 }
 setDirectorText(clock,t.positionMs+(t.playing?Math.max(0,Date.now()+liveClockOffset-t.anchorMs):0)<0?'Gameplay intro':fmt(seconds)+' / '+fmt(t.durationMs/1000)+(t.playing?' · Playing':' · Paused'))}
 for(const el of program.querySelectorAll('[data-source-status]')){const key=el.dataset.sourceStatus,source=s.sources.find(x=>x.id===key),entry=livePlayers.get(key);setDirectorText(el,source?.kind==='replay'?(s.slots.includes(key)?liveReplayStatus(entry):'Collected · not selected'):'Unavailable')}
 for(const el of program.querySelectorAll('[data-retry-replay]'))el.hidden=!livePlayers.get(el.dataset.retryReplay)?.error;
}

const recordingDownloads=[];let pendingArchive=null;
window.addEventListener('xx-archive-cancelled',()=>{pendingArchive=null;status.textContent='Download cancelled.'});
window.addEventListener('xx-archive-ready',async()=>{const item=pendingArchive;if(!item)return;try{for(let offset=0;offset<item.blob.size;offset+=192000){const bytes=new Uint8Array(await item.blob.slice(offset,offset+192000).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16000)binary+=String.fromCharCode(...bytes.subarray(i,i+16000));if(!window.XXNativeArchive.write(btoa(binary)))throw Error('Could not write recording');status.textContent='Saving · '+Math.round(100*Math.min(item.blob.size,offset+192000)/item.blob.size)+'%'}status.textContent='Recording saved.'}catch(e){status.textContent=e.message}finally{window.XXNativeArchive.finish();pendingArchive=null}});
${songTitlesScript}
window.xxSongTitles.load('official');window.xxSongTitles.load('custom')
${liveProgramOutputScript}
${liveTransportScript}
function terminateButton(showId,label,onDone){
 const button=node('button','');button.title=label;button.setAttribute('aria-label',label);button.style.cssText='flex:0 0 40px;width:40px;padding:0;display:grid;place-items:center';button.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/></svg>';
 button.onclick=async()=>{if(!confirm(label+'?'))return;button.disabled=true;try{const res=await fetch('/api/live/state?id='+encodeURIComponent(showId),{method:'DELETE'});if(!res.ok&&res.status!==404)throw Error('Could not terminate broadcast');onDone();}catch(e){status.textContent=e.message;button.disabled=false}};
 return button
}
let eventsRefreshing=false;
async function refreshManagement(){if(id.value||eventsRefreshing)return;eventsRefreshing=true;try{await showEvents();if(studio)await archiveLoad()}finally{eventsRefreshing=false}}
const managementHeader=document.querySelector('.live-header');let headerTouch=null;
managementHeader.addEventListener('touchstart',e=>{headerTouch=e.touches[0]?.clientY??null},{passive:true});
managementHeader.addEventListener('touchend',e=>{if(headerTouch!==null&&e.changedTouches[0].clientY-headerTouch>45)void refreshManagement();headerTouch=null},{passive:true});
managementHeader.addEventListener('touchcancel',()=>{headerTouch=null});
managementHeader.addEventListener('wheel',e=>{if(e.deltaY< -15)void refreshManagement()},{passive:true});
async function showEvents(){
 const root=document.getElementById('events');root.hidden=false;
 try{
  const response=await fetch('/api/live/events',{cache:'no-store'});if(!response.ok)throw Error('Live events unavailable');
  const {events,editions}=await response.json();root.replaceChildren();if(studio){const select=document.getElementById('edition');select.replaceChildren();for(const ed of editions||[]){const opt=node('option',ed.name);opt.value=ed.code;select.append(opt)}if(editions?.some(e=>e.active))select.value=editions.find(e=>e.active).code;document.getElementById('launch').disabled=!select.options.length;select.dispatchEvent(new Event('change'))}
  if(id.value){const toggle=node('button','All shows');const list=node('div','');list.hidden=true;toggle.onclick=()=>{list.hidden=!list.hidden};root.append(toggle,list);renderEvents(list,events);return}
  renderEvents(root,events);
 }catch(e){root.replaceChildren(node('p',e.message))}
}
async function renderTestShows(root){
 const key='xx.live.testShows';
 try{
  const ids=[...new Set(JSON.parse(localStorage.getItem(key)||'[]'))].filter(id=>typeof id==='string'&&/^test-[a-zA-Z0-9_-]+$/.test(id));
  if(!ids.length)return;
  const section=node('section','');section.append(node('h3','Test replay shows'));root.prepend(section);
  const expired=new Set();
  for(let i=0;i<ids.length;i+=4){
   const results=await Promise.all(ids.slice(i,i+4).map(async showId=>{
    try{const response=await fetch('/api/live/state?id='+encodeURIComponent(showId)+'&status=1',{cache:'no-store'});return {showId,expired:response.status===404}}catch{return {showId,expired:false}}
   }));
   for(const result of results){
    if(result.expired){expired.add(result.showId);continue}
    const row=node('div','');row.className='live-event';row.append(node('span',result.showId));const open=node('button','Open studio');open.onclick=()=>{location.href='/live?studio=1&id='+encodeURIComponent(result.showId)};row.append(open,terminateButton(result.showId,'Terminate test broadcast',()=>{const current=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify(current.filter(x=>x!==result.showId)));row.remove();if(section.children.length===1)section.remove()}));section.append(row)
   }
  }
  if(expired.size){const current=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify(current.filter(id=>!expired.has(id))))}
  if(section.children.length===1)section.remove()
 }catch{}
}
function renderEvents(root,events){
 if(studio)void renderTestShows(root);

 if(!events.length){root.append(node('p','No scheduled replay shows.'));return}
 for(const kind of ['edition','recording']){
  const entries=events.filter(e=>e.kind===kind);if(!entries.length)continue;
  const section=node('section','');section.append(node('h3',kind==='edition'?'Championship replay shows':'Earlier group videos'));root.append(section);
  for(const event of entries){
   const row=node('div','');row.className='live-event';const info=node('div',''),actions=node('div','');info.className='live-event-info';actions.className='live-event-actions';row.append(info,actions);
   const name=event.name+(kind==='recording'?' · Group '+event.group:'');info.append(node('strong',name),node('span',kind==='recording'?event.roundCount+' rounds · local recording':new Date(event.startsAt).toLocaleString()+' · '+event.roundCount+' rounds'));
   if(kind==='edition'){const watch=node('button','Watch');watch.onclick=()=>{location.href='/live?watch=1&id='+encodeURIComponent(event.id)};actions.append(watch)}
   if(studio){const create=node('button',kind==='recording'?'Produce video':'Open studio');create.className='primary';create.onclick=async()=>{create.disabled=true;try{
    const res=await fetch('/api/live/state?id='+encodeURIComponent(event.id),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({edition:event.edition,kind:event.kind,group:event.group,test:false})});
    if(!res.ok){const body=await res.json().catch(()=>({}));throw Error(body.message||'Broadcast creation failed.')}
    location.href='/live?studio=1&id='+encodeURIComponent(event.id);
   }catch(e){status.textContent=e.message;create.disabled=false}};actions.append(create);void fetch('/api/live/state?id='+encodeURIComponent(event.id)+'&status=1',{cache:'no-store'}).then(res=>{if(res.ok&&row.isConnected)actions.append(terminateButton(event.id,'Terminate broadcast',()=>void refreshManagement()))}).catch(()=>{})}
   section.append(row);
  }
 }
}

function archiveDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('xx-live-recordings',2);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('recordings'))db.createObjectStore('recordings',{keyPath:'name'});if(!db.objectStoreNames.contains('program-chunks'))db.createObjectStore('program-chunks',{keyPath:'key'}).createIndex('name','name')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function chunkOperation(mode,operation){const db=await archiveDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('program-chunks',mode),store=tx.objectStore('program-chunks');let value;const request=operation(store);if(request)request.onsuccess=()=>{value=request.result};tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
function archiveChunk(name,index,blob){return chunkOperation('readwrite',store=>store.put({key:name+':'+String(index).padStart(10,'0'),name,index,blob}))}
async function archiveChunks(name,mime){const chunks=await chunkOperation('readonly',store=>store.index('name').getAll(name));return new Blob(chunks.sort((a,b)=>a.index-b.index).map(x=>x.blob),{type:mime})}
async function deleteArchiveChunks(name){const keys=await chunkOperation('readonly',store=>store.index('name').getAllKeys(name));await chunkOperation('readwrite',store=>{for(const key of keys)store.delete(key)})}
async function archiveWrite(item){const db=await archiveDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('recordings','readwrite');tx.objectStore('recordings').put(item);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
async function archiveLoad(){const db=await archiveDB();try{const items=await new Promise((resolve,reject)=>{const req=db.transaction('recordings').objectStore('recordings').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});for(const item of items){
 if(recordingDownloads.some(x=>x.name===item.name))continue
 if(item.blob?.size||item.chunkKey)recordingDownloads.push(item)
}refreshRecordings()}finally{db.close()}}
async function archiveDelete(item){const db=await archiveDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('recordings','readwrite');tx.objectStore('recordings').delete(item.name);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});if(item.chunkKey)await deleteArchiveChunks(item.chunkKey);recordingDownloads.splice(recordingDownloads.indexOf(item),1);refreshRecordings()}finally{db.close()}}
function refreshRecordings(){
 if(id.value&&!state)return
 if(state){render(state.session);return}
 let archive=document.getElementById('localRecordings')
 if(!archive){archive=node('section','');archive.className='live-panel';archive.id='localRecordings';program.after(archive)}
 archive.hidden=!recordingDownloads.length;archive.replaceChildren(node('h3','Recordings'));recordingControls(archive)
}
function recordingControls(parent){
 for(const item of recordingDownloads){
  const label='Download '+item.name.split('.').pop().toUpperCase()+' · '+item.edition+' · '+new Date(item.createdAt).toLocaleString('en-GB')+(item.partial?' · Partial':'')
  const a=node('a',label),row=node('div',''),remove=node('button','');remove.title='Delete local recording';remove.setAttribute('aria-label',remove.title);remove.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/></svg>';remove.style.cssText='flex:0 0 40px;width:40px;padding:0;display:grid;place-items:center';
  row.className='director-actions';row.style.cssText='display:flex;flex-wrap:nowrap;align-items:center;gap:8px';a.className='live-button';a.style.cssText='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';a.href='#'
  a.onclick=async event=>{
   event.preventDefault()
   if(pendingArchive||remove.disabled)return
   remove.disabled=true;a.textContent='Preparing download…'
   try{
    let blob=item.blob||await archiveChunks(item.chunkKey,item.mime)
    if(!blob.size)throw Error('Recording unavailable')
    if(await recordingFormat(blob,!item.partial)==='mp4'){
     try{blob=await editableMp4(blob,!!item.partial)}
     catch(error){status.textContent='Could not rebuild MP4 timeline. Downloading original recording. '+error.message}
    }
    if(window.XXNativeArchive?.begin){
     if(pendingArchive)return
     pendingArchive={name:item.name,blob}
     window.XXNativeArchive.begin(item.name,blob.type)
    }else{
     const link=node('a','');link.href=URL.createObjectURL(blob);link.download=item.name
     document.body.append(link);link.click();link.remove()
     setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    }
   }catch(error){status.textContent=error.message}
   finally{remove.disabled=false;a.textContent=label}
  }
  remove.onclick=()=>{if(confirm('Delete this local recording?'))archiveDelete(item).catch(e=>status.textContent=e.message)}
  row.append(a,remove);parent.append(row)
 }
}

let artworkGalleryKey='',artworkGalleryPanel=null
let artworkExportBusy=false
async function exportArtworkVideo(key,entry,caption){
 if(artworkExportBusy)return
 artworkExportBusy=true
 let audio,stream,frame,rec,context
 const label=entry.label+String.fromCharCode(10)+window.xxSongTitles.chart(entry.chart)
 try{
  if(!window.MediaRecorder)throw Error('Video recording unsupported on this device')
  context=new AudioContext();await context.resume()
  caption.textContent='Preparing video…'
  const jacket=await galleryJacket(key,entry);if(!jacket)throw Error('Jacket unavailable')
  const response=await fetch('/api/live/state?id='+encodeURIComponent(key)+'&artworkPreview='+encodeURIComponent(entry.index))
  if(!response.ok)throw Error('Song preview unavailable')
  const [buffer]=await Promise.all([response.arrayBuffer().then(b=>context.decodeAudioData(b)),document.fonts.ready])
  const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080
  const ctx=canvas.getContext('2d');ctx.scale(1.5,1.5)
  const dest=context.createMediaStreamDestination();audio=context.createBufferSource();audio.buffer=buffer;audio.connect(dest)
  stream=canvas.captureStream(30);for(const track of dest.stream.getAudioTracks())stream.addTrack(track)
  const chunks=[];rec=videoRecorder(stream,8000000)
  const done=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onerror=()=>reject(Error('Video export failed'));rec.onstop=()=>resolve(new Blob(chunks,{type:rec.mimeType}))})
  const draw=elapsed=>{jacketBackdrop(ctx,jacket,1280,720,'#252440');musicReveal(ctx,elapsed,entry.chart,jacket,false)}
  draw(0);rec.start(1000);const start=context.currentTime;audio.onended=()=>{if(rec.state!=='inactive')rec.stop()};audio.start()
  const tick=()=>{if(rec.state==='inactive')return;const elapsed=(context.currentTime-start)*1000;draw(elapsed);caption.textContent='Exporting '+Math.min(100,Math.floor(elapsed/(buffer.duration*10)))+'%';frame=setTimeout(tick,1000/30)};tick()
  const blob=await done,format=await recordingFormat(blob);const name=entry.label.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,170)+'.'+format;const url=URL.createObjectURL(blob),link=node('a','Download '+format.toUpperCase());link.href=url;link.download=name;link.style.display='block';const tile=caption.parentElement;const previous=tile.querySelector('[data-artwork-download]');if(previous){URL.revokeObjectURL(previous.href);previous.remove()}link.dataset.artworkDownload='1';tile.append(link);if(window.XXNativeArchive?.begin){link.onclick=e=>{e.preventDefault();if(pendingArchive){status.textContent='Another download is in progress';return}pendingArchive={name,blob};window.XXNativeArchive.begin(name,blob.type)}}link.click();caption.textContent=format.toUpperCase()+' ready'
 }catch(e){caption.textContent=e.message||'Video export failed'}finally{clearTimeout(frame);if(rec&&rec.state!=='inactive')rec.stop();try{audio?.stop()}catch{}stream?.getTracks().forEach(t=>t.stop());context?.close().catch(()=>{});artworkExportBusy=false;setTimeout(()=>caption.textContent=label,4000)}
}
// Draw the 1080p copy only on demand. A gallery thumbnail needs 1/36 as many pixels.
async function galleryJacket(key,entry){
 const urls=['/api/live/state?id='+encodeURIComponent(key)+'&artworkJacket='+encodeURIComponent(entry.index),entry.chart?.jacketUrl].filter(Boolean)
 for(const url of urls){
  const image=new Image();image.crossOrigin='anonymous';image.fetchPriority='low';image.src=url
  try{await image.decode();return image}catch{}
 }
 return null
}
async function drawGalleryImage(canvas,key,entry){
 const [jacket]=await Promise.all([galleryJacket(key,entry),document.fonts.ready])
 const ctx=canvas.getContext('2d')
 ctx.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0)
 jacketBackdrop(ctx,jacket,1280,720,'#252440')
 musicReveal(ctx,2000,entry.chart,jacket,true)
 if(!jacket)ptext(ctx,'Jacket unavailable',640,320,28,'#fff','center',600)
}
function onArtworkVisible(target,draw){
 if(!window.IntersectionObserver){draw();return}
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(item=>item.isIntersecting))return
  observer.disconnect();draw()
 },{rootMargin:'80px'})
 observer.observe(target)
}
function mountArtworkGallery(section){
 const key=id.value
 if(artworkGalleryKey===key&&artworkGalleryPanel){section.append(artworkGalleryPanel);return}
 artworkGalleryKey=key
 const panel=node('div','');artworkGalleryPanel=panel;section.append(panel)
 panel.className='live-art-grid'
 panel.append(node('p','Loading edition artwork…'))
 onArtworkVisible(panel,()=>{
 if(artworkGalleryPanel!==panel)return
 fetch('/api/live/state?id='+encodeURIComponent(key)+'&artwork=1',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Artwork unavailable');return r.json()}).then(async data=>{
  panel.replaceChildren()
  if(!data.artwork?.length){panel.append(node('p','No scheduled artwork available'));return}
  await Promise.all(data.artwork.map(entry=>window.xxSongTitles.ready(entry.chart)))
  for(const entry of data.artwork){
   const tile=node('div','');tile.style.cssText='min-width:0;text-align:left'
   const image=document.createElement('canvas');image.width=320;image.height=180;image.style.cssText='width:100%;aspect-ratio:16/9;border-radius:8px;cursor:pointer;display:block'
   image.tabIndex=0;image.setAttribute('role','button');image.setAttribute('aria-label','Copy '+entry.label+'.png');image.title='Tap to copy the image. Hold to export video.'
   const caption=node('p',entry.label+String.fromCharCode(10)+window.xxSongTitles.chart(entry.chart));caption.style.cssText='font-size:11px;white-space:pre-line;overflow-wrap:anywhere;margin:4px 0';const exportButton=node('button','Export video');exportButton.type='button';exportButton.onclick=()=>exportArtworkVideo(key,entry,caption)
   tile.append(image,caption,exportButton);panel.append(tile)
   onArtworkVisible(image,()=>drawGalleryImage(image,key,entry).catch(()=>{caption.textContent=entry.label+' · Artwork unavailable'}))
   let holdTimer,held=false,px=0,py=0;const cancelHold=()=>clearTimeout(holdTimer);image.addEventListener('pointerdown',e=>{if(e.button!==0)return;held=false;px=e.clientX;py=e.clientY;holdTimer=setTimeout(()=>{held=true;void exportArtworkVideo(key,entry,caption)},550)});image.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-px,e.clientY-py)>10)cancelHold()});for(const event of ['pointerup','pointercancel','pointerleave'])image.addEventListener(event,cancelHold);image.addEventListener('contextmenu',e=>e.preventDefault());
   image.onclick=async()=>{if(held){held=false;return}try{const copy=document.createElement('canvas');copy.width=1920;copy.height=1080;const png=drawGalleryImage(copy,key,entry).then(()=>new Promise((resolve,reject)=>copy.toBlob(blob=>blob?resolve(new File([blob],entry.label+'.png',{type:'image/png'})):reject(Error('PNG failed')),'image/png')));await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);caption.textContent='Image copied';setTimeout(()=>caption.textContent=entry.label+' · '+window.xxSongTitles.chart(entry.chart),1800)}catch{caption.textContent='Unable to copy image'}}
   image.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();image.click()}}
  }
 }).catch(()=>{panel.replaceChildren(node('p','Artwork unavailable. Reopen the broadcast to retry.'));artworkGalleryKey=''})
 })
}
function syncLiveFullscreen(){
 const active=(document.fullscreenElement||document.webkitFullscreenElement)===program
 program.classList.toggle('live-wide',active)
 if(!active)screen.orientation?.unlock?.()
}
document.addEventListener('fullscreenchange',syncLiveFullscreen)
document.addEventListener('webkitfullscreenchange',syncLiveFullscreen)
async function toggleLiveFullscreen(){
 if(document.fullscreenElement||document.webkitFullscreenElement){
  await (document.exitFullscreen||document.webkitExitFullscreen).call(document);return
 }
 if(program.classList.contains('live-wide')){program.classList.remove('live-wide');return}
 try{
  if(program.requestFullscreen)await program.requestFullscreen({navigationUI:'hide'})
  else if(program.webkitRequestFullscreen)program.webkitRequestFullscreen()
  else throw Error('Fullscreen unavailable')
  program.classList.add('live-wide')
  try{await screen.orientation?.lock?.('landscape')}catch{}
 }catch{program.classList.add('live-wide')}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.fullscreenElement)program.classList.remove('live-wide')})
let viewerStarted=false;
async function enterLivePip(){
 if(window.XXNativeLivePip?.enter){window.XXNativeLivePip.enter();return}
 if(!document.pictureInPictureEnabled)throw Error('Picture-in-picture unavailable')
 if(!remoteVideo.srcObject){remoteVideo.muted=true;remoteVideo.srcObject=programCanvas.captureStream(30);await remoteVideo.play()}if(!document.pictureInPictureElement)await remoteVideo.requestPictureInPicture()
}
document.addEventListener('visibilitychange',()=>{if(!studio&&remoteVideo.srcObject&&document.hidden&&!window.XXNativeLivePip)enterLivePip().catch(()=>{})})
function showBranches(p,s){
 const handles=branchRoster(s),menu=node('div',''),list=node('div','')
 menu.className='branch-menu';list.className='branch-list'
 menu.setAttribute('role','group');menu.setAttribute('aria-label','Choose a stage')
 function choose(choice){
  branchChoice=choice;branchMenu=false;choosingUser=false;viewerStarted=true
  displayedGrid=null;rotationKey='';gameFrame=null
  soundEnabled=true;unlockPreview();introBlocked=false
  for(const e of livePlayers.values())e.player?.audio?.context?.resume().catch(()=>{})
  render(state.session);syncStudioPlayers();updateProgramAudio()
 }
 function card(parent,label,members,action){
  const button=node('button',label)
  button.onclick=action;parent.append(button)
  if(members.length){
   const people=node('span','');people.className='branch-people'
   for(const h of members){
    const member=node('span',''),img=document.createElement('img')
    member.className='branch-member';img.alt=''
    function update(){
     const portrait=livePortrait(h)||defaultPortrait
     if(portrait?.src&&img.src!==portrait.src)img.src=portrait.src
    }
    update();img.dataset.handle=h
    member.title=playerName(h);member.append(img,node('span',playerName(h)));people.append(member)
   }
   button.append(people)
  }
  return button
 }
 if(choosingUser){
  list.classList.add('focus-grid')
  card(menu,'‹ Back',[],()=>{choosingUser=false;render(state.session)})
  for(const h of handles){const n=focusDraft.indexOf(h);const b=card(list,n>=0?String(n+1):'',[h],()=>{const i=focusDraft.indexOf(h);if(i>=0)focusDraft.splice(i,1);else if(focusDraft.length<6)focusDraft.push(h);render(state.session)});b.setAttribute('aria-pressed',String(n>=0));if(n>=0)b.classList.add('primary');b.disabled=n<0&&focusDraft.length>=6}
  menu.append(list)
  const done=card(menu,'Done ('+focusDraft.length+'/6)',[],()=>choose({users:focusDraft.slice()}));done.disabled=!focusDraft.length
 }else{
  const main=card(menu,'Main Stage',[],()=>choose(null));main.className='primary'

  branchGroups(handles).forEach((group,i)=>card(list,'Stage '+(i+1),group,()=>choose({index:i})))
  menu.append(list)
  card(menu,'Focus Stage',[],()=>{focusDraft=(branchChoice?.users|| (branchChoice?.user?[branchChoice.user]:[])).slice();choosingUser=true;render(state.session)})
 }
 p.append(menu)
}
function render(s){program.replaceChildren();const p=node('section','');p.className='live-program';p.setAttribute('aria-label','What spectators see');p.style.position='relative';p.append(programCanvas);syncSourceHosts(rotatingSession(s));program.append(p);{const viewerActions=node('div','');viewerActions.className='viewer-actions';const full=node('button','⛶');full.setAttribute('aria-label','Fullscreen');full.onclick=toggleLiveFullscreen;const pip=node('button','▣');pip.setAttribute('aria-label','Picture-in-picture');pip.onclick=()=>enterLivePip().catch(e=>status.textContent=e.message);viewerActions.style.cssText='position:absolute;right:10px;bottom:10px;z-index:3;display:flex;gap:6px';if(!studio)viewerActions.append(pip);viewerActions.append(full);p.append(viewerActions);
 let hideTools
 const revealTools=()=>{
  p.dataset.tools='show'
  clearTimeout(hideTools)
  hideTools=setTimeout(()=>delete p.dataset.tools,2000)
 }
 p.addEventListener('pointermove',revealTools)
 p.addEventListener('pointerdown',revealTools)
 if(!studio)revealTools()
 if(!studio&&s.scene==='gameplay'&&branchRoster(s).length>6){
 if(!viewerStarted||branchMenu)showBranches(p,s)
 else{const change=node('button','Stages');change.onclick=()=>{branchMenu=true;render(state.session)};viewerActions.prepend(change)}
}else if(!studio&&!viewerStarted){const join=node('button',s.scene==='gameplay'?'Main Stage':'Watch live');join.setAttribute('aria-label','Start live with sound');join.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;font-size:24px;padding:18px 30px;background:var(--accent,#26394d);color:white;border-radius:12px;box-shadow:0 8px 32px #0005';join.onclick=()=>{viewerStarted=true;soundEnabled=true;unlockPreview();introBlocked=false;for(const e of livePlayers.values())e.player?.audio?.context?.resume().catch(()=>{});join.remove();syncStudioPlayers();updateProgramAudio();};p.append(join);}if(!studio)return;}const controls=node('section','');controls.className='live-controls';function card(title,full=false){const section=node('section','');section.className='live-control-card'+(full?' live-full':'');section.append(node('h3',title));controls.append(section);return section}const scenes=card('Round control',true),sources=card('Replays',true),broadcast=card('Recordings',true);

function details(parent,label,key){const d=node('details','');d.className='live-details';d.open=openDetails.has(key);d.append(node('summary',label));d.ontoggle=()=>{if(d.open)openDetails.add(key);else openDetails.delete(key)};parent.append(d);return d}
const roundInfo=node('div','');roundInfo.className='director-round';roundInfo.append(node('strong',editionName(s)+' · '+(s.stage==='group'?'Group '+(s.group||''):s.stage.toUpperCase())+' · '+roundName(s)+(state.roundChart?.title?' · '+state.roundChart.title:'')));const ready=node('p','');ready.dataset.roundStatus='1';const lag=node('p','');lag.dataset.showDelay='1';roundInfo.append(ready,lag);scenes.append(roundInfo);
const sceneRow=node('div','');sceneRow.className='director-progress';const order=[...(s.scene==='countdown'?['countdown']:[]),'groups',...(s.scene==='delay-wait'?['delay-wait']:[]),...(s.stage==='ultimate'&&/^F[1-4]$/.test(s.roundLabel||s.round)?['song-pick']:[]),'new-music','gameplay','heatmap','results','standings'];if(Number(s.round.slice(1))===state.roundCount)order.push('phase-results');for(const scene of order){const step=node('span',sceneNames[scene]);if(scene==='groups'&&s.stage!=='group')step.dataset.finalPhase='1';if(scene==='new-music')step.dataset.announcement='1';step.dataset.active=String(s.scene===scene);step.dataset.done=String(order.indexOf(scene)<order.indexOf(s.scene));sceneRow.append(step)}scenes.append(sceneRow);
const action=directorNext(s),actions=node('div','');actions.className='director-actions director-primary';if(action){const nextButton=node('button',action.label);nextButton.className='primary';nextButton.dataset.nextGate=action.gate||'';nextButton.onclick=()=>jumpTo(action.action);actions.append(nextButton)
 if(s.scene==='new-music'){const skip=node('button','Skip song intro');skip.onclick=()=>jumpTo({type:'skip-intro'});actions.append(skip)}
 }else actions.append(node('strong',state.phaseComplete?'Replay show complete':'Use scene controls to continue'));
const auto=node('input','');auto.type='checkbox';auto.checked=s.automatic;auto.onchange=()=>command({type:'studio',action:{type:'automatic',enabled:auto.checked}});const autoLabel=node('label','Automatic transitions ');autoLabel.className='director-switch';auto.setAttribute('role','switch');autoLabel.append(auto);actions.append(autoLabel);scenes.append(actions);showQualificationCountdownControls(scenes)
if(['results','standings'].includes(s.scene)&&state.standings?.length){
 const sections=node('div','');sections.className='director-actions'
 const section=(name,positionMs)=>{const b=node('button',name);b.onclick=()=>jumpTo({type:'standings-seek',positionMs});sections.append(b)}
 const final=s.stage!=='group'&&Number(s.round.slice(1))===state.roundCount
 section('Digit roll',0);if(final)section('Winner',8000);section('Standings table',final?18000:8000)
 scenes.append(sections)
}
if(state.preparingAt!=null){
 const retry=node('button','Retry loading');retry.onclick=()=>{
  unlockPreview()
  for(const [k,item] of cueCache)if(item.retry)cueCache.delete(k)
  if(previewBuffer?.failed)resetPreviewBuffer()
  if(!programJacket)programJacketKey=''
  for(const [k,im] of countdownJackets)if(im.complete&&!im.naturalWidth)countdownJackets.delete(k)
  if(qualificationActiveKey){
   qualificationRecordsCache.delete(qualificationActiveKey)
   qualificationActiveKey=''
  }
  for(const [key,e] of livePlayers)if(e.error&&sourceHosts.has(key)){
   disposeLivePlayer(key);sourceHosts.get(key)?.remove();sourceHosts.delete(key)
  }
  syncStudioPlayers();updateProgramAudio()
 };scenes.append(retry)
}
const hint=node('p','');hint.dataset.readyHint='1';scenes.append(hint);
if(s.mode==='replay'&&s.scene==='gameplay'&&state.outroStartedAt===undefined){const playback=node('div','');playback.className='director-actions';const clock=node('strong','');clock.dataset.replayClock='1';const toggle=node('button',state.timeline.playing?'Pause':'Play');toggle.onclick=()=>command({type:'playback',playing:!state.timeline.playing});const restart=node('button','Restart replay');restart.onclick=()=>jumpTo({type:'playback',positionMs:0,playing:true});playback.append(clock,toggle,restart)
 if(s.test){
  const seek=node('input','');seek.type='range';seek.min='0';seek.max=String(state.timeline.durationMs);seek.step='100'
  seek.dataset.testSeek='1';seek.setAttribute('aria-label','Seek all test replays');seek.style.cssText='flex:1 0 100%;width:100%;touch-action:pan-y'
  seek.value=String(Math.max(0,state.timeline.positionMs))
  seek.oninput=()=>{seek.dataset.dragging='1';const sec=Math.floor(Number(seek.value)/1000);clock.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
  seek.onpointercancel=()=>{delete seek.dataset.dragging}
  seek.onchange=async()=>{seek.disabled=true;try{await jumpTo({type:'playback',positionMs:Number(seek.value),playing:state.timeline.playing})}finally{delete seek.dataset.dragging;seek.disabled=false}}
  playback.append(seek)
 }
 scenes.append(playback)}

if(s.mode==='replay'){const collect=node('button','Search for missing replays');collect.dataset.searchReplays='1';collect.onclick=()=>{for(const [h,p] of progress)progress.set(h,{...p,retryAt:0});void scan(generation)};sources.append(collect,collection)}else collection.hidden=true;
programControls(broadcast);const share=node('button','Copy spectator link');share.onclick=async()=>{const link=new URL('/live',location.origin);link.searchParams.set('id',id.value);link.searchParams.set('watch','1');try{await navigator.clipboard.writeText(link.href);share.textContent='Copied'}catch{status.textContent=link.href}};const view=node('a','Spectator view');view.className='live-button';view.href='/live?watch=1&id='+encodeURIComponent(id.value);view.target='_blank';view.rel='noopener';if(!s.recordingOnly)actions.append(share);
const sourceGrid=node('div','');sourceGrid.className='live-sources';sources.append(sourceGrid);for(const source of s.sources){const entry=livePlayers.get(source.id);if(!entry?.error)continue;const retry=node('button','Retry '+playerName(source.handle));retry.onclick=()=>mountLiveReplay(source.id,sourceHosts.get(source.id),id.value,source.handle,true,s.stage+':'+s.round);sourceGrid.append(retry)}const artwork=card(s.stage==='ultimate'?'Chart reveals':'New Music',true);mountArtworkGallery(artwork);controls.append(broadcast);program.append(controls);directorStatus()}
// Replay searches can spend seconds upstream. Only use quick state reads for clock sync.
let bestClockRtt=Infinity,clockSampleAt=0
function sampleLiveClock(server,sent,received){
 const rtt=received-sent
 if(!Number.isFinite(server)||rtt<0)return
 const offset=server-(sent+received)/2
 if(!clockSampleAt){liveClockOffset=offset}
 else{
  if(rtt>1000||rtt>bestClockRtt+180&&received-clockSampleAt<30000)return
  const delta=offset-liveClockOffset
  liveClockOffset+=(state?.timeline?.playing||state?.session.scene==='new-music')&&Math.abs(delta)<250?delta*.35:delta
 }
 bestClockRtt=received-clockSampleAt>30000?rtt:Math.min(bestClockRtt,rtt)
 clockSampleAt=received
}
async function request(method='GET',body){const sent=Date.now();const response=await fetch('/api/live/state?id='+encodeURIComponent(id.value)+(method==='GET'&&state?'&after='+state.revision:''),{method,cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});if(!response.ok){const error=await response.json().catch(()=>({}));throw Object.assign(Error(error.message||('Live unavailable ('+response.status+')')),{httpStatus:response.status})}const result=await response.json();if(method==='GET')sampleLiveClock(result.serverTime,sent,Date.now());return method==='PUT'?result:result.state}
function applyStudioState(next,g,fromCommand=false){
 if(g!==generation||!next||state&&next.revision<state.revision)return
 if(state&&next.revision===state.revision&&(!next.session||next.music===undefined&&next.results===undefined&&next.standings===undefined)){
  if(!fromCommand){
   state.originalStartAt=next.originalStartAt
   state.originalEndAt=next.originalEndAt
   state.replayStartAt=next.replayStartAt
  }
  return
 }
 if(!next.session)return
 const changed=state&&(state.session.round!==next.session.round||state.session.stage!==next.session.stage||state.session.group!==next.session.group)
 if(changed){
  displayedGrid=null;rotationKey=''
  if(branchChoice&&(next.session.stage!==state.session.stage||next.session.group!==state.session.group||!branchSession(next.session).handles.some(h=>branchRoster(next.session).includes(h)))){
   branchChoice=null;viewerStarted=false;branchMenu=false;choosingUser=false
  }
  generation++;clearTimeout(timer);clearInterval(scanTimer)
  startPoll(generation);if(studio)startScan(generation)
  progress.clear()
  for(const key of livePlayers.keys())disposeLivePlayer(key)
 }else if(fromCommand&&state){
  // PATCH already returns the committed state. Preserve the extra schedule data from GET.
  next.originalStartAt=state.originalStartAt
  next.originalEndAt=state.originalEndAt
  if(state.originalStartAt)next.replayStartAt=state.replayStartAt
 }
 state=next
 const season={W:'WINTER',P:'SPRING',S:'SUMMER',F:'FALL',U:'ULTIMATE'}[state.session.edition?.[0]]
 if(season)document.documentElement.dataset.season=season
 document.getElementById('localRecordings')?.remove()
 for(const h of state.session.handles)livePortrait(h)
 render(state.session)
 if(!stopTransport)startLocalPresence()
 if(studio&&!programStream)setupProgram()
 updateJacket()
 updateProgramAudio()
 syncStudioPlayers()
 showCollection()
}
let refreshFlight=null,queuedLiveGeneration=-1
function queueLiveRefresh(){
 const g=generation
 if(queuedLiveGeneration===g)return
 queuedLiveGeneration=g
 const pending=refreshFlight?.generation===g?refreshFlight.promise:Promise.resolve()
 void pending.finally(()=>{
  if(queuedLiveGeneration!==g)return
  queuedLiveGeneration=-1
  if(g===generation)void refresh(g)
 })
}
function refresh(g){
 if(refreshFlight?.generation===g)return refreshFlight.promise
 const flight={generation:g,promise:null}
 refreshFlight=flight
 flight.promise=refreshState(g).finally(()=>{if(refreshFlight===flight)refreshFlight=null})
 return flight.promise
}
let lastHostRefresh=0;
async function refreshState(g){
 try{
  const next=await request()
  if(g!==generation)return
  if(studio)lastHostRefresh=Date.now()
  status.textContent=''
  applyStudioState(next,g)
 }catch(e){
  if(g!==generation)return
  status.textContent=e.message
  if(state&&(!e.httpStatus||e.httpStatus>=500||e.httpStatus===429))return
  releaseLocalIntro()
  for(const key of livePlayers.keys())disposeLivePlayer(key)
  stopTransport?.();program.replaceChildren();state=null
  if(studio&&e.httpStatus===404&&id.value.startsWith('test-')){try{const key='xx.live.testShows';localStorage.setItem(key,JSON.stringify(JSON.parse(localStorage.getItem(key)||'[]').filter(x=>x!==id.value)))}catch{}clearTimeout(timer);generation++}
 }
}
function jumpTo(action){unlockPreview();return command({...action,prepare:true})}
let commandBusy=false
async function command(command){
 if(!state||commandBusy)return
 const g=generation
 commandBusy=true
 for(const e of livePlayers.values())if(e.player?.audio?.context?.state==='suspended')void e.player.audio.context.resume().catch(()=>{})
 try{
  
  const scene=state.session.scene
  const destination=command.action?.type==='scene'?command.action.scene:''
  if(scene==='countdown'&&!state.qualificationCountdown&&(destination||command.type==='qualification-seek')){
   status.textContent='Checking qualification highlights…';return
  }
  const crossing=command.type==='qualification-seek'&&((command.positionMs<0)!==(Date.now()+liveClockOffset<countdownStart(state))||command.positionMs===900000)
  const fadeTarget=scene==='countdown'&&(destination||crossing)?(Date.now()+liveClockOffset<countdownStart(state)?'primary':'secondary'):
   (destination==='new-music'||scene==='delay-wait'&&(command.type==='advance'||destination==='gameplay')||command.type==='ultimate-pick'||command.type==='next-round'||command.type==='next-phase')&&scene!=='song-pick'?'theme':''
  if(fadeTarget&&state.bedFade?.target!==fadeTarget){
   await request('PATCH',{revision:state.revision,command:{type:'bed-fade',target:fadeTarget,duration:1200}})
   await refresh(g)
   await new Promise(resolve=>setTimeout(resolve,1250))
   if(g!==generation||state.session.scene!==scene)return
  }
  const next=await request('PATCH',{revision:state.revision,command})
  await refresh(g)
 }catch(e){
  if(g===generation){status.textContent=e.message;if(e.httpStatus===409)await refresh(g)}
 }finally{commandBusy=false}
}
function sTestSchedule(current){
 return current.session.test?{startsAt:current.sceneStartedAt+60000,segments:[]}:null
}
function showQualificationCountdownControls(root){
 const s=state.session, schedule=state.qualificationCountdown||sTestSchedule(state)
 if(s.scene!=='countdown')return
 if(!state.qualificationCountdown){
  const progress=node('p','Preparing qualification highlights…');progress.dataset.highlightStatus='1';root.append(progress);return
 }
 const panel=node('div',''), slider=node('input',''), label=node('span','')
 panel.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0'
 slider.setAttribute('aria-label','Seek starting soon and countdown');slider.type='range';slider.min='-60000';slider.max='900000';slider.step='1000';slider.value=String(Math.max(-60000,Math.min(900000,Date.now()+liveClockOffset-schedule.startsAt)));slider.style.flex='1'
 const show=()=>{const seconds=Math.floor(Number(slider.value)/1000);label.textContent=seconds<0?'Starting soon · '+(-seconds)+'s':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' / 15:00'}
 slider.dataset.preShow='1';slider.syncClock=()=>{
  if(document.activeElement!==slider&&!slider.matches(':active')){slider.value=String(Date.now()+liveClockOffset-schedule.startsAt);show()}
 }
 show();slider.oninput=show;slider.onchange=()=>jumpTo({type:'qualification-seek',positionMs:Number(slider.value)})
 const restart=node('button','Restart'),skip=node('button','Skip countdown')
 restart.onclick=()=>jumpTo({type:'qualification-seek',positionMs:0})
 skip.onclick=()=>jumpTo({type:'qualification-seek',positionMs:900000})
 panel.append(label,slider,restart,skip);root.append(panel)
 const chapters=node('div','');chapters.className='director-actions';
 const jump=(title,position,parent=chapters)=>{
  const b=node('button',title);b.type='button';b.dataset.showMs=String(position)
  b.onclick=()=>jumpTo({type:'qualification-seek',positionMs:position});parent.append(b)
 }
 jump('Starting soon',-60000);jump('Countdown',0);jump('End countdown',900000);root.append(chapters)
 const {slides}=countdownSlides(s),now=Date.now()+liveClockOffset-schedule.startsAt
 const sections=node('div','');sections.style.cssText='max-height:230px;overflow:auto;display:grid;gap:8px'
 let rotation=0
 for(const part of schedule.segments.length?schedule.segments:[{kind:'slideshow',startMs:0,endMs:900000}]){
  if(part.kind==='highlight'){jump('Highlight · '+part.id.toUpperCase(),part.startMs,sections);continue}
  for(let at=part.startMs;at<part.endMs;at+=slides.length*8000){
   const section=node('details',''),row=node('div','')
   const time=Math.floor(at/1000)
   section.append(node('summary','Rotation '+(++rotation)+' · '+Math.floor(time/60)+':'+String(time%60).padStart(2,'0')))
   section.open=now>=at&&now<Math.min(part.endMs,at+slides.length*8000)||rotation===1&&now<0
   row.className='director-actions'
   slides.forEach((v,i)=>{
    const position=at+i*8000
    if(position>=part.endMs)return
    const name=({overview:'Overview',format:'Format',group:v.group?.label,distribution:'Groups',finals:'Finals',schedule:'Schedule',pool:'Song pool · '+v.pool?.label,ranking:'Qualifications'})[v.kind]
    jump((i+1)+' · '+name,position,row)
   })
   section.append(row);sections.append(section)
  }
 }
 root.append(sections)
 const count=schedule.segments.filter(segment=>segment.kind==='highlight').length
 if(count)root.append(node('p','Qualification highlights · '+count+' / 8 scheduled'))
 if(!count){
  const message=node('p',qualificationPreparationBusy||!state.qualificationCountdown?'Preparing qualification highlights…':'No playable qualification highlights scheduled.');message.dataset.highlightStatus='1';root.append(message)
  const retry=node('button','Retry highlights')
  retry.onclick=()=>{qualificationRecordsCache.clear();qualificationPreparationKey='';void prepareQualificationCountdown(true)}
  root.append(retry)
 }
}
function showCollection(){if(studio&&state?.session.scene==='countdown')void prepareQualificationCountdown();collection.hidden=!studio||!state||state.session.mode!=='replay';if(collection.hidden)return;const s=state.session,handles=s.handles;const search=collection.parentElement?.querySelector('[data-search-replays]')
 if(search)search.hidden=handles.every(h=>state.replays?.[h]||s.replayExcluded?.includes(h))
 const scroll=collection.scrollTop
 collection.replaceChildren(node('h3','Replays · '+handles.filter(h=>state.replays?.[h]).length+'/'+handles.length));for(const h of handles){const excluded=s.replayExcluded?.includes(h),row=node('div','');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;margin:3px 0';row.append(node('span',playerName(h)+' · '+(excluded?'Skipped':state.replays?.[h]?'Collected':progress.get(h)?.status||'Waiting')));if(s.test&&s.scene!=='gameplay'&&!state.replays?.[h]){const skip=node('button',excluded?'Include':'Skip');skip.onclick=()=>command({type:'studio',action:{type:'test-exclude',handle:h,excluded:!excluded}});row.append(skip)}collection.append(row)}collection.scrollTop=scroll}
// Give every player a first lookup during the intro. Missing entries retain their own backoff.
function startScan(g){scanTimer=setInterval(()=>scan(g),750)}
async function scan(g){
 if(scanBusy||commandBusy||g!==generation||!state||Object.keys(state.replays||{}).length>=50||state.session.mode!=='replay'||!['countdown','groups','delay-wait','song-pick','new-music','gameplay'].includes(state.session.scene)||Date.now()<state.session.startsAt)return
 const handles=state.session.handles.filter(h=>!state.session.replayExcluded?.includes(h)&&progress.get(h)?.status!=='disqualified'&&!state.replays?.[h]&&(progress.get(h)?.retryAt||0)<=Date.now()).sort((a,b)=>(progress.get(a)?.lastAttempt||0)-(progress.get(b)?.lastAttempt||0)).slice(0,Math.min(3,50-Object.keys(state.replays||{}).length))
 if(!handles.length)return
 const batch=handles.map(handle=>({handle,page:progress.get(handle)?.page||0}))
 const round=state.session.stage+':'+state.session.group+':'+state.session.round
 const current=()=>g===generation&&state&&round===state.session.stage+':'+state.session.group+':'+state.session.round
 scanBusy=true
 for(const item of batch)progress.set(item.handle,{status:'Searching',page:item.page,lastAttempt:Date.now()})
 showCollection()
 try{
  const result=await request('PUT',{batch})
  if(!current())return
  for(const item of batch){
   const found=result.results?.find(x=>x.handle===item.handle),p=found?.progress
   if(!p||found.error){progress.set(item.handle,{status:found?.error||'Retrying',page:item.page,lastAttempt:Date.now(),retryAt:Date.now()+15000});continue}
   progress.set(item.handle,{status:p.status,page:p.nextPage??0,lastAttempt:Date.now(),retryAt:Date.now()+(p.nextPage==null?15000:0)})
  }
  if(result.state?.revision>state.revision)await refresh(generation)
 }catch(e){if(current())for(const item of batch)progress.set(item.handle,{status:e.message||'Retrying',page:item.page,lastAttempt:Date.now(),retryAt:Date.now()+15000})}
 finally{scanBusy=false;if(current())showCollection()}
}
let qualificationActiveKey='',qualificationRoster=[];
const qualificationRecordsCache=new Map(),qualificationPreloadStarted=new Set(),qualificationRecordPages=new Map();
function qualificationRecords(broadcast,chart){
 const key=broadcast+':'+chart;
 if(!qualificationRecordsCache.has(key))qualificationRecordsCache.set(key,(async()=>{
  const records=new Map();let page=0;
  while(page!==null&&records.size<4){
   const response=await fetch('/api/live/state?id='+encodeURIComponent(broadcast)+'&qualification-assets='+encodeURIComponent(chart)+'&asset=records&page='+page);
   if(!response.ok)throw Error('Qualification records unavailable');
   const data=await response.json();
   for(const record of data.records||[]){
    if(records.has(record.handle))continue;
    records.set(record.handle,record);qualificationRecordPages.set(key+':'+record.handle,record.page??page);
   }
   if(records.size>=Math.min(4,Number(data.targetCount)||4))break;
   const next=data.nextPage;page=Number.isSafeInteger(next)&&next>page&&next<60?next:null;
  }
  return {records:[...records.values()].sort((a,b)=>(a.rank??0)-(b.rank??0)).slice(0,4)};
 })().catch(e=>{qualificationRecordsCache.delete(key);throw e}));
 return qualificationRecordsCache.get(key)
}
function qualificationReplayTimeline(schedule,segment,elapsed){
 const durationMs=segment.endMs-segment.startMs-4200,playing=elapsed>=segment.startMs&&elapsed<segment.endMs-4200;
 return {anchorMs:schedule.startsAt+segment.startMs,positionMs:elapsed<segment.startMs||playing?0:durationMs,playing,durationMs};
}
function syncQualificationPlayers(){
 const schedule=state?.qualificationCountdown,now=state?.preparingAt??(Date.now()+liveClockOffset),elapsed=now-(schedule?.startsAt??now),segment=state?.session.scene==='countdown'?(schedule?.segments.find(x=>x.kind==='highlight'&&elapsed>=x.startMs&&elapsed<x.endMs)||schedule?.segments.find(x=>x.kind==='highlight'&&elapsed<x.startMs&&x.startMs-elapsed<=5000)):null;
 const key=segment?id.value+':'+segment.id:'';
 if(key!==qualificationActiveKey){
  qualificationActiveKey=key;qualificationRoster=[];
  for(const [k,e] of livePlayers)if(k.startsWith('qualification:')&&!k.startsWith('qualification:measure:')){disposeLivePlayer(k);e.host.remove()}
  if(segment){qualificationRecords(id.value,segment.id).then(data=>{
   if(qualificationActiveKey!==key)return;
   qualificationRoster=(data.records||[]).slice(0,4).map((record,i)=>{const k='qualification:'+segment.id+':'+record.handle+(i===0?':music':'');const host=node('div','');host.style.cssText='width:640px;height:360px';sourceLayer.append(host);mountLiveReplay(k,host,id.value,record.handle,false,'qualification:'+segment.id);return {id:k,handle:record.handle,displayName:record.displayName,grade:record.grade,combo:record.combo,offsetMs:segment.replayStartMs||0,qualificationHighlight:true}})
  }).catch(e=>console.warn(e))}
 }
 if(schedule&&state?.session.scene==='countdown'){
  const broadcast=id.value;
  for(const next of schedule.segments.filter(x=>x.kind==='highlight')){
   const preloadKey=broadcast+':'+next.id;if(qualificationPreloadStarted.has(preloadKey))continue;qualificationPreloadStarted.add(preloadKey);
   qualificationRecords(broadcast,next.id).then(async data=>{for(const record of (data.records||[]).slice(0,4)){try{await preloadQualificationReplay(broadcast,record.handle,next.id)}catch{qualificationPreloadStarted.delete(preloadKey)}}}).catch(()=>qualificationPreloadStarted.delete(preloadKey));
  }
 }
 if(!segment)return false;
 const timeline=qualificationReplayTimeline(schedule,segment,elapsed);
 if(state.preparingAt!=null)timeline.playing=false;
 const fade=Math.max(0,Math.min(1,(elapsed-segment.startMs)/1000));
 for(const source of qualificationRoster)void syncLiveReplay(source.id,timeline,source,source.id.endsWith(':music')&&(!programStream||programReplayInputs.has(source.id))?state.session.musicVolume*fade:0);
 return true;
}
function syncStudioPlayers(){
 if(!state)return
 if((studio||viewerStarted)&&syncQualificationPlayers()){for(const [k,e] of livePlayers)if(!k.startsWith('qualification:')||k.startsWith('qualification:measure:'))disposeLivePlayer(k);return}
 refreshRotation();const s=rotatingSession(state.session)
 if(s.scene!=='gameplay'||!studio&&!viewerStarted){
  for(const e of livePlayers.values())if(e.player&&!e.player.paused)e.player.pause()
  return
 }
 const musicKey=programMusicKey(state.session)
 // Warm the next grid on the same timeline before the compositor switches slots.
 const active=new Set([...s.slots,...rotatingSession(state.session,0,0,true).slots])
 if(musicKey)active.add(musicKey)
 if(rotationPrewarmDue()&&s.sources.length>6){
  for(const key of rotatingSession(state.session,0,1).slots.filter(key=>!active.has(key)).slice(0,2))active.add(key)
 }
 for(const source of state.session.sources){
  if(!active.has(source.id)){const player=livePlayers.get(source.id)?.player;if(player&&!player.paused)player.pause();continue}
  const audible=(studio||viewerStarted)&&source.id===musicKey&&(!programStream||programReplayInputs.has(source.id))
  void syncLiveReplay(source.id,state.preparingAt==null?state.timeline:{...state.timeline,playing:false},source,audible&&state.preparingAt==null?s.musicVolume:0)
 }
}
if(studio){
 setInterval(directorStatus,250)
}
setInterval(syncStudioPlayers,75)
let advancing=false,nextAdvanceAt=0;if(studio)setInterval(async()=>{
 if(!studio||advancing||commandBusy||!state||state.session.mode!=='replay')return;
 if(state.preparingAt!=null){
  if(sectionReady())await command({type:'section-ready',at:state.preparingAt})
  return
 }
 const s=state.session,t=state.timeline,now=Date.now()+liveClockOffset,elapsed=now-(state.sceneStartedAt||now);
 const ready=replayReady(s),scheduled=!!state.replayStartAt&&!s.test&&!s.recordingOnly,announceReady=scheduled?now>=state.replayStartAt-25000:s.test||s.recordingOnly||ready,showDue=scheduled&&now>=state.replayStartAt&&hasOpeningReplay(s);
 if(['countdown','groups','delay-wait','song-pick','new-music'].includes(s.scene)&&!state.durationKnown){
  const durations=s.sources.flatMap(source=>{const e=livePlayers.get(source.id);return e?.player?.duration>0?[e.player.duration-(e.startTime||0)-source.offsetMs/1000]:[]}).filter(d=>Number.isFinite(d)&&d>0);
  if(durations.length&&(ready||announceReady)||showDue){const fallback=state.originalEndAt&&state.originalStartAt?state.originalEndAt-state.originalStartAt:180000;advancing=true;try{await command({type:'duration',estimated:!durations.length,durationMs:durations.length?Math.ceil(Math.max(...durations)*1000):Math.max(1000,Math.min(3600000,fallback))})}finally{advancing=false}return}
 }
 if(s.scene==='gameplay'&&state.outroStartedAt===undefined){const durations=s.sources.flatMap(source=>{const e=livePlayers.get(source.id);return e?.player?.duration>0?[e.player.duration-(e.startTime||0)-source.offsetMs/1000]:[]}).filter(d=>Number.isFinite(d)&&d>0);const measured=Math.ceil(Math.max(0,...durations)*1000);if(measured>0&&(state.durationEstimated||measured>t.durationMs)){advancing=true;try{await command({type:'duration',durationMs:measured,estimated:false})}finally{advancing=false}return}}
 if(s.scene==='countdown'){
  const start=countdownStart(state),target=now<start?'primary':'secondary',left=(now<start?start:state.countdownUntil??start+900000)-now
  if(left>0&&left<=3500&&state.bedFade?.target!==target){
   await command({type:'bed-fade',target,duration:Math.min(3000,left)});return
  }
 }
 if(!s.automatic||Date.now()<nextAdvanceAt)return;
 if(!s.recordingOnly||programRecording){
  let action;
  if(s.scene==='countdown'&&!!state.qualificationCountdown&&elapsed>=(s.test?0:8000)&&now>=(state.countdownUntil??s.startsAt))action={type:'studio',action:{type:'scene',scene:Number(s.round.slice(1))===1?'groups':'delay-wait'}};
  else if(s.scene==='groups'&&elapsed>=(s.stage==='group'?8000:5000+5000*Math.max(1,Math.ceil(s.handles.length/9))))action=announceReady?(s.stage==='ultimate'?{type:'ultimate-pick'}:{type:'studio',action:{type:'scene',scene:'new-music'}}):{type:'studio',action:{type:'scene',scene:'delay-wait'}};
  else if(s.scene==='delay-wait'&&!state.announcementComplete&&announceReady)action=s.stage==='ultimate'?{type:'ultimate-pick'}:{type:'studio',action:{type:'scene',scene:'new-music'}};
  else if(s.scene==='song-pick'&&elapsed>=pickerDurationMs())action={type:'studio',action:{type:'scene',scene:'new-music'}};
  else if(s.scene==='new-music'&&previewComplete()&&!(state.durationKnown&&(ready||showDue)&&(!state.replayStartAt||now>=state.replayStartAt)))action={type:'studio',action:{type:'scene',scene:'delay-wait'}};
  else if((s.scene==='standings'&&elapsed>=Math.max(18000,8000+8000*Math.ceil((state.standings||[]).length/12)+(s.stage!=='group'&&Number(s.round.slice(1))===state.roundCount&&(state.standings||[]).length?10000:0))||s.scene==='intermission')&&state.roundComplete&&!state.phaseComplete){
   if(Number(s.round.slice(1))<state.roundCount)action={type:'next-round'};
   else action={type:'studio',action:{type:'scene',scene:'phase-results'}};
  }else if((s.scene==='phase-results'&&elapsed>=phasePresentation(state).duration||s.scene==='intermission')&&state.phaseComplete){
   if((state.phaseIndex??0)+1<(state.plan?.length??0))action={type:'next-phase'};else{if(elapsed>=phasePresentation(state).duration+15000&&programRecorder?.state==='recording')programRecorder.stop();return}
  }
  if(action){advancing=true;try{await command(action);nextAdvanceAt=Date.now()+3000}finally{advancing=false}return}
 }

 if(!((s.scene==='new-music'&&previewComplete()||s.scene==='delay-wait'&&state.announcementComplete)&&(ready||showDue)&&state.durationKnown&&(!state.replayStartAt||now>=state.replayStartAt)||s.scene==='gameplay'&&(state.outroStartedAt!==undefined?now>=state.outroStartedAt+${LIVE_OUTRO_VISUAL_MS}:t.playing&&t.positionMs+Math.max(0,now-t.anchorMs)>=t.durationMs)||s.scene==='round-wait'||s.scene==='heatmap'&&elapsed>=10000||s.scene==='results'&&elapsed>=Math.max(15000,${RESULT_PAGE_MS}*Math.ceil(new Set([...(state.results||[]).map(r=>r.handle),...s.sources.filter(r=>r.kind==='replay'&&!s.replayExcluded?.includes(r.handle)).map(r=>r.handle)]).size/6))))return;
 advancing=true;try{await command({type:'advance'});nextAdvanceAt=Date.now()+3000}finally{advancing=false}
},150);
function pollDelay(){
 if(state&&Date.now()-stateSocketSeen<65000)return 3000
 const t=state?.timeline
 if(state?.session.scene==='gameplay'&&t?.playing&&state.outroStartedAt===undefined){
  const remaining=t.durationMs-t.positionMs-Math.max(0,Date.now()+liveClockOffset-t.anchorMs)
  if(remaining>5000)return 3000
 }
 return 1000
}
function startPoll(g){clearTimeout(timer);const poll=async()=>{if(g!==generation)return;if(!state||!stateSocketSeen||Date.now()-stateSocketSeen>=65000||studio&&Date.now()-lastHostRefresh>=300000)await refresh(g);if(g===generation)timer=setTimeout(poll,pollDelay())};timer=setTimeout(poll,750)}
function recoverLive(){if(document.hidden||!id.value)return;if(state&&stopTransport&&Date.now()-stateSocketSeen<45000){syncStudioPlayers();updateProgramAudio();return}stopTransport?.();stateSocketSeen=0;void refresh(generation).finally(()=>{if(state&&!stopTransport)startLocalPresence();syncStudioPlayers();updateProgramAudio()})}document.addEventListener('visibilitychange',()=>{if(!document.hidden)recoverLive()});window.addEventListener('online',recoverLive);window.addEventListener('pageshow',e=>{if(e.persisted)recoverLive()});function openBroadcast(){releaseLocalIntro();if(programRecording){status.textContent='Stop recording before switching shows.';return}resetPreviewBuffer();rotationKey='';stopTransport?.();for(const key of livePlayers.keys())disposeLivePlayer(key);clearInterval(timer);clearInterval(scanTimer);progress.clear();for(const host of sourceHosts.values())host.remove();sourceHosts.clear();collection.hidden=true;generation++;state=null;viewerStarted=false;branchMenu=false;choosingUser=false;branchChoice=null;displayedGrid=null;program.replaceChildren();if(!id.value)return;document.body.classList.add('broadcast-open');document.getElementById('backLive').hidden=false;history.replaceState(null,'','/live?'+(studio?'studio=1&':'watch=1&')+'id='+encodeURIComponent(id.value));status.textContent='Loading synchronized broadcast…';const g=generation;refresh(g);startPoll(g);if(studio)startScan(g)}document.getElementById('open').onclick=openBroadcast;
if(studio){document.getElementById('create').hidden=!!id.value;const testMode=document.getElementById('testMode');document.getElementById('clearPools').onclick=()=>{
 for(const field of document.querySelectorAll('.test-pools input[type=url]'))field.value=''
 document.querySelector('.test-pools section:not([hidden]) input')?.focus()
};document.getElementById('resetPools').onclick=()=>{const defaults=${JSON.stringify(defaultLiveTestPools)};defaults.finals.push('','');for(const [prefix,list] of [['G',defaults.group],['F',defaults.finals]])list.forEach((url,i)=>document.getElementById('test'+prefix+(i+1)).value=url)};const editionSelect=document.getElementById('edition'),updatePools=()=>{const ultimate=editionSelect.value.startsWith('U');document.getElementById('ultimateTests').hidden=!ultimate;document.getElementById('testGroups').hidden=ultimate||['finals','finals-replay'].includes(testMode.value);document.getElementById('testFinals').hidden=!ultimate&&testMode.value==='replay'};editionSelect.addEventListener('change',updatePools);testMode.onchange=updatePools;updatePools();document.getElementById('launch').onclick=async()=>{const value=k=>document.getElementById(k).value;const button=document.getElementById('launch');button.disabled=true;try{clearInterval(timer);generation++;id.value='test-'+crypto.randomUUID();await request('POST',{edition:value('edition'),testMode:value('testMode'),testPools:{group:Array.from({length:6},(_,i)=>value('testG'+(i+1))),finals:Array.from({length:editionSelect.value.startsWith('U')?6:4},(_,i)=>value('testF'+(i+1)))},test:true,testHandles:value('handles').split(',').map(x=>x.trim()).filter(Boolean)});try{const key='xx.live.testShows',ids=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([...new Set([id.value,...ids])]))}catch{}location.href='/live?studio=1&id='+encodeURIComponent(id.value)}catch(e){id.value='';status.textContent=e.message}finally{button.disabled=false}}}openBroadcast();if(!id.value)showEvents();if(studio)archiveLoad().catch(e=>status.textContent='Cannot open local recordings: '+e.message);
</script></body></html>`
}
