import {liveMp4Script} from './live-mp4.ts'
import {RESULT_PAGE_MS,LIVE_REPLAY_PREROLL_MS,LIVE_INTRO_VISUAL_MS,LIVE_OUTRO_VISUAL_MS} from './live-timeline.ts'
// Studio composites one program for the preview, WebRTC and local recording.
export const musicImageScript=String.raw`
function fitImage(ctx,im,x,y,w,h,cover=false){if(!im)return;const iw=im.videoWidth||im.naturalWidth||im.width,ih=im.videoHeight||im.naturalHeight||im.height;if(!iw||!ih)return;const scale=cover?Math.max(w/iw,h/ih):Math.min(w/iw,h/ih);ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(im,x+(w-iw*scale)/2,y+(h-ih*scale)/2,iw*scale,ih*scale);ctx.restore()}
function centeredWait(ctx,x,y,max){const m=ctx.measureText('WAIT');ctx.fillText('WAIT',x,y+((m.actualBoundingBoxAscent||0)-(m.actualBoundingBoxDescent||0))/2,max)}
function ptext(ctx,value,x,y,size,color='#fff',align='left',max,weight=700){ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+(size>=32&&weight<900?'"Space Grotesk"':size<27&&weight<900?'"DM Sans"':'"Red Hat Display"')+',Arial,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';if(max)ctx.fillText(String(value??''),x,y,max);else ctx.fillText(String(value??''),x,y)}
function livePP(ctx,r,peers,x,y,size,align,max,reveal=1,showPP=true){
 const n=Number(r.pp),rounded=Math.round(n),main=String(Math.round(n*reveal));
 const tied=Number.isFinite(n)&&peers.some(p=>p!==r&&!p.unavailable&&Math.round(Number(p.pp))===rounded);
 const fraction=n-Math.floor(n),detail=tied?'('+fraction.toFixed(2).replace(/0+$/,'').replace(/\.$/,'').replace(/^0(?=\.)/,'')+')':'';
 ctx.save();ctx.font='800 '+size+'px "Red Hat Display",system-ui,sans-serif';const mw=ctx.measureText(main).width,sw=showPP?ctx.measureText('pp').width:0;ctx.font='700 '+size*.58+'px "Red Hat Display",system-ui,sans-serif';const dw=detail?ctx.measureText(detail).width+2:0;const scale=Math.min(1,(max||Infinity)/(mw+dw+sw||1));const left=align==='right'?x-(mw+dw+sw)*scale:x-(mw+dw+sw)*scale/2;
 ptext(ctx,main,left,y,size*scale,'#f5b5d8','left',undefined,800);if(detail)ptext(ctx,detail,left+(mw+2)*scale,y+size*.19*scale,size*.58*scale,'#a1a1aa','left',undefined,700);if(showPP)ptext(ctx,'pp',left+(mw+dw)*scale,y,size*scale,'#f5b5d8','left',undefined,800);ctx.restore()
}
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
let dotTile
const revealPalettes=new WeakMap(),revealBrightness=new WeakMap()
function revealPalette(image){
 if(!image)return '#ffffff';if(revealPalettes.has(image))return revealPalettes.get(image);
 let color='#ffffff';try{const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,24,24);const d=g.getImageData(0,0,24,24).data;let r=0,b=0,v=0,w=0,lum=0,count=0;for(let i=0;i<d.length;i+=4){const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);const k=(hi-lo)/255*(d[i+3]/255);lum+=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])*d[i+3]/255;count+=d[i+3]/255;r+=d[i]*k;v+=d[i+1]*k;b+=d[i+2]*k;w+=k}revealBrightness.set(image,count>0?lum/count:0);if(w>8){const rgb=[r/w,v/w,b/w];const max=Math.max(...rgb);color='#'+rgb.map(x=>Math.round(x*0.75+max*0.25).toString(16).padStart(2,'0')).join('')}}catch{}revealPalettes.set(image,color);return color
}
function chartCredit(value){
 const names=String(value||'').split(/[,、]/).map(name=>name.replace(/^\s*chart(?:ed)?\s+by\s*:?\s*/i,'').replace(/[#＃][^\s,、&/]+/g,'').trim()).filter(Boolean)
 return names.length?'Charted by '+names.join(', '):''
}
const chartThemes=[
 ['WINTER','#2869ad','#c3e3ff'],['SPRING','#43874c','#d5f3c1'],['SUMMER','#bd742b','#ffe3b4'],
 ['FALL','#8f4938','#ffcbac'],['LOVED','#ad496c','#f8e5ec'],['ULTIMATE','#674EA7','#dfceff']
]
function musicReveal(ctx,elapsed,music,jacket,still=false){
 const theme=chartThemes[Number(music?.ultimateSlot)-1]
 if(theme&&Number(music.ultimateSlot)<=4){
  const [,ink,tint]=theme
  ctx.save()
  const dark=['#22374e','#2b432d','#4d3728','#4d3025'][music.ultimateSlot-1]
  ctx.fillStyle=ink;ctx.fillRect(0,0,1280,720)
  ctx.fillStyle='#fff';ctx.fillRect(0,55,1280,610)
   ctx.globalAlpha=.55;ctx.fillStyle=tint;ctx.fillRect(0,55,1280,610);ctx.globalAlpha=1
  ctx.fillStyle=dark;ctx.fillRect(0,0,1280,55);ctx.fillRect(0,665,1280,55)
  surface(ctx,45,13,565,84,ink,16)
   ptext(ctx,theme[0]+' PICK',327,55,60,'#fff','center',535,900)
  ctx.save();ctx.translate(338,362);ctx.rotate(.09);ctx.fillStyle=ink;ctx.fillRect(-217,-217,434,434);ctx.restore()
  ctx.fillStyle='#fff';ctx.fillRect(106,128,458,458)
  if(jacket)imageCard(ctx,jacket,115,137,440,440,0)
  const title=(globalThis.xxSongTitles?.chart(music)||music.title)||'Selected song'
  ptext(ctx,title,634,239,52,dark,'left',596,900)
  ptext(ctx,music.artists||'',634,308,34,dark,'left',590,800)
  if(music.author)ptext(ctx,chartCredit(music.author),634,356,28,dark,'left',590,700)
  const mode=String(music.difficulty||'').toUpperCase()
  if(mode){
   surface(ctx,634,402,306,65,difficultyColor(mode),32)
   ptext(ctx,mode,787,435,32,'#fff','center',276,900)
  }
  if(music.rating){
   ptext(ctx,'Lv.',634,525,34,dark,'left',undefined,900)
   ptext(ctx,String(music.rating)+(music.isPlus?'+':''),639+ctx.measureText('Lv.').width,516,58,dark,'left',310,900)
  }
  ctx.restore();return
 }
 const spotlight=!!theme||!!music?.spotlight,heading=theme?theme[0]+' CHART':spotlight?'SPOTLIGHT WINNER':'NEW MUSIC',glow=theme?.[2]||'#ffe28a',palette=theme?.[1]||revealPalette(jacket)
 if(theme){ctx.fillStyle=palette+'db';ctx.fillRect(0,0,1280,720)}
 const motion=still?1:Math.min(1,Math.max(0,(elapsed-380)/740))
 const ease=1-(1-motion)**4
 if(!dotTile){
  const tile=document.createElement('canvas');tile.width=1280;tile.height=720
  const g=tile.getContext('2d')
  for(let y=0;y<720;y+=7)for(let x=0;x<1280;x+=14){
   const px=x+(Math.round(y/7)%2)*7
   const band=Math.max(Math.exp(-(((y-175)/82)**2)),Math.exp(-(((y-545)/82)**2)))
   const radius=1.05+4.0*band
   g.fillStyle='rgba(12,10,30,'+(.12+.19*band)+')'
   g.beginPath();g.arc(px,y,radius,0,Math.PI*2);g.fill()
   if(band<.7){g.fillStyle='rgba(255,255,255,'+(.16*(1-band))+')';g.beginPath();g.arc(px+7,y,1.1*(1-band),0,Math.PI*2);g.fill()}
  }
  dotTile=tile
 }
 if(!spotlight){ctx.save();ctx.fillStyle=palette;ctx.globalAlpha=.16;ctx.fillRect(0,0,1280,720);ctx.restore()}
 if(spotlight){
 ctx.save()
 const halo=ctx.createRadialGradient(640,320,100,640,320,410)
 halo.addColorStop(0,glow+'70');halo.addColorStop(.55,glow+'38');halo.addColorStop(1,glow+'00')
 ctx.fillStyle=halo;ctx.fillRect(0,0,1280,720)
 ctx.restore()
 }
 ctx.save()
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.lineWidth=2
 ctx.font=spotlight?'1000 205px "Red Hat Display",Arial,sans-serif':'1000 193px "Red Hat Display",Arial,sans-serif'
 const rgb=[1,3,5].map(i=>parseInt(palette.slice(i,i+2),16));const headingTint='rgb('+rgb.map(v=>Math.round(v*.48+255*.52)).join(',')+')';ctx.fillStyle=ctx.strokeStyle=theme?theme[2]:spotlight?'#ffe9b0':headingTint
 for(let i=-2;i<=2;i++){
  const y=360+i*178
  ctx.globalAlpha=theme?.38:spotlight?.16:(i===0?.38:.52)
  const width=spotlight?1240:1160
  if(Math.abs(i)===2)ctx.strokeText(heading,640,y,width)
  else ctx.fillText(heading,640,y,width)
 }
 ctx.restore()
 ctx.drawImage(dotTile,0,0)
 ctx.save();ctx.translate(640,291+60*(1-ease));ctx.globalAlpha=ease
 ctx.scale(.78+.22*ease,.78+.22*ease)
 if(jacket)for(const i of [1,0]){
  ctx.save()
  if(i){ctx.translate(18*ease,0);ctx.rotate(.105*ease);ctx.scale(.98,.98)}
  ctx.shadowBlur=spotlight?20:0;ctx.shadowColor=spotlight?glow:'transparent';ctx.fillStyle='#fff';ctx.fillRect(-224,-224,448,448);ctx.shadowBlur=0
  if(!i)imageCard(ctx,jacket,-222,-222,444,444,0);ctx.restore()
 }
 ctx.restore()
 const diff=String(music?.difficulty||'').toUpperCase(),level=String(music?.rating??'')
 const tint=ctx.createLinearGradient(490,0,790,0)
 tint.addColorStop(0,diff==='APPEND'?'#a18cf8':difficultyColor(diff));tint.addColorStop(1,diff==='APPEND'?'#f17bd5':difficultyColor(diff))
 ctx.save();ctx.globalAlpha=Math.max(0,2*motion-1);ctx.translate(0,16*(1-motion))
 ctx.shadowColor='#17133699';ctx.shadowBlur=12
 const seenTags=new Set()
 const charts=spotlight?[music,...(music.alternateCharts||[])].filter(x=>{
  if(!x?.difficulty||(x!==music&&!x.url))return false
  const tag=String(x.difficulty).trim().toUpperCase()+':'+String(x.rating??'').trim()+(x.isPlus?'+':'')
  if(seenTags.has(tag))return false
  seenTags.add(tag)
  return true
 }).slice(0,3):diff||level?[music]:[];
 const w=300,gap=12;
 charts.forEach((x,i)=>{
  const left=640-(charts.length*w+(charts.length-1)*gap)/2+i*(w+gap),label=String(x.difficulty||'').toUpperCase(),digit=String(x.rating??'')+(x.isPlus?'+':''),prefix=label+(digit?' Lv.':'');
  surface(ctx,left,553,w,49,theme?difficultyColor(label):spotlight?'#E3BC50':tint,25);
  ctx.shadowColor='transparent';ctx.shadowBlur=0;
  ctx.font='900 30px "Red Hat Display",system-ui,sans-serif';const labelWidth=ctx.measureText(prefix).width;
  ctx.font='900 58px "Red Hat Display",system-ui,sans-serif';const digitWidth=digit?ctx.measureText(digit).width:0;
  const spacing=digit?4:0,scale=Math.min(1,(w-40)/(labelWidth+digitWidth+spacing||1)),total=(labelWidth+digitWidth+spacing)*scale,x0=left+(w-total)/2;
  ptext(ctx,prefix,x0,578,30*scale,'#fff','left',undefined,900);
  if(digit)ptext(ctx,digit,x0+(labelWidth+spacing)*scale,570,58*scale,'#fff','left',undefined,900);
 });
 const title=(globalThis.xxSongTitles?.chart(music)||music?.title)||'Selected song'
 ctx.shadowColor='#141124';ctx.shadowBlur=12;ctx.font='900 62px "Red Hat Display",sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.lineJoin='round'
 const titleSize=Math.min(62,62*1140/Math.max(1,ctx.measureText(title).width));ctx.font='900 '+titleSize+'px "Red Hat Display",sans-serif';ctx.strokeText(title,640,642,1140);ctx.shadowBlur=0
 const titleWidth=Math.min(1170,ctx.measureText(title).width)||1,titleTint=ctx.createLinearGradient(640-titleWidth/2,0,640+titleWidth/2,0);titleTint.addColorStop(0,diff==='APPEND'?'#a18cf8':difficultyColor(diff));titleTint.addColorStop(1,diff==='APPEND'?'#f17bd5':difficultyColor(diff));ptext(ctx,title,640,642,titleSize,theme?'#fff':spotlight?'#E3BC50':titleTint,'center',1140,900)
 ptext(ctx,chartCredit(music?.author),640,696,24,'#fff','center',1130)
 ctx.restore()
}

async function saveAnnouncementBlob(blob,name){
 if(!blob.size)throw Error('Empty export');
 if(window.XXNativeMedia?.beginBlob&&window.xxSaveMediaBlob){await window.xxSaveMediaBlob(blob,name);return}
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
async function announcementAsset(value,kind){
 const url=new URL(value,location.href);let response;
 try{response=await fetch(url.href);if(!response.ok)throw Error('HTTP '+response.status);const blob=await response.blob();if(!blob.type.startsWith(kind+'/'))throw Error('Invalid media type');return blob}catch(error){
 if(url.origin===location.origin||url.protocol!=='https:')throw error;
 response=await fetch('/api/media/download?url='+encodeURIComponent(url.href));if(!response.ok)throw Error(kind+' source unavailable ('+response.status+')');const blob=await response.blob();if(!blob.type.startsWith(kind+'/'))throw Error('Invalid '+kind+' source');return blob
 }
}
async function announcementImage(value){
 const blob=await announcementAsset(value,'image'),url=URL.createObjectURL(blob);
 try{const image=new Image();image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}
}
function videoRecorder(stream,bitrate,mp4Only=false){
 if(!window.MediaRecorder)throw Error('Recording unsupported on this device')
 const mp4=['video/mp4;codecs=avc1.42E02A,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2']
 for(const mimeType of mp4Only?mp4:mp4.concat(['video/webm;codecs=vp8,opus','video/webm'])){
  if(!MediaRecorder.isTypeSupported(mimeType))continue
  try{return new MediaRecorder(stream,{mimeType,videoBitsPerSecond:bitrate,audioBitsPerSecond:192000})}catch{}
 }
 throw Error(mp4Only?'MP4 export unsupported on this device':'Recording unsupported on this device')
}
async function recordingFormat(blob,complete=true){
 const header=new DataView(await blob.slice(0,12).arrayBuffer())
 if(header.byteLength>=12){
  if(header.getUint32(4)===0x66747970){
   if(!complete)return 'mp4'
   let offset=0,metadata=false,media=false
   while(offset+8<=blob.size){
    const box=new DataView(await blob.slice(offset,offset+16).arrayBuffer())
    let size=box.getUint32(0),minimum=8
    if(size===1){if(box.byteLength<16)throw Error('Incomplete MP4 box');size=Number(box.getBigUint64(8));minimum=16}
    else if(size===0)size=blob.size-offset
    if(!Number.isSafeInteger(size)||size<minimum||offset+size>blob.size)throw Error('Incomplete MP4 recording')
    const kind=box.getUint32(4)
    if(kind===0x6d6f6f76)metadata=true
    if(kind===0x6d646174&&size>minimum)media=true
    offset+=size
   }
   if(offset!==blob.size||!metadata||!media)throw Error('MP4 recording has no complete movie data')
   return 'mp4'
  }
  if(header.getUint32(0)===0x1a45dfa3)return 'webm'
 }
 throw Error('Empty or invalid recording')
}
async function downloadMusicReveal(song,onProgress=()=>{}){
 await globalThis.xxSongTitles?.ready(song)
 if(!song?.title||!song.jacketUrl||!song.previewUrl)throw Error('Artwork or preview unavailable')
 const audio=new Audio();audio.crossOrigin='anonymous';audio.preload='auto'
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error('Recording unsupported on this device');const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)throw Error('Audio capture unsupported');const ac=new AudioCtx(),dest=ac.createMediaStreamDestination();await ac.resume()
 let stream,rec,frame;try{
 const [image]=await Promise.all([announcementImage(song.jacketUrl),document.fonts.ready,globalThis.xxSongTitles?.ready(song)]);audio.src=URL.createObjectURL(await announcementAsset(song.previewUrl,'audio'))
 const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;const ctx=canvas.getContext('2d');ctx.scale(1.5,1.5)
 jacketBackdrop(ctx,image,1280,720,'#252440');musicReveal(ctx,0,song,image,false);stream=canvas.captureStream(30);ac.createMediaElementSource(audio).connect(dest);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t))
 rec=videoRecorder(stream,8000000);const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 const done=new Promise((resolve,reject)=>{rec.onstop=resolve;rec.onerror=reject});let last=-1;const draw=()=>{if(audio.currentTime-last>=1/30){last=audio.currentTime;jacketBackdrop(ctx,image,1280,720,'#252440');musicReveal(ctx,last*1000,song,image,false)}onProgress(Number.isFinite(audio.duration)&&audio.duration>0?Math.min(.98,audio.currentTime/audio.duration):0);frame=requestAnimationFrame(draw)};rec.start(1000);draw();await audio.play();await new Promise((resolve,reject)=>{if(audio.ended)return resolve();audio.addEventListener('ended',resolve,{once:true});audio.addEventListener('error',()=>reject(Error('Preview playback failed')),{once:true})});rec.stop();cancelAnimationFrame(frame);onProgress(.99);await done
 const blob=new Blob(chunks,{type:rec.mimeType}),name=(globalThis.xxSongTitles?.chart(song)||song.title)+(song.spotlight?' - Spotlight Winner':' - New Music')+'.'+await recordingFormat(blob);await saveAnnouncementBlob(blob,name);onProgress(1)
 }finally{cancelAnimationFrame(frame);audio.pause();if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src);if(rec?.state==='recording')rec.stop();stream?.getTracks().forEach(t=>t.stop());await ac.close()}
}
function musicImageButton(readSong){
 const button=document.createElement('button')
 button.type='button';button.className='button small';button.textContent='Copy New Music image'
 button.onclick=async event=>{
  event.stopPropagation()
  const song=readSong()
  if(!song?.title||!song.jacketUrl){button.textContent='Waiting for song artwork';setTimeout(()=>button.textContent='Copy New Music image',2200);return}
  button.disabled=true;button.textContent='Preparing image…'
  try{
   const png=(async()=>{
    const [image]=await Promise.all([announcementImage(song.jacketUrl),document.fonts.ready,globalThis.xxSongTitles?.ready(song)])
    const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080
    const ctx=canvas.getContext('2d');ctx.scale(1.5,1.5)
    jacketBackdrop(ctx,image,1280,720,'#252440');musicReveal(ctx,2000,song,image,true)
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG failed')),'image/png'))
   })()
   try{
    if(window.XXNativeMedia){if(!window.XXNativeMedia.copyImage)throw Error('Native image clipboard requires app update');const blob=await png,bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));if(!window.XXNativeMedia.copyImage(btoa(binary)))throw Error('Native clipboard failed')}else await navigator.clipboard.write([new ClipboardItem({'image/png':png})])
    button.textContent='Image copied';window.xxMediaNotice?.('Image copied')
   }catch(error){
    console.error('Announcement clipboard',error);await saveAnnouncementBlob(await png,(globalThis.xxSongTitles?.chart(song)||song.title)+(song.spotlight?' - Spotlight Winner.png':' - New Music.png'));const reason=error?.message||'Clipboard unavailable';button.textContent=reason+' · PNG downloaded';window.xxMediaNotice?.(reason+' · PNG downloaded')
   }
  }catch(error){button.textContent='Artwork unavailable · Try again';window.xxMediaNotice?.('Image export: '+(error?.message||String(error)))}
  finally{setTimeout(()=>{button.disabled=false;button.textContent='Copy New Music image'},2300)}
 }
 return button
}
`
export const liveProgramOutputScript=String.raw`
const programCanvas=document.createElement('canvas');const defaultHeight=1080;programCanvas.width=defaultHeight*16/9;programCanvas.height=defaultHeight;programCanvas.style.cssText='width:100%;aspect-ratio:16/9;object-fit:contain;display:block;background:#111827;border-radius:8px';
const programCtx=programCanvas.getContext('2d',{alpha:false});
let programStream=null,programAudio=null,programMix=null,programMonitor=null,programRecorder=null,programRecordStarted=0,programQuality=defaultHeight,programFps=60,programRecording=false,programFailure='',programJacketKey='',programJacket=null,programSong=null,programSongKey='';
const programReplayInputs=new Map();
${musicImageScript}
${liveMp4Script}
function programAsset(field){return '/api/live/state?id='+encodeURIComponent(id.value)+'&round='+encodeURIComponent(state.session.stage+':'+state.session.round)+'&music='+field}
let jacketDeadline=0,preparedRound=''
function updateJacket(){
 const s=state.session
 const round=[id.value,s.stage,s.group,s.round].join(':')
 if(round!==preparedRound){
  if(typeof resetPreviewBuffer==='function')resetPreviewBuffer()
  preparedRound=round
 }
 // Start the host's network reads during setup, not on the first frame of the reveal.
 const before=['countdown','groups','song-pick','delay-wait'].includes(s.scene)
 const music=state.music||(before?state.roundChart:null)
 if(before&&!state.announcementComplete&&music?.previewUrl&&window.AudioContext){const context=programAudio||(previewContext??=new AudioContext());preparePreviewBuffer(context)}
 const key=music?.jacketUrl?round+':'+music.jacketUrl:''
 if(key===programJacketKey)return
 programJacketKey=key;programJacket=null;jacketDeadline=performance.now()+3000
 if(key){
  const im=new Image()
  im.fetchPriority='high'
  im.onerror=()=>{im.onerror=()=>{if(programJacketKey===key)jacketDeadline=0};im.crossOrigin='anonymous';im.src=music.jacketUrl}
  im.onload=async()=>{try{await im.decode()}catch{}if(programJacketKey===key)programJacket=im}
  im.src=programAsset('jacket')
 }
}
const calmMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
let previewContext=null
function unlockPreview(){
 if(!window.AudioContext)return
 const context=programAudio||(previewContext??=new AudioContext())
 if(context.state!=='running')context.resume().then(()=>updateProgramAudio()).catch(()=>{})
}
document.addEventListener('pointerdown',()=>{if(studio||viewerStarted)unlockPreview()})
let cutKey='',cutStart=0,previousFrame=null
function countdownStart(show){
 const s=show.session
 return show.qualificationCountdown?.startsAt??Infinity
}
function finalsOpening(s){
 return s.scene==='groups'&&s.stage!=='group'&&Number(s.round.slice(1))===1&&Date.now()+liveClockOffset-state.sceneStartedAt<5000
}
function beginScene(s){
 const schedule=s.scene==='countdown'?state.qualificationCountdown:null,elapsed=Date.now()+liveClockOffset-countdownStart(state);
 const segment=schedule?.segments.find(item=>elapsed>=item.startMs&&elapsed<item.endMs),highlight=segment?.kind==='highlight';
 const countdownKey=s.scene==='countdown'?(elapsed<0?'/soon':highlight?'/highlight/'+segment.id:'/slides'):'';
 const key=id.value+'/'+s.scene+'/'+state.sceneStartedAt+countdownKey+(finalsOpening(s)?'/opening':'')+(s.scene==='new-music'&&introPosition()>=15?'/round-status':'')
 if(key===cutKey)return
 previousFrame=null
 if(s.scene!=='countdown'&&(cutKey||s.scene==='gameplay')&&!calmMotion?.matches){
  previousFrame=document.createElement('canvas')
  previousFrame.width=1280;previousFrame.height=720
  previousFrame.getContext('2d').drawImage(programCanvas,0,0,1280,720)
 }
 cutKey=key;cutStart=performance.now()
}
function gameplayReveal(ctx,age,accent){
 if(age>=1100)return
 ctx.save()
 ctx.fillStyle='#fff'
 if(age<320){
  if(previousFrame)ctx.drawImage(previousFrame,0,0)
  for(let row=0;row<9;row++)for(let col=0;col<16;col++){
   const delay=((row*7+col*3)%5)*18
   const t=Math.max(0,Math.min(1,(age-delay)/248))
   ctx.globalAlpha=t*t*(3-2*t)
   ctx.fillRect(col*80,row*80,80,80)
  }
  ctx.restore();return
 }
 const t=Math.max(0,(age-650)/450),tile=80
 for(let row=0;row<9;row++)for(let col=0;col<16;col++){
  const distance=Math.hypot(col*tile+tile/2-640,row*tile+tile/2-360)/710
  const q=Math.max(0,Math.min(1,(t-distance*.52)/.48))
  ctx.globalAlpha=1-q*q*(3-2*q)
  const inset=q*q*tile*.5
  ctx.save();ctx.translate(inset,inset)
  ctx.fillRect(col*tile,row*tile,tile-2*inset,tile-2*inset)
  ctx.restore()
  if(q>0){ctx.strokeStyle='#ffffff80';ctx.lineWidth=2;ctx.strokeRect(col*tile+inset+3,row*tile+inset+3,Math.max(0,tile-2*inset-6),Math.max(0,tile-2*inset-6))}
 }
 ctx.restore()
}
function sceneCut(ctx,s,accent){
 let age=performance.now()-cutStart
 if(s.scene==='gameplay'&&previousFrame){
  const t=state.timeline,pos=t.positionMs+(t.playing?Math.max(0,Date.now()+liveClockOffset-t.anchorMs):0)
  const span=transitionSpan()
  if(pos<-span){ctx.drawImage(previousFrame,0,0,1280,720);return}
  age=(pos+span)*1100/1500
 }
 if(!previousFrame)return
 const radial=s.scene==='gameplay'||s.scene==='new-music'&&!cutKey.endsWith('/round-status')
 if(calmMotion?.matches||age>=(s.scene==='gameplay'?1100:radial?650:530)){previousFrame=null;return}
 if(radial)return gameplayReveal(ctx,s.scene==='gameplay'?age:age*1100/650,accent)
 const t=age/530
 ctx.save();ctx.fillStyle='#fff';ctx.strokeStyle='#fff';ctx.lineWidth=2
 for(let row=0;row<12;row++)for(let col=0;col<22;col++){
  const x=col*60,y=row*60
  const p=(t-(21-col)*.026-((row*7+col*3)%5)*.018)/.38
  if(p<.5)ctx.drawImage(previousFrame,x,y,60,60,x,y,60,60)
  if(p<=0||p>=1)continue
  const q=Math.sin(Math.PI*p),r=31*q
  ctx.fillRect(x+30-r,y+30-r,2*r,2*r)
  ctx.strokeRect(x+3*q,y+3*q,60-6*q,60-6*q)
  ctx.strokeRect(x+30-r*.7,y+30-r*.7,r*1.4,r*1.4)
 }
 ctx.restore()
}

const editionColors={U:['#30213e','#b9a2f5'],W:['#22374e','#a9ccf8'],P:['#2b432d','#b3dfa4'],S:['#4d3728','#ffd09d'],F:['#4d3025','#e7a18e']}
let artworkEdition='',liveArtwork=null,artPending=false
function loadEditionArtwork(code){
 if(code===artworkEdition)return
 artworkEdition=code;liveArtwork=null;artPending=true
 const art=new Image()
 art.onload=()=>{if(artworkEdition===code){liveArtwork=art;artPending=false}}
 art.onerror=()=>{if(artworkEdition===code)artPending=false}
 art.src='/api/championship/artwork/'+encodeURIComponent(code)
}
function editionBackdrop(ctx,base,accent){
 championshipSky(ctx,base,accent)
 if(liveArtwork){fitImage(ctx,liveArtwork,0,0,1280,720,true);seasonDrift(ctx,accent)}
}
function starField(ctx,accent){
 const phase=calmMotion?.matches?0:(Date.now()+liveClockOffset)/1000
 ctx.save();ctx.translate(1020+18*Math.sin(phase*.12),350+24*Math.sin(phase*.09));ctx.rotate(-.27+.11*Math.sin(phase*.08))
 for(let i=0;i<6;i++){
  const r=160+i*95
  ctx.lineWidth=i===0?36:8;ctx.strokeStyle=i%2?'#ffffff66':accent+'88'
  ctx.beginPath()
  for(let k=0;k<8;k++){const a=k*Math.PI/4,d=k%2?r*.41:r;ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d)}
  ctx.closePath();ctx.stroke()
 }
 ctx.restore()
}
function ribbon(ctx,x,y,w,h,fill,cut=12,border){
 surface(ctx,x,y,w,h,fill,Math.min(cut,h/2),border)
}
function broadcastPanel(ctx,x,y,w,h,base,accent){
 ctx.save();ctx.shadowColor=base+'24';ctx.shadowBlur=12;ctx.shadowOffsetY=4
 surface(ctx,x,y,w,h,'#fff',18,base);ctx.restore()
}
function preShowFooter(ctx,s,base,accent,remaining){
 broadcastPanel(ctx,38,552,503,114,base,accent)
 ribbon(ctx,156,532,268,42,base,14)
 ptext(ctx,'NEXT MATCH',290,553,22,'#fff','center',240,900)
 const phase=state.presentation?.format?.[state.phaseIndex||0]
 const next=phase?.label||(s.stage==='group'?'Group '+(s.group||''):stageTitle(s))
 ptext(ctx,next,290,617,44,base,'center',458,900)
 const clock=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0')
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
 ctx.font='900 102px "Red Hat Display",Arial,sans-serif';ctx.shadowColor=base;ctx.shadowBlur=14
 ctx.lineWidth=15;ctx.strokeStyle='#fff';ctx.strokeText(clock,713,612,290)
 ctx.shadowBlur=0;ctx.lineWidth=8;ctx.strokeStyle=base;ctx.strokeText(clock,713,612,290)
 ctx.fillStyle='#fff';ctx.fillText(clock,713,612,290);ctx.restore()
 ribbon(ctx,888,625,350,48,base,12)
 ptext(ctx,editionName(s),1063,649,26,'#fff','center',318,900)
}
function drawSeasonReel(ctx,s,elapsed){
 const music=state.music||state.roundChart||{}
 const slot=Number((s.roundLabel||s.round).slice(1)),[,color,light]=chartThemes[slot-1]||chartThemes[5]
 const pool=[music,...(music.pickPool||[]).map((c,index)=>({...c,index})).filter(c=>c.jacketUrl&&c.jacketUrl!==music.jacketUrl)]
 for(const c of pool.slice(1))if(!countdownJackets.has(c.jacketUrl)){
  const im=new Image();im.crossOrigin='anonymous';im.onerror=()=>{im.onerror=null;im.src=programAsset('candidate')+'&candidate='+c.index};im.src=c.jacketUrl;countdownJackets.set(c.jacketUrl,im)
 }
 const t=Math.min(1,elapsed/Math.max(5000,shuffleSeconds()*1000))
 const available=pool.slice(1).map(c=>countdownJackets.get(c.jacketUrl)).filter(im=>im?.naturalWidth)
 if(programJacket)available.push(programJacket)
 const rolling=elapsed
 const selected=(t>=1||calmMotion?.matches?programJacket:available[Math.floor(rolling/105)%available.length])||programJacket||available[0]
 ctx.fillStyle='#30213e';ctx.fillRect(0,0,1280,720)
 if(typeof seasonDrift==='function')seasonDrift(ctx,'#b9a2f5')
 if(!selected){fullWait(ctx,s);return}
 ctx.save();ctx.translate(640,360)
 const size=458
 ctx.shadowBlur=34;ctx.shadowColor=color+'44';ctx.fillStyle=light
 ctx.fillRect(-size/2-9,-size/2-9,size+18,size+18);ctx.shadowBlur=0
 if(selected)imageCard(ctx,selected,-size/2,-size/2,size,size,0)
 ctx.restore()
}
function seasonDrift(ctx,accent){
 const type=state?.session?.edition?.[0]||'W',time=calmMotion?.matches?0:(Date.now()+liveClockOffset)%3600000/1000
 const dark=editionColors[type]?.[0]||accent
 ctx.save();ctx.beginPath();ctx.rect(0,0,1280,720);ctx.clip();
 for(let i=0;i<32;i++){
  const r=[15,29,52,19,88,36,64,118][i%8],pad=Math.ceil(r*1.5)+5
  ctx.save();ctx.translate(pad+(i*457+time*(4+i%4))%(1280-2*pad),pad+(i*157+30*Math.sin(time*.09+i)+720)%(720-2*pad))
  ctx.rotate(i*2.7+time*(i%2?.014:-.021));ctx.scale(r,r)
  ctx.globalAlpha=(state.session.scene==='gameplay'?.55:1)*(i%3===0?.52:i%3===1?.18:.36)
  ctx.strokeStyle=ctx.fillStyle=i%3===0?'#fff':i%3===1?dark:accent
  ctx.lineWidth=Math.max(.035,2/r);ctx.lineJoin='round';ctx.lineCap='round'
  ctx.beginPath()
  if(type==='W'&&i%2===0){
   for(let j=0;j<6;j++){
    ctx.moveTo(0,0);ctx.lineTo(0,1)
    for(const y of [.36,.65,.82]){
     const d=(1-y)*.34+.055
     ctx.moveTo(-d,y+d);ctx.lineTo(0,y);ctx.lineTo(d,y+d)
    }
    ctx.moveTo(0,.29);ctx.lineTo(.25,.145);ctx.rotate(Math.PI/3)
   }
  }else if(type==='P')ctx.rect(-.76,-.76,1.52,1.52)
  else if(type==='S')ctx.arc(0,0,1,0,Math.PI*2)
  else if(type==='F'){
   const half=[[0,-1],[.22,-.54],[.43,-.65],[.34,-.08],[.68,-.46],[.7,-.25],[1,-.28],[.88,.03],[1,.09],[.46,.51],[.53,.71],[.06,.62],[.04,1]]
   for(const [x,y] of half)ctx.lineTo(x,y)
   for(let j=half.length-1;j>=0;j--)ctx.lineTo(-half[j][0],half[j][1])
   ctx.closePath()
  }else{
   const n=type==='W'?10:3
   for(let j=0;j<n;j++){const a=j*Math.PI*2/n,d=n===10&&j%2?.46:1;ctx.lineTo(Math.sin(a)*d,-Math.cos(a)*d)}
   ctx.closePath()
  }
  ctx.stroke()
  if(i%4===1){ctx.globalAlpha*=.52;ctx.fill()}
  ctx.restore()
 }
 ctx.restore()
}
function championshipSky(ctx,base,accent){
 const tint=(hex,white)=>{const n=parseInt(hex.slice(1),16);return 'rgb('+[16,8,0].map(shift=>Math.round(((n>>shift)&255)*(1-white)+255*white)).join(',')+')'}
 const g=ctx.createLinearGradient(0,0,1280,720)
 g.addColorStop(0,tint(accent,.24));g.addColorStop(.6,tint(accent,.76));g.addColorStop(1,tint(base,.79))
 ctx.fillStyle=g;ctx.fillRect(0,0,1280,720)
 starField(ctx,accent)
 if(ctx===programCtx)seasonDrift(ctx,accent)
}
function editionName(s){
 const name=state.presentation?.title||s.edition
 return name.replace(/^([WPSFU])(\d\d)$/i,(_,k,y)=>({W:'Winter',P:'Spring',S:'Summer',F:'Fall',U:'Ultimate'})[k.toUpperCase()]+' 20'+y)
}
function roundName(s){return String(s.roundLabel || s.round).replace(/^[GFQ](\d+)$/i,'Round $1')}
function stageTitle(s){
 return s.stage==='group'?'Group '+s.group:s.stage==='upper'&&!state.plan?.some(p=>p.stage==='middle')?'Final':s.stage==='ultimate'?'Ultimate Finals':s.stage[0].toUpperCase()+s.stage.slice(1)+' Bracket Finals'
}
function liveHeader(ctx,s,base,accent){
 surface(ctx,20,10,1240,50,base,14)
 surface(ctx,30,17,78,36,accent,11)
 ptext(ctx,'XX!',69,35,25,'#10172b','center',68,900)
 ptext(ctx,editionName(s),125,35,21,'#fff','left',430,800)
 if(!(s.scene==='new-music'&&(!state.music?.previewUrl&&Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now())>=15000))){ptext(ctx,stageTitle(s),640,35,26,'#fff','center',500,900);pill(ctx,roundName(s),1070,17,174,36,accent,'#10172b',20)}
}
function drawLineup(ctx,s,base,accent){
 const handles=s.handles.filter(h=>!s.replayExcluded?.includes(h))
 const page=Math.floor(Math.max(0,Date.now()+liveClockOffset-state.sceneStartedAt-(s.scene==='new-music'?10000:s.scene==='groups'?5000:0))/5000)%Math.max(1,Math.ceil(handles.length/9))
 const players=handles.slice(page*9,page*9+9)
 ptext(ctx,stageTitle(s),640,134,44,base,'center',1000,900)
 const cols=Math.min(3,players.length)
 players.forEach((h,i)=>{
  const n=Math.min(cols,players.length-Math.floor(i/cols)*cols)
  const x=640+(i%cols-(n-1)/2)*354,y=(players.length>6?240:players.length>3?300:360)+Math.floor(i/cols)*126
  surface(ctx,x-165,y-49,330,98,base,18,accent)
  playerBadge(ctx,h,x-150,y-34,68,accent)
  ptext(ctx,playerName(h),x-69,y,24,'#fff','left',218,900)
 })
}
const cardImages=new Map()
let defaultPortrait,defaultLiveCard
function portraitImage(url){
 const image=new Image()
 image.crossOrigin='anonymous';image.decoding='async';image.fetchPriority='low'
 image.onload=()=>{portraitRevision++}
 image.src=url
 return image
}
function loadedPortrait(image){return image?.complete&&image.naturalWidth>0?image:null}
function livePortrait(handle,art=false){
 if(!defaultLiveCard)defaultLiveCard=portraitImage('https://asset3.pjsekai.moe/thumbnail/chara/res021_no002_normal.png')
 if(!defaultPortrait)defaultPortrait=portraitImage('https://raw.githubusercontent.com/Sekai-World/sekai-viewer/2d2d5dc1cace22a575209c4df69f4389d8f83653/src/assets/chara_icons/chr_ts_21.png')
 const key=String(handle||'')
 if(!/^[0-9]{1,24}$/.test(key))return art?null:loadedPortrait(defaultPortrait)
 let entry=cardImages.get(key)
 if(entry&&Date.now()-entry.loadedAt>900000){cardImages.delete(key);entry=null}
 if(!entry){
  entry={loadedAt:Date.now()};cardImages.set(key,entry)
  if(cardImages.size>300)cardImages.delete(cardImages.keys().next().value)
  fetch('/api/profile/'+key+'/live-card',{priority:'high'}).then(r=>r.ok?r.json():{}).then(info=>{
   if(cardImages.get(key)!==entry)return
   if(info.avatar){
    entry.avatar=portraitImage(info.avatar)
    entry.avatar.addEventListener?.('load',()=>{for(const img of document.querySelectorAll('.branch-member img'))if(img.dataset.handle===key)img.src=entry.avatar.src})
   }
   entry.artUrl=info.art;entry.card=info.card?portraitImage(info.card):null;if(entry.wantArt&&entry.artUrl)entry.art=portraitImage(entry.artUrl)
  }).catch(()=>{if(cardImages.get(key)===entry)entry.loadedAt=Date.now()-870000}).finally(()=>{entry.resolved=true})
 }
 if(art){entry.wantArt=true;if(entry.artUrl&&!entry.art)entry.art=portraitImage(entry.artUrl)}
 return art?loadedPortrait(entry.art):loadedPortrait(entry.avatar)||loadedPortrait(defaultPortrait)
}
function playerBadge(ctx,handle,x,y,size,accent){
 surface(ctx,x,y,size,size,accent,size/2)
 imageCard(ctx,livePortrait(handle),x+2,y+2,size-4,size-4,size/2)
}
// Keep the full landscape for the winner, and the separately selected square for compact cards.
const countdownJackets=new Map();
function phasePresentation(snapshot){
 const s=snapshot.session,groups=snapshot.phaseResults?.length?snapshot.phaseResults:[{label:stageTitle(s),players:snapshot.standings||[]}]
 const filtered=groups.map(g=>({...g,players:g.players.map((r,i)=>({...r,place:i+1}))})).filter(g=>g.players.length)
 const all=filtered.length?filtered:[{label:stageTitle(s),players:[]}]
 const pages=all.flatMap(g=>Array.from({length:Math.max(1,Math.ceil(g.players.length/8))},(_,i)=>({label:g.label,players:g.players.slice(i*8,(i+1)*8),offset:i*8})))
 const top=all[0].players[0],winners=s.stage!=='group'&&all.length===1&&top?.pp>0?all[0].players.filter(r=>r.pp===top.pp):[]
 return {all,pages,winners,duration:pages.length*8000}
}
function drawStandingArt(ctx,handle,x,y,w,h){
 livePortrait(handle)
 const card=loadedPortrait(cardImages.get(String(handle))?.card)||loadedPortrait(defaultLiveCard)
 if(!card)return false
 fitImage(ctx,card,x,y,w,h,false)
 return true
}
function resultPanel(ctx,r,x,y,w,h,rank,accent,base,reveal,peers){
 const aw=w-8,ah=Math.min(aw,h*.43),top=y+ah+4
 const band=resultBand(r.grade)
 surface(ctx,x,y,w,h,base,16,accent)
 ctx.save();roundRect(ctx,x,y,w,h,16);ctx.clip()
 surface(ctx,x+4,y+4,aw,ah,base,10)
 ctx.save();roundRect(ctx,x+4,y+4,aw,ah,10);ctx.clip();drawStandingArt(ctx,r.handle,x+4,y+4,aw,ah);ctx.restore()
 ribbon(ctx,x+8,y+8,54,38,rank===1?'#ffdc84':accent,9)
 ptext(ctx,rank,x+35,y+27,24,base,'center',44,900)
 surface(ctx,x,top,w,42,'#14182a',0)
 if(r.unavailable){ptext(ctx,'Score unavailable',x+w/2,top+21,18,'#ffffff','center',w-16);ctx.restore();return}
 livePP(ctx,r,peers,x+w/2,top+21,Math.min(32,w*.16),'center',w-12,reveal,false)
 if(band)surface(ctx,x,top+42,w,50,band,0)
 playerBadge(ctx,r.handle,x+8,top+48,38,accent)
 ptext(ctx,playerName(r.handle),x+52,top+67,Math.min(27,w*.13),band?'#182339':'#fff','left',w-60,900)
 const fields=[['PERFECT',r.perfect,'#89f4ea'],['GREAT',r.great,'#f1a3e4'],['GOOD',r.good,'#9cc3ff'],['BAD',r.bad,'#9be9c1'],['MISS',r.miss,'#ffffff'],['COMBO',r.combo,'#ffffff']]
 const step=(y+h-top-100)/6
 for(const [i,[name,value,col]] of fields.entries()){
  const yy=top+94+(i+.5)*step
  if(i%2===0)surface(ctx,x+7,yy-step/2+2,w-14,step-4,'#ffffff18',5)
  ptext(ctx,name,x+13,yy,Math.min(17,w*.085),col,'left',w*.55,800)
  ptext(ctx,value??0,x+w-13,yy,Math.min(23,w*.115),'#fff','right',w*.36,900)
 }
 ctx.restore()
}
function resultBand(grade){
 const title=replayResultGrade(grade)?.title
 return title==='ALL PERFECT'?'#b8e4ff':title==='FULL COMBO'?'#ffd0e7':null
}
function replayResultGrade(grade){
 const key=String(grade||'').toLowerCase().replace(/[^a-z]/g,'')
 if(['f','fail','failed','showfailed'].includes(key))return {title:'SHOW FAILED',color:'#bcefff',secondary:'#bbbdea'}
 if(key==='ap'||key==='allperfect')return {title:'ALL PERFECT',color:'#b8eeff',secondary:'#edb9f4'}
 if(key==='fc'||key==='fullcombo')return {title:'FULL COMBO',color:'#ffb8e4',secondary:'#ffd2bc'}
 if(['p','pass','clear','showclear','c'].includes(key))return {title:'SHOW CLEAR',color:'#b4e8bd',secondary:'#d1f6da'}
 return null
}
function replayTitleCard(ctx,x,y,w,h,title,color,secondary,progress){
 const ap=title==='ALL PERFECT',fc=title==='FULL COMBO',fail=title==='SHOW FAILED',celebrate=ap||fc
 const reduced=!!calmMotion?.matches,p=Math.max(0,Math.min(1,progress)),t=reduced?1:Math.min(1,p*6),ease=1-(1-t)**3
 const opacity=ctx.globalAlpha;const size=Math.min(w,h),font=Math.min(w*.102,h*.203),label=title+(ap?'!!':fail?'...':'!')
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.globalAlpha=opacity*ease;
 ctx.fillStyle=fail?'#050817c9':'#06091e9c';ctx.fillRect(x,y,w,h)
 ctx.translate(x+w/2,y+h/2)
 const colors=ap?['#fff5ad','#ffaedd','#dcaaff','#a8beff','#74ffef']:fail?['#c4f3fc','#b9b9da']:fc?['#ffe2dc','#ffbfed','#c8c8ff']:['#ffffdb','#ffe7cd']
 const ink=ctx.createLinearGradient(-w*.4,0,w*.4,0);colors.forEach((c,i)=>ink.addColorStop(i/(colors.length-1),c))
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+font+'px "FOT-Rodin ProN","FOT-Rodin Pro","Arial Black","Red Hat Display",sans-serif'
 if(celebrate){
  const motion=reduced?1:p,burst=1-Math.pow(1-Math.min(1,motion*3),3)
  const glow=ctx.createRadialGradient(0,0,0,0,0,size*.68);glow.addColorStop(0,ap?'#b8eaff55':'#f49cdb66');glow.addColorStop(.5,ap?'#b6a5ff22':'#b989ff22');glow.addColorStop(1,'#ffffff00')
  ctx.save();ctx.globalAlpha*=Math.max(0,1-motion);ctx.fillStyle=glow;ctx.fillRect(-w/2,-h/2,w,h);ctx.restore()
  if(ap){
   ctx.save();ctx.globalAlpha=opacity*.18*ease*Math.max(0,Math.min(1,(1/3+.08-motion)*12.5));ctx.strokeStyle=ink;ctx.lineWidth=Math.max(.6,size*.002)
   for(const direction of [-1,1])ctx.strokeText(label,0,direction*font*(.8+.35*burst),w*.86)
   ctx.restore()
  }
  for(let k=0;k<(ap?3:2);k++){
   const q=Math.max(0,Math.min(1,motion*2.7-k*.19)),radius=size*(.12+.55*(1-(1-q)**3))
   ctx.save();ctx.globalAlpha=opacity*((1-q)*.75*ease);ctx.strokeStyle=k%2?secondary:'#fff';ctx.lineWidth=Math.max(.7,size*.003)
   ctx.beginPath();if(ap){ctx.rotate(Math.PI/4+k*.15);ctx.rect(-radius*.72,-radius*.72,radius*1.44,radius*1.44)}else ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();ctx.restore()
  }
  for(let k=0;k<(ap?54:32);k++){
   const a=k*2.39996323,seed=((k*73+19)%101)/101,d=size*(.08+seed*.65)*(.4+.6*burst),px=Math.cos(a)*d*1.55,py=Math.sin(a)*d
   const twinkle=reduced?.7:.35+.65*Math.pow(Math.sin(k*1.7+motion*13),2),r=size*(.003+seed*.008)
   ctx.globalAlpha=opacity*(ease*twinkle*(.85-.35*motion));ctx.fillStyle=colors[k%colors.length];ctx.save();ctx.translate(px,py)
   if(ap&&k%3===0){ctx.rotate(Math.PI/4+motion*.8);ctx.fillRect(-r/2,-r/2,r,r)}else{ctx.beginPath();ctx.moveTo(0,-r*1.7);ctx.lineTo(r*.28,-r*.28);ctx.lineTo(r,0);ctx.lineTo(r*.28,r*.28);ctx.lineTo(0,r*1.7);ctx.lineTo(-r*.28,r*.28);ctx.lineTo(-r,0);ctx.lineTo(-r*.28,-r*.28);ctx.closePath();ctx.fill()}ctx.restore()
  }
 }else if(!fail){
  ctx.globalAlpha=opacity*(.3*(1-p)*ease);ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,size*.003);ctx.beginPath();ctx.moveTo(-w*.32*ease,font*.65);ctx.lineTo(w*.32*ease,font*.65);ctx.stroke()
 }
 ctx.globalAlpha=opacity*(ease);const scale=celebrate?1+.22*(1-ease):1;ctx.scale(scale,scale)
 if(celebrate){ctx.shadowColor=secondary;ctx.shadowBlur=size*.035*(1-.65*p)}
 ctx.fillStyle=ink;ctx.fillText(label,0,0,w*.82);ctx.restore()
}
const introBackdrops=new WeakMap()
function introBackdrop(stage){
 let item=introBackdrops.get(stage)
 if(!item){
  const canvas=document.createElement('canvas')
  canvas.width=160;canvas.height=90
  item={canvas,ctx:canvas.getContext('2d',{alpha:false}),next:0}
  introBackdrops.set(stage,item)
 }
 const now=performance.now()
 if(now>=item.next){
  const ctx=item.ctx
  ctx.filter='blur(2px)'
  ctx.drawImage(stage,-5,-5,170,100)
  item.next=now+100
 }
 return item.canvas
}
function fadeReplayBlack(ctx,x,y,w,h,elapsed,duration){
 if(elapsed<duration-550)return
 ctx.save();ctx.globalAlpha=Math.min(1,(elapsed-duration+550)/450);ctx.fillStyle='#000';ctx.fillRect(x,y,w,h);ctx.restore()
}
function replayOverlay(ctx,source,x,y,w,h,accent){
 const now=Date.now()+liveClockOffset,t=state.timeline
 if(state.outroStartedAt!==undefined){
  const revealElapsed=Math.max(0,now-state.outroStartedAt)
  const result=(state.results||[]).find(r=>String(r.handle)===String(source.handle)),grade=replayResultGrade(result?.grade)
  if(grade&&revealElapsed<${LIVE_OUTRO_VISUAL_MS}){ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,(${LIVE_OUTRO_VISUAL_MS}-revealElapsed)/350));replayTitleCard(ctx,x,y,w,h,grade.title,grade.color,grade.secondary,revealElapsed/${LIVE_OUTRO_VISUAL_MS});ctx.restore()}
  return
 }
 if(t.positionMs>=0)return
 const position=t.positionMs+(t.playing?Math.max(0,now-t.anchorMs):0)
 const introMs=position+${LIVE_REPLAY_PREROLL_MS}-(typeof transitionSpan==='function'?Math.max(0,${LIVE_REPLAY_PREROLL_MS}-transitionSpan())+1000:0)
 const u=(introMs-1000)/${LIVE_INTRO_VISUAL_MS}
 if(u>=1)return
 ctx.save();ctx.globalAlpha=calmMotion?.matches?1:Math.min(1,(1-u)*4)
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
 const stage=liveReplayCanvas(livePlayers.get(source.id));ctx.translate(x,y);if(stage?.width&&stage.height){ctx.drawImage(introBackdrop(stage),0,0,w,h)}else{ctx.fillStyle='#35375b';ctx.fillRect(0,0,w,h)}
 ctx.fillStyle='#3d4079a6';ctx.fillRect(0,0,w,h)
 const d=Math.min(w*.21,h*.38),left=w*.075,tx=left+d+w*.022
 const diff=String(state.music?.difficulty||'').toUpperCase(),travel=calmMotion?.matches?1:Math.max(0,Math.min(1,(introMs-1050)/850))
 const slide=travel*travel*(3-2*travel),offset=d*.11*slide
 const backing=ctx.createLinearGradient(left,0,left+d,0);backing.addColorStop(0,diff==='APPEND'?'#9b84fa':difficultyColor(diff));backing.addColorStop(1,diff==='APPEND'?'#f057c8':difficultyColor(diff));ctx.fillStyle=backing;ctx.fillRect(left-offset,h*.83-d+offset,d,d)
 imageCard(ctx,programJacket,left,h*.83-d,d,d,1)
 ctx.save();ctx.globalAlpha*=slide
 ptext(ctx,diff,left-offset+d*.035,h*.83+offset-d*.045,d*.075,'#fff','left',d*.95,900)
 ctx.restore()
 ptext(ctx,(globalThis.xxSongTitles?.chart(state.music)||state.music?.title)||'',tx,h*.69,h*.057,'#fff','left',w-tx-w*.04,900)
 ptext(ctx,state.music?.artists||'',tx,h*.76,h*.04,'#fff','left',w-tx-w*.04)
 ptext(ctx,chartCredit(state.music?.author),tx,h*.815,h*.04,'#fff','left',w-tx-w*.04)
 ctx.restore()
 ctx.restore()
}
function programFooter(ctx,s,w,h){
 surface(ctx,18,h-55,w-36,43,'#161820ce',15,'#ffffff22');if(s.scene==='gameplay')imageCard(ctx,programJacket,27,h-62,57,57,6);ptext(ctx,s.scene==='song-pick'&&Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now())<5000?'XX! ULTIMATE':(globalThis.xxSongTitles?.chart(state.music)||state.music?.title)||'XX! CHAMPIONSHIP',s.scene==='gameplay'?97:36,h-33,23,'#fff','left',880,700);if(state.music?.difficulty&&!(s.scene==='song-pick'&&Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now())<5000))pill(ctx,state.music.difficulty+' Lv.'+state.music.rating,w-272,h-50,236,33,difficultyColor(state.music.difficulty),'#fff',19);
}
// The stage, labels and portraits stay still while the replay canvases move.
// Keep a single backing layer and rebuild it only when the layout or artwork changes.
let gameFrame=null,portraitRevision=0
function replayFinished(entry){
 const player=entry?.player;
 return !!player&&Number.isFinite(player.duration)&&player.duration>0&&player.currentTime>=player.duration-.35;
}
function drawGameplay(ctx,s,base,accent){
 s=typeof rotatingSession==='function'?rotatingSession(s):s;
 const slotKey=s.slots.join('|');
 const w=1280,h=720
 const ready=gameFrame&&gameFrame.slotKey===slotKey&&gameFrame.session.round===s.round&&gameFrame.width===programCanvas.width&&
  gameFrame.portraits===portraitRevision&&gameFrame.jacket===programJacket&&gameFrame.fonts===document.fonts?.status
 let tiles=ready?gameFrame.tiles:null
 if(!tiles){
  const slots=[...s.slots,...s.handles.filter(h=>!s.replayExcluded?.includes(h)&&!s.sources.some(x=>x.handle===h)).map(h=>'pending:'+h)].slice(0,6)
  tiles=slots.map(key=>({source:s.sources.find(x=>x.id===key)||{id:key,handle:key.slice(8)}}))
 }
 let rebuild=!ready
 for(const tile of tiles){
  const source=tile.source
  tile.entry=livePlayers.get(source.id)
  const broken=Number.isFinite(tile.entry?.comboBreakTime)&&Number(tile.entry?.player?.currentTime)>=tile.entry.comboBreakTime
  if(tile.broken!==broken){tile.broken=broken;rebuild=true}
  tile.image=liveReplayCanvas(tile.entry)
  const im=tile.image,ratio=im?.width&&im.height?im.width/im.height:16/9
  if(tile.ratio!==ratio){tile.ratio=ratio;rebuild=true}
 }
 if(rebuild){
  const layer=gameFrame?.layer||document.createElement('canvas')
  if(layer.width!==programCanvas.width||layer.height!==programCanvas.height){
   layer.width=programCanvas.width;layer.height=programCanvas.height
  }
  const backdrop=layer.getContext('2d',{alpha:false})
  backdrop.setTransform(layer.width/w,0,0,layer.height/h,0,0)
  championshipSky(backdrop,base,accent)
  liveHeader(backdrop,s,base,accent)
  const cols=tiles.length<=1?1:tiles.length<=4?2:3,rows=Math.max(1,Math.ceil(tiles.length/cols))
  const gap=12,label=38,cw=(1240-gap*(cols-1))/cols,ch=(576-gap*(rows-1))/rows
  for(const [i,tile] of tiles.entries()){
   const {source,ratio}=tile,rw=Math.min(cw-4,(ch-label-4)*ratio),rh=rw/ratio
   const row=Math.floor(i/cols),count=Math.min(cols,tiles.length-row*cols)
   const x=640+(i%cols-(count-1)/2)*(cw+gap)-rw/2,y=72+row*(ch+gap)+(ch-rh-label)/2
   Object.assign(tile,{x,y,rw,rh})
   const frameColor=tile.broken?base:accent
   surface(backdrop,x-2,y-2,rw+4,rh+label+4,frameColor,12,tile.broken?accent:base)
   surface(backdrop,x,y,rw,rh,'#090d17',10)
   surface(backdrop,x,y+rh,rw,label,frameColor,10)
   playerBadge(backdrop,source.handle,x+12,y+rh+4,30,accent)
   ptext(backdrop,playerName(source.handle),x+rw/2,y+rh+19,22,tile.broken?'#fff':base,'center',Math.max(1,rw-88))
  }
  if(!tiles.length)ptext(backdrop,'Waiting for replays',w/2,h/2,38,'#242554','center')
  programFooter(backdrop,s,w,h)
  gameFrame={layer,tiles,session:s,slotKey,width:layer.width,portraits:portraitRevision,jacket:programJacket,fonts:document.fonts?.status}
 }
 ctx.drawImage(gameFrame.layer,0,0,w,h);seasonDrift(ctx,accent)
 for(const {source,entry,image:im,x,y,rw,rh} of tiles){
  ctx.save()
  roundRect(ctx,x,y,rw,rh,10);ctx.clip()
  if(im?.width&&im.height&&!entry?.error){
   ctx.drawImage(im,x,y,rw,rh)
  }
  else if(entry?.error||source.id.startsWith('pending:'))ptext(ctx,source.id.startsWith('pending:')?'Replay not received':'Replay unavailable',x+rw/2,y+rh/2,20,'#cbd5e1','center',rw-10)
  else{
   ctx.fillStyle=base;ctx.fillRect(x,y,rw,rh)
   ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(x,y,rw,rh)
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='900 '+Math.floor(rh*.684)+'px "FOT-Rodin ProN","FOT-Rodin Pro","Arial Black","Red Hat Display",sans-serif'
   ctx.fillStyle=accent
   centeredWait(ctx,x+rw/2,y+rh/2,rw*.90)
   ctx.fillStyle='rgba(255,255,255,.55)'
   centeredWait(ctx,x+rw/2,y+rh/2,rw*.90)
  }
  replayOverlay(ctx,source,x,y,rw,rh,accent)
  if(state.outroStartedAt!==undefined)fadeReplayBlack(ctx,x,y,rw,rh,Date.now()+liveClockOffset-state.outroStartedAt,${LIVE_OUTRO_VISUAL_MS})
  ctx.restore()
 }
}

function standingsRoll(elapsed,slot){
 if(elapsed<500)return ''
 if(elapsed>=5000)return null
 // Broadcast time keeps every screen on the same drum tick.
 const tick=Math.floor((elapsed-500)/65)
 return String(((tick*3571+slot*2137+tick*slot*97)%100000))
}
function standingsIntro(ctx,players,handles,elapsed,accent,seedTime=0){
 const lineup=players.slice();let seed=seedTime>>>0;for(let i=lineup.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[lineup[i],lineup[j]]=[lineup[j],lineup[i]]}if(lineup.length>1&&lineup.every((r,i)=>r.handle===players[i].handle))lineup.push(lineup.shift())
 const cols=lineup.length<=4?lineup.length:Math.ceil(Math.sqrt(lineup.length*1.6)),rows=Math.ceil(lineup.length/cols)
 const width=Math.min(480,1216/cols),height=516/rows
 const pulse=Math.max(0,1-Math.abs(elapsed-5000)/210)
 for(const [i,r] of lineup.entries()){
  const col=i%cols,count=Math.min(cols,lineup.length-i+col)
  const w=width-8,h=height-8,x=640+(col-count/2)*width+4,y=124+Math.floor(i/cols)*height
  const nameH=Math.min(52,h*.25),scoreH=Math.min(118,h*.4),top=y+h-scoreH-nameH
  const size=Math.min(w*.75,top-y-4),roll=standingsRoll(elapsed,i)
  ctx.save();roundRect(ctx,x,y,w,h,Math.min(18,h*.1));ctx.clip()
  surface(ctx,x,y,w,h,'#27272e',0)
  playerBadge(ctx,r.handle,x+(w-size)/2,y+2,size,'#d4d4d8')
  surface(ctx,x,top,w,nameH,'#18181d',0)
  ptext(ctx,playerName(r.handle),x+w/2,top+nameH/2,nameH*.59,'#fff','center',w-14,800)
  surface(ctx,x,y+h-scoreH,w,scoreH,'#34343c',0)
  const label=roll===null?String(Math.round(r.pp)):roll
  const digits=label.padStart(5,'0'),step=Math.min((w-14)/digits.length,scoreH*.43)
  for(let j=0;j<digits.length;j++){
   ptext(ctx,digits[j],x+w/2+(j-(digits.length-1)/2)*step,y+h-scoreH/2,step*1.42*(1+pulse*.18),j<digits.length-label.length?'#a1a1aa':'#f5b5d8','center',step,900)
  }
  ctx.globalAlpha=pulse*.85;ctx.fillStyle='#fff';ctx.fillRect(x,y+h-scoreH,w,scoreH)
  ctx.restore()
 }
}
function countdownSlides(s){
  const presentation=state.presentation||{}, groups=presentation.groups||[], format=presentation.format||[];
  const pages=groups.flatMap(g=>Array.from({length:Math.max(1,Math.ceil(g.players.length/12))},(_,i)=>({label:g.label,players:g.players.slice(i*12,(i+1)*12)})));
  const participants=Array.from(new Set(groups.flatMap(g=>g.players)));if(!participants.length)participants.push(...s.handles.map(h=>playerName(h))); const participantPages=Array.from({length:Math.max(1,Math.ceil(participants.length/12))},(_,i)=>({label:'PARTICIPANTS',players:participants.slice(i*12,(i+1)*12)}));
  const pools=(presentation.songPools||[]).flatMap(p=>Array.from({length:Math.ceil(p.charts.length/6)},(_,i)=>({label:p.label,charts:p.charts.slice(i*6,i*6+6)}))); const rankings=presentation.qualificationResults||[];
  const distribution=[]
  const stages=groups.filter(g=>!/(final|bracket)/i.test(g.label))
  for(let i=0;i<stages.length;i+=4){
   const columns=stages.slice(i,i+4)
   for(let j=0;j<Math.max(1,...columns.map(g=>g.players.length));j+=8)
    distribution.push({kind:'distribution',columns:columns.map(g=>({...g,players:g.players.slice(j,j+8)})),offset:i})
  }
  const slides=[{kind:'overview'},{kind:'format'},...participantPages.map(g=>({kind:'group',group:g})),...distribution,...pages.filter(g=>/final|bracket/i.test(g.label)).map(g=>({kind:'group',group:g})),{kind:'finals'},{kind:'schedule'},...pools.map(pool=>({kind:'pool',pool})),...Array.from({length:Math.max(1,Math.ceil(rankings.length/6))},(_,i)=>({kind:'ranking',offset:i*6}))];
 return {slides,groups,format,rankings,presentation,stages}
}
function sectionReady(){
 const s=state.session,ac=programAudio||previewContext,at=state.preparingAt
 if(!ac||ac.state!=='running'||document.fonts?.status==='loading')return false
 const age=at-state.sceneStartedAt,pair=liveTracks[s.edition[0]]||liveTracks.W
 const theme=s.edition[0]==='U'?174:147
 const sounds=[],images=[],players=[]
 let ready=true
 updateJacket();loadEditionArtwork(s.edition)
 const portrait=(h,art=false)=>{
  livePortrait(h,art)
  const entry=cardImages.get(String(h))
  if(entry&&!entry.resolved)ready=false
  if(entry?.avatar)images.push(entry.avatar)
  if(art&&entry?.art)images.push(entry.art)
  if(!art&&entry?.card)images.push(entry.card)
 }
 const cover=(url,key,alternative)=>{
  if(!url)return
  let im=countdownJackets.get(key)
  if(!im){
   im=new Image();im.crossOrigin='anonymous'
   if(alternative)im.onerror=()=>{im.onerror=null;im.src=alternative}
   im.src=url;countdownJackets.set(key,im)
  }
  images.push(im)
 }
 if(s.scene==='countdown'){
  const schedule=state.qualificationCountdown
  if(!schedule)return !artPending&&!!cueBuffer(ac,pair[0])
  const elapsed=at-schedule.startsAt,part=schedule.segments.find(v=>elapsed>=v.startMs&&elapsed<v.endMs)
  if(artPending)ready=false
  if(part?.kind==='highlight'){
   if(qualificationActiveKey!==id.value+':'+part.id||!qualificationRoster.length)return false
   players.push(...qualificationRoster.map(r=>r.id))
  }else{
   sounds.push(elapsed<0?pair[0]:pair[1])
   if(part){
    const {slides}=countdownSlides(s),slide=slides[Math.floor((elapsed-part.startMs)/8000)%slides.length]
    for(const c of slide.pool?.charts||[])cover(c.jacketUrl,'countdown-jacket:'+c.jacketUrl)
   }
  }
 }else if(s.scene==='gameplay'){
  if(state.timeline.positionMs<0)sounds.push('AREA_TRANSITION_SEKAI')
  const grid=rotatingSession(s,0,0,true)
  players.push(...grid.slots)
  const music=programMusicKey(s);if(music)players.push(music)
  if(!players.length)ready=false
 }else if(s.scene==='new-music'||s.scene==='song-pick'){
  if(state.music?.previewUrl&&!preparePreviewBuffer(ac).buffer)ready=false
  if(s.scene==='song-pick'){
   sounds.push('MUSIC_SHUFFLE','MUSIC_SHUFFLE_RESULT')
   for(const [index,c] of (state.music?.pickPool||[]).entries())cover(c.jacketUrl,c.jacketUrl,programAsset('candidate')+'&candidate='+index)
  }
 }else if(s.scene==='standings'){
  const winner=s.stage!=='group'&&Number(s.round.slice(1))===state.roundCount&&state.standings?.length&&age>=8000&&age<18000
  if(winner){sounds.push(pair[1],'UI_RANK_STARTRANK');portrait(state.standings[0].handle,true)}
  else{
   sounds.push(theme)
   if(age<5000&&!calmMotion?.matches)sounds.push('RESULT_COMBO_COUNT_UP','UI_RANK_GAUGE_MAX')
   for(const r of (state.standings||[]).slice(0,12))portrait(r.handle)
  }
 }else{
  if(!(s.scene==='delay-wait'&&state.announcementComplete))sounds.push(theme)
  if(s.scene==='groups'&&artPending)ready=false
  for(const h of s.handles)portrait(h)
 }
 if(age<1000&&!['gameplay','countdown','song-pick','delay-wait'].includes(s.scene))sounds.push('RESULT_TRANSITION_2')
 if(state.music?.jacketUrl&&!programJacket)ready=false
 for(const key of sounds)if(!cueBuffer(ac,key))ready=false
 for(const key of players){
  const entry=livePlayers.get(key)
  if(!entry?.player||entry.error||entry.busy||entry.lastAnchor===undefined||!liveReplayCanvas(entry))ready=false
 }
 return ready&&images.every(im=>im.complete)
}
function fullWait(ctx,s){
 const [base,accent]=editionColors[s.edition[0]]||editionColors.U
 ctx.save();ctx.fillStyle=base;ctx.fillRect(0,0,1280,720)
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='900 387px "FOT-Rodin ProN","FOT-Rodin Pro","Arial Black",sans-serif'
 ctx.fillStyle=accent;centeredWait(ctx,640,360,1152);ctx.fillStyle='#ffffff88';centeredWait(ctx,640,360,1152);ctx.restore()
}
function finalHighlightEnded(schedule,now){
 const last=schedule?.segments?.at(-1)
 return last?.kind==='highlight'&&now>=schedule.startsAt+last.endMs
}
function renderProgramFrame(){
 if(!programCtx||!state)return;const ctx=programCtx,w=1280,h=720,s=state.session,scale=programCanvas.width/w;ctx.setTransform(scale,0,0,scale,0,0);
 // Keep the last composite until the synchronized scene update arrives.
 const lastHighlight=cutKey.startsWith(id.value+'/countdown/')&&cutKey.includes('/highlight/')
 if(lastHighlight&&s.scene==='countdown'&&finalHighlightEnded(state.qualificationCountdown,Date.now()+liveClockOffset))return
 if(state.preparingAt!=null){
  if(lastHighlight&&s.scene==='groups')return
  fullWait(ctx,s);return
 }
 if(s.scene==='countdown'&&Date.now()+liveClockOffset<countdownStart(state)){
  // The opening artwork is visible even before the browser unlocks audio.
 }
 updateJacket()
 if(s.scene==='new-music'&&state.music?.previewUrl&&!previewBuffer?.voice&&!localIntro?.started&&!programSong?.started)return
 if(s.scene==='new-music'&&programJacketKey&&!programJacket&&performance.now()<jacketDeadline)return
 beginScene(s)
 loadEditionArtwork(s.edition);const colors=editionColors;const resultScene=['results','round-wait','standings','phase-results'].includes(s.scene);const [base,accent]=colors[s.edition[0]]||['#382b35','#d69ab9'];
 
 if(state.session!==livePortrait.session){
  livePortrait.session=state.session
  for(const handle of s.handles)livePortrait(handle)
 }
 if(finalsOpening(s)){
  editionBackdrop(ctx,base,accent)
  broadcastPanel(ctx,190,202,900,316,base,accent)
  ptext(ctx,'XX! CHAMPIONSHIP',640,270,32,base,'center',780,900)
  ptext(ctx,stageTitle(s).toUpperCase(),640,355,76,base,'center',790,900)
  pill(ctx,editionName(s),405,427,470,55,base,'#fff',29)
  sceneCut(ctx,s,accent);return
 }
 if(s.scene==='groups'&&s.stage!=='group'){
  championshipSky(ctx,base,accent);liveHeader(ctx,s,base,accent)
  drawLineup(ctx,s,base,accent);sceneCut(ctx,s,accent);return
 }
 if(s.scene==='gameplay'){
  const t=state.timeline,now=Date.now()+liveClockOffset
  if(t.playing&&t.positionMs+Math.max(0,now-t.anchorMs)>t.durationMs+3000||state.outroStartedAt!==undefined&&now>state.outroStartedAt+${LIVE_OUTRO_VISUAL_MS}+3000){
   ctx.fillStyle=base;ctx.fillRect(0,0,w,h);ctx.fillStyle='#0009';ctx.fillRect(0,0,w,h);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 387px "FOT-Rodin ProN","FOT-Rodin Pro","Arial Black",sans-serif';ctx.fillStyle=accent;centeredWait(ctx,w/2,h/2,w*.9);ctx.fillStyle='#ffffff88';centeredWait(ctx,w/2,h/2,w*.9);return
  }
  drawGameplay(ctx,s,base,accent)
  sceneCut(ctx,s,accent)
  return
 }
 gameFrame=null
 if(s.scene==='phase-results'&&state.phaseComplete&&(state.phaseIndex??0)+1>=(state.plan?.length??1)&&Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now())>=phasePresentation(state).duration){
  editionBackdrop(ctx,base,accent)
  ctx.fillStyle='#0006';ctx.fillRect(0,0,w,h)
  ptext(ctx,editionName(s),w/2,100,48,'#fff','center',1100,900)
  ptext(ctx,'Thanks for participating!',w/2,590,54,'#fff','center',1150,900)
  return
 }
 if(resultScene){
  const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,base);g.addColorStop(1,'#141526')
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);starField(ctx,accent);seasonDrift(ctx,accent);liveHeader(ctx,s,base,accent)
 }
 if(s.scene==='song-pick'){
  drawSeasonReel(ctx,s,Math.max(0,Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now())))
  sceneCut(ctx,s,accent);return
 }else if(s.scene==='new-music'){
  const elapsed=introPosition()*1000;
  if(elapsed>=15000){
   championshipSky(ctx,base,accent);liveHeader(ctx,s,base,accent)
   drawLineup(ctx,s,base,accent)
   surface(ctx,160,579,960,88,base,22)
   imageCard(ctx,programJacket,172,587,72,72,12)
   ptext(ctx,(globalThis.xxSongTitles?.chart(state.music)||state.music?.title)||'Selected song',266,623,29,'#fff','left',810,900)
   sceneCut(ctx,s,accent)
   return
  }
  jacketBackdrop(ctx,programJacket,w,h,base);
  musicReveal(ctx,elapsed,state.music,programJacket,false);sceneCut(ctx,s,accent)
  return;
 }else if(['results','round-wait','standings'].includes(s.scene)){
  const isResults=s.scene!=='standings',allRows=(isResults?state.results:state.standings)||[]
  const scores=allRows
  const missing=(s.sources||[]).filter(src=>src.kind==='replay'&&!scores.some(r=>r.handle===src.handle)&&!s.replayExcluded?.includes(src.handle)).map(src=>({handle:src.handle,unavailable:true}))
  const results=isResults?scores.concat(missing):scores,pageSize=isResults?6:12,elapsed=Math.max(0,Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now())),winnerTime=!isResults&&s.stage!=='group'&&Number(s.round.slice(1))===state.roundCount&&scores.length?10000:0,boardAge=Math.max(0,elapsed-8000-winnerTime),page=isResults?Math.min(Math.floor(elapsed/${RESULT_PAGE_MS}),Math.max(0,Math.ceil(results.length/pageSize)-1)):Math.min(Math.floor(boardAge/8000),Math.max(0,Math.ceil(results.length/pageSize)-1)),shown=results.slice(page*pageSize,(page+1)*pageSize);if(typeof pageTick==='function')pageTick(page)

  if(!(winnerTime&&elapsed>=8000&&elapsed<8000+winnerTime))ptext(ctx,isResults?'Round results':'Standings',w/2,90,36,'#fff','center',1100,800);
  if(!isResults&&results.length&&elapsed<8000&&!calmMotion?.matches){
   standingsIntro(ctx,shown.slice(0,8),shown.slice(0,8).map(r=>r.handle),elapsed,accent,state.sceneStartedAt??0)
  }else if(winnerTime&&elapsed>=8000&&elapsed<8000+winnerTime){
   const winner=scores[0],art=livePortrait(winner.handle,true)
   editionBackdrop(ctx,base,accent)
   if(art)fitImage(ctx,art,0,0,w,h,false)
   const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#0003');shade.addColorStop(.45,'#0000');shade.addColorStop(1,'#000b');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
   const age=elapsed-8000, reveal=calmMotion?.matches?1:Math.max(0,Math.min(1,(age-1800)/850)),ultimate=s.stage==='ultimate';
   ctx.fillStyle='rgba(0,0,0,'+(.78*(1-reveal))+')';ctx.fillRect(0,0,w,h)
   ptext(ctx,'XX! CHAMPIONSHIP',w/2,55,26,'#fff','center',1100,900)
    ptext(ctx,editionName(s).toUpperCase(),w/2,94,42,'#fff','center',1100,900)
    if(s.stage==='middle'||s.stage==='lower')ptext(ctx,s.stage==='middle'?'MIDDLE BRACKET':'LOWER BRACKET',35,h-30,24,'#fff','left',350,900)
   ctx.save();ctx.globalAlpha=reveal;ctx.translate(w/2,h*.73);const scale=1+.22*(1-reveal);ctx.scale(scale,scale)
   const gold=ctx.createLinearGradient(0,-65,0,65)
   const stops=ultimate?['#fff2a5','#ff8ed2','#b77cf7','#fff0ff']:['#fff9c9','#c18a25','#ffeaa0','#fffbe7']
   stops.forEach((c,i)=>gold.addColorStop(i/3,c))
   ctx.font='900 120px Impact,"Arial Black",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.strokeStyle='#34263d';ctx.lineWidth=12;ctx.strokeText('WINNER',0,0,1100);ctx.strokeStyle=ultimate?'#fff':'#fff0ae';ctx.lineWidth=4;ctx.strokeText('WINNER',0,0,1100);ctx.fillStyle=gold;ctx.fillText('WINNER',0,0,1100);ctx.restore()
   ctx.save();ctx.globalAlpha=calmMotion?.matches?1:Math.max(0,Math.min(1,(age-2700)/650));ptext(ctx,winner.displayName||playerName(winner.handle),w/2,h*.87,48,'#fff','center',1100,900);ctx.restore()
   sceneCut(ctx,s,accent);return
  }else{
  const columns=isResults?Math.max(1,shown.length):shown.length>6?2:1,rows=isResults?1:Math.min(6,Math.max(1,shown.length)),rh=isResults?522:Math.min(78,500/rows),rw=Math.min(isResults?(w-64)/6:w,(w-64)/columns)
  for(let i=0;i<shown.length;i++){const r=shown[i],x=(w-rw*columns)/2+(isResults?i:Math.floor(i/6))*rw,y=125+(isResults?0:i%6)*rh;
   const reveal=calmMotion?.matches?1:1-Math.pow(1-Math.max(0,Math.min(1,((isResults?(elapsed-page*${RESULT_PAGE_MS}):(boardAge-page*8000))-i*75)/520)),3)
   ctx.save();ctx.globalAlpha=reveal;ctx.translate(0,26*(1-reveal))
   const rank=allRows.indexOf(r)+1||page*pageSize+i+1
   if(isResults)resultPanel(ctx,r,x+5,y+5,rw-10,rh-10,rank,accent,base,reveal,results)
   else{
    surface(ctx,x+5,y+5,rw-10,rh-10,'#20232fe8',18,rank===1?accent:'#ffffff24')
    pill(ctx,String(rank),x+16,y+18,42,38,rank===1?accent:'#343844',rank===1?'#171820':'#fff',20)
    playerBadge(ctx,r.handle,x+67,y+15,44,accent)
    ptext(ctx,playerName(r.handle),x+124,y+37,23,'#fff','left',rw*.6-120,800)
    livePP(ctx,r,results,x+rw-18,y+37,25,'right',rw*.34,reveal)
   }
   ctx.restore()
  }
  if(!shown.length)ptext(ctx,isResults?'No scores available for this round':'No standings available',w/2,h/2,35,'#fff','center');
  }
 }else if(s.scene==='heatmap'){
  championshipSky(ctx,base,accent);liveHeader(ctx,s,base,accent);
  const heat=state.heatmap,values=heat?.values||[],duration=heat?.duration||0;
  ptext(ctx,'ERROR HEATMAP',640,105,52,base,'center',1000,900);
  const x=48,y=160,gw=1184,gh=432;
  const peak=values.reduce((m,v)=>Number.isFinite(v)?Math.max(m,v):m,0);
  if(peak>0){
   const points=values.map((v,i)=>[x+i*gw/Math.max(1,values.length-1),y+gh-(Number.isFinite(v)?Math.max(0,v)/peak*gh:0)]);
   const trace=()=>{ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++){const [px,py]=points[i-1],[nx,ny]=points[i],mid=(px+nx)/2;ctx.bezierCurveTo(mid,py,mid,ny,nx,ny)}};
   ctx.save();
   ctx.beginPath();trace();ctx.lineTo(points[points.length-1][0],y+gh);ctx.lineTo(x,y+gh);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.fillStyle=accent+'d9';ctx.fill();
   ctx.strokeStyle=base;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();ctx.restore();
  }
  for(let i=0;i<=5;i++){const t=Math.round(duration*i/5);ptext(ctx,Math.floor(t/60)+':'+String(t%60).padStart(2,'0'),x+gw*i/5,y+gh+28,20,base,'center')}
  if(!values.length||!heat?.players)ptext(ctx,'Replay data unavailable',640,405,30,base,'center');
  else if(!peak)ptext(ctx,'No errors recorded',640,405,30,base,'center');
 }else if(s.scene==='phase-results'){
  const {all,pages,winners}=phasePresentation(state)
  const elapsed=Math.max(0,Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now()))
  for(const winner of winners)livePortrait(winner.handle,true)
  const winnerIndex=-1
  if(winners.length&&winnerIndex>=0){
   const winner=winners[Math.min(winners.length-1,winnerIndex)]
   const art=livePortrait(winner.handle,true)
   if(art)fitImage(ctx,art,0,0,w,h,false)
   else {ctx.fillStyle=base;ctx.fillRect(0,0,w,h)}
   const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#0008');shade.addColorStop(.38,'#0000');shade.addColorStop(1,'#000c')
   ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
   ptext(ctx,winners.length>1?'JOINT WINNER':'WINNER',w/2,104,72,'#fff','center',1100,900)
   playerBadge(ctx,winner.handle,45,h-150,96,accent)
   ptext(ctx,winner.displayName||playerName(winner.handle),162,h-105,52,'#fff','left',760,900)
   livePP(ctx,winner,all[0].players,w-45,h-104,46,'right',300,1,true)
   sceneCut(ctx,s,accent);return
  }
  const page=pages[Math.min(pages.length-1,Math.floor(elapsed/8000))];if(typeof pageTick==='function')pageTick(pages.indexOf(page))
  ptext(ctx,s.stage==='group'?'GROUP PHASE RESULTS':'FINALS RESULTS',w/2,104,40,'#fff','center');ptext(ctx,page.label,w/2,164,28,'#fff','center');for(const [i,r] of page.players.entries()){const y=205+i*52;surface(ctx,180,y,920,46,i%2?'#263040':'#202938',12,'#ffffff18');ptext(ctx,r.place,210,y+23,23,accent);playerBadge(ctx,r.handle,252,y+4,38,accent);const bracket=String(page.label).toLowerCase(),title=r.place===1?(s.stage==='ultimate'?'XX! Ultimate Champion':bracket.includes('middle')?'XX! Challenger':bracket.includes('upper')||s.stage==='upper'?'XX! Champion':''):'';ptext(ctx,r.displayName||playerName(r.handle),304,y+(title?14:23),25,'#fff','left',575);if(title)ptext(ctx,title,304,y+34,16,'#ffe28a','left',575,800);livePP(ctx,r,all.find(g=>g.label===page.label)?.players||page.players,1065,y+23,25,'right',200,1,false)}

 }else if(s.scene==='countdown'&&Date.now()+liveClockOffset<countdownStart(state)){
  editionBackdrop(ctx,base,accent)
  const cx=liveArtwork?398:640
  broadcastPanel(ctx,cx-340,244,680,232,base,accent)
  ptext(ctx,editionName(s),cx,309,62,base,'center',625,900)
  surface(ctx,cx-297,365,594,76,base,19)
  ptext(ctx,'Broadcast will start soon',cx,403,38,'#fff','center',554,900)
  sceneCut(ctx,s,accent);return;
 }else if(s.scene==='countdown'){
  const now=Date.now()+liveClockOffset, until=state.countdownUntil??s.startsAt;
  const schedule=state.qualificationCountdown;
  const elapsed=Math.max(0,now-countdownStart(state));
  const segment=schedule?.segments.find(item=>elapsed>=item.startMs&&elapsed<item.endMs);
  const slideElapsed=segment?.kind==='slideshow'?elapsed-segment.startMs:elapsed;
  const {slides,groups,format,rankings,presentation,stages}=countdownSlides(s)
  const slide=slides[Math.floor(slideElapsed/8000)%slides.length];if(segment?.kind!=='highlight'&&typeof pageTick==='function')pageTick(Math.floor(slideElapsed/8000))
  editionBackdrop(ctx,base,accent)
  broadcastPanel(ctx,36,45,820,465,base,accent)
  if(segment?.kind==='highlight'){
   ptext(ctx,'QUALIFICATION HIGHLIGHTS',446,72,25,base,'center',780);
   const roster=qualificationRoster.slice(0,4),count=roster.length,cols=count===1?1:2,rows=Math.ceil(count/cols),tileW=count===1?650:rows>1?310:384,tileH=tileW*9/16;
   if(!count)ptext(ctx,'Preparing replays…',446,270,28,base,'center',700)
   for(const [i,source] of roster.entries()){
    const row=Math.floor(i/cols),inRow=Math.min(cols,count-row*cols),x=446-(inRow*tileW+(inRow-1)*12)/2+(i%cols)*(tileW+12),hh=tileH,y=95+(410-rows*(hh+26))/2+row*(hh+26);
    const entry=livePlayers.get(source.id),image=entry?.player&&entry.lastAnchor!==undefined&&!entry.error?liveReplayCanvas(entry):null
    const band=resultBand(source.grade),tileColor=band||base
    surface(ctx,x-2,y-2,tileW+4,hh+26,tileColor,10,base)
    ctx.save();roundRect(ctx,x,y,tileW,hh,8);ctx.clip();ctx.fillStyle=image?'#090d17':base;ctx.fillRect(x,y,tileW,hh)
    if(image?.width&&image.height){const dw=hh*image.width/image.height;ctx.drawImage(image,x+(tileW-dw)/2,y,dw,hh)}else{ctx.save();ctx.font='900 36px "FOT-Rodin ProN","Arial Black",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=accent;centeredWait(ctx,x+tileW/2,y+hh/2,tileW*.9);ctx.restore()}
    const outro=elapsed-(segment.endMs-4200),grade=replayResultGrade(source.grade);
    if(outro>=0&&grade){ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,(4200-outro)/350));replayTitleCard(ctx,x,y,tileW,hh,grade.title,grade.color,grade.secondary,outro/4200);ctx.restore()}
    ctx.restore()
    ptext(ctx,source.displayName||playerName(source.handle),x+tileW/2,y+hh+11,17,band?'#182339':'#fff','center',tileW-12);
   }
  }else if(slide.kind==='distribution'){
   ptext(ctx,'GROUP DISTRIBUTION',446,94,34,base,'center',760)
   const width=Math.min(356,780/slide.columns.length),left=446-width*slide.columns.length/2
   const inks=['#aa4269','#a06215','#147d75','#365eaa','#734da6','#a34032']
   for(const [index,column] of slide.columns.entries()){
    const x=left+width*index+5,color=inks[(slide.offset+index)%inks.length]
    ribbon(ctx,x,135,width-10,46,color,12)
    ptext(ctx,column.label,x+(width-10)/2,158,24,'#fff','center',width-28,900)
    column.players.forEach((name,row)=>{
     const y=188+row*38
     ribbon(ctx,x,y,width-10,34,color+'1c',8)
     ptext(ctx,name,x+(width-10)/2,y+17,19,base,'center',width-24,800)
    })
   }
  }else if(slide.kind==='group'&&'group' in slide&&slide.group){
   const g=slide.group;ptext(ctx,g.label,446,90,36,base,'center',760);
   for(const [i,name] of g.players.entries()){const x=60+(i%2)*390,y=125+Math.floor(i/2)*58;surface(ctx,x,y,370,50,'#f3f5f8',9,'#dce2e9');surface(ctx,x,y,5,50,accent,2);playerBadge(ctx,s.handles.find(h=>playerName(h)===name),x+12,y+5,40,accent);ptext(ctx,name,x+62,y+25,22,base,'left',296)}
  }else if(slide.kind==='format'||slide.kind==='finals'){
   const finals=slide.kind==='finals';
   ptext(ctx,finals?'FINALS FORMAT':'COMPETITION FORMAT',446,90,36,base,'center',760);
   const phases=finals?format.filter(p=>/final|bracket/i.test(p.label)):format;
   const rows=phases.slice(0,6);
   for(const [i,phase] of rows.entries()){
    const y=135+(6-rows.length)*26+i*60;
    if(i<rows.length-1){ctx.save();ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(446,y+48);ctx.lineTo(446,y+60);ctx.stroke();ctx.restore()}
    surface(ctx,90,y,712,48,'#f3f5f8',8,'#dce2e9');
    surface(ctx,90,y,48,48,base,8);ptext(ctx,String(i+1).padStart(2,'0'),114,y+24,19,'#fff','center');
    ptext(ctx,phase.label,154,y+24,24,base,'left',470);
    surface(ctx,650,y+9,138,30,base,6);ptext(ctx,phase.rounds+' songs',719,y+24,18,'#fff','center',128);
   }
   if(!rows.length)ptext(ctx,'Format to be announced',446,270,28,base,'center',740);
  }else if(slide.kind==='pool'){
   ptext(ctx,'SONG POOL · '+slide.pool.label,446,90,30,base,'center',760);
   for(const [i,chart] of slide.pool.charts.entries()){
    const x=60+(i%3)*260,y=125+Math.floor(i/3)*180;
    surface(ctx,x,y,250,170,'#f3f5f8',10,'#dce2e9');
    surface(ctx,x+77,y+8,96,96,accent,8);
    if(chart.jacketUrl){
     const key='countdown-jacket:'+chart.jacketUrl;
     let im=countdownJackets.get(key);
     if(!im){im=new Image();im.crossOrigin='anonymous';im.src=chart.jacketUrl;countdownJackets.set(key,im)}
     if(im.complete&&im.naturalWidth)ctx.drawImage(im,x+77,y+8,96,96);
    }else ptext(ctx,'???',x+125,y+56,32,base,'center');
    ptext(ctx,(globalThis.xxSongTitles?.chart(chart)||chart.title),x+125,y+123,20,base,'center',230);
    surface(ctx,x+35,y+137,180,25,base,5);ptext(ctx,[chart.difficulty,chart.rating].filter(v=>v!=null&&v!=='').join(' '),x+125,y+150,16,'#fff','center',170);
   }
  }else if(slide.kind==='ranking'){
   ptext(ctx,'QUALIFICATIONS RESULTS',446,90,34,base,'center',760);
   for(const [i,row] of rankings.slice(slide.offset,slide.offset+6).entries()){
    const y=125+i*58;surface(ctx,60,y,772,50,i%2?'#ffffff':'#f3f5f8',8,'#dce2e9');surface(ctx,70,y+6,64,38,slide.offset+i===0?'#b68a28':base,6);
    ptext(ctx,'#'+(slide.offset+i+1),102,y+25,20,'#fff','center',60);
    playerBadge(ctx,row.handle,150,y+5,40,accent);
    ptext(ctx,row.displayName,205,y+25,22,base,'left',430);
    ptext(ctx,Math.round(row.pp)+' pp',815,y+25,24,base,'right',150);
   }
   if(!rankings.length)ptext(ctx,'No qualification results yet',446,270,28,base,'center');
  }else if(slide.kind==='schedule'){
   ptext(ctx,'SCHEDULE',446,90,36,base,'center');
   for(const [i,phase] of format.slice(0,6).entries()){const y=125+i*58;surface(ctx,60,y,772,50,'#f3f5f8',8,'#dce2e9');surface(ctx,60,y,5,50,accent,2);ptext(ctx,phase.label,76,y+25,22,base,'left',280);ptext(ctx,new Date(phase.startsAt).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'})+' UTC',510,y+25,20,base,'center');ptext(ctx,phase.rounds+' songs',815,y+25,20,base,'right')}
  }else{
   ptext(ctx,'CHAMPIONSHIP OVERVIEW',446,100,34,base,'center',760);
   ptext(ctx,editionName(s),446,280,62,base,'center',760,900);
  }
  preShowFooter(ctx,s,base,accent,Math.max(0,Math.ceil((until-now)/1000)))
  sceneCut(ctx,s,accent)
  return;
 }else if(['countdown','groups','delay-wait','intermission'].includes(s.scene)){
  const elapsed=Math.max(0,Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now())),presentation=state.presentation||{},groups=presentation.groups||[],format=presentation.format||[],slide=s.scene==='groups'?1:Math.floor(elapsed/8000)%3;
  championshipSky(ctx,base,accent);liveHeader(ctx,s,base,accent);
  if(s.scene!=='delay-wait'){ptext(ctx,'XX! CHAMPIONSHIP',50,110,41,base);ptext(ctx,editionName(s),50,175,64,base,'left',1120)}
  if(s.scene==='delay-wait'){drawLineup(ctx,s,base,accent)}
  else if(slide===1&&groups.length){const pages=groups.flatMap(g=>Array.from({length:Math.max(1,Math.ceil(g.players.length/12))},(_,i)=>({label:g.label,players:g.players.slice(i*12,(i+1)*12)}))),g=pages[Math.floor(elapsed/8000)%pages.length]||pages[0];ptext(ctx,g.label,50,290,38,base);for(const [i,name] of g.players.entries()){const x=50+(i%3)*400,y=330+Math.floor(i/3)*68;surface(ctx,x,y,380,58,'#192334c9',14,'#ffffff24');const handle=s.handles.find(h=>playerName(h)===name);playerBadge(ctx,handle,x+9,y+7,44,accent);ptext(ctx,name,x+65,y+29,25,'#fff','left',305)}}
  else if(slide===2&&format.length){ptext(ctx,'SCHEDULE & SONG POOL FORMAT',50,290,35,base);for(const [i,phase] of format.slice(0,6).entries()){const y=326+i*49;surface(ctx,50,y,1180,44,'#192334c9',12,'#ffffff24');ptext(ctx,phase.label,70,y+22,24,'#fff');ptext(ctx,new Date(phase.startsAt).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'UTC'})+' UTC',700,y+22,22,'#fff','center');ptext(ctx,phase.rounds+' songs · Total PP',1208,y+22,22,accent,'right')}}
  else{const seconds=Math.max(0,Math.ceil(((state.countdownUntil??s.startsAt)-Date.now()-liveClockOffset)/1000));ptext(ctx,s.scene==='countdown'?(seconds?'REPLAY SHOW STARTS IN':'STARTING SOON'):'PLEASE STAND BY',w/2,350,48,base,'center');if(s.scene==='countdown'&&seconds)ptext(ctx,Math.floor(seconds/3600)+':'+String(Math.floor(seconds/60)%60).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'),w/2,445,76,base,'center');else ptext(ctx,s.scene==='groups'?'Players':s.scene==='intermission'?'Next round or phase':'Get ready',w/2,435,30,base,'center')}
 }

 if(s.scene==='countdown'){const remaining=Math.max(0,Math.ceil(((state.countdownUntil??s.startsAt)-Date.now()-liveClockOffset)/1000));pill(ctx,Math.floor(remaining/3600)+':'+String(Math.floor(remaining/60)%60).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0'),1020,80,220,52,base,'#fff',30)}
 programFooter(ctx,s,w,h)
 sceneCut(ctx,s,accent)
}
function releaseReplayAudio(key){
 const entry=programReplayInputs.get(key)
 if(!entry)return
 programReplayInputs.delete(key)
 const {input,audio,destination,player}=entry
 try{player.bgmVolume=0}catch{}
 try{input.disconnect();audio.gain.disconnect(destination);audio.gain.connect(audio.context.destination)}catch{}
 destination.stream.getTracks().forEach(t=>t.stop())
}
function routeReplayAudio(key,player){
 const audio=player?.audio
 if(!audio?.context||!audio.gain||!programAudio||!programMix)return false
 if(programReplayInputs.get(key)?.audio===audio)return true
 releaseReplayAudio(key)
 if(failedAudioRoutes.has(audio))return false
 let destination,input
 try{
  destination=audio.context.createMediaStreamDestination()
  input=programAudio.createMediaStreamSource(destination.stream)
  input.connect(programMix)
  audio.gain.connect(destination)
  audio.gain.disconnect(audio.context.destination)
  programReplayInputs.set(key,{audio,destination,input,player})
  return true
 }catch{
  failedAudioRoutes.add(audio)
  input?.disconnect()
  if(destination){
   try{audio.gain.disconnect(destination)}catch{}
   destination.stream.getTracks().forEach(t=>t.stop())
  }
  return false
 }
}
const failedAudioRoutes=new WeakSet()
let soundEnabled=true,localIntro=null,localIntroKey='',introBlocked=false;
function stopIntro(entry){if(!entry)return;entry.audio.onloadedmetadata=null;entry.audio.pause();entry.audio.removeAttribute('src');entry.audio.load()}
function releaseLocalIntro(){stopIntro(localIntro);localIntro=null;localIntroKey='';introBlocked=false}
function previewComplete(){
 const duration=(typeof previewBuffer!=='undefined'?previewBuffer?.buffer?.duration:0)||(typeof programSong!=='undefined'?programSong?.audio?.duration:0)||localIntro?.audio?.duration;return state.session.scene!=='new-music'||(typeof previewBuffer!=='undefined'&&previewBuffer?.matched?introPosition()>=duration:introPosition()>=Math.max(25,Number.isFinite(duration)&&duration>0?duration:state.music?.previewUrl?Infinity:25))
}
function previewFade(audio){const d=audio?.duration||35,t=introPosition();if(typeof previewBuffer!=='undefined'&&previewBuffer?.matched)return Math.max(0,Math.min(1,(d-t)/Math.min(10,d)));return t<=d?1:Math.max(0,1-(t-d)/Math.max(1,35-d))}
function introPosition(){if(state?.session.scene==='new-music'&&state.music?.previewUrl){const voice=typeof previewBuffer==='undefined'?null:previewBuffer?.voice;if(voice)return Math.max(0,voice.context.currentTime-voice.origin);const entry=(typeof programSong==='undefined'?null:programSong)||localIntro;return entry?.started?Math.max(entry.audio.currentTime,(performance.now()-entry.startedAt)/1000):0}return Math.max(0,(Date.now()+liveClockOffset-(state?.sceneStartedAt??Date.now()))/1000)}
// Play each announcement once. Polling, volume updates and metadata events must not
// restart the clip or repeatedly seek while the audio is buffering.
function audioEnded(entry){return entry.audio.ended}
function playIntroOnce(entry,onBlocked){
 if(entry.finished||entry.started&&audioEnded(entry))return
 const audio=entry.audio,target=introPosition()
 if(audio.readyState<3)return
 if(Number.isFinite(audio.duration)&&target>=audio.duration){entry.finished=true;audio.pause();return}
 const delta=target-audio.currentTime
 if(!audio.seeking&&Math.abs(delta)>(audio.paused ? .08 : .35)){try{audio.currentTime=target}catch{}}
 audio.playbackRate=Math.abs(delta)>.05&&Math.abs(delta)<=.35?1+Math.max(-.03,Math.min(.03,delta/3)):1
 if(audio.paused&&!entry.starting){entry.starting=true;audio.play().then(()=>{entry.started=true;entry.startedAt=performance.now();entry.starting=false},()=>{entry.starting=false;onBlocked?.()})}
}
function updateLocalIntro(){
 if(!studio&&typeof viewerStarted!=='undefined'&&!viewerStarted)return;
 const s=state?.session,url=s?.scene==='new-music'&&!previewComplete()&&state.music?.previewUrl&&!programStream?programAsset('preview'):'';
 const key=url?id.value+':'+s.stage+':'+s.round+':'+state.sceneStartedAt:'';
 if(key!==localIntroKey){releaseLocalIntro();localIntroKey=key;if(url){const audio=new Audio(url);audio.preload='auto';localIntro={audio,attempted:false,finished:false}}}
 const entry=localIntro;if(!entry)return;
 entry.audio.volume=s.musicVolume*previewFade(entry.audio);entry.audio.muted=!soundEnabled;
 if(soundEnabled)playIntroOnce(entry,()=>{if(localIntro===entry){introBlocked=true;for(const b of program.querySelectorAll('[data-sound-toggle]'))b.textContent='Enable sound'}});
}
function toggleReplaySound(){
 const retry=introBlocked;soundEnabled=retry?true:!soundEnabled;introBlocked=false;
 if(retry&&localIntro)localIntro.attempted=false;
 if(retry&&programSong)programSong.attempted=false;
 if(soundEnabled)unlockPreview()
 if(programMonitor)programMonitor.gain.value=soundEnabled?1:0;
 if(soundEnabled)for(const e of livePlayers.values())e.player?.audio?.context?.resume().catch(()=>{});
 updateLocalIntro();if(state)render(state.session)
}
// Only the music source is audible. A late-loading replay must not take it over.
let musicSource=null
let musicRound=''
function programMusicKey(s){
 const full=state.session
 const round=[full.edition,full.stage,full.group,full.round].join(':')
 if(round!==musicRound){musicRound=round;musicSource=null}
 if(!['countdown','groups','delay-wait','song-pick','new-music','gameplay'].includes(s.scene)||s.mode!=='replay'){musicSource=null;return null}
 const sources=full.sources.filter(x=>x.kind==='replay'&&!full.replayExcluded?.includes(x.handle))
 const leader=(Array.isArray(state.standings)?state.standings:[]).find(row=>sources.some(x=>x.handle===row.handle))
 const preferred=sources.find(x=>x.handle===leader?.handle)||sources[0]
 if(!sources.some(x=>x.id===musicSource)||livePlayers.get(musicSource)?.error)musicSource=(!livePlayers.get(preferred?.id)?.error?preferred:sources.find(x=>!livePlayers.get(x.id)?.error))?.id||null
 return musicSource
}
function syncFallbackSong(entry,t,now){
 const audio=entry.audio
 const position=t.positionMs+(t.playing?Math.max(0,now-t.anchorMs):0)
 const target=Math.max(0,position/1000)
 const active=t.playing&&now>=t.anchorMs&&position>=0
 const jumped=entry.anchor!==t.anchorMs||entry.position!==t.positionMs
 entry.anchor=t.anchorMs;entry.position=t.positionMs
 if(audio.readyState>=1&&target<audio.duration&&!audio.seeking){
  const delta=target-audio.currentTime
  // Small clock errors can settle without cutting the audio buffer.
  if(Math.abs(delta)>((jumped||audio.paused||!active) ? .08 : .5)){
   try{audio.currentTime=target}catch{}
  }
  const rate=active&&Math.abs(delta)>.05&&Math.abs(delta)<=.5?1+Math.max(-.03,Math.min(.03,delta/3)):1
  if(Math.abs(audio.playbackRate-rate)>.002||rate===1&&audio.playbackRate!==1)audio.playbackRate=rate
 }
 if(active&&(!Number.isFinite(audio.duration)||target<audio.duration)){
  if(audio.paused&&!entry.starting){
   entry.starting=true
   audio.play().catch(()=>{}).finally(()=>{entry.starting=false})
  }
 }else if(!audio.paused)audio.pause()
}
// Fetch the clip once. A decoded buffer can start at any offset even when
// the music proxy or upstream provider does not implement byte ranges.
let previewBuffer=null
function stopPreviewVoice(){
 const voice=previewBuffer?.voice
 if(!voice)return
 previewBuffer.voice=null
 if(previewBuffer.result){previewBuffer.result.stop();previewBuffer.result=null}
 try{voice.source.stop()}catch{}
 voice.source.disconnect();voice.gain.disconnect()
}
function resetPreviewBuffer(){
 stopPreviewVoice()
 previewBuffer?.controller.abort()
 previewBuffer=null
}
// Match normalized short-time energy changes, then use the matching full-audio segment.
function matchPreviewStart(full,preview){
 const features=b=>{const x=b.getChannelData(0),hop=Math.max(1,Math.round(b.sampleRate*.02)),out=[];for(let i=0;i+hop<=x.length;i+=hop){let e=0;for(let j=i;j<i+hop;j+=4)e+=x[j]*x[j];out.push(Math.log(1e-8+e/hop))}return out};
 const f=features(full),p=features(preview),skip=50,n=Math.min(500,p.length-skip-50);if(n<100)return null;
 const q=p.slice(skip,skip+n),mean=q.reduce((a,b)=>a+b,0)/n;for(let i=0;i<n;i++)q[i]-=mean;const norm=q.reduce((a,b)=>a+b*b,0);if(norm<.001)return null;
 let best=-1,at=0;for(let k=0;k+skip+n<=f.length;k++){let sum=0,sq=0,dot=0;for(let j=0;j<n;j++){const v=f[k+skip+j];sum+=v;sq+=v*v;dot+=v*q[j]}const score=dot/Math.sqrt(norm*Math.max(.000001,sq-sum*sum/n));if(score>best){best=score;at=k}}
 return best>=.65?at*.02:null
}
// Decode each qualification chart's own audio and match its preview before scheduling.
async function measureQualificationHighlight(context,chart,signal){
 if(!chart.fullUrl||!chart.previewUrl||!Number.isFinite(chart.chartDurationMs)||chart.chartDurationMs<=0)throw Error('Missing qualification highlight assets')
 const decode=async url=>{
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error('Qualification audio HTTP '+response.status)
  return context.decodeAudioData(await response.arrayBuffer())
 }
 const [full,preview]=await Promise.all([decode(chart.fullUrl),decode(chart.previewUrl)])
 const start=matchPreviewStart(full,preview)
 if(start===null)throw Error('Qualification preview could not be matched')
 const previewStartMs=Math.round(start*1000)
 if(previewStartMs>=chart.chartDurationMs)throw Error('Qualification preview starts after chart end')
 return {id:chart.id,previewStartMs,chartDurationMs:chart.chartDurationMs}
}
let qualificationPreparationKey='',qualificationPreparationBusy=false;
async function prepareQualificationCountdown(retry=false){
 if(!studio||!state||state.session.scene!=='countdown'||state.qualificationCountdown&&!retry||qualificationPreparationBusy)return
 const key=id.value+':'+state.session.stage+':'+state.session.round
 if(qualificationPreparationKey===key)return
 qualificationPreparationKey=key;qualificationPreparationBusy=true
 try{
  const endpoint='/api/live/state?id='+encodeURIComponent(id.value)+'&qualification-assets='
  const response=await fetch(endpoint)
  if(!response.ok)throw Error('Qualification charts unavailable')
  const {charts}=await response.json()
  const context=programAudio||(previewContext??=new AudioContext())
  const highlights=[]
  const slots=['Q3-alt','Q6','Q4-alt','Q5','Q5-alt','Q4','Q6-alt','Q3']
  let checked=0
  for(const slot of slots){
   if(state?.session.scene!=='countdown'||key!==id.value+':'+state.session.stage+':'+state.session.round)return
   const label=program.querySelector('[data-highlight-status]')
   if(label)label.textContent='Checking qualification highlights · '+(++checked)+' / 8'
   const chart=charts.find(c=>c.id.toLowerCase()===slot.toLowerCase())
   if(!chart)continue
   const asset=endpoint+encodeURIComponent(chart.id)+'&asset='
   try{
    const decode=async field=>{const r=await fetch(asset+field);if(!r.ok)throw Error('Audio unavailable');return context.decodeAudioData(await r.arrayBuffer())}
    const [full,preview,records]=await Promise.all([decode('full'),decode('preview'),qualificationRecords(id.value,chart.id).catch(()=>null)])
    const start=matchPreviewStart(full,preview)
    if(start!==null&&records?.records?.length){
     const preloadKey=id.value+':'+chart.id;
     if(!qualificationPreloadStarted.has(preloadKey)){
      qualificationPreloadStarted.add(preloadKey);
      const broadcast=id.value;
      void Promise.allSettled(records.records.slice(0,4).map(record=>preloadQualificationReplay(broadcast,record.handle,chart.id))).then(results=>{if(results.some(result=>result.status==='rejected'))qualificationPreloadStarted.delete(preloadKey)});
     }
     const key='qualification:measure:'+chart.id,host=document.createElement('div');host.style.cssText='width:320px;height:180px;position:absolute;left:-10000px';sourceLayer.append(host);
     try{
      await mountLiveReplay(key,host,id.value,records.records[0].handle,false,'qualification:'+chart.id);
      const deadline=Date.now()+45000;let entry=livePlayers.get(key);
      while(entry&&!entry.player&&!entry.error&&Date.now()<deadline){await new Promise(resolve=>setTimeout(resolve,100));entry=livePlayers.get(key)}
      const duration=entry?.player?.duration;
      if(!Number.isFinite(duration)||duration<=start)throw Error('Replay engine duration unavailable');
      const clip={id:chart.id,previewStartMs:Math.round(start*1000),chartDurationMs:Math.round(duration*1000)}
      highlights.push(clip)
     }finally{disposeLivePlayer(key);host.remove()}
    }
   }catch(e){console.warn('Qualification audio',chart.id,e)}
  }
  const span=h=>h.chartDurationMs-Math.max(0,h.previewStartMs-1000)+4200
  while(highlights.reduce((ms,h)=>ms+span(h),0)>900000){
   const longest=Math.max(...highlights.map(span))
   highlights.splice(highlights.findIndex(h=>span(h)===longest),1)
  }
  for(let attempt=0;attempt<3;attempt++){
   while(commandBusy)await new Promise(resolve=>setTimeout(resolve,150))
   if(state?.session.scene!=='countdown'||key!==id.value+':'+state.session.stage+':'+state.session.round)break
   await command({type:'qualification-countdown',highlights})
   if(state.qualificationCountdown?.segments.filter(x=>x.kind==='highlight').length===highlights.length)break
  }
 }catch(e){
  status.textContent=e.message;qualificationPreparationKey=''
  if(state?.session.scene==='countdown'&&!state.qualificationCountdown)setTimeout(()=>prepareQualificationCountdown(),5000)
 }finally{qualificationPreparationBusy=false;if(state?.session.scene==='countdown'&&!state.qualificationCountdown?.segments.some(x=>x.kind==='highlight')){const label=program.querySelector('[data-highlight-status]');if(label)label.textContent='No playable qualification highlights scheduled.'}}
}
function preparePreviewBuffer(context){
 const s=state.session,url=programAsset('preview'),key=[id.value,s.stage,s.group,s.round,url].join('|')
 if(previewBuffer?.key===key)return previewBuffer
 resetPreviewBuffer()
 const clip=previewBuffer={key,controller:new AbortController()}
 fetch(url,{signal:clip.controller.signal,priority:'high'}).then(response=>{
  if(!response.ok)throw Error('Preview HTTP '+response.status)
  return response.arrayBuffer()
 }).then(bytes=>context.decodeAudioData(bytes)).then(async buffer=>{
  if(clip!==previewBuffer)return
  try{
   const response=await fetch(programAsset('full'),{signal:clip.controller.signal});
   if(response?.ok){const full=await context.decodeAudioData(await response.arrayBuffer());const start=matchPreviewStart(full,buffer);if(start!==null){const length=Math.min(Math.floor(40*full.sampleRate),full.length-Math.round(start*full.sampleRate));if(length>0){const segment=context.createBuffer(full.numberOfChannels,length,full.sampleRate);for(let ch=0;ch<full.numberOfChannels;ch++)segment.copyToChannel(full.getChannelData(ch).subarray(Math.round(start*full.sampleRate),Math.round(start*full.sampleRate)+length),ch);buffer=segment;clip.matched=true}}}
  }catch{}
  if(clip!==previewBuffer)return
  clip.buffer=buffer
  updateProgramAudio()
 }).catch(()=>{
  if(clip!==previewBuffer)return
  clip.failed=true
 })
 return clip
}
function syncPreviewBuffer(){
 const s=state?.session,picking=s?.scene==='song-pick'
 if(!s||(!picking&&s.scene!=='new-music')||!state.music?.previewUrl){
  stopPreviewVoice()
  if(!s||s.scene==='gameplay')resetPreviewBuffer()
  return false
 }
 if(!studio&&!viewerStarted)return true
 const context=programAudio||(window.AudioContext?(previewContext??=new AudioContext()):null)
 if(!context?.decodeAudioData)return false
 const clip=preparePreviewBuffer(context)
 if(clip.failed)return false
 if(!clip.buffer||context.state!=='running'){stopPreviewVoice();return true}
 const offset=picking?0:introPosition(),now=context.currentTime,end=clip.buffer.duration
 if(!end){stopPreviewVoice();return true}
 const output=programAudio?programMix:context.destination
 const voice=clip.voice
 if(voice?.pick&&!picking){voice.scene=state.sceneStartedAt;voice.pick=false}
 if(voice&&(voice.output!==output||voice.scene!==state.sceneStartedAt))stopPreviewVoice()
 if(!clip.voice){
  const source=context.createBufferSource(),gain=context.createGain()
  source.buffer=clip.buffer;source.loop=false
  source.connect(gain);gain.connect(output)
  const seasonal=s.stage==='ultimate'&&/^F[1-4]$/.test(s.roundLabel||s.round)
  if(picking&&!pickEnd)return true
  const when=seasonal?Math.max(now+.015,pickEnd||0):now
  if(seasonal)clip.result=liveCue('MUSIC_SHUFFLE_RESULT',0,'result',0,when)
  source.start(when,Math.min(offset,end))
  clip.voice={source,gain,output,context,origin:when-offset,scene:state.sceneStartedAt,pick:picking}
 }
 if(picking&&!clip.result&&clip.voice.origin>now)clip.result=liveCue('MUSIC_SHUFFLE_RESULT',0,'result',0,clip.voice.origin)
 clip.voice.gain.gain.value=(programAudio||soundEnabled?s.musicVolume:0)*previewFade(clip.buffer)
 return true
}
const liveTracks={W:[134,133],P:[135,138],S:[157,146],F:[131,154],U:[152,171]}
const loopRanges={131:[10.285896,75.005],133:[4.579125,61.468021],134:[8.661625,75.638375],135:[14.210125,96.161313],138:[6.846125,54.846146],146:[10.708792,55.016333],147:[14.797292,97.604313],152:[6.663313,76.136979],154:[17.0595,76.136417],157:[8.030896,93.357979],171:[10.096438,72.535479],174:[5.442646,93.214083]}
const cueCache=new Map()
let liveBed=null,cueScene='',cuePage='',cueBus=null,playedCues=new Set()
const transitionVoices=new Set()
function clearTransitionAudio(){for(const voice of transitionVoices){try{voice.stop()}catch{}}transitionVoices.clear()}
function cueBuffer(ac,key){
 if(!cueCache.has(key)){
  const url=typeof key==='number'?'/watch-runtime/bgm/'+key+'.mp3':'https://storage.pjsk.moe/storage/en/sound/menu/menu_common/SE_'+key+'.mp3'
  const item={}
  cueCache.set(key,item)
  fetch(url).then(r=>{if(!r.ok)throw Error(key);return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(b=>item.buffer=b).catch(()=>{item.retry=Date.now()+(typeof key==='number'?3000:60000)})
 }
 const item=cueCache.get(key)
 if(item.retry<Date.now())cueCache.delete(key)
 return item.buffer
}
function stopBed(){
 if(!liveBed)return
 const {voice,gain}=liveBed,now=voice.context.currentTime
 gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.025);voice.stop(now+.15);liveBed=null
}
function transitionSpan(){return 6000}
function shuffleSeconds(){return cueCache.get('MUSIC_SHUFFLE')?.buffer?.duration||4.65}
function pickerDurationMs(){return Math.max(5000,shuffleSeconds()*1000)}
let pickEnd=0
function liveCue(key,age=0,token=key,delay=0,at=null){
 if(!cueBus||playedCues.has(token))return
 const ac=cueBus.context,b=cueBuffer(ac,key)
 if(!b||age<0||age>=b.duration||ac.state!=='running')return
 playedCues.add(token)
 const v=ac.createBufferSource(),g=ac.createGain()
 v.buffer=b;g.gain.value=.45;v.connect(g);g.connect(cueBus);v.start(at??ac.currentTime+delay,age);if(['RESULT_TRANSITION_2','UI_SCROLL','AREA_TRANSITION_SEKAI'].includes(key)){transitionVoices.add(v);v.addEventListener('ended',()=>transitionVoices.delete(v),{once:true})}return v
}
function pageTick(page){
 const k=cutKey+'/'+page
 if(state?.session.scene!=='countdown'&&cuePage&&cuePage!==k&&cuePage.startsWith(cutKey+'/'))liveCue('UI_SCROLL',0,k)
 cuePage=k
}
const standingsVoices=new Set()
function clearStandingsAudio(){
 for(const v of standingsVoices){try{v.stop()}catch{}}
 standingsVoices.clear()
}
function trackStandingsCue(v){
 if(v){standingsVoices.add(v);v.onended=()=>standingsVoices.delete(v)}
}
function standingsAudio(ac,age){
 if(calmMotion?.matches)return
 const now=ac.currentTime
 if(age<5&&!playedCues.has('digits')){
  const b=cueBuffer(ac,'RESULT_COMBO_COUNT_UP')
  if(b&&ac.state==='running'){
   const v=ac.createBufferSource(),g=ac.createGain()
   v.buffer=b;v.loop=true;g.gain.value=.45;v.connect(g);g.connect(cueBus)
   v.start(now+Math.max(0,.5-age),Math.max(0,age-.5)%b.duration)
   v.stop(now+5-age);trackStandingsCue(v);playedCues.add('digits')
  }
 }
 if(age<5.5)trackStandingsCue(liveCue('UI_RANK_GAUGE_MAX',Math.max(0,age-5),'lock',0,now+Math.max(0,5-age)))
}
function syncLiveBed(){
 const ac=programAudio||previewContext
 if(!state||!ac||(!studio&&!viewerStarted)){stopBed();if(cueBus)cueBus.gain.value=0;return}
 const s=state.session,now=Date.now()+liveClockOffset,age=Math.max(0,now-state.sceneStartedAt)/1000
 const output=programMix||ac.destination
 if(!cueBus||cueBus.context!==ac||cueBus.target!==output){
  stopBed();cueBus?.disconnect();cueBus=ac.createGain();cueBus.connect(output);cueBus.target=output
  for(const key of ['RESULT_TRANSITION_2','UI_SCROLL','RESULT_COMBO_COUNT_UP','UI_RANK_GAUGE_MAX','UI_RANK_STARTRANK','AREA_TRANSITION_SEKAI','MUSIC_SHUFFLE','MUSIC_SHUFFLE_RESULT'])cueBuffer(ac,key)
 }
 cueBus.gain.value=programMix||soundEnabled?s.musicVolume??1:0
 const scene=id.value+'/'+s.scene+'/'+state.sceneStartedAt
 if(scene!==cueScene){
  if(s.scene!=='new-music')pickEnd=0
  clearStandingsAudio();clearTransitionAudio();playedCues.clear();cueScene=scene
 }
 if(age<1&&!['countdown','gameplay','song-pick','delay-wait','new-music'].includes(s.scene)&&!(s.scene==='new-music'&&state.music?.ultimateSlot<=4))liveCue('RESULT_TRANSITION_2',age)
 if(s.scene==='song-pick'){
  const duration=shuffleSeconds(),elapsed=age-Math.max(0,5-duration)
  if(!pickEnd&&(cueCache.get('MUSIC_SHUFFLE')?.buffer||age>=4.65)){
   pickEnd=ac.currentTime+Math.max(0,duration-elapsed)
   if(elapsed<duration)liveCue('MUSIC_SHUFFLE',Math.max(0,elapsed),'shuffle',0,Math.max(ac.currentTime,pickEnd-duration))
  }
  if(pickEnd&&(!state.music?.previewUrl||previewBuffer?.failed))liveCue('MUSIC_SHUFFLE_RESULT',0,'result',0,pickEnd)
 }
 if(s.scene==='gameplay'&&state.timeline?.playing){
  const t=state.timeline,pos=t.positionMs+Math.max(0,now-t.anchorMs),until=-(pos+transitionSpan())/1000
  if(pos<0&&until<.25)liveCue('AREA_TRANSITION_SEKAI',Math.max(0,-until),'preroll',Math.max(0,until))
 }
 const schedule=s.scene==='countdown'&&state.qualificationCountdown
 const part=schedule&&schedule.segments.find(x=>now>=schedule.startsAt+x.startMs&&now<schedule.startsAt+x.endMs)
 const edition=s.edition[0],pair=liveTracks[edition]||liveTracks.W
 const countdown=s.scene==='countdown',startTime=countdownStart(state)
 const board=s.scene==='standings'&&state.standings?.length,finalBoard=board&&s.stage!=='group'&&Number(s.round.slice(1))===state.roundCount
 const winnerTail=s.scene==='phase-results'&&s.stage!=='group';const winner=finalBoard&&age>=8||winnerTail;if(winnerTail&&liveBed?.winner===true&&liveBed.identity.startsWith(id.value+'/'))return;
 if(board)standingsAudio(ac,age)
 if(finalBoard&&age<8){cueBuffer(ac,pair[1]);livePortrait(state.standings[0].handle,true)}
 const role=winner?'secondary':countdown?(now<startTime?'primary':'secondary'):'theme'
 const opening=s.scene==='groups'&&s.stage!=='group'&&Number(s.round.slice(1))===1
 const preview=s.scene==='new-music'&&!!state.music?.previewUrl||s.scene==='delay-wait'&&state.announcementComplete
 const occupied=part?.kind==='highlight'||s.scene==='gameplay'||preview||s.scene==='song-pick'||countdown&&finalHighlightEnded(schedule,now)
 const key=role==='primary'?pair[0]:role==='secondary'?pair[1]:edition==='U'?174:147
 const identity=id.value+'/'+role+'/'+key+(role==='secondary'?'/'+startTime:'')
 const fade=state.bedFade?.target===role?state.bedFade:null
 if(occupied||liveBed&&liveBed.identity!==identity)stopBed()
 if(occupied)return
 if(fade){
  if(liveBed&&!liveBed.fading){
   const param=liveBed.gain.gain
   param.cancelScheduledValues(ac.currentTime);param.setValueAtTime(param.value,ac.currentTime)
   param.linearRampToValueAtTime(0,ac.currentTime+fade.duration/1000);liveBed.fading=true
  }
  return
 }
 if(liveBed&&!liveBed.fading&&(!opening||liveBed.opening))return
 stopBed()
 const next=role==='primary'||finalBoard&&age<8?pair[1]:edition==='U'?174:147
 for(const cached of cueCache.keys())if(typeof cached==='number'&&cached!==key&&cached!==next)cueCache.delete(cached)
 const b=cueBuffer(ac,key)
 if(!b||ac.state!=='running')return
 if(countdown||winner)cueBuffer(ac,next)
 const voice=ac.createBufferSource(),gain=ac.createGain(),[start,end]=loopRanges[key]
 voice.buffer=b;voice.loop=true;voice.loopStart=start;voice.loopEnd=end
 gain.gain.setValueAtTime(0,ac.currentTime);gain.gain.linearRampToValueAtTime(.26,ac.currentTime+.5);voice.connect(gain);gain.connect(cueBus)
 const seconds=winner?(winnerTail?age:Math.max(0,age-8)):role==='primary'?0:role==='secondary'?(now-startTime)/1000:opening?age:0
 const offset=countdown||opening||winner?(seconds<2?0:seconds):start+(seconds%(end-start))
 const when=ac.currentTime+.01
 if(winner&&age<9)trackStandingsCue(liveCue('UI_RANK_STARTRANK',0,'winner',0,when))
 voice.start(when,offset<end?offset:start+(offset-start)%(end-start))
 liveBed={key,identity,voice,gain,opening,winner}
 if(role==='primary'){
  nextFrameAt=0

 }
}
function updateProgramAudio(){
 if(state?.preparingAt!=null){
  clearStandingsAudio();stopBed();stopPreviewVoice();releaseLocalIntro()
  if(programSong)programSong.audio.pause()
  if(cueBus)cueBus.gain.value=0
  if(!studio&&viewerStarted)sectionReady()
  return
 }
 syncLiveBed()
 const buffered=syncPreviewBuffer()
 if(buffered){if(localIntro)releaseLocalIntro()}else updateLocalIntro()
 if(!programAudio||!programMix||!state)return
 const s=typeof rotatingSession==='function'?rotatingSession(state.session):state.session;
 const schedule=s.scene==='countdown'?state.qualificationCountdown:null,elapsed=schedule?Date.now()+liveClockOffset-schedule.startsAt:0,segment=schedule?.segments.find(item=>item.kind==='highlight'&&elapsed>=item.startMs&&elapsed<item.endMs);
 const highlightSource=segment?qualificationRoster.find(source=>source.id.endsWith(':music')):null;
 const replayKey=s.scene==='countdown'?highlightSource?.id:s.scene==='gameplay'?programMusicKey(s):null
 for(const key of programReplayInputs.keys())if(key!==replayKey)releaseReplayAudio(key)
 if(replayKey&&livePlayers.get(replayKey)?.player)routeReplayAudio(replayKey,livePlayers.get(replayKey).player)
 const intro=s.scene==='new-music'
 const url=intro&&!buffered&&!previewComplete()&&state.music?.previewUrl?programAsset('preview'):replayKey&&!programReplayInputs.has(replayKey)?livePlayers.get(replayKey)?.files?.bgm:''
 const key=url?[id.value,s.stage,s.group,s.round,s.scene,intro?state.sceneStartedAt:'',url].join(':'):''
 if(key!==programSongKey){
  if(programSong){stopIntro(programSong);programSong.source.disconnect();programSong.gain.disconnect();programSong=null}
  introBlocked=false
  programSongKey=key
  if(url){
   const audio=new Audio();audio.preload='auto';audio.src=url
   const source=programAudio.createMediaElementSource(audio),gain=programAudio.createGain()
   source.connect(gain);gain.connect(programMix)
   programSong={audio,source,gain,attempted:false,finished:false}
  }
 }
 if(!programSong)return
 const entry=programSong
 entry.gain.gain.value=s.musicVolume*(intro?previewFade(entry.audio):segment?Math.max(0,Math.min(1,(elapsed-segment.startMs)/1000)):1)
 if(intro)playIntroOnce(entry,()=>{if(programSong===entry)introBlocked=true})
 else if(segment&&highlightSource){const timeline=qualificationReplayTimeline(schedule,segment,elapsed);syncFallbackSong(entry,{...timeline,positionMs:timeline.positionMs+highlightSource.offsetMs},Date.now()+liveClockOffset)}else syncFallbackSong(entry,state.timeline,Date.now()+liveClockOffset)
}
function setupProgram(){if(programStream)return programStream;if(!programCanvas.captureStream||!window.AudioContext)throw Error('Recording requires canvas capture and Web Audio.');programAudio=previewContext||new AudioContext();previewContext=null;programMix=programAudio.createGain();programMonitor=programAudio.createGain();programMonitor.gain.value=soundEnabled?1:0;const destination=programAudio.createMediaStreamDestination();programMix.connect(destination);programMix.connect(programMonitor);programMonitor.connect(programAudio.destination);programCanvas.width=programQuality*16/9;programCanvas.height=programQuality;renderProgramFrame();releaseLocalIntro();programStream=programFps===60?programCanvas.captureStream(60):programCanvas.captureStream(30);for(const track of destination.stream.getAudioTracks())programStream.addTrack(track);programAudio.resume().catch(()=>{});return programStream}
function releaseProgram(){clearStandingsAudio();stopBed();cueBus?.disconnect();cueBus=null;resetPreviewBuffer();for(const key of programReplayInputs.keys())releaseReplayAudio(key);if(programSong){stopIntro(programSong);programSong.source.disconnect();programSong.gain.disconnect();programSong=null;programSongKey=''}programStream?.getTracks().forEach(t=>t.stop());programStream=null;programAudio?.close().catch(()=>{});programAudio=programMix=programMonitor=null}
let recordingBusy=false
async function recordProgram(){
 if(recordingBusy)return
 if(programRecording){if(programRecorder?.state==='recording')programRecorder.stop();return}
 recordingBusy=true
 const session=state.session,edition=session.edition
 autoRecordingKey=id.value
 programFailure=''
 try{
  const stream=setupProgram()
  await programAudio.resume()
  const rec=videoRecorder(stream,programQuality===1080?10000000:programQuality===900?7500000:5000000)
  const suffix=session.recordingOnly&&session.stage==='group'?session.group||'':(session.recordingOnly||state.plan?.length===1)?({upper:'U',middle:'M',lower:'L'}[session.stage]||''):''
  const createdAt=Date.now(),name=(edition+suffix).replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,120)+'-'+createdAt
  let index=0,write=Promise.resolve(),checkpoint=null
  rec.ondataavailable=event=>{
   if(!event.data.size)return
   const i=index++
   write=write.then(async()=>{
    await archiveChunk(name,i,event.data)
    // Keep already written segments discoverable even if Android closes the tab.
    if(!i&&event.data.size>=12){
     const format=await recordingFormat(event.data,false)
     checkpoint={name:name+'.'+format,edition,createdAt,chunkKey:name,mime:'video/'+format,partial:true}
     await archiveWrite(checkpoint)
    }
   })
   write.catch(error=>{programFailure='Recording storage error: '+error.message;if(rec.state==='recording')rec.stop()})
  }
  rec.onerror=e=>{programFailure=e.error?.message||'Recording interrupted'}
  rec.onstop=async()=>{
   recordingBusy=true;programRecording=false;programRecorder=null
   try{
    await write
    const format=await recordingFormat(await archiveChunks(name,rec.mimeType))
    const item={name:name+'.'+format,edition,createdAt,chunkKey:name,mime:'video/'+format}
    recordingDownloads.push(item)
    await archiveWrite(item)
   }catch(error){
    if(checkpoint&&!recordingDownloads.some(item=>item.name===checkpoint.name))recordingDownloads.push(checkpoint)
    programFailure='Could not finish recording: '+error.message
   }
   finally{recordingBusy=false;if(!stopTransport)releaseProgram();if(state)render(state.session)}
  }
  rec.start(1000)
  programRecorder=rec;programRecording=true;programRecordStarted=createdAt
 }catch(e){programFailure=e.message;status.textContent=e.message}
 finally{recordingBusy=false;if(state)render(state.session)}
}
window.addEventListener('pagehide',()=>{if(programRecorder?.state==='recording')programRecorder.stop()})
function programControls(parent){
 const row=node('div','');row.className='director-actions';
 const quality=node('select','');quality.setAttribute('aria-label','Recording quality');for(const q of [720,900,1080])for(const fps of [30,60]){const opt=node('option',q+'p · '+fps+'fps');opt.value=q+':'+fps;quality.append(opt)}quality.value=programQuality+':'+programFps;quality.disabled=programRecording;quality.onchange=()=>{
 [programQuality,programFps]=quality.value.split(':').map(Number)
 programCanvas.width=programQuality*16/9
 programCanvas.height=programQuality
 if(programStream){
  for(const track of programStream.getVideoTracks()){programStream.removeTrack(track);track.stop()}
  programStream.addTrack(programCanvas.captureStream(programFps).getVideoTracks()[0])
 }
};
 const record=node('button',programRecording?'Stop & save recording':'Record '+(state.session.recordingOnly?'group video':'edition'));record.onclick=recordProgram;
 record.disabled=recordingBusy;row.append(quality,record)
 if(programRecording)row.append(node('span','Recording · '+(programRecorder.mimeType.includes('mp4')?'MP4':'WebM')))
 if(programFailure){const error=node('p',programFailure);error.style.color='var(--danger)';row.append(error)}parent.append(row);recordingControls(parent)
}
let autoRecordingKey='',autoRecordingStarting=false;if(studio)setInterval(async()=>{if(!state||state.preparingAt!=null||autoRecordingStarting)return;const s=state.session,ended=state.phaseComplete&&(state.phaseIndex??0)+1>=(state.plan?.length??1);if(ended&&s.scene==='phase-results'){if(programRecorder?.state==='recording'&&Date.now()+liveClockOffset-(state.sceneStartedAt??Date.now())>=phasePresentation(state).duration+15000)programRecorder?.stop();return}if(programRecording||recordingBusy||autoRecordingKey===id.value||s.scene==='countdown'&&!s.test&&s.startsAt>Date.now()+liveClockOffset+30000)return;autoRecordingStarting=true;try{await recordProgram();if(programRecording)autoRecordingKey=id.value}finally{autoRecordingStarting=false}},1000);document.addEventListener('pointerdown',()=>{programAudio?.resume().catch(()=>{});for(const entry of programReplayInputs.values())if(entry.audio.context.state==='suspended')entry.audio.context.resume().catch(()=>{});if(introBlocked){introBlocked=false;if(programSong)programSong.attempted=false;updateProgramAudio()}},{passive:true});
// Use a moving deadline so one late refresh doesn't push every following frame back.
// Stills only need a heartbeat, but scene and transition changes draw immediately.
function framePeriod(scene,elapsed,transition,fps,animatedBackdrop=false){
 if(scene==='gameplay'||scene==='countdown'&&state.qualificationCountdown?.segments.some(item=>item.kind==='highlight'&&Date.now()+liveClockOffset-state.qualificationCountdown.startsAt>=item.startMs-250&&Date.now()+liveClockOffset-state.qualificationCountdown.startsAt<item.endMs+1100))return 1000/fps
 if(transition||scene==='new-music'&&elapsed>=380&&elapsed<1120||scene==='song-pick'||scene==='results'&&elapsed%${RESULT_PAGE_MS}<1100||scene==='standings'&&(elapsed<9500||(elapsed-8000)%8000<1500))return 1000/fps
 return animatedBackdrop?1000/15:250
}
let nextFrameAt=0,frameSession=null,framePeriodMs=0
function previewFrame(now){
 requestAnimationFrame(previewFrame)
 if(!state)return
 const s=state.session,elapsed=Date.now()+liveClockOffset-state.sceneStartedAt
 const animatedBackdrop=!calmMotion?.matches&&(s.scene!=='new-music'||elapsed>=15000||state.music?.ultimateSlot<=4)
 const period=framePeriod(s.scene,elapsed,!!previousFrame,programFps,animatedBackdrop)
 if(frameSession!==s||framePeriodMs!==period){
  frameSession=s;framePeriodMs=period;nextFrameAt=now
 }
 if(now+1<nextFrameAt)return
 nextFrameAt+=period
 if(nextFrameAt<=now)nextFrameAt=now+period
 try{renderProgramFrame()}catch(e){programFailure=e.message}
}
{
 requestAnimationFrame(previewFrame)
 setInterval(()=>{try{updateProgramAudio()}catch(e){programFailure=e.message}},150)
}
`
