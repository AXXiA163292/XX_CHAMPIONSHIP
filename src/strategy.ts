export const strategyScript=String.raw`
const strategyBase='https://raw.githubusercontent.com/Sbotga/strategies/refs/heads/main/'
const strategyCache=new Map()
async function guideFile(path){
 if(!strategyCache.has(path))strategyCache.set(path,fetch(strategyBase+path,{signal:AbortSignal.timeout(6000)}).then(r=>{if(!r.ok)throw Error('Guide unavailable');return r.json()}).catch(error=>{strategyCache.delete(path);throw error}))
 return strategyCache.get(path)
}
function stratModel(objects){
 const notes=[],holds=[]
 let last=0
 function note(n){
  if(!Number.isFinite(n.beat)||!Number.isFinite(n.lane))return
  const p={x:Math.max(0,Math.min(12,n.lane+6)),y:n.beat,size:n.size||.5,ease:n.ease,critical:n.critical,direction:n.direction,hidden:n.type==='invisible'||n.judgeType==='none'}
  if(!p.hidden&&p.y>=0)notes.push(p)
  last=Math.max(last,p.y)
  return p
 }
 for(const obj of objects){
  if(Array.isArray(obj.connections)){
   const points=obj.connections.filter(p=>p.type!=='attach').map(note).filter(Boolean)
   if(points.length>=2){
    holds.push(points)
    // An attached tick lies on the eased connector and does not bend it.
    let i=1
    for(const tick of obj.connections){
     if(tick.type!=='attach'||!Number.isFinite(tick.beat))continue
     while(i<points.length&&points[i].y<tick.beat)i++
     if(i===points.length)break
     const a=points[i-1],b=points[i],t=(tick.beat-a.y)/(b.y-a.y)
     if(t>=0&&t<=1)notes.push({x:stratCurve(a,b,t),y:tick.beat,size:stratSample(a,b,t).size,critical:tick.critical})
    }
   }
  }else if(obj.type==='single'||obj.type==='trace')note(obj)
 }
 if(!notes.length&&!holds.length)throw Error('No playable notes found. You can still attach an image.')
 return {notes,holds,last}
}
function stratCurve(a,b,t){
 const ease=String(a.ease||'').toLowerCase().replace(/[^a-z]/g,'')
 const k=ease==='outin'||ease==='easeoutin'?(t<.5?2*t*(1-t):.5+2*(t-.5)**2):ease==='in'||ease==='easein'?t*t:ease==='out'||ease==='easeout'?1-(1-t)**2:ease==='inout'||ease==='easeinout'?(t<.5?2*t*t:1-2*(1-t)**2):t
 return a.x+(b.x-a.x)*k
}
function stratSample(a,b,t,offset=0){
 const size=stratCurve({x:a.size,ease:a.ease},{x:b.size},t)
 const x=stratCurve(a,b,t)+offset*Math.max(0,size-.25)
 return {x:Math.min(12,Math.max(0,x)),size,y:a.y+(b.y-a.y)*t}
}
function stratInk(mode,k){
 const colors=['#9320ed','#003aff','#139bff','#66caff','#b5eaff','#ff429a','#fa1616','#ff7917','#ffab60','#ffdab1']
 return mode==='colors'?colors[k]:k<5?colors[1]:colors[6]
}
function patternBounds(a,b,holds,whole){
 let lo=Math.min(a,b),hi=Math.max(a,b)
 if(whole){
  const spans=holds.map(h=>[h[0].y,h.at(-1).y]).sort((a,b)=>a[0]-b[0])
  const merged=[]
  for(const [x,y] of spans){
   const last=merged.at(-1)
   if(last&&x<last[1])last[1]=Math.max(y,last[1])
   else merged.push([x,y])
  }
  for(const [x,y] of merged)if(x<hi&&y>lo){lo=Math.min(lo,x);hi=Math.max(hi,y)}
 }
 return [Math.max(0,lo),hi]
}
function pickPattern(root,render,holds,last,accept){
 const box=make('div','xx-crop'),track=make('div'),cue=make('div'),hint=make('small'),bar=make('div','xx-strat-bar')
 const whole=make('input'),label=make('label'),jump=make('input')
 whole.type='checkbox';whole.checked=true;label.append(whole,document.createTextNode('Keep holds whole'))
 jump.type='number';jump.min='1';jump.max=String(1+Math.floor(last/4));jump.value='1';jump.setAttribute('aria-label','Go to measure')
 const pages=Math.max(1,Math.ceil(last/16)),tiles=new Map()
 let tile=560,points=[],range
 track.style.position='relative';box.append(track)
 cue.style.cssText='position:absolute;inset-inline:0;pointer-events:none;background:#ffb6d84a;border-block:2px solid #fff;z-index:1'
 track.append(cue)
 function highlight(){
  cue.hidden=!points.length;use.disabled=points.length!==2||points[0]===points[1]
  hint.textContent='Scroll up and tap the two ends of the passage.'
  if(!points.length)return
  range=patternBounds(points[0],points.at(-1),holds,whole.checked&&points.length===2)
  cue.style.bottom=(range[0]+.5)*tile/16+'px'
  cue.style.height=Math.max(2,(range[1]-range[0])*tile/16)+'px'
  hint.textContent=use.disabled?'Beat '+points[0]+' selected. Tap the other end.':'Beats '+range.map(x=>+x.toFixed(3)).join(' to ')
 }
 function visible(){
  const bottom=Math.max(0,Math.floor((box.scrollHeight-box.scrollTop-box.clientHeight)/tile)-1)
  const end=Math.min(pages,bottom+4+Math.ceil(box.clientHeight/tile))
  for(const [k,c] of tiles)if(k<bottom||k>=end){c.remove();tiles.delete(k)}
  for(let i=bottom;i<end;i++)if(!tiles.has(i)){
   const canvas=render(i*16,16,0)
   canvas.style.cssText='position:absolute;left:0;width:100%;height:'+tile+'px;bottom:'+(i+.5/16)*tile+'px'
   tiles.set(i,canvas);track.append(canvas)
  }
 }
 function size(){
  const prev=(box.scrollHeight-box.scrollTop-box.clientHeight)/tile
  tile=box.clientWidth*560/380
  if(!tile)return
  track.style.height=(pages+1/16)*tile+'px'
  for(const c of tiles.values())c.remove()
  tiles.clear()
  box.scrollTop=box.scrollHeight-box.clientHeight-Math.max(0,prev)*tile
  visible();highlight()
 }
 box.onscroll=visible
 track.onclick=e=>{
  const beat=Math.min(last,Math.max(0,Math.round(((track.getBoundingClientRect().bottom-e.clientY)*16/tile-.5)*8)/8))
  if(points.length===2)points=[]
  points.push(beat);highlight()
 }
 whole.onchange=highlight
 jump.onchange=()=>{box.scrollTop=box.scrollHeight-box.clientHeight-(Math.max(1,+jump.value)-1)*tile/4;visible()}
 const use=btn('Add chart crop',()=>{
  const [a,b]=range
  use.disabled=true
  render(a,b-a,24).toBlob(blob=>{
   if(blob){accept(new File([blob],'chart.png',{type:'image/png'}),a);resize.disconnect();root.replaceChildren()}
   else{use.disabled=false;hint.textContent='Choose a shorter section.'}
  },'image/png')
 })
 bar.append(make('span','','Measure'),jump,btn('Reset',()=>{points=[];highlight()}),use)
 root.replaceChildren(bar,label,hint,box)
 const resize=new ResizeObserver(size)
 resize.observe(box);size()
 root.closest('dialog')?.addEventListener('close',()=>resize.disconnect(),{once:true})
}
async function strategyBoard(root,path,drawing,edit,start,crop){
 root.textContent='Loading chart…'
 const [converter,res]=await Promise.all([import('/chart-converter/converter.mjs?v=strategy3'),fetch(path+'&downloadChart=1')])
 if(!res.ok)throw Error('Chart unavailable. You can attach your own image.')
 const raw=await converter.convert(await res.arrayBuffer(),'usc',{strategyPreview:true})
 const revision=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('')
 if(!edit&&drawing.revision!==revision)throw Error('This strategy belongs to an earlier chart version.')
 const {notes,holds,last}=stratModel(JSON.parse(new TextDecoder().decode(raw)).usc.objects)
 const display=make('select'),finger=make('select'),edge=make('select')
 display.setAttribute('aria-label','Finger notation')
 for(const [key,label] of [['numbers','Numbers · 2 colors'],['dots','Dots · 2 colors'],['colors','Dots · 10 colors']])display.add(new Option(label,key))
 display.value=drawing.mode||'dots'
 if(edit&&!drawing.mode)display.value=drawing.mode='numbers'
 const ink=k=>stratInk(display.value,k)
 const marks=drawing.marks,canvas=make('canvas'),bar=make('div','xx-strat-bar'),tools=make('div','xx-strat-bar'),status=make('small')
 canvas.width=760;canvas.height=1220;canvas.className='xx-strat-canvas'
 let ctx=canvas.getContext('2d');ctx.scale(2,2)
 let color=1,mode='Dot',pending=null,first=0,spanBeats=16,pad=25
 const jump=make('input'),prev=btn('‹',()=>go(first/4-3)),next=btn('›',()=>go(first/4+5))
 jump.type='number';jump.min='1';jump.max=String(1+Math.floor(last/4));jump.setAttribute('aria-label','Starting measure')
 jump.onchange=()=>go(Number(jump.value))
 bar.append(prev,make('span','','Measure'),jump,next)
 const X=x=>40+27*x,Y=y=>pad+35*(spanBeats-y+first)
 function line(a,b,c,width){
  ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
 }
 function dot(x,y,k){
  ctx.save()
  if(display.value==='numbers'){
   ctx.font='bold 22px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.shadowBlur=2;ctx.shadowColor='white';ctx.fillStyle=ink(k);ctx.fillText(String(k%5+1),X(x),Y(y))
  }else line([X(x),Y(y)-4],[X(x),Y(y)+4],ink(k)+'da',12)
  ctx.restore()
 }
 function hold(points,k,from=points[0].y,to=points.at(-1).y,left=0,right=left){
  const trace=k!==undefined,route=[],back=[]
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],lo=Math.max(first,from,a.y),hi=Math.min(first+spanBeats,to,b.y)
   if(hi<=lo)continue
   const steps=Math.ceil((hi-lo)*16)
   for(let j=0;j<=steps;j++){
    const y=lo+(hi-lo)*j/steps
    const p=stratSample(a,b,(y-a.y)/(b.y-a.y),left+(right-left)*(y-from)/(to-from))
    route.push([X(trace?p.x:p.x-p.size),Y(y)])
    if(!trace)back.push([X(p.x+p.size),Y(y)])
   }
  }
  if(!route.length)return
  ctx.beginPath();ctx.moveTo(...route[0])
  for(const p of route)ctx.lineTo(...p)
  if(trace){
   ctx.lineJoin='round';ctx.lineWidth=9;ctx.strokeStyle=ink(k)+'a8';ctx.stroke()
   if(from>=first)dot((route[0][0]-40)/27,from,k)
   if(to<=first+spanBeats)dot((route.at(-1)[0]-40)/27,to,k)
  }else{
   for(const p of back.reverse())ctx.lineTo(...p)
   ctx.closePath();ctx.fillStyle=points[0].critical?'#ffe9a8cd':'#afffe6cd';ctx.fill()
  }
 }
 function paint(){
  ctx.fillStyle='#717175';ctx.fillRect(0,0,380,35*spanBeats+2*pad);ctx.font='bold 11px sans-serif';ctx.lineCap='round'
  for(let i=0;i<=12;i++)line([X(i),pad],[X(i),pad+35*spanBeats],'#ababaf',1)
  for(let i=Math.ceil(first);i<=first+spanBeats;i++){
   line([40,Y(i)],[364,Y(i)],i%4?'#ababaf':'#eeeeee',1)
   if(i%4===0){ctx.fillStyle='#ddd';ctx.fillText(String(i/4+1),6,Y(i)+4)}
  }
  ctx.save();ctx.beginPath();ctx.rect(28,0,350,spanBeats*35+2*pad);ctx.clip()
  for(const h of holds)hold(h)
  for(const p of notes)if(p.y>=first-(pad?0:.5)&&p.y<=first+spanBeats+(pad?0:.5)){
   ctx.fillStyle=p.critical?'#ffe478':p.direction?'#f6a0d4':'#c6f6ed'
   ctx.fillRect(X(p.x)-p.size*27+1,Y(p.y)-3,p.size*54-2,6)
   if(p.direction)ctx.fillText(p.direction==='left'?'↖':p.direction==='right'?'↗':'↑',X(p.x)-4,Y(p.y)-6)
  }
  for(const [type,id,x,y,u,v,w] of marks){
   const k=drawing.mode?id:[1,6,2,7,3,8][id]
   if(type==='hold'){if(holds[x])hold(holds[x],k,y,u,v,w);continue}
   if(type==='line')line([X(x),Y(y)],[X(u),Y(v)],ink(k)+'ac',7)
   dot(x,y,k);if(type==='line')dot(u,v,k)
  }
  if(pending)dot(pending[0],pending[1],color)
  ctx.restore()
 }
 function go(m){
  first=(Math.max(1,Math.min(Math.floor(m)||1,Number(jump.max)))-1)*4
  jump.value=String(first/4+1);prev.disabled=first===0;next.disabled=first+16>=last;paint()
 }
 if(crop){
  const render=(a,beats,padding)=>{
   first=a;spanBeats=beats;pad=padding
   const c=make('canvas'),height=beats*35+2*pad,scale=Math.min(2,8192/height)
   c.width=Math.ceil(380*scale);c.height=Math.ceil(height*scale)
   ctx=c.getContext('2d');ctx.scale(scale,scale);paint()
   return c
  }
  pickPattern(root,render,holds,last,crop);return
 }
 tools.append(display)
 function fingers(){
  finger.replaceChildren()
  const simple=display.value==='dots'
  for(let i=0;i<10;i++){
   if(simple&&i%5!==1)continue
   const name=(i<5?'Left':'Right')+(simple?'':' '+(i%5+1)+' · '+['Thumb','Index','Middle','Ring','Little'][i%5])
   finger.add(new Option(name,String(i)))
  }
  if(simple)color=color<5?1:6
  finger.value=String(color);finger.style.borderLeft='12px solid '+ink(color)
 }
 display.onchange=()=>{if(edit){drawing.mode=display.value;fingers()}paint()}
 if(edit){
  const tool=make('select')
  tool.setAttribute('aria-label','Drawing tool');finger.setAttribute('aria-label','Hand or finger');edge.setAttribute('aria-label','Hold position')
  for(const t of ['Dot','Line','Follow hold','Hold section'])tool.add(new Option(t,t))
  for(const t of ['Center','Left edge','Right edge','At touch'])edge.add(new Option(t,t))
  fingers()
  function hint(){
   edge.hidden=mode==='Line'||mode==='Dot'
   status.textContent=mode==='Line'?'Select two notes. You can change pages between taps.':mode==='Dot'?'Tap a note to mark it.':mode==='Follow hold'?'Tap a slide to trace its entire path.':'Tap twice on the same hold to trace part of it. You can change pages or edges between taps.'
  }
  tool.onchange=()=>{mode=tool.value;pending=null;hint();paint()}
  finger.onchange=()=>{color=Number(finger.value);fingers();paint()}
  tools.append(tool,finger,edge,btn('Undo',()=>{if(pending)pending=null;else marks.pop();hint();paint()}))
  canvas.onclick=e=>{
   const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*380/r.width,y=(e.clientY-r.top)*610/r.height
   let nearest=null,best=Infinity,hit
   const slide=mode.includes("hold")||mode==="Hold section",lane=(x-40)/27
   function test(p,id){
    const dx=Math.abs(X(p.x)-x),dy=Math.abs(Y(p.y)-y)
    const dist=Math.hypot(Math.max(0,dx-p.size*27),dy)+dx*.06
    if(dist<best&&dist<19){nearest=id;hit=p;best=dist}
   }
   if(slide){
    const beat=first+(585-y)/35
    holds.forEach((h,index)=>{
     if(pending&&pending[2]!==index)return
     for(let i=1;i<h.length;i++){
      const a=h[i-1],b=h[i],t=Math.min(1,Math.max(0,(beat-a.y)/(b.y-a.y||1)))
      test(stratSample(a,b,t),index)
     }
    })
   }else for(const p of notes)test(p,p)
   if(nearest===null){status.textContent='Tap closer to a '+(slide?'slide.':'note.');return}
   hint()
   if(slide){
    const h=holds[nearest],offset=[0,-1,1,Math.max(-1,Math.min(1,(lane-hit.x)/Math.max(.25,hit.size-.25)))][edge.selectedIndex]
    const pos=[hit.x+offset*Math.max(0,hit.size-.25),Math.max(0,hit.y),nearest,offset]
    if(mode==='Follow hold')marks.push(['hold',color,nearest,Math.max(0,h[0].y),h.at(-1).y,offset,offset])
    else if(!pending){pending=pos;status.textContent='Tap the other end on this hold.'}
    else if(pending[1]!==pos[1]){
     const [a,b]=pending[1]<pos[1]?[pending,pos]:[pos,pending]
     marks.push(['hold',color,nearest,a[1],b[1],a[3],b[3]]);pending=null
    }
    paint();return
   }
   const span=Math.max(0,nearest.size-.25)
   nearest={x:Math.max(0,Math.min(12,nearest.x+Math.max(-span,Math.min(span,lane-nearest.x)))),y:nearest.y}
   if(mode==='Dot')marks.push(['dot',color,nearest.x,nearest.y])
   else if(!pending){pending=[nearest.x,nearest.y];status.textContent='Choose the second note.'}
   else{marks.push(['line',color,...pending,nearest.x,nearest.y]);pending=null}
   paint()
  }
  hint()
 }
 drawing.revision=revision
 root.replaceChildren(bar,tools,status,canvas)
 // Combo-only sections can start far into a chart. Open on the first marked page.
 let firstMark=Infinity
 for(const mark of marks){
  const beat=mark[0]==='hold'?(mark[3]??holds[mark[2]]?.[0]?.y):mark[0]==='line'?Math.min(mark[3],mark[5]):mark[3]
  if(Number.isFinite(beat))firstMark=Math.min(firstMark,beat)
 }
 go(start||(Number.isFinite(firstMark)?Math.floor(firstMark/4)+1:1))
}
async function stratRequest(path,options){
 const r=await fetch(path,{cache:'no-store',...options})
 const value=await r.json()
 if(!r.ok)throw Error(value.error||'Strategy unavailable.')
 return value
}
function patternKey(p){return (p.image||[p.title,p.explanation].join(' · ')).slice(0,2048)}
async function patternChoices(api){
 return (await stratRequest(api.replace('/api/strategies?','/api/patterns?'))).entries
}
function strategyForm(apiPath,chartPath,part,refresh){
 const dialog=editorDialog('Add strategy'),form=make('form','xx-strat-form')
 dialog.append(form)
 function field(label,tag='input',type='text'){
  const wrap=make('label','',label),input=make(tag)
  if(tag==='input')input.type=type
  wrap.append(input);form.append(wrap);return input
 }
 const scope=field('Scope','select')
 scope.add(new Option('Full chart','full'));scope.add(new Option('Section','section'))
 const section=field('Section name'),ranges=[]
 for(const key of ['Measures','Combo']){
  const pair=make('div','xx-strat-bar')
  for(const label of ['From','To']){
   const input=field(key+' · '+label,'input','number');input.min='0';pair.append(input.parentElement);ranges.push(input)
  }
  form.append(pair)
 }
 section.maxLength=64
 if(part.section){
  scope.value='section';section.value=part.section
  ;[...(part.measures||['','']),...(part.combo||['',''])].forEach((v,i)=>ranges[i].value=v)
 }
 scope.onchange=()=>{
  const full=scope.value==='full'
  section.parentElement.hidden=full;section.required=!full
  for(const input of ranges){input.parentElement.parentElement.hidden=full;input.disabled=full}
 }
 scope.onchange()
 const title=field('Strategy title'),fingers=field('Fingers','input','number'),description=field('Instructions','textarea')
 title.required=true;title.maxLength=72;fingers.min='1';fingers.max='10';fingers.value='2';description.maxLength=3000;description.rows=3
 const reference=field('Pattern reference','select'),sample=make('div')
 reference.add(new Option('None',''));form.append(sample)
 patternChoices(apiPath).then(entries=>{
  if(!entries.length){reference.parentElement.hidden=true;return}
  entries.forEach((entry,i)=>reference.add(new Option((i+1)+' · '+(entry.title||entry.explanation||'Chart image').slice(0,85),patternKey(entry))))
  reference.onchange=()=>{
   sample.replaceChildren()
   if(reference.selectedIndex>0)sample.append(patternCard(entries[reference.selectedIndex-1]))
  }
 }).catch(()=>{sample.textContent='Pattern references unavailable.'})
 const media=field('Illustration','select')
 for(const [k,v] of [['none','Text only'],['draw','Draw on chart'],['file','Attach image']])media.add(new Option(v,k))
 const file=field('PNG, JPEG or WebP up to 4 MB','input','file')
 file.accept='image/png,image/jpeg,image/webp'
 const board=make('div'),status=make('p','sb-prose'),save=make('button','button primary','Publish strategy')
 const drawing={marks:[]}
 let loaded=false
 media.onchange=async()=>{
  file.parentElement.hidden=media.value!=='file';board.hidden=media.value!=='draw'
  if(!board.hidden&&!loaded){
   loaded=true
   try{await strategyBoard(board,chartPath,drawing,true,Number(ranges[0].value))}
   catch(e){loaded=false;board.textContent=e.message}
  }
 }
 media.onchange()
 form.append(board,status,save)
 form.onsubmit=async e=>{
  e.preventDefault();save.disabled=true;status.textContent='Saving…'
  try{
   function range(i){
    const values=[ranges[i].value,ranges[i+1].value]
    if(scope.value==='full'||values.every(v=>v===''))return null
    if(values.includes(''))throw Error('Fill both ends of each range.')
    return values.map(Number)
   }
   const data={title:title.value,pattern:reference.value,description:description.value,section:scope.value==='section'?section.value:'',measures:range(0),combo:range(2),fingers:Number(fingers.value)}
   if(scope.value==='section'&&!data.section.trim())throw Error('Name this section.')
   if(media.value==='draw')data.drawing=drawing
   if(media.value==='file'){
    const f=file.files[0];if(!f||f.size>4096000)throw Error('Choose an image up to 4 MB.')
    data.image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read the file.'));reader.readAsDataURL(f)})
   }
   const result=await stratRequest(apiPath,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
   dialog.close();refresh(result.key)
  }catch(error){status.textContent=error.message;save.disabled=false}
 }
}
function strategyImage(url,title){
 const photo=make('img'),zoom=btn('',()=>window.xxOpenImageLightbox(url,title),'xx-guide-image')
 photo.loading='lazy';photo.alt=title;photo.src=url.href||url
 photo.onerror=()=>{zoom.textContent='Image unavailable'}
 zoom.append(photo);return zoom
}
function stratCaption(part){
 return [part.measures&&'Measures '+part.measures.join('–'),part.combo&&'Combo '+part.combo.join('–')].filter(Boolean).join(' · ')
}
function strategyView(host,s,source,d,row,onPublished){
 const root=make('div','xx-strat-view')
 host.replaceChildren(root)
 const base='?kind='+source+'&id='+encodeURIComponent(s.id)
 const apiPath='/api/strategies'+base+'&d='+d+'&row='+Number(row||s.row||2)
 const chartPath='/api/songs'+base+'&v=5&row='+Number(row||s.row||2)+'&chart='+d
 const library=source==='official'?guideFile('meta.json').then(m=>m.exists.map(String).includes(String(s.id))?guideFile(s.id+'/meta.json'):{}):Promise.resolve({})
 async function refresh(selected){
  if(selected)onPublished?.()
  root.textContent='Loading strategies…'
  const [ours,other]=await Promise.allSettled([(async()=>{
   const page=await stratRequest(apiPath)
   while(page.cursor){
    const more=await stratRequest(apiPath+'&cursor='+encodeURIComponent(page.cursor))
    page.items.push(...more.items);page.cursor=more.cursor
   }
   return page
  })(),library])
  if(!root.isConnected)return
  const info=other.value?.[names[d].toLowerCase()]||{}
  const parts=[{section:'',entries:[...(info.strats||[])]}]
  for(const [section,item] of Object.entries(info.sections||{})){
   parts.push({section,measures:item.start_measure!=null?[item.start_measure,item.end_measure]:null,combo:item.start_combo!=null?[item.start_combo,item.end_combo]:null,raw:item.raw,entries:[...(item.strategies||[])]})
  }
  let current=0
  for(const item of (ours.value?.items||[]).sort((a,b)=>b.created-a.created)){
   let part=parts.find(p=>p.section===item.section&&stratCaption(p)===stratCaption(item))
   if(!part){part={...item,entries:[]};parts.push(part)}
   part.entries.push({...item,local:true})
   if(item.key===selected)current=parts.indexOf(part)
  }
  if(!selected&&!parts[0].entries.length&&parts.length>1)current=1
  const selectPart=make('select'),bar=make('div','xx-strat-bar'),list=make('div')
  parts.forEach((p,i)=>selectPart.add(new Option((p.section||'Full chart')+' ('+p.entries.length+')',String(i))))
  selectPart.value=String(current);selectPart.setAttribute('aria-label','Strategy section')
  root.replaceChildren(bar,list);bar.append(selectPart)
  if(ours.value?.viewer)bar.append(btn('Add strategy',()=>strategyForm(apiPath,chartPath,parts[Number(selectPart.value)],refresh)))
  else if(ours.value)bar.append(make('small','','Sign in to add a strategy.'))
  if(ours.status==='rejected')root.append(make('p','',ours.reason.message),btn('Retry',()=>refresh()))
  if(other.status==='rejected')root.append(make('small','','Sbotga guides unavailable.'))
  function original(path,title){
   const url=new URL(s.id+'/'+path,strategyBase)
   return url.href.startsWith(strategyBase+s.id+'/')?strategyImage(url.href,title):make('span')
  }
  function show(){
   list.replaceChildren()
   const part=parts[Number(selectPart.value)]
   if(part.section)list.append(make('p','',stratCaption(part)))
   if(part.raw){const raw=make('details');raw.append(make('summary','','Original chart'),original(part.raw,part.section));list.append(raw)}
   if(!part.entries.length)list.append(make('p','sb-empty',parts.length>1?'No full chart strategy yet.':'No strategies yet for this difficulty.'))
   for(const entry of part.entries){
    const title=entry.title||'Full chart',card=make('article','xx-method')
    card.append(make('strong','',title),make('small','',[entry.local?'XX!':'Sbotga',entry.author,entry.fingers&&entry.fingers+' fingers'].filter(Boolean).join(' · ')))
    list.append(card)
    if(!entry.local){
     if(entry.description)card.append(make('p','sb-prose',entry.description))
     if(entry.path)card.append(original(entry.path,title))
     continue
    }
    const path=apiPath+'&key='+entry.key
    const open=btn('View strategy',async()=>{
     open.disabled=true
     try{
      const data=await stratRequest(path)
      open.remove()
      if(data.description)card.append(make('p','sb-prose',data.description))
      if(data.pattern){
       const box=make('div');card.append(make('strong','','Pattern reference'),box)
       patternChoices(apiPath).then(entries=>{
        const entry=entries.find(x=>patternKey(x)===data.pattern)
        if(entry)box.append(patternCard(entry))
        else box.textContent='This pattern has changed.'
       }).catch(()=>{box.textContent='Pattern unavailable.'})
      }
      if(data.image)card.append(strategyImage(data.image,title))
      if(data.drawing){
       const board=make('div');card.append(board)
       try{await strategyBoard(board,chartPath,data.drawing,false,data.measures?.[0])}catch(e){board.textContent=e.message}
      }
     }catch(e){open.disabled=false;open.textContent='Retry'}
    })
    card.append(open)
    if(entry.owner===ours.value?.viewer)card.append(btn('Delete',async()=>{
     if(!confirm('Delete this strategy?'))return
     try{await stratRequest(path,{method:'DELETE'});refresh()}catch(e){alert(e.message)}
    }))
    if(entry.key===selected)open.click()
   }
  }
  selectPart.onchange=show;show()
 }
 refresh()
}
async function strategyBrowser(controls,results,token,selected,source){
 const search=make('input'),grid=make('div','xx-guides')
 search.type='search';search.placeholder='Search songs or artists';search.setAttribute('aria-label',search.placeholder)
 controls.append(search)
 try{
  const catalog=await Promise.all(dataSources(source).map(async kind=>(await dataSongs(kind)).filter(s=>!s.hololive&&diffs(s).length).map(song=>({song,kind,index:window.xxSongSearch.index(song,[artist(song)])}))))
  if(token!==dataVersion)return
  const all=catalog.flat()
  const indexed=new Set(),existing=new Set()
  const has=item=>item.kind==='official'&&existing.has(String(item.song.id))||diffs(item.song).some(d=>indexed.has(item.kind+'/'+item.song.id+'/'+d))
  const jobs=dataSources(source).map(async kind=>{
   let cursor=''
   do{
    const batch=await stratRequest('/api/strategies?index=1&kind='+kind+(cursor?'&cursor='+encodeURIComponent(cursor):''))
    for(const entry of batch.available)indexed.add(kind+'/'+entry)
    cursor=batch.cursor
   }while(cursor&&token===dataVersion)
  })
  if(source!=='custom')jobs.push(guideFile('meta.json').then(m=>m.exists.forEach(id=>existing.add(String(id)))))
  Promise.allSettled(jobs).then(()=>{if(token===dataVersion&&!grid.querySelector('details[open]'))draw()})
  function draw(){
   grid.replaceChildren()
   const rows=all.map(item=>({...item,score:window.xxSongSearch.score(item.index,search.value)})).filter(item=>Number.isFinite(item.score)).sort((a,b)=>Number(String(b.song.id)===selected)-Number(String(a.song.id)===selected)||a.score-b.score||Number(has(b))-Number(has(a)))
   let limit=0
   function more(){
    const end=Math.min(limit+40,rows.length)
    for(const {song:s,kind} of rows.slice(limit,end)){
     const row=make('details','xx-guide'),heading=make('summary'),img=make('img'),body=make('div')
     img.loading='lazy';img.alt='';window.xxSongCover.set(img,s,kind,unknown)
     heading.append(img,make('strong','',window.xxSongTitles.pick(s)||s.displayTitle||s.id),make('small','',(kind==='custom'?'Custom':'Project SEKAI')+(has({song:s,kind})?' · Guide':'')))
     row.append(heading,body);grid.append(row)
     row.ontoggle=async()=>{
      if(!row.open||row.dataset.loaded)return
      row.dataset.loaded='1'
      const picker=make('div','sb-diffs'),guide=make('div')
      body.append(picker,guide)
      function choose(d){
       for(const b of picker.children)b.setAttribute('aria-pressed',String(b.dataset.d===d))
       strategyView(guide,s,kind,d,s.row,()=>{indexed.add(kind+'/'+s.id+'/'+d);const tag=heading.querySelector('small');if(tag&&!tag.textContent.endsWith(' · Guide'))tag.textContent+=' · Guide'})
      }
      const modes=diffs(s)
      const guides=kind==='official'&&existing.has(String(s.id))?await guideFile(s.id+'/meta.json').catch(()=>({})):{}
      const guided=d=>guides[names[d].toLowerCase()]||indexed.has(kind+'/'+s.id+'/'+d)
      for(const d of modes)picker.append(chip(btn(names[d]+' '+level(s,d)+(guided(d)?' •':''),()=>choose(d)),d))
      choose(modes.find(guided)||(modes.includes('ms')?'ms':modes[0]))
     }
     if(String(s.id)===selected)row.open=true
    }
    limit=end
    if(limit<rows.length){const next=btn('Show more',()=>{next.remove();more()});grid.append(next)}
   }
   more()
   if(!rows.length)grid.append(make('p','','No matching songs.'))
  }
  search.oninput=draw;results.replaceChildren(grid);draw();dataRenderedReady=true
 }catch{if(token===dataVersion)results.replaceChildren(btn('Retry loading strategies',()=>renderData()))}
}
`
export const strategyStyle=`
.xx-strat-form{display:grid;gap:12px;min-width:0}
.xx-strat-form label{display:grid;gap:5px;font-size:13px;font-weight:600;min-width:0}
.xx-strat-form [hidden]{display:none!important}
.xx-strat-form textarea,.xx-strat-form select,.xx-strat-form input{width:100%;min-width:0;box-sizing:border-box}
.xx-strat-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0}
.xx-strat-bar:empty{display:none}
.xx-strat-bar label,.xx-strat-bar select{flex:1;min-width:90px;max-width:100%}
.xx-strat-bar input[type=number]{width:72px}
.xx-strat-canvas{display:block;width:min(100%,440px);height:auto;margin:8px auto;border-radius:10px;touch-action:manipulation;cursor:crosshair}
.xx-strat-form button.primary{background:var(--accent);color:white}
.xx-strat-view .xx-method button{margin:4px 5px 0 0}
.xx-strat-view .sb-prose{white-space:pre-wrap;overflow-wrap:anywhere}
.xx-strat-view,.xx-method{min-width:0;overflow-wrap:anywhere}
.sb .xx-guide{border-bottom:1px solid var(--line);padding:5px 0}
.sb .xx-guide>summary{display:flex;align-items:center;gap:12px;cursor:pointer;min-height:54px}
.xx-guide>summary:after{content:'+';margin-left:auto;font-size:20px}
.xx-guide[open]>summary:after{content:'−'}
.xx-guide>summary img{width:46px;height:46px;border-radius:8px;object-fit:cover}
.xx-guide .sb-diffs{margin:10px 0}
.xx-method{background:var(--surface2);padding:12px;margin:10px 0;border-radius:12px}
.xx-method small{display:block;color:var(--muted);margin:5px 0}
.sb button.xx-guide-image{display:block;width:100%;margin-top:8px;padding:0;max-height:55vh;overflow:auto;background:transparent;cursor:zoom-in}
.xx-guide-image img{display:block;width:100%;height:auto}
#communityPage>.rank-tabs{display:flex;overflow:auto;gap:4px}
#communityPage>.rank-tabs button{flex:1 0 auto;padding:9px 7px;font-size:12px}
`

