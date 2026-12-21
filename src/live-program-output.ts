import {LIVE_REPLAY_PREROLL_MS,LIVE_INTRO_VISUAL_MS,LIVE_OUTRO_VISUAL_MS} from './live-timeline.ts'
// Director and spectators render the same synchronized replay program. Only local recordings capture canvas output.
export const liveProgramOutputScript=String.raw`
const programCanvas=document.createElement('canvas');programCanvas.width=1280;programCanvas.height=720;programCanvas.style.cssText='width:100%;aspect-ratio:16/9;object-fit:contain;display:block;background:#111827;border-radius:8px';
const programCtx=programCanvas.getContext('2d',{alpha:false});
let programStream=null,programAudio=null,programMix=null,programMonitor=null,programRecorder=null,programRecordStarted=0,programQuality=720,programRecording=false,programFailure='',programJacketKey='',programJacket=null,programSong=null,programSongKey='';
const programReplayInputs=new Map();
function fitImage(ctx,im,x,y,w,h,cover=false){if(!im)return;const iw=im.videoWidth||im.naturalWidth||im.width,ih=im.videoHeight||im.naturalHeight||im.height;if(!iw||!ih)return;const scale=cover?Math.max(w/iw,h/ih):Math.min(w/iw,h/ih);ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(im,x+(w-iw*scale)/2,y+(h-ih*scale)/2,iw*scale,ih*scale);ctx.restore()}
function ptext(ctx,value,x,y,size,color='#fff',align='left',max,weight=700){ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Red Hat Display",system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';if(max)ctx.fillText(String(value??''),x,y,max);else ctx.fillText(String(value??''),x,y)}
function roundRect(ctx,x,y,w,h,r=16){ctx.beginPath();r=Math.min(r,w/2,h/2);if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else{ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}}
function surface(ctx,x,y,w,h,color,r=16,border){roundRect(ctx,x,y,w,h,r);ctx.fillStyle=color;ctx.fill();if(border){ctx.lineWidth=1.5;ctx.strokeStyle=border;ctx.stroke()}}
function imageCard(ctx,image,x,y,w,h,r=16,cover=true){ctx.save();roundRect(ctx,x,y,w,h,r);ctx.clip();fitImage(ctx,image,x,y,w,h,cover);ctx.restore()}
function pill(ctx,label,x,y,w,h,background,foreground='#fff',size=20){surface(ctx,x,y,w,h,background,h/2);ptext(ctx,label,x+w/2,y+h/2,size,foreground,'center',w-20,800)}
function difficultyColor(diff){return ({MASTER:'#9979d4',APPEND:'#d873c2',EXPERT:'#e66d82',HARD:'#e5a84e',NORMAL:'#5fa9d9',EASY:'#68b883'})[String(diff||'').toUpperCase()]||'#a394c7'}
let blurredJacketSource=null,blurredJacket=null;
function jacketBackdrop(ctx,im,w,h,base){
 ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
 if(im){if(blurredJacketSource!==im){blurredJacketSource=im;const small=document.createElement('canvas');small.width=32;small.height=18;const sc=small.getContext('2d');fitImage(sc,im,0,0,32,18,true);blurredJacket=document.createElement('canvas');blurredJacket.width=640;blurredJacket.height=360;const bc=blurredJacket.getContext('2d');bc.filter='blur(18px)';bc.drawImage(small,-30,-30,700,420)}ctx.drawImage(blurredJacket,0,0,w,h)}
 const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#11101c75');shade.addColorStop(.42,'#17142345');shade.addColorStop(1,'#11101cd9');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
}
function programAsset(field){return '/api/live/state?id='+encodeURIComponent(id.value)+'&round='+encodeURIComponent(state.session.stage+':'+state.session.round)+'&music='+field}
function updateJacket(){const key=state?.music?.jacketUrl?id.value+':'+state.session.stage+':'+state.session.round+':'+state.music.jacketUrl:'';if(key===programJacketKey)return;programJacketKey=key;programJacket=null;if(key){const im=new Image();im.onload=()=>{if(programJacketKey===key)programJacket=im};im.src=programAsset('jacket')}}
const calmMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
let activeCue,localCueAudio,lastCue=''
document.addEventListener('pointerdown',()=>{if(soundEnabled&&!programAudio&&window.AudioContext){localCueAudio??=new AudioContext();localCueAudio.resume().catch(()=>{})}},{once:true})
function playCue(key,kind){
 if(key===lastCue)return
 const audio=programAudio||(soundEnabled&&localCueAudio)
 if(!audio||audio.state!=='running')return
 lastCue=key
 const tick=kind==='tick',song=kind==='new-music',start=audio.currentTime+.01
 const bus=audio.createGain()
 bus.gain.value=(state.session.musicVolume??1)*(song?.52:1)
 if(!programAudio)activeCue=bus
 bus.connect(programAudio?programMix:audio.destination)
 const duration=tick?.15:song?.84:.68,hit=tick?.008:duration*.39
 const noise=audio.createBuffer(1,Math.ceil(duration*audio.sampleRate),audio.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const air=audio.createBufferSource(),filter=audio.createBiquadFilter(),env=audio.createGain()
 air.buffer=noise;filter.type='bandpass';filter.Q.value=.82
 filter.frequency.setValueAtTime(340,start)
 filter.frequency.exponentialRampToValueAtTime(tick?1450:5400,start+hit)
 filter.frequency.exponentialRampToValueAtTime(580,start+duration)
 env.gain.setValueAtTime(0,start)
 env.gain.linearRampToValueAtTime(tick?.08:.22,start+hit)
 env.gain.exponentialRampToValueAtTime(.0001,start+duration)
 air.connect(filter).connect(env).connect(bus);air.start(start)
 function layer(from,to,level,decay,offset=0){
  const tone=audio.createOscillator(),gain=audio.createGain(),t=start+hit+offset
  tone.frequency.setValueAtTime(from,t)
  tone.frequency.exponentialRampToValueAtTime(to,t+decay*.36)
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.008)
  gain.gain.exponentialRampToValueAtTime(.0001,t+decay)
  tone.connect(gain).connect(bus);tone.start(t);tone.stop(t+decay)
 }
 layer(tick?290:164,tick?110:52,tick?.11:.23,tick?.18:.65)
 if(!tick){
  const root=kind.includes('results')?293.66:220
  for(const ratio of [1,1.005,1.5,2.25,4.01])layer(root*ratio*.976,root*ratio,.046/ratio,1.32,.014*ratio)
 }
}
function ribbon(ctx,x,y,w,h,lean,color){
 ctx.save();ctx.translate(x,y);ctx.transform(1,0,lean,1,0,0)
 ctx.fillStyle=color;ctx.fillRect(0,0,w,h);ctx.restore()
}
function sceneCut(ctx,s,accent){
 const now=Date.now()+liveClockOffset,age=now-(state.sceneStartedAt||0),key=id.value+'/'+s.scene+'/'+state.sceneStartedAt
 if(s.scene==='gameplay'||age<0)return
 if(s.scene==='countdown'){
  const seconds=Math.ceil((s.startsAt-now)/1000)
  if(seconds<=3&&seconds>=0)playCue(key+seconds,seconds?'tick':'start')
 }else if(age<1050&&['new-music','results','phase-results','standings','groups','song-pick'].includes(s.scene))playCue(key,s.scene)
 if(age>=900||calmMotion?.matches)return
 const t=Math.max(0,(age-190)/710),edge=1610*(1-t*t*(3-2*t))-40
 for(const [offset,color] of [[0,'#69ffe7'],[26,'#ffffff'],[40,accent],[110,'#5741bb'],[148,'#111333']])
  ribbon(ctx,-520,0,Math.max(0,edge+520-offset),720,-.39,color)
 if(age<460){
  ctx.save();ctx.globalAlpha=Math.min(1,(460-age)/240)
  ptext(ctx,'XX!',640+age*.09,360,122,'#ffffff','center',420,900);ctx.restore()
 }
}
const cardImages=new Map()
let cardShow='',defaultPortrait
function portraitImage(url){
 const image=new Image()
 image.crossOrigin='anonymous';image.decoding='async';image.fetchPriority='low'
 image.src=url
 return image
}
function loadedPortrait(image){return image?.complete&&image.naturalWidth>0?image:null}
function livePortrait(handle,art=false){
 if(!defaultPortrait)defaultPortrait=portraitImage('https://raw.githubusercontent.com/Sekai-World/sekai-viewer/2d2d5dc1cace22a575209c4df69f4389d8f83653/src/assets/chara_icons/chr_ts_21.png')
 const key=String(handle||'')
 if(!/^[0-9]{1,24}$/.test(key))return art?null:loadedPortrait(defaultPortrait)
 let entry=cardImages.get(key)
 if(!entry){
  entry={};cardImages.set(key,entry)
  fetch('/api/profile/'+key+'/live-card',{priority:'low'}).then(r=>r.ok?r.json():{}).then(info=>{
   if(cardImages.get(key)!==entry)return
   if(info.avatar)entry.avatar=portraitImage(info.avatar)
   entry.artUrl=info.art
  }).catch(()=>{})
 }
 if(art&&entry.artUrl&&!entry.art)entry.art=portraitImage(entry.artUrl)
 return art?loadedPortrait(entry.art):loadedPortrait(entry.avatar)||loadedPortrait(defaultPortrait)
}
function playerBadge(ctx,handle,x,y,size,accent){
 surface(ctx,x,y,size,size,accent,size/2)
 imageCard(ctx,livePortrait(handle),x+2,y+2,size-4,size-4,size/2)
}
function resultPanel(ctx,r,x,y,w,h,rank,accent,base,reveal){
 const art=livePortrait(r.handle,true),wide=h>300,header=wide?62:44
 const right=x+w-12,left=x+12,top=y+header+10,bottom=y+h-10
 const stripe=rank===1?'#ffe188':accent
 surface(ctx,x,y,w,h,'#101630',9,'#ffffff40')
 surface(ctx,x,y,w,header,'#f2f6ff',7)
 ribbon(ctx,x+6,y,54,header,-.095,stripe)
 ptext(ctx,'#'+rank,x+31,y+header/2,20,'#141830','center',43,900)
 const size=wide?42:32
 playerBadge(ctx,r.handle,x+65,y+(header-size)/2,size,accent)
 ptext(ctx,playerName(r.handle),x+74+size,y+header/2,wide?24:19,'#101630','left',w*.66-size-84,900)
 ptext(ctx,(Number(r.pp)*reveal).toFixed(1)+' PP',right,y+header/2,wide?27:19,'#463296','right',w*.32,900)
 const panelWidth=Math.min(w*.36,wide?300:195),panelX=right-panelWidth
 const available=panelX-left-12,aw=Math.min(available,(bottom-top-(wide?72:44))*16/9),ah=aw*9/16
 const ax=left+(available-aw)/2,ay=top+(bottom-top-(wide?72:44)-ah)/2
 surface(ctx,ax,ay,aw,ah,base,5,stripe)
 if(art)imageCard(ctx,art,ax,ay,aw,ah,5,false)
 const grade=String(r.grade||'Result').replace(/allperfect/i,'ALL PERFECT').replace(/fullcombo/i,'FULL COMBO')
 ptext(ctx,grade,left+available/2,bottom-(wide?47:28),wide?27:18,stripe,'center',available,900)
 ptext(ctx,'COMBO   '+r.combo+'×',left+available/2,bottom-(wide?17:8),wide?19:14,'#fff','center',available,700)
 const fields=[['PERFECT',r.perfect,'#89f4ea'],['GREAT',r.great,'#f1a3e4'],['GOOD',r.good,'#9cc3ff'],['BAD',r.bad,'#ffd397'],['MISS',r.miss,'#ff949e']]
 const step=(bottom-top)/5
 for(const [i,[name,value,col]] of fields.entries()){
  const yy=top+(i+.5)*step
  surface(ctx,panelX,yy-step/2+2,panelWidth,step-4,'#ffffff0e',5)
  ptext(ctx,name,panelX+8,yy,wide?17:13,col,'left',panelWidth*.54,800)
  ptext(ctx,value??0,right-8,yy,wide?24:18,'#fff','right',panelWidth*.32,900)
 }
}
function replayResultGrade(grade){
 const key=String(grade||'').toLowerCase().replace(/[^a-z]/g,'')
 if(key==='ap'||key==='allperfect')return {title:'ALL PERFECT',color:'#b8eeff',secondary:'#edb9f4'}
 if(key==='fc'||key==='fullcombo')return {title:'FULL COMBO',color:'#ffb8e4',secondary:'#ffd2bc'}
 if(['p','pass','clear','showclear','c'].includes(key))return {title:'SHOW CLEAR',color:'#b4e8bd',secondary:'#d1f6da'}
 return null
}
function replayTitleCard(ctx,x,y,w,h,title,color,secondary,progress,subtitle=''){
 const fade=calmMotion?.matches?1:Math.min(1,Math.max(0,progress*7));if(!fade)return
 ctx.save();ctx.globalAlpha=fade;ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
 const cy=y+h/2,cx=x+w/2,band=Math.min(h*.45,110),shade=ctx.createLinearGradient(x,cy-band/2,x+w,cy+band/2);shade.addColorStop(0,'#121b2beb');shade.addColorStop(1,'#243146ed')
 ctx.fillStyle='#080e1a58';ctx.fillRect(x,y,w,h);ctx.fillStyle=shade;ctx.fillRect(x,cy-band/2,w,band)
 const line=ctx.createLinearGradient(x,cy,x+w,cy);line.addColorStop(0,secondary);line.addColorStop(1,color)
 ctx.fillStyle=line;ctx.fillRect(x,cy-band/2,w,Math.max(2,h*.014));ctx.fillRect(x,cy+band/2-2,w,Math.max(2,h*.014))
 ptext(ctx,title,cx,cy-(subtitle?band*.13:0),Math.max(15,Math.min(w*.085,band*.52)),color,'center',w*.9,900)
 if(subtitle)ptext(ctx,subtitle,cx,cy+band*.25,Math.max(9,Math.min(w*.043,band*.22)),'#fff','center',w*.9,700)
 ctx.restore()
}
function replayOverlay(ctx,source,x,y,w,h,accent){
 const now=Date.now()+liveClockOffset,t=state.timeline
 if(state.outroStartedAt!==undefined){
  if(now<state.outroStartedAt)return
  const result=(state.results||[]).find(r=>String(r.handle)===String(source.handle)),grade=replayResultGrade(result?.grade)
  if(grade)replayTitleCard(ctx,x,y,w,h,grade.title,grade.color,grade.secondary,Math.min(1,(now-state.outroStartedAt)/${LIVE_OUTRO_VISUAL_MS}))
  return
 }
 const position=t.positionMs+(t.playing?Math.max(0,now-t.anchorMs):0)
 if(position<-${LIVE_REPLAY_PREROLL_MS}+${LIVE_INTRO_VISUAL_MS}&&t.positionMs<0){
  const progress=Math.max(.15,Math.min(1,(position+${LIVE_REPLAY_PREROLL_MS})/${LIVE_INTRO_VISUAL_MS}))
  replayTitleCard(ctx,x,y,w,h,'READY',accent,'#fff',progress,state.music?.title||'')
 }
}
function renderProgramFrame(){
 if(!programCtx||!state)return;const ctx=programCtx,w=1280,h=720,s=state.session,scale=programCanvas.width/w;ctx.setTransform(scale,0,0,scale,0,0);
 const colors={U:['#30213e','#b9a2f5'],W:['#22374e','#a9ccf8'],P:['#2b432d','#b3dfa4'],S:['#4d3728','#ffd09d'],F:['#4d3025','#e7a18e']};const [base,accent]=colors[s.edition[0]]||['#382b35','#d69ab9'];const back=ctx.createLinearGradient(0,0,w,h);back.addColorStop(0,base);back.addColorStop(1,'#171820');ctx.fillStyle=back;ctx.fillRect(0,0,w,h);surface(ctx,18,12,w-36,44,'#141620b3',16,'#ffffff22');ptext(ctx,'XX!  /  '+s.edition,36,34,25,accent);ptext(ctx,(s.stage==='group'?'Group '+s.group:s.stage.toUpperCase()+' Finals')+'  ·  '+(s.roundLabel||s.round),w-36,34,21,'#fff','right',600,700);
 updateJacket();
 if(cardShow!==id.value){cardImages.clear();cardShow=id.value}
 if(state.session!==livePortrait.session){
  livePortrait.session=state.session
  for(const handle of s.handles.slice(0,6))livePortrait(handle,s.scene==='round-wait'||s.scene==='results')
 }
 if(s.scene==='gameplay'){
  const slots=[...s.slots,...s.handles.filter(h=>!s.replayExcluded?.includes(h)&&!s.sources.some(x=>x.handle===h)).map(h=>'pending:'+h)].slice(0,6),cols=slots.length===1?1:slots.length===2||slots.length===4?2:3,rows=Math.max(1,Math.ceil(slots.length/cols)),gap=14,pad=22,tw=(w-pad*2-gap*(cols-1))/cols,th=(h-112-pad*2-gap*(rows-1))/rows;
  for(let i=0;i<slots.length;i++){const source=s.sources.find(x=>x.id===slots[i])||{id:slots[i],handle:slots[i].slice(8)};const count=Math.min(cols,slots.length-Math.floor(i/cols)*cols),x=(w-(count*tw+(count-1)*gap))/2+(i%cols)*(tw+gap),y=56+pad+Math.floor(i/cols)*(th+gap),label=36;surface(ctx,x,y,tw,th,'#1b202b',14,accent);ctx.save();roundRect(ctx,x+3,y+3,tw-6,th-label-3,11);ctx.clip();ctx.fillStyle='#090d17';ctx.fillRect(x+3,y+3,tw-6,th-label-3);let im=liveReplayCanvas(livePlayers.get(source.id));try{if(im&&(!livePlayers.get(source.id)?.error))fitImage(ctx,im,x+3,y+3,tw-6,th-label-3);else ptext(ctx,source.id.startsWith('pending:')?'Replay not received':livePlayers.get(source.id)?.error?'Replay unavailable':'Loading replay…',x+tw/2,y+(th-label)/2,20,'#cbd5e1','center')}catch{}replayOverlay(ctx,source,x+3,y+3,tw-6,th-label-3,accent);ctx.restore();playerBadge(ctx,source.handle,x+10,y+th-label+3,30,accent);ptext(ctx,playerName(source.handle),x+tw/2,y+th-label/2,22,'#fff','center',tw-90)}
  if(!slots.length)ptext(ctx,'Waiting for replays',w/2,h/2,38,'#fff','center')
 }else if(s.scene==='song-pick'){
  const elapsed=Math.max(0,Date.now()+liveClockOffset-(state.sceneStartedAt||Date.now())),t=Math.min(1,elapsed/5000),round=Math.max(0,Math.min(5,Number(s.round.slice(1))-1)),seasons=['WINTER','SPRING','SUMMER','FALL','LOVED','ULTIMATE'],palette=['#8ebcff','#f7a9cd','#8ee8bd','#ffbe83','#f493be','#ffdb83'];
  ctx.fillStyle='#160f23';ctx.fillRect(0,52,w,h-112);ptext(ctx,'ULTIMATE  /  SONG PICK',w/2,104,35,accent,'center');
  const spin=(1-(1-t)**3)*18,active=t===1?round:(Math.floor(spin)+round)%6;for(let i=0;i<6;i++){const x=40+i*200;surface(ctx,x,155,192,60,i===active?palette[i]:'#31283f',18);ptext(ctx,seasons[i],x+96,185,23,i===active?'#15151d':'#e5e0ed','center',180)}
  if(t<1){const shift=Math.sin(elapsed/90)*(1-t)*28;ctx.save();ctx.translate(w/2,378);ctx.rotate(shift*Math.PI/180);ctx.strokeStyle=palette[active];ctx.lineWidth=7;roundRect(ctx,-95,-95,190,190,24);ctx.stroke();ptext(ctx,'?',0,0,110,palette[active],'center');ctx.restore();ptext(ctx,'SELECTING '+seasons[round],w/2,540,32,'#fff','center')}
  else{surface(ctx,290,240,700,400,'#292037',24,'#ffffff22');try{imageCard(ctx,programJacket,530,250,220,220,14)}catch{}ptext(ctx,state.music?.title||'Selected song',w/2,510,40,'#fff','center',650);ptext(ctx,(state.music?.difficulty||'')+' Lvl.'+(state.music?.rating??''),w/2,560,26,accent,'center');ptext(ctx,state.music?.author||state.music?.artists||'',w/2,602,21,'#e1d7ec','center',650)}
 }else if(s.scene==='new-music'){
  const elapsed=Math.max(0,Date.now()+liveClockOffset-(state.sceneStartedAt||Date.now()));
  jacketBackdrop(ctx,programJacket,w,h,base);
  const reveal=calmMotion?.matches?1:1-(1-Math.max(0,Math.min(1,(elapsed-460)/850)))**3
  const diff=String(state.music?.difficulty||'').toUpperCase(),ink=difficultyColor(diff)
  ribbon(ctx,583,0,1080,h,-.26,'#10132eec')
  ribbon(ctx,564,0,10,h,-.26,accent)
  ribbon(ctx,540,0,14,h,-.26,'#75f7e3')
  ctx.save();ctx.translate(-160*(1-reveal),0);ctx.globalAlpha=reveal
  surface(ctx,72,142,436,436,'#fff',10)
  imageCard(ctx,programJacket,78,148,424,424,6)
  ctx.restore()
  ctx.save();ctx.translate(90*(1-reveal),0)
  ptext(ctx,'XX! CHAMPIONSHIP',608,104,23,accent,'left',575,900)
  ptext(ctx,'NEW MUSIC',604,194,71,'#ffffff','left',580,900)
  ribbon(ctx,610,249,112,6,-.3,'#75f7e3')
  ctx.globalAlpha=reveal
  ptext(ctx,state.music?.title||'Selected song',605,327,54,'#fff','left',620,900)
  ptext(ctx,state.music?.artists||'',608,394,29,'#ccd5ee','left',608)
  if(diff||state.music?.rating)pill(ctx,[diff,state.music?.rating?'Lvl.'+state.music.rating:''].filter(Boolean).join(' '),606,463,325,54,ink,'#fff',29)
  ptext(ctx,'Charted by '+(state.music?.author||'XX!'),608,560,24,'#eef2ff','left',595)
  ptext(ctx,s.edition+'   /   '+(s.roundLabel||s.round),608,648,22,accent,'left',590)
  ctx.restore();sceneCut(ctx,s,accent)
  return;
 }else if(s.scene==='results'||s.scene==='standings'){
  const isResults=s.scene==='results',results=(isResults?state.results:state.standings)||[],pageSize=isResults?6:12,elapsed=Math.max(0,Date.now()+liveClockOffset-(state.sceneStartedAt||Date.now())),page=Math.floor(elapsed/8000)%Math.max(1,Math.ceil(results.length/pageSize)),shown=results.slice(page*pageSize,(page+1)*pageSize);
  ptext(ctx,isResults?'Round results':'Total PP standings',w/2,90,36,'#fff','center',1100,800);
  const columns=isResults?shown.length===4?2:Math.min(3,Math.max(1,shown.length)):shown.length>6?2:1,rows=Math.max(1,Math.ceil(shown.length/columns)),rh=Math.min(isResults?500:78,500/rows),rw=(w-64)/columns;
  for(let i=0;i<shown.length;i++){const r=shown[i],x=32+(i%columns)*rw,y=125+Math.floor(i/columns)*rh;
   const reveal=calmMotion?.matches?1:1-Math.pow(1-Math.max(0,Math.min(1,((elapsed%8000)-150-i*78)/430)),3)
   ctx.save();ctx.globalAlpha=reveal;ctx.translate(0,26*(1-reveal))
   if(isResults)resultPanel(ctx,r,x+5,y+5,rw-10,rh-10,page*pageSize+i+1,accent,base,reveal)
   else{
    surface(ctx,x+5,y+5,rw-10,rh-10,'#20232fe8',18,!i&&!page?accent:'#ffffff24')
    pill(ctx,String(page*pageSize+i+1),x+16,y+18,42,38,i===0&&page===0?accent:'#343844',i===0&&page===0?'#171820':'#fff',20)
    playerBadge(ctx,r.handle,x+67,y+15,44,accent)
    ptext(ctx,playerName(r.handle),x+124,y+37,23,'#fff','left',rw*.6-120,800)
    ptext(ctx,(Number(r.pp)*reveal).toFixed(1)+'pp',x+rw-18,y+37,25,accent,'right',rw*.34,800)
   }
   ctx.restore()
  }
  if(!shown.length)ptext(ctx,'Waiting for results',w/2,h/2,35,accent,'center');
 }else if(s.scene==='phase-results'){
  const all=state.phaseResults?.length?state.phaseResults:[{label:s.stage==='group'?'Group '+s.group:s.stage.toUpperCase()+' Finals',players:state.standings||[]}],pages=all.flatMap(g=>Array.from({length:Math.max(1,Math.ceil(g.players.length/8))},(_,i)=>({label:g.label,players:g.players.slice(i*8,(i+1)*8),offset:i*8}))),page=pages[Math.floor((Date.now()+liveClockOffset-(state.sceneStartedAt||Date.now()))/8000)%pages.length]||pages[0];
  ptext(ctx,s.stage==='group'?'GROUP PHASE RESULTS':'FINALS RESULTS',w/2,104,40,accent,'center');ptext(ctx,page.label,w/2,164,28,'#fff','center');for(const [i,r] of page.players.entries()){const y=205+i*52;surface(ctx,180,y,920,46,i%2?'#263040':'#202938',12,'#ffffff18');ptext(ctx,page.offset+i+1,210,y+23,23,accent);playerBadge(ctx,r.handle,252,y+4,38,accent);ptext(ctx,r.displayName||playerName(r.handle),304,y+23,25,'#fff','left',575);ptext(ctx,Number(r.pp).toFixed(1)+' PP',1065,y+23,25,'#fff','right')}
 }else if(['countdown','groups','delay-wait','intermission','round-wait'].includes(s.scene)){
  const elapsed=Math.max(0,Date.now()+liveClockOffset-(state.sceneStartedAt||Date.now())),presentation=state.presentation||{},groups=presentation.groups||[],format=presentation.format||[],slide=s.scene==='groups'?1:Math.floor(elapsed/8000)%3;
  const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,base);gradient.addColorStop(1,'#111827');ctx.fillStyle=gradient;ctx.fillRect(0,56,w,h-116);ctx.save();ctx.globalAlpha=.13;ctx.fillStyle=accent;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(820+i*85,52);ctx.lineTo(1150+i*85,52);ctx.lineTo(750+i*85,660);ctx.lineTo(420+i*85,660);ctx.fill()}ctx.restore();
  ptext(ctx,'XX! CHAMPIONSHIP',50,110,41,'#fff');ptext(ctx,presentation.title||s.edition,50,175,64,accent,'left',1120);ptext(ctx,presentation.theme||'',52,226,25,'#fff','left',1100);
  if(s.scene==='delay-wait'){ptext(ctx,'PLEASE STAND BY',w/2,355,55,'#fff','center');ptext(ctx,'Next replay begins shortly',w/2,433,29,accent,'center')}
  else if(s.scene==='round-wait'){ptext(ctx,'WAITING FOR RESULTS',w/2,355,55,'#fff','center');ptext(ctx,s.round+' · '+(s.stage==='group'?'Group '+s.group:s.stage.toUpperCase()+' Finals'),w/2,433,29,accent,'center')}
  else if(slide===1&&groups.length){const pages=groups.flatMap(g=>Array.from({length:Math.max(1,Math.ceil(g.players.length/12))},(_,i)=>({label:g.label,players:g.players.slice(i*12,(i+1)*12)}))),g=pages[Math.floor(elapsed/8000)%pages.length]||pages[0];ptext(ctx,g.label,50,290,38,accent);for(const [i,name] of g.players.entries()){const x=50+(i%3)*400,y=330+Math.floor(i/3)*68;surface(ctx,x,y,380,58,'#192334c9',14,'#ffffff24');const handle=s.handles.find(h=>playerName(h)===name);playerBadge(ctx,handle,x+9,y+7,44,accent);ptext(ctx,name,x+65,y+29,25,'#fff','left',305)}}
  else if(slide===2&&format.length){ptext(ctx,'SCHEDULE & SONG POOL FORMAT',50,290,35,accent);for(const [i,phase] of format.slice(0,6).entries()){const y=326+i*49;surface(ctx,50,y,1180,44,'#192334c9',12,'#ffffff24');ptext(ctx,phase.label,70,y+22,24,'#fff');ptext(ctx,new Date(phase.startsAt).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'UTC'})+' UTC',700,y+22,22,'#fff','center');ptext(ctx,phase.rounds+' songs · Total PP',1208,y+22,22,accent,'right')}}
  else{const seconds=Math.max(0,Math.ceil((s.startsAt-Date.now()-liveClockOffset)/1000));ptext(ctx,s.scene==='countdown'?(seconds?'REPLAY SHOW STARTS IN':'STARTING SOON'):'PLEASE STAND BY',w/2,350,48,'#fff','center');if(s.scene==='countdown'&&seconds)ptext(ctx,Math.floor(seconds/3600)+':'+String(Math.floor(seconds/60)%60).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'),w/2,445,76,accent,'center');else ptext(ctx,s.scene==='groups'?'Players':s.scene==='intermission'?'Next round or phase':'Get ready',w/2,435,30,accent,'center')}
 }

 surface(ctx,18,h-55,w-36,43,'#161820ce',15,'#ffffff22');ptext(ctx,s.scene==='song-pick'&&Date.now()+liveClockOffset-(state.sceneStartedAt||Date.now())<5000?'XX! ULTIMATE':state.music?.title||'XX! CHAMPIONSHIP',36,h-33,23,'#fff','left',880,700);if(state.music?.difficulty&&!(s.scene==='song-pick'&&Date.now()+liveClockOffset-(state.sceneStartedAt||Date.now())<5000))pill(ctx,state.music.difficulty+' Lvl.'+state.music.rating,w-272,h-50,236,33,difficultyColor(state.music.difficulty),'#fff',19);
 sceneCut(ctx,s,accent)
}
function releaseReplayAudio(key){const entry=programReplayInputs.get(key);if(!entry)return;programReplayInputs.delete(key);try{entry.input.disconnect();entry.audio.gain.disconnect(entry.destination);entry.audio.gain.connect(entry.audio.context.destination);entry.destination.stream.getTracks().forEach(t=>t.stop())}catch{}}
function routeReplayAudio(key,player){const audio=player?.audio;if(!audio?.context||!audio.gain||!programAudio||!programMix)return false;const prev=programReplayInputs.get(key);if(prev?.audio===audio)return true;releaseReplayAudio(key);try{const destination=audio.context.createMediaStreamDestination();const input=programAudio.createMediaStreamSource(destination.stream);audio.gain.connect(destination);audio.gain.disconnect(audio.context.destination);input.connect(programMix);programReplayInputs.set(key,{audio,destination,input});return true}catch{return false}}
let soundEnabled=studio,localIntro=null,localIntroKey='',introBlocked=false;
function stopIntro(entry){if(!entry)return;entry.audio.onloadedmetadata=null;entry.audio.pause();entry.audio.removeAttribute('src');entry.audio.load()}
function releaseLocalIntro(){stopIntro(localIntro);localIntro=null;localIntroKey='';introBlocked=false}
function introPosition(){return Math.max(0,(Date.now()+liveClockOffset-(state?.sceneStartedAt||Date.now()))/1000)}
// Play each announcement once. Polling, volume updates and metadata events must not
// restart the clip or repeatedly seek while the audio is buffering.
function playIntroOnce(entry,onBlocked){
 if(entry.attempted||entry.finished)return;
 const audio=entry.audio;entry.attempted=true;
 const align=()=>{audio.onloadedmetadata=null;if(entry.finished)return;const target=introPosition();if(Number.isFinite(audio.duration)&&target>=audio.duration){entry.finished=true;audio.pause();return}if(target>0.15)try{audio.currentTime=target}catch{}};
 if(audio.readyState>=1)align();else audio.onloadedmetadata=align;
 if(entry.finished)return;
 audio.play().catch(()=>{if(!entry.finished)onBlocked?.()});
}
function updateLocalIntro(){
 const s=state?.session,url=s?.scene==='new-music'&&state.music?.previewUrl&&!programStream?programAsset('preview'):'';
 const key=url?id.value+':'+s.stage+':'+s.round+':'+state.sceneStartedAt:'';
 if(key!==localIntroKey){releaseLocalIntro();localIntroKey=key;if(url){const audio=new Audio(url);audio.preload='auto';localIntro={audio,attempted:false,finished:false}}}
 const entry=localIntro;if(!entry)return;
 entry.audio.volume=s.musicVolume;entry.audio.muted=!soundEnabled;
 if(soundEnabled)playIntroOnce(entry,()=>{if(localIntro===entry){introBlocked=true;for(const b of program.querySelectorAll('[data-sound-toggle]'))b.textContent='Enable sound'}});
}
function toggleReplaySound(){
 const retry=introBlocked;soundEnabled=retry?true:!soundEnabled;introBlocked=false;
 if(retry&&localIntro)localIntro.attempted=false;
 if(retry&&programSong)programSong.attempted=false;
 if(soundEnabled&&!programAudio&&window.AudioContext){localCueAudio??=new AudioContext();localCueAudio.resume().catch(()=>{})}
 if(!soundEnabled&&activeCue)activeCue.gain.value=0
 if(programMonitor)programMonitor.gain.value=soundEnabled?1:0;
 if(soundEnabled)for(const e of livePlayers.values())e.player?.audio?.context?.resume().catch(()=>{});
 updateLocalIntro();if(state)render(state.session)
}
function updateProgramAudio(){
 updateLocalIntro();
 if(!programAudio||!programMix||!state)return;const s=state.session; const replayKeys=s.scene==='gameplay'&&s.mode==='replay'&&state.outroStartedAt===undefined?s.slots.filter(k=>routeReplayAudio(k,livePlayers.get(k)?.player)):[];for(const key of programReplayInputs.keys())if(!replayKeys.includes(key))releaseReplayAudio(key);
 const replayKey=s.scene==='gameplay'&&s.mode==='replay'&&state.outroStartedAt===undefined?s.slots.find(k=>livePlayers.get(k)?.files?.bgm):null;
 const url=s.scene==='new-music'&&state.music?.previewUrl?programAsset('preview'):replayKey&&!programReplayInputs.has(replayKey)?livePlayers.get(replayKey).files.bgm:'';
 const key=url?id.value+':'+s.stage+':'+s.round+':'+s.scene+':'+(s.scene==='new-music'?state.sceneStartedAt:'')+':'+url:'';
 if(key!==programSongKey){if(programSong){stopIntro(programSong);programSong.source.disconnect();programSong.gain.disconnect();programSong=null}programSongKey=key;if(url){const audio=new Audio();audio.preload='auto';audio.src=url;const source=programAudio.createMediaElementSource(audio),gain=programAudio.createGain();source.connect(gain);gain.connect(programMix);programSong={audio,source,gain,attempted:false,finished:false}}}
 if(programSong){const {audio,gain}=programSong;gain.gain.value=s.musicVolume;if(s.scene==='new-music'){const entry=programSong;playIntroOnce(entry,()=>{if(programSong===entry)introBlocked=true});return}const now=Date.now()+liveClockOffset,t=state.timeline,target=s.scene==='new-music'?Math.max(0,(now-(state.sceneStartedAt||now))/1000):Math.max(0,(t.positionMs+(t.playing?Math.max(0,now-t.anchorMs):0))/1000);const playing=s.scene==='new-music'||t.playing&&now>=t.anchorMs&&t.positionMs+Math.max(0,now-t.anchorMs)>=0;if(audio.readyState>=1&&target<audio.duration&&Math.abs(audio.currentTime-target)>.35)try{audio.currentTime=target}catch{}if(playing&&(!Number.isFinite(audio.duration)||target<audio.duration)){if(audio.paused)audio.play().catch(()=>{})}else audio.pause()}
}
function setupProgram(){if(programStream)return programStream;if(!programCanvas.captureStream||!window.AudioContext)throw Error('Recording requires canvas capture and Web Audio.');programAudio=new AudioContext();programMix=programAudio.createGain();programMonitor=programAudio.createGain();programMonitor.gain.value=soundEnabled?1:0;const destination=programAudio.createMediaStreamDestination();programMix.connect(destination);programMix.connect(programMonitor);programMonitor.connect(programAudio.destination);programCanvas.width=programQuality===1080?1920:1280;programCanvas.height=programQuality===1080?1080:720;renderProgramFrame();releaseLocalIntro();programStream=programCanvas.captureStream(30);for(const track of destination.stream.getAudioTracks())programStream.addTrack(track);programAudio.resume().catch(()=>{});return programStream}
function releaseProgram(){for(const key of programReplayInputs.keys())releaseReplayAudio(key);if(programSong){stopIntro(programSong);programSong.source.disconnect();programSong.gain.disconnect();programSong=null;programSongKey=''}programStream?.getTracks().forEach(t=>t.stop());programStream=null;programAudio?.close().catch(()=>{});programAudio=programMix=programMonitor=null}
async function recordProgram(){
 if(programRecording){programRecorder?.stop();return}
 try{const stream=setupProgram();await programAudio.resume();if(!window.MediaRecorder)throw Error('Recording unsupported on this device.');const mime=['video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));const rec=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:programQuality===1080?10000000:5000000,audioBitsPerSecond:192000});programRecorder=rec;programRecording=true;programRecordStarted=Date.now();const name=[state.session.edition,state.session.recordingOnly?'group-video':'edition-live',state.session.recordingOnly?state.session.group||'':'',programRecordStarted,'program'].join('-').replace(/[^a-zA-Z0-9_-]/g,'_')+(rec.mimeType.includes('mp4')?'.mp4':'.webm');let index=0,write=Promise.resolve();rec.ondataavailable=e=>{if(e.data.size){const blob=e.data,i=index++;write=write.then(()=>archiveChunk(name,i,blob));write.catch(err=>{programFailure='Recording storage full: '+err.message;if(rec.state!=='inactive')rec.stop()})}};rec.onstop=async()=>{programRecording=false;programRecorder=null;try{await write;const blob=await archiveChunks(name,rec.mimeType);const item={blob,name,edition:state?.session.edition||'',createdAt:programRecordStarted};await archiveWrite(item);recordingDownloads.push({...item,url:URL.createObjectURL(blob)});await deleteArchiveChunks(name)}catch(e){programFailure='Recording incomplete; saved chunks retained: '+e.message}releaseProgram();if(state)render(state.session)};rec.start(2000);render(state.session)}catch(e){programFailure=e.message;status.textContent=e.message}}
function programControls(parent){
 const row=node('div','');row.className='director-actions';
 const quality=node('select','');quality.setAttribute('aria-label','Recording quality');for(const q of [720,1080]){const opt=node('option',q+'p · 30fps');opt.value=q;quality.append(opt)}quality.value=programQuality;quality.disabled=programRecording;quality.onchange=()=>programQuality=Number(quality.value);
 const record=node('button',programRecording?'Stop & save recording':'Record '+(state.session.recordingOnly?'group video':'edition'));record.onclick=recordProgram;
 const monitor=node('button',soundEnabled&&!introBlocked?'Mute preview':'Enable sound');monitor.dataset.soundToggle='1';monitor.onclick=toggleReplaySound;
 row.append(quality,record,monitor);if(programFailure){const error=node('p',programFailure);error.style.color='var(--danger)';row.append(error)}parent.append(row);recordingControls(parent)
}
let lastFrame=-Infinity;function previewFrame(now){requestAnimationFrame(previewFrame);const period=state?.session.scene==='gameplay'?1000/30:1000/20;if(now-lastFrame<period-1)return;lastFrame=now;try{renderProgramFrame()}catch(e){programFailure=e.message}}requestAnimationFrame(previewFrame);setInterval(()=>{try{updateProgramAudio()}catch(e){programFailure=e.message}},150)
`
