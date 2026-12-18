// Browser-side chart tools. Watch mode is provided by the embeddable Sonolus runtime.
export const previewScript = String.raw`
// Normalize Next Sekai entities to beat positions and half-widths in a 12-lane field.
function sonolus(data){
 const refs=new Map(),notes=[],links=[],bpms=[],entities=[]
 for(const e of data.entities||[]){
  const n={type:e.archetype}
  for(const field of e.data||[])n[field.name]=field.ref??field.value
  n.beat=Number(n['#BEAT']??n.beat)
  if(e.name!=null)refs.set(e.name,n)
  entities.push(n)
  if(n['#BPM']>0)bpms.push([n.beat,n['#BPM']])
  if(!Number.isFinite(n.beat))continue
  if(/HiddenTick/i.test(n.type)){n.hidden=true;notes.push(n);continue}
  if(!Number.isFinite(n.lane)||!(n.size>0))continue
  if(!/note|tap|tick|flick|trace|head|tail|anchor|slide|hold|damage/i.test(n.type))continue
  n.hidden=/hidden|anchor|invisible|transient/i.test(n.type)
  notes.push(n)
 }
 const seen=new Set()
 for(const e of entities){
  const a=refs.get(e.head)??e,b=refs.get(e.tail??e.next)
  if(!b||!(a.size>0&&b.size>0&&b.beat>a.beat)||seen.has(a))continue
  links.push([a,b]);seen.add(a)
 }
 const groups=new Map()
 for(const e of entities)if(e.type==='#TIMESCALE_CHANGE'){
  const group=e['#TIMESCALE_GROUP']
  if(!groups.has(group))groups.set(group,[])
  groups.get(group).push(e)
 }
 for(const events of groups.values())events.sort((a,b)=>a.beat-b.beat)
 for(const n of notes){
  n.speed=1
  const events=groups.get(n['#TIMESCALE_GROUP'])||[]
  for(let i=0;i<events.length&&events[i].beat<=n.beat;i++){
   const e=events[i],next=events[i+1]
   n.speed=e['#TIMESCALE']??1
   if(next&&next.beat>n.beat&&e['#TIMESCALE_EASE']===1)n.speed+=(next['#TIMESCALE']-n.speed)*(n.beat-e.beat)/(next.beat-e.beat)
  }
 }
 return {notes,links,bpms}
}

// SUS positions are measure-relative. Resolve measure size, BPM and slide channels first.
function sus(raw){
 const bars=new Map(),tempos=new Map(),lines=[],starts=[0],bpms=[],notes=[],links=[],slides=new Map(),mods=new Map()
 for(const line of raw.split(/\r?\n/)){
  const m=line.match(/^#(\w+)\s*:\s*([\w.]+)/i)
  if(!m)continue
  const key=m[1].toLowerCase(),v=m[2].toLowerCase(),bar=Number(key.slice(0,3)),ch=key.slice(3)
  if(key.startsWith('bpm')){tempos.set(ch,+v);continue}
  if(!Number.isInteger(bar))continue
  if(ch==='02')bars.set(bar,+v)
  else if(ch==='08'||/^[1359][0-9a-z]/.test(ch))lines.push([bar,ch,v])
 }
 let beats=4
 for(let i=0;i<1000;i++){beats=bars.get(i)||beats;starts.push(starts[i]+beats)}
 for(const [bar,ch,seq] of lines){
  for(let i=0;i+1<seq.length;i+=2){
   const code=seq.slice(i,i+2);if(code==='00')continue
   const beat=starts[bar]+i/seq.length*(starts[bar+1]-starts[bar])
   if(ch==='08'){if(tempos.has(code))bpms.push([beat,tempos.get(code)]);continue}
   const x=parseInt(ch[1],36)-2,size=parseInt(code[1],36)/2
   if(x<0||x>=12||!size)continue
   const key=beat.toFixed(5)+'/'+x
   const n={key,beat,size,lane:x+size-6,type:'Tap',code:code[0]}
   if(ch[0]==='3'||ch[0]==='9'){
    const id=ch[0]+ch.slice(2)
    if(!slides.has(id))slides.set(id,[])
    n.type=ch[0]==='9'?'Guide':'Slide'
    n.hidden=n.code==='5'||ch[0]==='9'
    slides.get(id).push(n);notes.push(n)
   }else{
    const mod=mods.get(key)||{}
    if(ch[0]==='5'){
     if(['1','3','4'].includes(n.code))mod.flick=({'1':0,'3':1,'4':2})[n.code]
     if(n.code==='2'||n.code==='5')mod.ease=n.code==='2'?2:3
    }else{
     mod.tap=n;mod.crit='2568'.includes(n.code);mod.trace='5678'.includes(n.code)
    }
    mods.set(key,mod)
   }
  }
 }
 for(const ns of slides.values()){
  let last
  for(const n of ns.sort((a,b)=>a.beat-b.beat)){
   if(last&&n.code!=='1')links.push([last,n])
   last=n.code==='2'?null:n
   if(mods.has(n.key)&&n.type!=='Guide')mods.get(n.key).onSlide=true
  }
 }
 for(const m of mods.values())if(m.tap&&!m.onSlide)notes.push(m.tap)
 for(const n of notes){
  const m=mods.get(n.key)||{}
  if(m.crit)n.type+='Critical'
  if(m.trace)n.type+='Trace'
  if(m.flick!=null){n.type+='Flick';n.direction=m.flick}
  n.connectorEase=m.ease
 }
 return {notes,links,bpms}
}
function timeline(data,defaultBpm){
 const {notes,links,bpms}=data
 if(!notes.length||notes.length>80000)throw Error('Unsupported chart')
 const changes=bpms.filter(([b,v])=>Number.isFinite(b)&&v>0).sort((a,b)=>a[0]-b[0])
 let beat=0,t=0,bpm=changes[0]?.[1]||parseFloat(defaultBpm)||120
 function clock(b){return t+(b-beat)*60/bpm}
 const ticks=[]
 const points=[...new Set([...notes,...links.flat()])].sort((a,b)=>a.beat-b.beat)
 let next=0,grid=0
 for(const n of points){
  while(next<changes.length&&changes[next][0]<=n.beat){
   const [b,v]=changes[next++]
   while(grid<b&&grid<30000)ticks.push(clock(grid++))
   t=clock(b);beat=b;bpm=v
  }
  while(grid<=n.beat&&grid<30000)ticks.push(clock(grid++))
  n.time=clock(n.beat);n.bpm=bpm;n.speed??=1
 }
 notes.sort((a,b)=>a.beat-b.beat)
 let combo=0
 for(let i=0;i<notes.length;){
  let j=i
  while(j<notes.length&&Math.abs(notes[j].beat-notes[i].beat)<.00001){
   if(!/anchor|guide|fake|damage|invisible/i.test(notes[j].type))combo++
   j++
  }
  while(i<j)notes[i++].combo=combo
 }
 const duration=points.at(-1).time+1
 if(!Number.isFinite(duration)||duration<0||duration>7200)throw Error('Invalid timeline')
 return {notes:notes.filter(n=>!n.hidden).sort((a,b)=>a.time-b.time),links,ticks,duration}
}
async function decodeChart(res,custom){
 if(!res.ok)throw Error('Chart not found')
 const bytes=new Uint8Array(await res.arrayBuffer())
 if(bytes.length>16000000)throw Error('Chart too large')
 const stream=new Blob([bytes]).stream()
 const decoded=bytes[0]===31&&bytes[1]===139?stream.pipeThrough(new DecompressionStream('gzip')):stream
 const raw=await new Response(decoded).text()
 const data=custom||raw.trimStart().startsWith('{')?sonolus(JSON.parse(raw)):sus(raw)
 if(!data.notes.length)throw Error('Missing notes')
 return data
}

const watchPlayers=new Set()
function pauseWatchPlayers(){for(const player of watchPlayers)player.pause()}
let preferredPreview='watch'
try{preferredPreview=localStorage.getItem('xx.chart.view')==='preview'?'preview':'watch'}catch{}
function rememberPreview(value){preferredPreview=value;try{localStorage.setItem('xx.chart.view',value)}catch{}}
function preview(parent,s,d,path,audio){
 const custom=kind==='custom',source=safe(s[d+(custom?'ChartData':'ChartSus')])
 const images=[s[d+'ChartSvg'],s[d+'ChartPng']].map(safe).filter(Boolean)
 const menu=make('div','sb-actions'),screen=make('div')
 const watch=btn('3D',()=>showWatch()),flat=btn('2D',()=>showFlat())
 menu.append(watch,flat);parent.append(menu,screen)
 let generation=0,cleanup=()=>{},parsed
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
 async function showFlat(){
  clear();activate('preview')
  const token=generation,abort=new AbortController()
  cleanup=()=>abort.abort()
  const wrap=make('div','sb-sheet'),tools=make('div','sb-actions')
  screen.append(tools,wrap)
  if(images.length){
   const img=make('img'),zoom=select(make('select'),[75,100,125,150,200].map(z=>[String(z),z+'%']),'100')
   let index=0
   img.alt='Full chart · '+names[d]
   function resize(){img.style.width=Math.max(wrap.clientWidth,img.naturalWidth||0)*Number(zoom.value)/100+'px'}
   img.onload=resize;zoom.onchange=resize
   img.onerror=()=>{if(images[++index])img.src=images[index];else renderData()}
   tools.append(zoom,btn('Open image',()=>window.open(images[index],'_blank','noopener')))
   wrap.append(img);img.src=images[0]
  }else renderData()
  async function renderData(){
   if(token!==generation)return
   wrap.replaceChildren();tools.replaceChildren()
   message(wrap,'Loading chart…')
   try{
    if(!parsed){
     const read=async u=>decodeChart(await fetch(u,{signal:abort.signal}),custom)
     let data
     try{data=await read(path+'&chart='+d)}catch(error){if(!source||abort.signal.aborted)throw error;data=await read(source)}
     parsed=timeline(data,s.bpm)
    }
    if(token!==generation)return
    wrap.replaceChildren()
    const chart=parsed,columns=make('div','sb-flat-columns'),seconds=12
    wrap.append(columns)
    const zoom=select(make('select'),[75,100,125,150,200].map(z=>[String(z),z+'%']),'100')
    zoom.setAttribute('aria-label','Chart zoom')
    const info=make('output','sb-flat-info');info.hidden=true
    tools.append(zoom);screen.append(info)
    let observer
    function render(){
     observer?.disconnect();columns.replaceChildren()
     observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting)drawFlat(entry.target,chart,Number(entry.target.dataset.start),seconds)
     },{root:wrap,rootMargin:'200px'})
     for(let start=0;start<chart.duration;start+=seconds){
      const col=make('div','sb-flat-column'),canvas=make('canvas')
      canvas.style.width=Number(zoom.value)*1.48+'px';canvas.style.height=Number(zoom.value)*6.8+'px'
      canvas.dataset.start=start;canvas.setAttribute('aria-label','Chart from '+stamp(start))
      canvas.onclick=event=>{
       const y=event.offsetY,x=event.offsetX
       let nearest,dist=12
       for(const n of canvas.targets||[]){const distance=Math.abs(n.y-y);if(distance<dist&&Math.abs(n.x-x)<=n.half+5){nearest=n.note;dist=distance}}
       if(nearest){info.hidden=false;info.textContent=stamp(nearest.time)+' · '+Number(nearest.bpm.toFixed(2))+' BPM · Combo '+nearest.combo}
       else if(audio)audio.currentTime=Math.max(0,start+seconds*(1-y/canvas.clientHeight))
      }
      col.append(canvas,make('span','',stamp(start)));columns.append(col);observer.observe(canvas)
     }
    }
    zoom.onchange=render;render()
    tools.append(btn('Export PNG',()=>exportFlat(chart,s.displayTitle+' '+names[d])))
    cleanup=()=>{abort.abort();observer?.disconnect()}
   }catch(error){if(token===generation){wrap.replaceChildren();message(wrap,'2D chart unavailable.',showFlat)}}
  }
 }
 if(preferredPreview==='preview')showFlat();else showWatch()
 return clear
}
function stamp(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function flatColor(type){return /critical/i.test(type)?'#ffd75b':/flick/i.test(type)?'#ff7298':/guide/i.test(type)?'#b4a1f2':/slide|hold|head|tail|tick|trace/i.test(type)?'#63dfb2':'#70d6f6'}
function drawFlat(canvas,chart,start,seconds,size){
 const w=size?.[0]||canvas.clientWidth,h=size?.[1]||canvas.clientHeight,ratio=size?1:Math.min(devicePixelRatio||1,2)
 if(!w||!h)return
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 const ctx=canvas.getContext('2d'),pad=7,lane=(w-pad*2)/12
 ctx.setTransform(ratio,0,0,ratio,0,0)
 ctx.fillStyle='#111722';ctx.fillRect(0,0,w,h)
 const x=v=>w/2+v*lane,y=t=>h-(t-start)*h/seconds
 for(let i=0;i<=12;i++){ctx.strokeStyle=i%3?'#263040':'#45556b';ctx.beginPath();ctx.moveTo(pad+i*lane,0);ctx.lineTo(pad+i*lane,h);ctx.stroke()}
 for(const t of chart.ticks){if(t<start||t>start+seconds)continue;ctx.fillStyle='#344153';ctx.fillRect(pad,y(t),w-pad*2,1)}
 for(const [a,b] of chart.links){
  if(a.time>=start+seconds||b.time<=start||b.time<=a.time)continue
  const lo=Math.max(0,(start-a.time)/(b.time-a.time)),hi=Math.min(1,(start+seconds-a.time)/(b.time-a.time))
  ctx.beginPath()
  for(const side of [-1,1])for(let i=0;i<=16;i++){
   const u=lo+(hi-lo)*(side<0?i/16:1-i/16),f=a.connectorEase===2?u*u:a.connectorEase===3?1-(1-u)**2:a.connectorEase===4?u*u*(3-2*u):u
   ctx.lineTo(x(a.lane+(b.lane-a.lane)*f+side*(a.size+(b.size-a.size)*f)),y(a.time+(b.time-a.time)*u))
  }
  ctx.closePath();ctx.fillStyle=flatColor(a.type)+'65';ctx.fill()
 }
 canvas.targets=[]
 for(const n of chart.notes){
  if(n.time<start)continue
  if(n.time>=start+seconds)break
  const cx=x(n.lane),cy=y(n.time),half=Math.max(2,n.size*lane-1)
  ctx.fillStyle=flatColor(n.type)
  if(/trace|tick/i.test(n.type)){ctx.beginPath();ctx.moveTo(cx-half,cy);ctx.lineTo(cx,cy-3);ctx.lineTo(cx+half,cy);ctx.lineTo(cx,cy+3);ctx.closePath();ctx.fill()}
  else {ctx.beginPath();ctx.roundRect(cx-half,cy-2.5,half*2,5,2);ctx.fill()}
  if(/flick/i.test(n.type)){ctx.beginPath();ctx.moveTo(cx-4,cy-5);ctx.lineTo(cx,cy-9);ctx.lineTo(cx+4,cy-5);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.5;ctx.stroke()}
  canvas.targets.push({x:cx,y:cy,half,note:n})
 }
}
function exportFlat(chart,title){
 const count=Math.ceil(chart.duration/12),width=Math.min(180,Math.floor(8000/count)),height=850
 if(width<32)return
 const canvas=make('canvas'),tile=make('canvas');canvas.width=count*width;canvas.height=height+24
 const ctx=canvas.getContext('2d');ctx.fillStyle='#111722';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff';ctx.font='12px sans-serif';ctx.textAlign='center'
 for(let i=0;i<count;i++){drawFlat(tile,chart,i*12,12,[width,height]);ctx.drawImage(tile,i*width,0);ctx.fillText(stamp(i*12),(i+.5)*width,height+16)}
 canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=make('a');a.href=url;a.download=title+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)},'image/png')
}
`
