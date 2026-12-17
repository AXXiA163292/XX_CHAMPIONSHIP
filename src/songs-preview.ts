// Included in the Songs closure, separate from the homepage startup script.
export const previewScript = String.raw`
const settings=[
 ['mirror','Mirror',['Off','On']],['zoom','Zoom',['75','100','125','150','200']],
 ['rate','Playback speed',['0.5','0.75','1','1.25','1.5','2']],
 ['grid','Lane guides',['Off','On']],['window','Seconds on screen',['1','1.5','2','3','4','6','8']],
 ['width','Note thickness',['Thin','Standard','Thick']],['offset','Audio offset (ms)',[]]
]
const prefs={mirror:'Off',zoom:'100',rate:'1',grid:'On',window:'3',width:'Standard',offset:'0'}
const controls={}
function change(k,v){
 prefs[k]=v;controls[k].value=v
 try{localStorage.setItem('xx.preview.'+k,v)}catch{}
}
for(const [k,title,values] of settings){
 let value
 try{value=localStorage.getItem('xx.preview.'+k)}catch{}
 if(values.includes(value)||k==='offset'&&value&&Math.abs(Number(value))<=5000)prefs[k]=value
 const el=controls[k]=values.length?select(make('select'),values.map(x=>[x,x+(k==='rate'?'×':k==='zoom'?'%':'')]),prefs[k]):make('input')
 if(!values.length)Object.assign(el,{type:'number',min:'-5000',max:'5000',step:'10',value:prefs[k]})
 el.onchange=()=>change(k,el.checkValidity()&&el.value?el.value:prefs[k])
 label($('Options'),title,el)
}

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
  if(!Number.isFinite(n.beat)||!Number.isFinite(n.lane)||!(n.size>0))continue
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
  n.time=clock(n.beat)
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
function preview(parent,s,d,path,audio){
 const custom=kind==='custom',source=safe(s[d+(custom?'ChartData':'ChartSus')])
 const images=[s[d+'ChartSvg'],s[d+'ChartPng']].map(safe).filter(Boolean)
 const menu=make('div','sb-actions'),screen=make('div')
 parent.append(menu,screen)
 let cleanup=()=>{},generation=0,parsed
 function clear(){generation++;cleanup();cleanup=()=>{};screen.replaceChildren()}
 function image(){
  clear()
  const wrap=make('div','sb-sheet'),img=make('img'),tools=make('div','sb-actions')
  let index=0
  img.alt='Full chart · '+names[d]
  const zoom=select(make('select'),settings[1][2].map(z=>[z,z+'%']),prefs.zoom)
  zoom.setAttribute('aria-label','Chart zoom')
  function scale(){img.style.width=Math.max(wrap.clientWidth,img.naturalWidth||0)*Number(zoom.value)/100+'px'}
  img.onload=scale;zoom.onchange=()=>{change('zoom',zoom.value);scale()}
  img.onerror=()=>{if(images[++index])img.src=images[index];else live(true)}
  img.src=images[0];wrap.append(img);tools.append(zoom);addLink(tools,'Original image',images[0]);screen.append(tools,wrap)
 }
 async function live(overview=false){
  clear()
  const current=generation,abort=new AbortController()
  cleanup=()=>abort.abort()
  message(screen,'Loading chart…')
  try{
   if(!parsed){
    const read=async u=>decodeChart(await fetch(u,{signal:AbortSignal.any([abort.signal,AbortSignal.timeout(14000)])}),custom)
    let data
    try{data=await read(source)}catch(err){
     if(abort.signal.aborted) return
     data=await read(path+'&chart='+d)
    }
    parsed=timeline(data,s.bpm)
   }
   if(current!==generation)return
   screen.replaceChildren();cleanup=overview===true?overviewChart(screen,parsed):player(screen,parsed,audio)
  }catch{
   if(current!==generation)return
   message(screen,'Interactive preview unavailable for this chart.',live)
   if(images.length&&!overview)screen.append(btn('View full chart',image))
  }
 }
 if(source)menu.append(btn('Chart preview',()=>live(false),'sb-primary'))
 if(images.length||source)menu.append(btn('Full chart',()=>images.length&&prefs.mirror!=='On'?image():live(true)))
 if(!source&&!images.length)parent.append(make('p','sb-muted','No chart data available.'))
 else if(!source)image()
 return clear
}
// Tile a complete chart in time order. Reuse the same drawing routine and lane geometry.
function overviewChart(parent,chart){
 const tools=make('div','sb-actions'),wrap=make('div','sb-sheet')
 const zoom=select(make('select'),settings[1][2].map(z=>[z,z+'%']),prefs.zoom)
 zoom.setAttribute('aria-label','Chart zoom')
 const mirror=btn('Mirror',()=>{change('mirror',prefs.mirror==='On'?'Off':'On');render()})
 tools.append(zoom,mirror);parent.append(tools,wrap)
 wrap.style.display='flex';wrap.style.gap='4px'
 let observer
 function render(){
  observer?.disconnect();wrap.replaceChildren()
  mirror.setAttribute('aria-pressed',String(prefs.mirror==='On'))
  const seconds=12,w=Number(zoom.value)*1.7,h=Number(zoom.value)*7
  observer=new IntersectionObserver(entries=>{
   for(const e of entries){
    const c=e.target
    if(e.isIntersecting)paint(c,chart,Number(c.dataset.start),seconds,true)
    else {c.width=1;c.height=1}
   }
  },{root:wrap,rootMargin:'200px'})
  for(let start=0;start<chart.duration;start+=seconds){
   const col=make('div'),c=make('canvas')
   c.style.cssText='display:block;width:'+w+'px;height:'+h+'px'
   c.dataset.start=start
   const marker=make('div','',Math.floor(start/60)+':'+String(start%60).padStart(2,'0'))
   marker.style.cssText='text-align:center;color:white;position:sticky;bottom:0;background:#252d43'
   col.append(c,marker);wrap.append(col);observer.observe(c)
  }
 }
 zoom.onchange=()=>{change('zoom',zoom.value);render()};render()
 return ()=>observer.disconnect()
}
function paint(canvas,chart,time,seconds,overview){
  const {notes,links,ticks}=chart,ctx=canvas.getContext('2d')
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(overview?1.5:2,devicePixelRatio||1)
  if(!w||!h)return
  const width=Math.min(w*.93,h*.95),lane=width/12,base=overview?h-14:h*.91,scale=overview?(h-28)/seconds:h/seconds
  const flip=prefs.mirror==='On'?-1:1,thick=({Thin:5,Standard:9,Thick:14})[prefs.width]
  const x=n=>w/2+flip*n.lane*lane,y=n=>base-(n.time-time)*scale
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h)
  ctx.fillStyle='#212842';ctx.fillRect((w-width)/2,0,width,h)
  ctx.font='10px sans-serif'
  if(prefs.grid==='On'){
   for(let i=0;i<=12;i++){ctx.fillStyle=i%3?'#ffffff10':'#ffffff32';ctx.fillRect((w-width)/2+i*lane,0,1,h)}
   ticks.forEach((v,i)=>{const a=base-(v-time)*scale;if(a<0||a>h)return
    ctx.fillStyle=i%4?'#ffffff14':'#ffffff42';ctx.fillRect((w-width)/2,a,width,1)
    if(!(i%4)){ctx.fillStyle='#bbbfde';ctx.fillText(String(i/4+1),(w-width)/2+3,a-3)}
   })
  }
  if(!overview){ctx.fillStyle='#abe9ff';ctx.fillRect((w-width)/2,base,width,2)}
  for(const [a,b] of links){
   if(y(a)<0||y(b)>h)continue
   ctx.beginPath()
   for(const side of [-1,1])for(let i=0;i<=14;i++){
    const u=side<0?i/14:1-i/14
    const f=a.connectorEase===2?u*u:a.connectorEase===3?1-(1-u)**2:a.connectorEase===4?u*u*(3-2*u):u
    ctx.lineTo(x(a)+(x(b)-x(a))*f+side*(a.size+(b.size-a.size)*f)*lane,y(a)+(y(b)-y(a))*u)
   }
   ctx.fillStyle=/critical/i.test(a.type)?'#ffd04b80':/guide/i.test(a.type)?'#b686ff77':'#55f6c37a';ctx.fill()
  }
  for(const n of notes){
   const cy=y(n);if(cy>h+20)continue;if(cy< -30)break
   const cx=x(n),flick=/flick/i.test(n.type),trace=/trace|tick/i.test(n.type)
   const size=Math.max(3,n.size*lane-1),height=trace?thick*.48:thick
   ctx.fillStyle=/critical/i.test(n.type)?'#ffcd43':flick?'#ff558d':/slide|hold|head|tail|tick/i.test(n.type)?'#39e9ab':trace?'#a1edff':'#58baff'
   ctx.beginPath();ctx.roundRect(cx-size,cy-height/2,size*2,height,3);ctx.fill()
   ctx.fillStyle='#ffffffca';ctx.fillRect(cx-size+2,cy-height/3,size*2-4,2)
   if(flick){
    const dir=Number(n.direction)||0,dx=flip*([0,-1,1][dir%3]||0)*10
    ctx.strokeStyle='#ffecf6';ctx.lineWidth=3;ctx.beginPath()
    ctx.moveTo(cx-7,cy-10);ctx.lineTo(cx+dx,cy-(dir>=3?5:19));ctx.lineTo(cx+7,cy-10);ctx.stroke()
   }
  }
}
function player(parent,chart,audio){
 const view=make('div','sb-view'),canvas=make('canvas')
 const tools=make('div','sb-actions'),seek=make('input'),out=make('output')
 let time=0,playing=false,frame=0,last=0,drag=null,sync=false
 const {duration}=chart
 Object.assign(seek,{type:'range',min:0,max:duration,step:0.01,value:0})
 seek.setAttribute('aria-label','Chart position')
 canvas.setAttribute('aria-label','Chart preview. Drag vertically to seek.')
 const play=btn('Play',()=>playing?pause():start())
 const mirror=btn('Mirror',()=>{change('mirror',prefs.mirror==='On'?'Off':'On');draw()})
 const speed=select(make('select'),settings[2][2].map(k=>[k,k+'×']),prefs.rate)
 speed.setAttribute('aria-label','Playback speed')
 speed.onchange=()=>{change('rate',speed.value);if(sync)audio.playbackRate=+prefs.rate}
 const span=select(make('select'),settings[4][2].map(k=>[k,k+' s']),prefs.window)
 span.setAttribute('aria-label','Seconds on screen');span.onchange=()=>{change('window',span.value);draw()}
 tools.append(play,mirror,speed,span)
 const offset=()=>Number(prefs.offset)/1000
 const sound=btn('Audio',()=>{
  sync=!sync;sound.setAttribute('aria-pressed',String(sync))
  if(sync){if(!audio.paused)time=Math.max(0,audio.currentTime-offset());start()}
  else audio.pause()
 })
 if(audio){sound.setAttribute('aria-pressed','false');tools.append(sound)}
 if(view.requestFullscreen)tools.append(btn('Fullscreen',()=>document.fullscreenElement?document.exitFullscreen():view.requestFullscreen().catch(()=>{})))
 tools.append(out)
 view.append(canvas,seek,tools);parent.append(view)
 function stamp(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
 function resetAudio(){sync=false;sound.setAttribute('aria-pressed','false')}
 function start(){
  if(time>=duration)time=0
  if(sync){
   audio.currentTime=Math.max(0,time+offset());audio.playbackRate=+prefs.rate
   audio.play().catch(resetAudio)
  }
  playing=true;play.textContent='Pause';last=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(step)
 }
 function pause(){playing=false;play.textContent='Play';cancelAnimationFrame(frame);if(sync)audio.pause()}
 function step(now){
  if(!playing)return
  if(sync&&audio.ended)resetAudio()
  time=sync?Math.max(0,audio.currentTime-offset()):time+(now-last)/1000*Number(speed.value)
  last=now
  if(time>=duration){time=duration;pause()}else frame=requestAnimationFrame(step)
  draw()
 }
 function jump(t){time=Math.max(0,Math.min(duration,t));if(sync)audio.currentTime=Math.max(0,time+offset());draw()}
 seek.oninput=()=>jump(+seek.value)
 canvas.onpointerdown=e=>{pause();drag=[e.clientY,time];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag)jump(drag[1]+(e.clientY-drag[0])*Number(span.value)/canvas.clientHeight)}
 canvas.onlostpointercapture=()=>drag=null
 function draw(){
  paint(canvas,chart,time,Number(span.value),false)
  mirror.setAttribute('aria-pressed',String(prefs.mirror==='On'))
  seek.value=time;out.textContent=stamp(time)+' / '+stamp(duration)
 }
 const resize=new ResizeObserver(draw);resize.observe(canvas);draw()
 return ()=>{pause();resize.disconnect();if(audio)audio.playbackRate=1}
}
`
