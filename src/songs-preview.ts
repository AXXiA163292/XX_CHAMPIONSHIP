// Included in the Songs closure, separate from the homepage startup script.
export const previewScript = String.raw`
const settings=[
 ['mirror','Mirror',['Off','On']],['zoom','Zoom',['75','100','125','150','200']],
 ['rate','Playback speed',['0.5','0.75','1','1.25','1.5','2']],
 ['grid','Lane guides',['Off','On']],['window','Seconds on screen',['1','1.5','2','3','4','6','8']],
 ['width','Note thickness',['Thin','Standard','Thick']],['offset','Audio offset (ms)',[]],
 ['skin','Note skin',['1','2']],['sfx','Note SFX',['1','2']],['mode','View',['2D','3D']]
]
const prefs={skin:'1',sfx:'1',mode:'2D',mirror:'Off',zoom:'100',rate:'1',grid:'On',window:'3',width:'Standard',offset:'0'}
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
 if(['skin','sfx','offset','width','grid'].includes(k))label($('Options'),title,el)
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
function inspectNote(canvas,event,box){
 const rect=canvas.getBoundingClientRect()
 const x=event.clientX-rect.left,y=event.clientY-rect.top
 let selected,score=Infinity
 for(const [cx,cy,width,n] of canvas.targets||[]){
  const dx=Math.abs(cx-x),dy=Math.abs(cy-y)
  const distance=dy+Math.max(0,dx-width)+dx*.025
  if(dx<=width+6&&dy<15&&distance<score){selected=n;score=distance}
 }
 if(!selected)return false
 const ms=Math.round(selected.time*1000)
 const stamp=Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
 box.hidden=false
 box.textContent=stamp+'  ·  '+Number(selected.bpm.toFixed(3))+' BPM  ·  '+Number(selected.speed.toFixed(3))+'×  ·  Combo '+selected.combo
 return true
}
function noteBox(){
 const box=make('output')
 box.style.cssText='padding:8px 10px;text-align:center;background:var(--surface2);color:var(--ink);font-weight:800;font-size:12px;border-radius:6px;line-height:2;font-variant-numeric:tabular-nums'
 box.hidden=true
 return box
}
function exportChart(chart,title){
 const count=Math.ceil(chart.duration/12)
 const width=Math.min(210,Math.floor(8000/count)),height=880
 if(width<32)throw Error('Chart too long')
 const out=make('canvas'),tile=make('canvas')
 out.width=count*width;out.height=height+35
 const ctx=out.getContext('2d')
 ctx.fillStyle='#111627';ctx.fillRect(0,0,out.width,out.height)
 ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';ctx.textAlign='center'
 for(let i=0;i<count;i++){
  paint(tile,chart,i*12,12,true,[width,height])
  ctx.drawImage(tile,i*width,0)
  ctx.fillText(Math.floor(i/5)+':'+String(i*12%60).padStart(2,'0'),(i+.5)*width,height+22)
 }
 out.toBlob(blob=>{
  if(!blob)return
  const link=make('a');link.href=URL.createObjectURL(blob);link.download=title+'.png';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 },'image/png')
}
function preview(parent,s,d,path,audio){
 const custom=kind==='custom',source=safe(s[d+(custom?'ChartData':'ChartSus')])
 const images=[s[d+'ChartSvg'],s[d+'ChartPng']].map(safe).filter(Boolean)
 const menu=make('div','sb-actions'),screen=make('div')
 parent.append(menu,screen)
 let cleanup=()=>{},generation=0,parsed
 const session={}
 const rolling=btn('Chart preview',()=>live(false))
 const full=btn('Full chart',()=>source?live(true):image())
 function activate(overview){
  rolling.setAttribute('aria-pressed',String(!overview))
  full.setAttribute('aria-pressed',String(overview))
 }
 function clear(switching=false){generation++;cleanup(switching);cleanup=()=>{};screen.replaceChildren()}
 function image(){
  clear(true);activate(true)
  const wrap=make('div','sb-sheet'),img=make('img'),tools=make('div','sb-actions')
  let index=0
  img.alt='Full chart · '+names[d]
  const zoom=select(make('select'),settings[1][2].map(z=>[z,z+'%']),prefs.zoom)
  zoom.setAttribute('aria-label','Chart zoom')
  function scale(){img.style.width=Math.max(wrap.clientWidth,img.naturalWidth||0)*Number(zoom.value)/100+'px'}
  img.onload=scale;zoom.onchange=()=>{change('zoom',zoom.value);scale()}
  img.onerror=()=>{if(images[++index])img.src=images[index];else message(wrap,'Chart unavailable.')}
  img.src=images[0];wrap.append(img);tools.append(zoom);screen.append(tools,wrap)
 }
 async function live(overview=false){
  clear(true);activate(overview===true)
  const current=generation,abort=new AbortController()
  cleanup=()=>abort.abort()
  message(screen,'Loading chart…')
  try{
   const ready=prepareAssets()
   if(!parsed){
    const read=async u=>decodeChart(await fetch(u,{signal:AbortSignal.any([abort.signal,AbortSignal.timeout(14000)])}),custom)
    let data
    try{data=await read(custom?source:path+'&chart='+d)}catch(err){
     if(abort.signal.aborted) return
     data=await read(custom?path+'&chart='+d:source)
    }
    parsed=timeline(data,s.bpm)
   }
   await ready
   if(current!==generation)return
   png.disabled=false
   screen.replaceChildren();cleanup=overview===true?overviewChart(screen,parsed,audio,session):player(screen,parsed,audio,session)
  }catch{
   if(current!==generation)return
   message(screen,'Interactive preview unavailable for this chart.',live)
   if(images.length)screen.append(btn('View full chart',image))
  }
 }
 if(source)menu.append(rolling)
 if(images.length||source)menu.append(full)
 const png=btn('Preview png',()=>{
  if(parsed)exportChart(parsed,s.displayTitle+' '+names[d])
  else if(images.length)window.open(safe(s[d+'ChartPng'])||images[0],'_blank','noopener')
 })
 png.disabled=!images.length
 if(images.length||source)menu.append(png)
 if(!source&&!images.length)parent.append(make('p','sb-muted','No chart data available.'))
 else if(!source)image()
 else live(false)
 return clear
}
// Tile a complete chart in time order. Reuse the same drawing routine and lane geometry.
function overviewChart(parent,chart,audio,session){
 const tools=make('div','sb-actions'),wrap=make('div','sb-sheet')
 const zoom=select(make('select'),settings[1][2].map(z=>[z,z+'%']),prefs.zoom)
 zoom.setAttribute('aria-label','Chart zoom')
 const mirror=btn('Mirror',()=>{change('mirror',prefs.mirror==='On'?'Off':'On');render()})
 const info=noteBox();tools.append(zoom,mirror);parent.append(tools,info,wrap)
 wrap.style.display='flex';wrap.style.gap='4px'
 let observer,clock
 const line=make('div')
 line.style.cssText='position:absolute;left:0;right:0;height:3px;background:white;box-shadow:0 0 6px 2px #00e9ff;pointer-events:none;z-index:2'
 function track(t,playing){
  const i=Math.min(wrap.children.length-1,Math.floor(t/12)),col=wrap.children[i]
  if(!col)return
  if(line.parentNode!==col)col.append(line)
  const h=col.firstChild.clientHeight,y=h-14-(t-i*12)/12*(h-28)
  line.style.top=y+'px'
  if(playing||!clock||document.activeElement===clock.seek){
   wrap.scrollLeft=col.offsetLeft+(col.offsetWidth-wrap.clientWidth)/2
   wrap.scrollTop=y-wrap.clientHeight*.65
  }
 }
 wrap.style.position='relative'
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
   col.style.position='relative'
   c.dataset.start=start
   c.onclick=e=>inspectNote(c,e,info)?clock.pause():clock.jump(start+12*Math.min(1,Math.max(0,(h-14-e.offsetY)/(h-28))))
   const marker=make('div','',Math.floor(start/60)+':'+String(start%60).padStart(2,'0'))
   marker.style.cssText='text-align:center;color:white;position:sticky;bottom:0;background:#252d43'
   col.append(c,marker);wrap.append(col);observer.observe(c)
  }
  clock?.update()
 }
 zoom.onchange=()=>{change('zoom',zoom.value);render()};render()
 clock=transport(tools,chart,audio,session,track)
 tools.after(clock.seek)
 if(!session.time)wrap.scrollTop=wrap.scrollHeight
 return switching=>{clock.close(switching);observer.disconnect()}
}
function paint(canvas,chart,time,seconds,overview,exportSize){
  canvas.targets=[]
  const {notes,links,ticks}=chart,ctx=canvas.getContext('2d')
  const w=exportSize?.[0]||canvas.clientWidth,h=exportSize?.[1]||canvas.clientHeight,ratio=exportSize?1:Math.min(overview?1.5:2,devicePixelRatio||1)
  if(!w||!h)return
  // Project world-space lane coordinates and time onto the same runway.
  const depth=!overview&&prefs.mode==='3D'
  const width=depth?Math.min(w*.96,h*1.72):Math.min(w*.93,h*.95)
  const lane=width/12,base=overview?h-14:depth?h*.86:h*.91
  const flip=prefs.mirror==='On'?-1:1,thick=({Thin:6,Standard:13,Thick:18})[prefs.width]
  const z=t=>(t-time)/seconds
  const perspective=t=>depth?1/(1+3.5*Math.max(-.04,z(t))):1
  const x=(l,t)=>w/2+flip*l*lane*perspective(t)
  const y=t=>base-z(t)*(overview?h-28:depth?h*.8*4.5:h)*perspective(t)
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h)
  const end=time+seconds,near=depth?time:time-(h-base)*seconds/h,top=depth?y(end):0
  function strip(a,b,color){
   ctx.beginPath();ctx.moveTo(x(a,near),depth?base:h);ctx.lineTo(x(a,end),top)
   ctx.lineTo(x(b,end),top);ctx.lineTo(x(b,near),depth?base:h);ctx.closePath()
   ctx.fillStyle=color;ctx.fill()
  }
  const shade=ctx.createLinearGradient(0,top,0,base)
  shade.addColorStop(0,'#1c1e39');shade.addColorStop(1,'#213955')
  strip(-6,6,shade);strip(-6.07,-6,'#a4eeff');strip(6,6.07,'#a4eeff')
  ctx.font='10px sans-serif'
  if(prefs.grid==='On'){
   for(let i=-5;i<6;i++)strip(i-.02,i+.02,i%3?'#ffffff18':'#ffffff48')
   ticks.forEach((v,i)=>{const a=y(v);if(a<top||a>(depth?base:h))return
    const len=width*perspective(v)
    ctx.fillStyle=i%4?'#ffffff14':'#ffffff42';ctx.fillRect((w-len)/2,a,len,1)
    if(!(i%4)&&!depth){ctx.fillStyle='#bbbfde';ctx.fillText(String(i/4+1),(w-width)/2+3,a-3)}
   })
  }
  if(!overview&&!sprite(ctx,skin,'#JUDGMENT_LINE',(w-width)/2,base-8,width,16)){
   ctx.fillStyle='#abe9ff';ctx.fillRect((w-width)/2,base,width,2)
  }
  for(const [a,b] of links){
   if(a.time>end||b.time<near)continue
   const dt=b.time-a.time
   if(dt<=0)continue
   const lo=Math.max(0,(near-a.time)/dt),hi=Math.min(1,(end-a.time)/dt)
   ctx.beginPath()
   for(const side of [-1,1])for(let i=0;i<=16;i++){
    const u=lo+(hi-lo)*(side<0?i/16:1-i/16),t=a.time+dt*u
    const f=a.connectorEase===2?u*u:a.connectorEase===3?1-(1-u)**2:a.connectorEase===4?u*u*(3-2*u):u
    ctx.lineTo(x(a.lane+(b.lane-a.lane)*f+side*(a.size+(b.size-a.size)*f),t),y(t))
   }
   ctx.fillStyle=/critical/i.test(a.type)?'#ffd04b80':/guide/i.test(a.type)?'#b686ff77':'#55f6c37a';ctx.fill()
  }
  const hits=[]
  for(const n of notes){
   if(n.time<time-.32)continue
   if(n.time>end+.02)break
   const cx=x(n.lane,n.time),cy=y(n.time)
   if(!overview&&n.time<time){if(sparks)hits.push(n);continue}
   if(cy>h+20||cy<top-12)continue
   const p=perspective(n.time),size=Math.max(2,(n.size*lane-1)*p)
   if(!exportSize)canvas.targets.push([cx,cy,size,n])
   ctx.save();ctx.translate(cx,cy)
   noteSprite(ctx,n,size,thick*p,flip)
   ctx.restore()
  }
  for(const n of hits)burst(ctx,n,x(n.lane,time),base,Math.max(22,lane*1.35),(time-n.time)/.32)
}
const resources=new Map()
function loadPack(key){
 if(!resources.has(key))resources.set(key,(async()=>{
  const response=await fetch('/api/preview/v1/'+key,{signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error(key)
  const data=await response.json()
  const bytes=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0))
  if(data.webp)return {rects:data.rects,image:await createImageBitmap(new Blob([bytes(data.webp)],{type:'image/webp'}))}
  const decoder=new OfflineAudioContext(2,1,44100)
  return Object.fromEntries(await Promise.all(Object.entries(data).map(async ([id,v])=>[id,await decoder.decodeAudioData(bytes(v).buffer)])))
 })().catch(err=>{resources.delete(key);throw err}))
 return resources.get(key)
}
let skin,sparks,clips,sfxContext
async function prepareAssets(){
 const [texture,particles,samples]=await Promise.allSettled([loadPack('skin'+prefs.skin),loadPack('particles'),loadPack('sfx'+prefs.sfx)])
 skin=texture.value;sparks=particles.value;clips=samples.value
}
function sprite(ctx,pack,key,x,y,w,h){
 const rect=pack?.rects[key]
 if(!rect)return false
 ctx.drawImage(pack.image,...rect,x,y,w,h)
 return true
}
function hue(type){
 return /critical/i.test(type)?'Yellow':/flick/i.test(type)?'Red':/slide|hold|head|tail|tick|trace/i.test(type)?'Green':'Cyan'
}
function noteSprite(ctx,n,size,height,flip){
 const color=hue(n.type),trace=/trace/i.test(n.type),tick=/tick/i.test(n.type)
 const name=(trace?'Sekai Trace Note ':'Sekai Note ')+color
 if(tick&&skin){
  sprite(ctx,skin,'#NOTE_TICK_'+color.toUpperCase(),-height,-height,height*2,height*2)
 }else if(skin?.rects[name+' Left']){
  const cap=Math.min(size,height*.58)
  for(const [part,x,w] of [['Left',-size,cap],['Middle',cap-size,2*(size-cap)],['Right',size-cap,cap]]){
   sprite(ctx,skin,name+' '+part,x,-height,w+.25,height*2)
  }
  if(trace)sprite(ctx,skin,'Sekai Trace Diamond '+color,-height*.7,-height*.7,1.4*height,1.4*height)
 }else{
  ctx.fillStyle=({Cyan:'#87eaff',Green:'#65ffb0',Red:'#ff6991',Yellow:'#ffe467'})[color]
  ctx.fillRect(-size,-height/2,2*size,height)
 }
 if(/flick/i.test(n.type)){
  const dir=Number(n.direction)||0,a=Math.min(height*1.35,size)
  ctx.rotate((dir>=3?Math.PI:0)+flip*([0,-1,1][dir%3]||0)*.62)
  sprite(ctx,skin,'#DIRECTIONAL_MARKER_'+color.toUpperCase(),-a,-a*1.7,a*2,a*1.56)
 }
}
const bursts={Cyan:[51,44,24],Green:[52,5,6],Red:[53,13,14],Yellow:[59,45,42]}
function burst(ctx,n,x,y,r,t){
 const [ring,glint,shard]=bursts[hue(n.type)]
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter'
 ctx.globalAlpha=(1-t)**2
 const b=r*(.6+t)
 sprite(ctx,sparks,ring,-b,-b*.65,b*2,b*1.3)
 for(let i=0;i<8;i++){
  const angle=i*2.4+n.lane,dx=Math.sin(angle)*r*t*1.6,dy=-r*t*(1.9+Math.cos(angle))+r*t*t
  sprite(ctx,sparks,i%2?glint:shard,dx-r*.13,dy-r*.13,r*.26,r*.26)
 }
 ctx.restore()
}
function hit(type){
 const ctx=sfxContext
 if(!ctx||ctx.state!=='running'||!clips)return
 const critical=/critical/i.test(type)
 const id=/flick/i.test(type)?(critical?14:4):/tick/i.test(type)?(critical?15:9):/trace/i.test(type)?(critical?12:10):critical?11:0
 const sound=ctx.createBufferSource(),gain=ctx.createGain()
 sound.buffer=clips[id];gain.gain.value=.45
 sound.connect(gain).connect(ctx.destination);sound.start()
}
function transport(tools,chart,audio,session,draw){
 const {notes,duration}=chart
 const offset=Number(prefs.offset)/1000
 const seek=make('input'),out=make('output')
 Object.assign(seek,{type:'range',min:0,max:duration,step:.01,value:0})
 seek.setAttribute('aria-label','Chart position')
 let time=Math.max(0,(audio?.currentTime||0)-offset),playing=false,frame=0,last=0,cursor=0,waiting=false
 let useAudio=!!audio&&!audio.error
 const play=btn('Play',()=>playing?pause():start())
 const speed=select(make('select'),settings[2][2].map(k=>[k,k+'×']),prefs.rate)
 speed.setAttribute('aria-label','Playback speed')
 speed.onchange=()=>{change('rate',speed.value);if(audio)audio.playbackRate=+prefs.rate}
 tools.prepend(play,speed);tools.append(out)
 function stamp(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
 function update(){
  seek.value=time;out.textContent=stamp(time)+' / '+stamp(duration)
  play.textContent=playing?'Pause':'Play';draw(time,playing)
 }
 function locate(){
  cursor=notes.findIndex(n=>n.time>=time-.008)
  if(cursor<0)cursor=notes.length
 }
 function jump(t){
  time=Math.min(duration,Math.max(0,t));locate()
  waiting=time+offset<0
  if(useAudio){
   if(waiting)audio.pause()
   audio.currentTime=Math.max(0,time+offset)
   if(playing&&!waiting&&audio.paused)audio.play().catch(failed)
  }
  update()
 }
 function failed(){if(audio?.error){useAudio=false;last=performance.now()}else if(playing&&!waiting)pause()}
 function unlock(){
  try{sfxContext??=new AudioContext();sfxContext.resume().catch(()=>{})}catch{}
 }
 function start(){
  unlock()
  if(time>=duration)time=0
  useAudio=!!audio&&!audio.error
  if(audio)audio.playbackRate=+speed.value
  playing=true;last=performance.now();jump(time)
  cancelAnimationFrame(frame);frame=requestAnimationFrame(step)
 }
 function pause(){
  playing=false;cancelAnimationFrame(frame);audio?.pause();update()
 }
 function step(now){
  if(!playing)return
  const previous=time
  if(useAudio&&audio.ended)useAudio=false
  time=useAudio&&!waiting?Math.max(0,audio.currentTime-offset):time+Math.max(0,now-last)/1000*Number(speed.value)
  if(useAudio&&waiting&&time+offset>=0){waiting=false;audio.play().catch(failed)}
  last=now
  if(time<previous-.02||time-previous>.2)locate()
  let sounds=0
  while(cursor<notes.length&&notes[cursor].time<=time){
   const note=notes[cursor++]
   if(!/guide|damage|fake/i.test(note.type)&&sounds++<5)hit(note.type)
  }
  if(time>=duration){time=duration;pause();return}
  update();frame=requestAnimationFrame(step)
 }
 function onPlay(){
  if(playing)return
  unlock();useAudio=true;waiting=false;playing=true;last=performance.now()
  time=Math.max(0,audio.currentTime-offset);locate();frame=requestAnimationFrame(step)
 }
 function onPause(){if(!audio.ended&&!waiting&&!audio.error&&playing&&audio.paused)pause()}
 function onSeek(){if(!waiting&&useAudio){time=Math.max(0,audio.currentTime-offset);locate();update()}}
 function onError(){useAudio=false;last=performance.now()}
 const events={play:onPlay,pause:onPause,seeked:onSeek,error:onError}
 for(const [k,f] of Object.entries(events))audio?.addEventListener(k,f)
 seek.oninput=()=>jump(+seek.value)
 if(session.time!=null){time=session.time;waiting=session.waiting;useAudio=session.useAudio&&!audio?.error}
 if(audio&&!audio.paused&&useAudio)onPlay()
 else if(session.playing){
  playing=true;last=performance.now();locate();frame=requestAnimationFrame(step)
 }
 update()
 return {seek,pause,jump,update,position:()=>time,close(switching){
  Object.assign(session,{time,playing,waiting,useAudio})
  for(const [k,f] of Object.entries(events))audio?.removeEventListener(k,f)
  cancelAnimationFrame(frame);playing=false
  if(audio&&!switching){audio.pause();audio.playbackRate=1}
 }}
}
function player(parent,chart,audio,session){
 const view=make('div','sb-view'),canvas=make('canvas'),tools=make('div','sb-actions')
 canvas.setAttribute('aria-label','Chart preview. Drag vertically to seek.')
 const mirror=btn('Mirror',()=>{change('mirror',prefs.mirror==='On'?'Off':'On');clock.update()})
 const span=select(make('select'),settings[4][2].map(k=>[k,k+' s']),prefs.window)
 span.setAttribute('aria-label','Seconds on screen');span.onchange=()=>{change('window',span.value);clock.update()}
 const mode=btn('3D',()=>{change('mode',prefs.mode==='3D'?'2D':'3D');clock.update()})
 mode.setAttribute('aria-label','3D preview')
 tools.append(mode,mirror,span)
 if(view.requestFullscreen)tools.append(btn('Fullscreen',()=>document.fullscreenElement?document.exitFullscreen():view.requestFullscreen().catch(()=>{})))
 const info=noteBox();view.append(canvas,info,tools);parent.append(view)
 const clock=transport(tools,chart,audio,session,t=>{
  mode.setAttribute('aria-pressed',String(prefs.mode==='3D'))
  paint(canvas,chart,t,Number(span.value),false)
  mirror.setAttribute('aria-pressed',String(prefs.mirror==='On'))
 })
 tools.before(clock.seek)
 let drag
 canvas.onpointerdown=e=>{clock.pause();drag=[e.clientY,clock.position(),e.clientX];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag&&Math.abs(e.clientY-drag[0])>4)clock.jump(drag[1]+(e.clientY-drag[0])*Number(span.value)/canvas.clientHeight)}
 canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[2],e.clientY-drag[0])<6)inspectNote(canvas,e,info)}
 canvas.onlostpointercapture=()=>drag=null
 const resize=new ResizeObserver(clock.update);resize.observe(canvas)
 return switching=>{clock.close(switching);resize.disconnect()}
}
`
