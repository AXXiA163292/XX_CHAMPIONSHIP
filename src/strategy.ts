export const strategyScript=String.raw`
const strategyBase='https://raw.githubusercontent.com/Sbotga/strategies/refs/heads/main/'
const strategyCache=new Map()
async function guideFile(path){
 if(!strategyCache.has(path))strategyCache.set(path,fetch(strategyBase+path,{signal:AbortSignal.timeout(6000)}).then(r=>{if(!r.ok)throw Error('Guide unavailable');return r.json()}).catch(error=>{strategyCache.delete(path);throw error}))
 return strategyCache.get(path)
}
function stratModel(objects,clock=y=>y){
 const notes=[],holds=[],guides=[]
 let last=0
 function note(n,hold=false,critical=false,guide=false){
  if(!Number.isFinite(n.beat)||!Number.isFinite(n.lane))return
  const p={x:Math.max(0,Math.min(12,n.lane+6)),y:n.beat,size:n.size??.5,hold,trace:n.trace||n.type==='trace'||n.judgeType==='trace',tick:hold&&!['start','end'].includes(n.type),ease:n.ease,critical:critical||n.type==='end'&&!!n.critical||!hold&&!!n.critical,direction:n.direction,hidden:guide||n.type==='invisible'||n.judgeType==='none'||hold&&n.critical===null}
  if(!p.hidden&&p.y>=0&&(!p.tick||n.type==='tick'||n.judgeType==='tick'))notes.push(p)
  last=Math.max(last,p.y)
  return p
 }
 for(const obj of objects){
  if(Array.isArray(obj.midpoints)){
   const g=obj.midpoints.map(n=>note(n,false,false,true)).filter(Boolean).sort((a,b)=>a.y-b.y)
   if(g.length>1){g.guide=true;g.critical=obj.color==='yellow';g.fade=obj.fade;guides.push(g)}
  }else if(Array.isArray(obj.connections)){
   const points=obj.connections.filter(p=>p.type!=='attach').map(n=>note(n,true,!!obj.critical)).filter(Boolean).sort((a,b)=>a.y-b.y)
   if(points.length>=2){
    points.critical=!!obj.critical;points.playable=!points[0].hidden||!points.at(-1).hidden||obj.connections.some(n=>n.type==='attach'&&n.critical!==null&&n.judgeType!=='none'&&Math.abs(n.beat*2-Math.round(n.beat*2))<.00001);holds.push(points)
    // An attached tick lies on the eased connector and does not bend it.
    let i=1
    for(const tick of obj.connections){
     if(tick.type!=='attach'||tick.critical===null||tick.judgeType==='none'||!Number.isFinite(tick.beat)||Math.abs(tick.beat*2-Math.round(tick.beat*2))>1e-5)continue
     while(i<points.length&&points[i].y<tick.beat)i++
     if(i===points.length)break
     const a=points[i-1],b=points[i],t=(clock(tick.beat)-clock(a.y))/(clock(b.y)-clock(a.y))
     if(t>=0&&t<=1)notes.push({x:stratCurve(a,b,t),y:tick.beat,size:stratSample(a,b,t).size,tick:true,critical:!!obj.critical})
    }
   }
  }else if(obj.type==='single'||obj.type==='trace')note(obj)
 }
 if(!notes.length&&!holds.length)throw Error('No playable notes found. You can still attach an image.')
 notes.sort((a,b)=>Number(!!a.tick)-Number(!!b.tick)||a.y-b.y)
 return {notes,holds,guides,last}
}
function stratCurve(a,b,t){
 const ease=String(a.ease||'').toLowerCase().replace(/[^a-z]/g,'')
 if(['in','out','easein','easeout'].includes(ease)){
  if(t<=0||t>=1)return t<=0?a.x:b.x
  const reverse=ease.endsWith('out'),v=reverse?1-t:t
  const u=2*Math.sin(Math.asin(v)/3),q=u*u*(3-2*u)
  return a.x+(b.x-a.x)*(reverse?1-q:q)
 }
 const k=ease==='outin'||ease==='easeoutin'?(t<.5?2*t*(1-t):.5+2*(t-.5)**2) :ease==='inout'||ease==='easeinout'?(t<.5?2*t*t:1-2*(1-t)**2):t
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
function stratFinger(k,action){
 return action==='hand'?(k+5)%10:5*Math.floor(k/5)+(k+1)%5
}
function stratLane(p,lane,snap){
 const span=Math.max(0,p.size-.25)
 const x=Math.max(0,Math.min(12,p.x+Math.max(-span,Math.min(span,lane-p.x))))
 const step=snap===true ? .5 : Number(snap)
 if(!step)return x
 const min=Math.max(0,Math.ceil((p.x-p.size)/step)),max=Math.min(12/step,Math.floor((p.x+p.size)/step))
 return min<=max?Math.max(min,Math.min(max,Math.round(x/step)))*step:x
}
function stratStyle(drawing,i,override){
 const saved=drawing.styles?.[i]||drawing.mode||'dots'
 return saved==='dots'||!override||override==='original'?saved:override
}
function stratSymbol(style,k){
 return style==='letters'?'TIMRP'[k%5]:style==='numbers'?String(k%5+1):''
}
// Plan in time order. A slide occupies one finger through its release.
// Existing marks reserve their hands and are never replaced by Auto.
function stratAuto(notes,holds,clock,marks,step,detail,lo=0,hi=Infinity,guides=[]){
 const events=new Map(),usedHolds=new Set(),extra=[],styles=[],busy=[],lastHand=[null,null]
 const at=y=>{
  if(!events.has(y))events.set(y,{fixed:[],tasks:[]})
  return events.get(y)
 }
 for(const [type,k,x,y,u,v] of marks){
  if(type==='hold'){
   const h=holds[x]
   if(!h)continue
   usedHolds.add(x)
   at(y??h[0].y).fixed.push({k,x:h[0].x,end:u??h.at(-1).y})
  }else{
   at(y).fixed.push({k,x,end:y})
   if(type==='line')at(v).fixed.push({k,x:u,end:v})
  }
 }
 const singles=notes.filter(p=>!p.hold&&!p.tick&&p.y>=lo&&p.y<=hi&&!events.get(p.y)?.fixed.some(f=>Math.abs(p.x-f.x)<=p.size+.001)).sort((a,b)=>a.y-b.y||a.x-b.x)
 const chained=new Set(),rows=new Map()
 function guided(a,b){return guides.some(g=>{if(g[0].y>a.y+.001||g.at(-1).y<b.y-.001)return false;return [a,b].every(p=>{const i=g.findIndex(n=>n.y>=p.y);const q=i<=0?g[0]:stratSample(g[i-1],g[i],(clock(p.y)-clock(g[i-1].y))/(clock(g[i].y)-clock(g[i-1].y)||1));return Math.abs(q.x-p.x)<=q.size+p.size})})}
 for(const p of singles){if(!rows.has(p.y))rows.set(p.y,[]);rows.get(p.y).push(p)}
 for(let i=0;i<singles.length;i++){
  const p=singles[i]
  if(chained.has(p))continue
  const chain=[p];let tail=p,j=i+1
  while(!tail.direction){
   while(j<singles.length&&singles[j].y<=tail.y)j++
   if(j===singles.length)break
   const q=singles[j],dt=clock(q.y)-clock(tail.y)
   if(dt<=0||dt>.32||!rows.get(q.y).some(n=>n.trace&&!chained.has(n)))break
   const candidates=rows.get(q.y).filter(n=>n.trace&&!chained.has(n)&&(guided(tail,n)||dt<=.16&&Math.abs(n.x-tail.x)<=Math.min(3,tail.size+n.size+.5)))
   if(candidates.length!==1)break
   const next=candidates[0]
   if(rows.get(tail.y).filter(n=>(guided(n,next)||Math.abs(n.x-next.x)<=Math.min(3,n.size+next.size+.5))).length!==1)break
   chain.push(next);chained.add(next);tail=next
  }
  at(p.y).tasks.push({p,end:tail.y,chain})
 }
 holds.forEach((h,id)=>{
  if(h.playable===false||usedHolds.has(id)||h.at(-1).y<lo||h[0].y>hi)return
  const y=Math.max(lo,h[0].y),end=Math.min(hi,h.at(-1).y)
  let p=h[0]
  if(y>p.y){
   const i=h.findIndex(pt=>pt.y>=y),a=h[i-1],b=h[i]
   p=stratSample(a,b,(clock(y)-clock(a.y))/(clock(b.y)-clock(a.y)||1))
  }
  at(y).tasks.push({p,id,end})
 })
 const ordered=[...events].sort((a,b)=>a[0]-b[0])
 function nextEvent(end){let l=0,r=ordered.length;while(l<r){const m=(l+r)>>1;if(ordered[m][0]<=end)l=m+1;else r=m}const next=ordered[l];return next&&clock(next[0])-clock(end)<=.16?next:null}
 let skipped=0
 for(const [y,{fixed,tasks}] of ordered){
  for(let i=busy.length-1;i>=0;i--)if(busy[i].end<y)busy.splice(i,1)
  busy.push(...fixed)
  const time=clock(y)
  for(const f of fixed)lastHand[+(f.k>=5)]={x:f.x,time}
  const group=tasks.filter(({p,id})=>!fixed.some(f=>Math.abs(p.x-f.x)<=p.size+.001)&&!(id==null&&p.trace&&busy.some(f=>{if(f.id==null||f.end<y)return false;const h=holds[f.id],j=h.findIndex(n=>n.y>=y);const q=j<=0?h[0]:stratSample(h[j-1],h[j],(clock(y)-clock(h[j-1].y))/(clock(h[j].y)-clock(h[j-1].y)||1));return Math.abs(q.x-p.x)<=p.size-.05}))).sort((a,b)=>a.p.x-b.p.x)
  if(!group.length)continue
  const available=[0,5].map(base=>[1,2,3,4,0].map(k=>base+k).filter(k=>!busy.some(f=>f.k===k)))
  const n=Math.min(group.length,available[0].length+available[1].length)
  skipped+=group.length-n
  // Prefer one finger per hand, then choose a split with little travel.
  let split=0,best=Infinity
  for(let left=Math.max(0,n-available[1].length);left<=Math.min(n,available[0].length);left++){
   let cost=0
   for(let i=0;i<n;i++){
    const hand=+(i>=left),x=group[i].p.x,prev=lastHand[hand]
    const other=lastHand[1-hand]
    if(group.length===1&&group[i].id==null&&group[i].chain?.length===1){const next=nextEvent(y),after=next&&nextEvent(next[0]);const q=next?.[1].tasks,r=after?.[1].tasks;if(q?.length===1&&r?.length===1&&q[0].id==null&&r[0].id==null&&Math.abs(r[0].p.x-x)<=.75&&Math.abs(q[0].p.x-x)>=1&&Math.abs(q[0].p.x-x)<=4&&hand!==+(x>q[0].p.x))cost+=25}
    if(group.length===1&&group[i].id==null&&group[i].chain?.length===1&&prev&&(!other||prev.time>other.time)&&time-prev.time<.19&&Math.abs(x-prev.x)>=1&&Math.abs(x-prev.x)<=4){const next=nextEvent(y);if(next?.[1].tasks.some(t=>t.id==null&&Math.abs(t.p.x-prev.x)<=.75)||other&&Math.abs(x-other.x)<=.75)cost+=22}
    cost+=Math.abs(x-(hand?9:3))
    for(const f of busy){if(f.x==null)continue;const h=f.id!=null?holds[f.id]:null;let fx=f.x;if(h){const j=h.findIndex(p=>p.y>=y);if(j>0)fx=stratSample(h[j-1],h[j],(clock(y)-clock(h[j-1].y))/(clock(h[j].y)-clock(h[j-1].y)||1)).x}if((hand===1&&f.k<5&&x<fx-.25)||(hand===0&&f.k>=5&&x>fx+.25))cost+=30}
    const task=group[i],target=task.id!=null?holds[task.id].at(-1).x:task.chain?.at(-1).x??x
    cost+=.65*Math.abs(target-(hand?9:3))
    const next=nextEvent(task.end)
    if(next){const follow=next[1].tasks.filter(t=>Math.abs(t.p.x-target)<=3);if(follow.length===1)cost+=.6*Math.abs(follow[0].p.x-(hand?9:3));if(task.id!=null&&next[0]-task.end<.001)for(const t of next[1].tasks){if(t.p.x>target+.5&&hand===1)cost+=18;if(t.p.x<target-.5&&hand===0)cost+=18}}
    if(task.id!=null){const ending=events.get(task.end);for(const t of ending?.tasks||[]){if(t===task)continue;if(t.p.x>target+.5&&hand===1)cost+=24;if(t.p.x<target-.5&&hand===0)cost+=24}}
    if(i===0||i===left){
     if(prev&&time>=prev.time)cost+=Math.max(0,1-(time-prev.time)/.22)*(8+Math.abs(x-prev.x)*1.2)
     if(available[hand].length<5)cost+=10
    }else cost+=10
   }
   if(cost<best){best=cost;split=left}
  }
  for(const hand of [0,1]){
   const batch=hand?group.slice(split,n):group.slice(0,split)
   if(!batch.length)continue
   const active=busy.filter(f=>+(f.k>=5)===hand&&f.end>y)
   const multi=active.length+batch.length>1
   if(multi)for(const f of active)if(f.index!=null)styles[f.index]=detail
   const ids=available[hand].slice(0,batch.length).sort((a,b)=>hand?a-b:b-a)
   batch.forEach(({p,id,end,chain},j)=>{
    const k=ids[j],index=extra.length
    if(id!=null&&end>y)extra.push(['hold',k,id,y,end,0,0])
    else if(chain?.length>1){
     for(let i=1;i<chain.length;i++){const a=chain[i-1],b=chain[i];extra.push(['line',k,stratLane(a,a.x,step),a.y,stratLane(b,b.x,step),b.y]);if(i<chain.length-1)styles.push(multi?detail:'dots')}
    }else extra.push(['dot',k,stratLane(p,p.x,step),y])
    styles.push(multi?detail:'dots')
    busy.push({k,end,index,x:p.x,id,chain})
    lastHand[hand]={x:id!=null?holds[id].at(-1).x:chain?.at(-1).x??p.x,time:clock(end)}
   })
  }
 }
 // Exchange hands at overlapping slide crossings rather than following crossed arms.
 const swaps=new Map()
 const position=(h,y)=>{
  const i=h.findIndex(p=>p.y>=y)
  if(i<=0)return h[0]
  const a=h[i-1],b=h[i]
  return stratSample(a,b,(clock(y)-clock(a.y))/(clock(b.y)-clock(a.y)||1))
 }
 const paths=extra.map((m,i)=>({m,i})).filter(({m})=>m[0]==='hold')
 for(let i=0;i<paths.length;i++)for(let j=i+1;j<paths.length;j++){
  const a=paths[i],b=paths[j],u=a.m,v=b.m
  if((u[1]<5)===(v[1]<5))continue
  const start=Math.max(u[3],v[3]),end=Math.min(u[4],v[4])
  if(end<=start)continue
  const h=holds[u[2]],g=holds[v[2]],diff=y=>position(h,y).x-position(g,y).x
  let prev=start
  const samples=Math.min(4096,Math.ceil((end-start)*96))
  for(let n=1;n<=samples;n++){
   const y=start+(end-start)*n/samples
   if(diff(prev)*diff(y)<0){
    let l=prev,r=y
    for(let k=0;k<24;k++){const m=(l+r)/2;if(diff(l)*diff(m)<=0)r=m;else l=m}
    const t=(l+r)/2
    if(t>start+.001&&t<end-.001){
     for(const [p,other] of [[a,b],[b,a]]){
      if(!swaps.has(p.i))swaps.set(p.i,[])
      swaps.get(p.i).push(t)
     }
    }
   }
   if(Math.abs(diff(y))>1e-7)prev=y
  }
 }
 const result=[],resultStyles=[]
 extra.forEach((m,i)=>{
  const cuts=[...new Set(swaps.get(i)||[])].sort((a,b)=>a-b)
  if(!cuts.length){result.push(m);resultStyles.push(styles[i]);return}
  let from=m[3],k=m[1]
  for(const to of [...cuts,m[4]]){
   result.push(['hold',k,m[2],from,to,0,0]);resultStyles.push(styles[i]);from=to;k=(k+5)%10
  }
 })
 return {marks:result,styles:resultStyles,skipped}
}
function stratClock(objects){
 const bpms=objects.filter(o=>Number.isFinite(o.beat)&&o.bpm>0).sort((a,b)=>a.beat-b.beat)
 let beat=0,t=0,bpm=bpms[0]?.bpm||150
 const segments=[{beat,t,bpm}]
 for(const o of bpms){
  if(o.beat<0)continue
  t+=(o.beat-beat)*60/bpm
  beat=o.beat;bpm=o.bpm;segments.push({beat,t,bpm})
 }
 const clock=y=>{
  let l=0,r=segments.length
  while(l+1<r){const i=(l+r)>>1;if(segments[i].beat<=y)l=i;else r=i}
  const seg=segments[l]
  return seg.t+(y-seg.beat)*60/seg.bpm
 }
 clock.beat=t=>{
  let l=0,r=segments.length
  while(l+1<r){const i=(l+r)>>1;if(segments[i].t<=t)l=i;else r=i}
  const seg=segments[l]
  return seg.beat+(t-seg.t)*seg.bpm/60
 }
 return clock
}
function stratTiming(bytes,events,last){
 const changes=new Map(),beats=events.slice().sort((a,b)=>a-b)
 const text=new TextDecoder().decode(bytes.slice(0,4096))
 if(/^\s*#/m.test(text)&&!text.includes('\0')){
  let offset=0
  for(const line of new TextDecoder().decode(bytes).split(/\r?\n/)){
   const shift=line.match(/^\s*#MEASUREBS\s+(\d+)/i),length=line.match(/^\s*#(\d{3})02\s*:\s*([\d.]+)/)
   if(shift)offset=+shift[1]
   if(length&&+length[2]>=.125&&+length[2]<=256)changes.set(offset+Number(length[1]),+length[2])
  }
 }
 const bars=[0]
 for(let width=4;bars.at(-1)<=last&&bars.length<100001;){
  width=changes.get(bars.length-1)||width;bars.push(bars.at(-1)+width)
 }
 function measure(beat){
  let l=0,r=bars.length
  while(l<r){const i=(l+r)>>1;if(bars[i]<=beat+.00001)l=i+1;else r=i}
  return Math.max(1,l)
 }
 const at=n=>beats[Math.max(0,n-1)]??last
 return {bars,beats,at,measure,range:combo=>combo.map(n=>measure(at(n)))}
}
async function stratLoad(path){
 const [converter,res]=await Promise.all([import('/chart-converter/converter.mjs?v=strategy4'),fetch(path+'&downloadChart=1')])
 if(!res.ok)throw Error('Chart unavailable.')
 const bytes=await res.arrayBuffer(),events=[]
 const raw=await converter.convert(bytes,'usc',{strategyPreview:true,events})
 const revision=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('')
 const objects=JSON.parse(new TextDecoder().decode(raw)).usc.objects,clock=stratClock(objects),model=stratModel(objects,clock)
 return {...model,clock,revision,timing:stratTiming(bytes,events,model.last)}
}
const stratAtlas=new Map()
function stratSprite(n){
 if(!stratAtlas.has(n))stratAtlas.set(n,new Promise((resolve,reject)=>{
  const img=new Image()
  img.crossOrigin='anonymous'
  img.onload=()=>resolve(img)
  img.onerror=()=>{stratAtlas.delete(n);reject(Error('Could not load note images.'))}
  img.src='https://raw.githubusercontent.com/Sbotga/pjsekai-scores/ac25d68610c1ff439c9644897a115279e0ca6d41/src/sekaiworld/scores/assets/notes_'+n+'.png'
 }))
 return stratAtlas.get(n)
}
function stratSprites(p){
 const flick=!!p.direction,trace=p.trace,traceFlick=flick&&!p.hold
 if(p.tick)return [p.critical?'long_among_crtcl':'long_among']
 const id=trace?(p.critical?5:traceFlick?6:4):p.critical?0:flick?3:p.hold?1:2
 const keys=[id,id+'_middle']
 if(trace)keys.push('friction_among_'+(p.critical?'crtcl':traceFlick?'flick':'long'))
 if(flick)keys.push('flick_arrow_'+(p.critical?'crtcl_':'')+'0'+Math.min(6,Math.max(1,Math.floor(p.size*2)))+(['left','right'].includes(p.direction)?'_diagonal':''))
 return keys
}
function stratNote(ctx,atlas,p,x,y){
 const ids=stratSprites(p),w=Math.max(9,p.size*54),img=atlas.get(ids[0])
 if(p.tick){ctx.drawImage(img,x-13.5,y-13.5,27,27);return}
 // Three-slice body. Strip the atlas gutter before stretching the middle.
 const h=27,cap=h*32/56,center=Math.max(1,w-cap-h/8),mid=atlas.get(ids[1])
 const sx=img.width/118,sy=img.height/62
 ctx.drawImage(img,3*sx,3*sy,32*sx,56*sy,x-center/2-cap,y-h/2,cap,h)
 ctx.drawImage(mid,0,mid.height*3/62,mid.width,mid.height*56/62,x-center/2-.5,y-h/2,center+1,h)
 ctx.drawImage(img,83*sx,3*sy,32*sx,56*sy,x+center/2,y-h/2,cap,h)
 if(p.trace)ctx.drawImage(atlas.get(ids[2]),x-h*.375,y-h*.375,h*.75,h*.75)
}
function stratArrow(ctx,atlas,p,x,y){
 const arrow=atlas.get(stratSprites(p).at(-1)),units=Math.min(6,Math.max(1,Math.floor(p.size*2)))
 const scale=Math.min(60.75*((units+.5)/3)**.75/arrow.width,40.5*((units+3)/3)**.75/arrow.height)
 const width=arrow.width*scale,height=arrow.height*scale
 ctx.save();ctx.translate(x+(p.direction==='right'?6.75:p.direction==='left'?-6.75:0),y+6.75)
 if(p.direction==='right')ctx.scale(-1,1)
 ctx.drawImage(arrow,-width/2,-height,width,height);ctx.restore()
}
function stratTicks(notes){
 const rows=new Map()
 for(const p of notes)rows.set(p.y,rows.get(p.y)||!(p.tick||p.trace))
 let next=Infinity
 return [...rows].sort((a,b)=>b[0]-a[0]).map(([beat,main])=>{
  if(!main)return [beat,'']
  const d=next-beat
  const gap=d>1||d>.5&&Math.floor(next)!==Math.floor(beat)?Math.floor(beat)+1-beat:d
  next=beat
  for(let n=1;n<=100;n++){
   const k=Math.round(n*gap)
   if(k&&Math.abs(k-n*gap)<.001)return [beat,(k===1?'':String(k))+'/'+n]
  }
  return [beat,'']
 })
}
function stratPointers(track,box,position,tap,g){
 let down,timer
 const ghost=make('div')
 ghost.style.cssText='position:absolute;pointer-events:none;transform-origin:0 50%;height:8px;border-radius:8px;opacity:.65;z-index:3'
 ghost.hidden=true;track.append(ghost)
 track.style.touchAction='none';track.style.userSelect='none'
 track.oncontextmenu=e=>e.preventDefault()
 function clear(){
  clearTimeout(timer);down=null;ghost.hidden=true
 }
 track.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  clear()
  const at=position(e),note=g.note(...at)
  track.setPointerCapture(e.pointerId)
  down={id:e.pointerId,x:e.clientX,y:e.clientY,top:box.scrollTop,at,note,mark:g.marked?.(...at)}
  timer=setTimeout(()=>{
   if(!down||down.drag)return
   down.used=true;tap(...at,'cycle')
  },480)
 }
 track.onpointermove=e=>{
  if(!down||e.pointerId!==down.id||down.used)return
  const dx=e.clientX-down.x,dy=e.clientY-down.y,len=Math.hypot(dx,dy)
  if(!down.drag&&len<8)return
  clearTimeout(timer);down.drag=true
  if(!down.note&&!down.mark){box.scrollTop=down.top-dy;return}
  if(down.mark){ghost.hidden=true;return}
  const r=track.getBoundingClientRect()
  ghost.hidden=false
  Object.assign(ghost.style,{left:(down.x-r.left)+'px',top:(down.y-r.top-4)+'px',width:len+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)',background:g.ink()})
 }
 track.onpointerup=e=>{
  if(!down||e.pointerId!==down.id)return
  const start=down;clear()
  if(start.used)return
  if(start.drag){
   if(start.mark)g.move?.(start.mark,...position(e),...start.at)
   else if(start.note)g.connect(start.note,g.note(...position(e)))
   return
  }
  tap(...start.at,'tap')
 }
 track.onlostpointercapture=track.onpointercancel=clear
}
function stratScroll(box,render,last,start,tap,axis,gestures){
 const track=make('div'),tiles=new Map()
 const pages=Math.max(1,Math.ceil((axis(last)+2)/16))
 let tile=0
 box.className='xx-crop'
 track.style.position='relative';box.append(track)
 function visible(){
  if(!tile)return
  const bottom=Math.max(0,Math.floor((box.scrollHeight-box.scrollTop-box.clientHeight)/tile)-1)
  const end=Math.min(pages,bottom+3+Math.ceil(box.clientHeight/tile))
  for(const [k,c] of tiles)if(k<bottom||k>=end){c.remove();tiles.delete(k)}
  for(let i=bottom;i<end;i++)if(!tiles.has(i)){
   const node=make('div'),c=tileAt(i)
   node.style.cssText='position:absolute;left:0;width:100%;height:'+tile+'px;bottom:'+(i+1/16)*tile+'px'
   c.style.cssText='display:block;width:100%;height:100%'
   node.append(c);track.append(node);tiles.set(i,node)
  }
 }
 function tileAt(i){
  const first=axis.beat(16*i)
  return render(first,axis.beat(16*i+16)-first,0,1.35)
 }
 function update(){
  for(const [i,node] of tiles)node.replaceChildren(tileAt(i))
 }
 function jump(beat){
  if(!tile){start=beat;return}
  box.scrollTop=box.scrollHeight-box.clientHeight-(Math.max(0,axis(beat)-1)+1)*tile/16;visible()
 }
 function size(){
  if(!box.clientWidth||!box.isConnected)return
  const prev=tile?axis.beat((box.scrollHeight-box.scrollTop-box.clientHeight)*16/tile):start
  tile=box.clientWidth*1024/380
  track.style.height=(pages+1/16)*tile+'px'
  for(const c of tiles.values())c.remove()
  tiles.clear();jump(prev);syncRail()
 }
 const rail=make('input')
 rail.type='range';rail.min='0';rail.max='1000';rail.step='1';rail.value='0'
 rail.setAttribute('aria-label','Chart scroll position')
 const shell=make('div')
 shell.style.cssText='display:flex;align-items:stretch;gap:4px;min-width:0'
 box.before(shell);shell.append(box,rail)
 box.style.cssText+=';flex:1;min-width:0'
 rail.style.cssText='writing-mode:vertical-lr;direction:rtl;width:24px;min-width:24px;flex:0 0 24px;margin:0;touch-action:none;accent-color:var(--accent,#a34c79)'
 function syncRail(){const max=box.scrollHeight-box.clientHeight;rail.value=String(max>0?Math.round((1-box.scrollTop/max)*1000):0);rail.disabled=max<=0}
 rail.oninput=()=>{box.scrollTop=(1-Number(rail.value)/1000)*Math.max(0,box.scrollHeight-box.clientHeight);visible()}
 box.onscroll=()=>{visible();syncRail()}
 const position=e=>{
  const r=track.getBoundingClientRect()
  return [(e.clientX-r.left)*380/r.width,Math.max(0,Math.min(last,axis.beat((r.bottom-e.clientY)*16/tile-1)))]
 }
 if(gestures)stratPointers(track,box,position,tap,gestures)
 else track.onclick=e=>tap(...position(e))
 const resize=new ResizeObserver(size)
 resize.observe(box);size()
 box.closest('dialog')?.addEventListener('close',()=>resize.disconnect(),{once:true})
 return {track,update,jump,close:()=>resize.disconnect()}
}
function pickPattern(root,render,holds,last,accept,timing,axis){
 const box=make('div'),cue=make('div'),bar=make('div','xx-strat-bar')
 const whole=make('input'),label=make('label'),jump=make('input')
 whole.type='checkbox';whole.checked=true;label.append(whole,document.createTextNode('Whole holds'))
 jump.type='number';jump.min='1';jump.max=String(timing.beats.length);jump.placeholder='Combo';jump.setAttribute('aria-label','Go to combo')
 let points=[],range
 cue.style.cssText='position:absolute;inset-inline:0;pointer-events:none;background:#ffb6d84a;border-block:2px solid #fff;z-index:1'
 function highlight(){
  cue.hidden=!points.length;use.disabled=points.length!==2||points[0]===points[1]
  use.textContent='Add crop'
  if(!points.length)return
  range=patternBounds(points[0],points.at(-1),holds,whole.checked&&points.length===2)
  const total=Math.max(1,Math.ceil((axis(last)+2)/16))*16+1
  cue.style.bottom=(axis(range[0])+1)*100/total+'%'
  cue.style.height='max(3px,'+(axis(range[1])-axis(range[0]))*100/total+'%)'
  use.textContent=use.disabled?'End point':'Add crop'
 }
 whole.onchange=highlight
 jump.onchange=()=>scroll.jump(timing.at(+jump.value))
 const use=btn('Add crop',()=>{
  const [a,b]=range
  use.disabled=true
  render(a,b-a,55).toBlob(blob=>{
   if(blob){accept(new File([blob],'chart.png',{type:'image/png'}),a);scroll.close();root.replaceChildren()}
   else{use.disabled=false;use.textContent='Retry'}
  },'image/png')
 })
 bar.append(label,btn('Reset',()=>{points=[];highlight()}),use)
 root.replaceChildren(bar,box)
 const scroll=stratScroll(box,render,last,0,(_,beat)=>{
  if(points.length===2)points=[]
  points.push(Math.round(beat*8)/8);highlight()
 },axis)
 scroll.track.append(cue);highlight()
}
async function strategyBoard(root,path,drawing,edit,start,crop,loaded,combo,info={}){
 root.textContent='Loading chart…'
 const {notes,holds,guides,last,revision,timing,clock}=await (loaded||stratLoad(path))
 if(!edit&&drawing.revision!==revision)throw Error('This strategy belongs to an earlier chart version.')
 const atlas=new Map()
 await Promise.all([...new Set(notes.flatMap(stratSprites))].map(async id=>atlas.set(id,await stratSprite(id))))
 const display=make('select'),finger=make('select'),edge=make('select')
 display.setAttribute('aria-label',edit?'Finger notation':'Multi-finger notation')
 const notation=[['numbers','Numbers'],['letters','Letters'],['colors','Dots · 10 colors']]
 display.add(edit?new Option('Dots · 2 colors','dots'):new Option('As drawn','original'))
 for(const [key,label] of notation)display.add(new Option(label,key))
 if(edit){
  drawing.mode??='dots'
  drawing.styles??=drawing.marks.map(()=>drawing.mode)
 }
 display.value=edit?drawing.mode:'original'
 const ink=(k,style=display.value)=>stratInk(style,k)
 const ticks=stratTicks(notes)
 const marks=drawing.marks,tools=make('div','xx-strat-bar')
 let ctx,color=1,mode='Dot',pending=null,first=0,spanBeats=16,pad=25
 const elapsed=y=>clock(y)*360*27/16
 const axis=y=>elapsed(y)/64
 axis.beat=u=>clock.beat(u*64*16/27/360)
 const X=x=>40+27*x,Y=y=>pad+elapsed(first+spanBeats)-elapsed(y)
 function line(a,b,c,width){
  ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
 }
 function dot(x,y,k,style=display.value){
  ctx.save()
  const symbol=stratSymbol(style,k)
  if(symbol){
   ctx.font='bold 29px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.shadowBlur=2;ctx.shadowColor='white';ctx.fillStyle=ink(k,style);ctx.fillText(symbol,X(x),Y(y))
  }else line([X(x),Y(y)-6],[X(x),Y(y)+6],ink(k,style)+'d5',14)
  ctx.restore()
 }
 function hold(points,k,from=points[0].y,to=points.at(-1).y,left=0,right=left,style){
  const trace=k!==undefined,route=[],back=[]
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],lo=Math.max(first,from,a.y),hi=Math.min(first+spanBeats,to,b.y)
   if(hi<=lo)continue
   const steps=Math.min(4096,Math.max(4,Math.ceil((hi-lo)*48)))
   for(let j=0;j<=steps;j++){
    const y=lo+(hi-lo)*j/steps
    const p=stratSample(a,b,(clock(y)-clock(a.y))/(clock(b.y)-clock(a.y)),left+(right-left)*(y-from)/(to-from))
    const width=Math.max(0,p.size-(points.guide?0:1/16))
    route.push([X(trace?p.x:p.x-width),Y(y)])
    if(!trace)back.push([X(p.x+width),Y(y)])
   }
  }
  if(!route.length)return
  ctx.beginPath();ctx.moveTo(...route[0])
  for(const p of route)ctx.lineTo(...p)
  if(trace){
   ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=13;ctx.strokeStyle=ink(k,style)+'84';ctx.stroke()
   if(Math.abs(from-points[0].y)<1e-6&&!points[0].hidden&&from>=first&&from<=first+spanBeats)dot((route[0][0]-40)/27,from,k,style)
   
  }else{
   for(const p of back.reverse())ctx.lineTo(...p)
   ctx.closePath()
   const rgb=points.critical?'#fcf1c3':'#c9fce2'
   if(points.guide){
    const gradient=ctx.createLinearGradient(0,Y(from),0,Y(to))
    gradient.addColorStop(0,rgb+(points.fade==='in'?'33':'99'))
    gradient.addColorStop(1,rgb+(points.fade==='in'||points.fade==='none'?'99':'33'))
    ctx.fillStyle=gradient
   }else ctx.fillStyle=rgb+'cc'
   ctx.fill()
  }
 }
 function paint(){
  ctx.fillStyle='#a5a5a5';ctx.fillRect(0,0,380,Y(first)+pad);ctx.fillStyle='#727275';ctx.fillRect(40,0,324,Y(first)+pad);ctx.font='bold 11px sans-serif';ctx.lineCap='round'
  for(let i=0;i<=12;i+=2)line([X(i),0],[X(i),Y(first)+pad],'#dcdcdc',1.45)
  for(let m=timing.measure(first)-1;m<timing.bars.length-1&&timing.bars[m]<=first+spanBeats;m++){
   const bar=timing.bars[m]
   for(let i=bar;i<Math.min(timing.bars[m+1],first+spanBeats+.001);i++)if(i>=first)line([40,Y(i)],[364,Y(i)],'#e2e2e2',i===bar?4:1.45)
   if(bar>=first){
    line([0,Y(bar)],[40,Y(bar)],'#fff',4)
    ctx.fillStyle='#fff';ctx.fillText('#'+(m+1),3,Y(bar)+13)
    const n=timing.beats.findIndex(t=>t>=bar-.0001)
    if(n>=0){ctx.fillStyle='#ffe692';ctx.fillText(String(n+1),3,Y(bar)-6)}
   }
  }
  ctx.save();ctx.beginPath();ctx.rect(28,0,350,Y(first)+pad);ctx.clip()
  for(const g of guides)hold(g)
  for(const h of holds)hold(h)
  const visible=notes.filter(p=>Y(p.y)>=-16&&Y(p.y)<=Y(first)+pad+100)
  for(const p of visible)stratNote(ctx,atlas,p,X(p.x),Y(p.y))
  for(let i=visible.length-1;i>=0;i--){
   const p=visible[i]
   if(p.direction)stratArrow(ctx,atlas,p,X(p.x),Y(p.y))
  }
  ctx.restore()
  ctx.save();ctx.fillStyle='#eee';ctx.textAlign='right';ctx.font='14px sans-serif'
  for(const [beat,label] of ticks){
   if(beat<first||beat>=first+spanBeats)continue
   const y=Y(beat),m=timing.measure(beat)-1
   if(Math.min(Math.abs(y-Y(timing.bars[m])),Math.abs(y-Y(timing.bars[m+1])))<22)continue
   line([label?5:27,y],[39,y],'#eee',1.5)
   if(label)ctx.fillText(label,37,y-3,35)
  }
  ctx.restore()
  ctx.save()
  for(let i=0;i<marks.length;i++){
   const [type,id,x,y,u,v,w]=marks[i]
   const k=drawing.mode?id:[1,6,2,7,3,8][id],style=stratStyle(drawing,i,edit?null:display.value)
   if(type==='hold'){if(holds[x])hold(holds[x],k,y,u,v,w,style);continue}
   if(type==='dot'&&(Y(y)<-24||Y(y)>Y(first)+pad+24))continue
   if(type==='line')line([X(x),Y(y)],[X(u),Y(v)],ink(k,style)+'8c',11)
   if(type==='dot'||!marks.some(m=>m[0]==='line'&&m[1]===id&&Math.abs(m[4]-x)<1e-6&&Math.abs(m[5]-y)<1e-6))dot(x,y,k,style)
  }
  if(pending)dot(pending[0],pending[1],color)
  ctx.restore()
 }
 function render(a,beats,padding,ratio=2){
  first=a;spanBeats=beats;pad=padding
  const c=make('canvas'),height=Y(first)+pad,scale=Math.min(ratio,8192/height)
  c.width=Math.ceil(380*scale);c.height=Math.ceil(height*scale)
  c.style.cssText='display:block;width:100%;height:100%'
  ctx=c.getContext('2d');ctx.scale(scale,scale);paint()
  return c
 }
 if(crop){pickPattern(root,render,holds,last,crop,timing,axis);return}
 drawing.revision=revision
 const box=make('div')
 if(!edit){
  const {bars,measure,at}=timing,frames=[]
  const lo=combo?Math.max(0,at(combo[0])-1):0,hi=combo?Math.max(lo+1,Math.min(last+1,at(combo[1])+1)):bars.at(-1)
  for(let a=lo;a<hi;){
   const b=Math.min(hi,bars[measure(a)+3]??hi)
   if(b<=a)break
   frames.push({a,b,h:elapsed(b)-elapsed(a)+108})
   a=b
  }
  const cover=new Image()
  cover.crossOrigin='anonymous'
  cover.src=path.split('&chart=')[0]+'&cover=1'
  await cover.decode().catch(()=>{})
  function publish(limit=15000){
   box.replaceChildren()
   const height=Math.ceil(Math.max(1,...frames.map(f=>f.h)))
   const width=frames.length*460+128
   const scale=Math.min(16/27,limit/width,3650/(height+400),Math.sqrt(15000000/((height+400)*width)))
   const c=make('canvas')
   c.width=Math.ceil(width*scale);c.height=Math.ceil((height+400)*scale)
   const out=c.getContext('2d')
   function smaller(){
    c.width=0
    if(limit>4096)return publish(limit>8192?8192:4096)
    box.textContent='Chart image unavailable on this device.'
   }
   if(!out)return smaller()
   out.scale(scale,scale)
   out.fillStyle='#a5a5a5';out.fillRect(0,0,width,height+400)
   frames.forEach(({a,b,h},i)=>{
    const strip=render(a,b-a,54,scale)
    out.drawImage(strip,i*460+104,height-h+38,380,h)
    strip.width=0
   })
   out.fillStyle='#080809';out.fillRect(0,height+76,width,324)
   let x=50
   if(cover.naturalWidth){out.drawImage(cover,x,height+111,254,254);x+=296}
   out.fillStyle='#fff';out.font='bold 43px sans-serif'
   out.fillText(info.subtitle||'',x,height+189,width-x-26)
   out.font='bold 72px sans-serif';out.fillText(info.song||'',x,height+299,width-x-26)
   const image=c.toDataURL('image/webp',.97)
   if(image==='data:,')return smaller()
   box.append(strategyImage(image,info.song||'Strategy'));c.width=0
  }
  display.onchange=()=>publish()
  const multi=marks.some((_,i)=>stratStyle(drawing,i)!=='dots')
  root.replaceChildren(...(multi?[display,box]:[box]));publish();return
 }
 const snap=make('select'),jump=make('input'),tool=make('select')
 snap.setAttribute('aria-label','Lane snap')
 for(const [v,label] of [['0.5','Snap 0.5'],['1','Snap 1.0'],['0','Snap off']])snap.add(new Option(label,v))
 snap.value='0.5'
 jump.type='number';jump.placeholder='Combo';jump.min='1';jump.max=String(timing.beats.length);jump.setAttribute('aria-label','Go to combo')
 tool.setAttribute('aria-label','Drawing tool');finger.setAttribute('aria-label','Hand or finger');edge.setAttribute('aria-label','Hold position')
 for(const t of ['Dot','Line','Follow hold','Hold section','Restyle','Erase','Scroll'])tool.add(new Option(t,t))
 for(const t of ['Center','Left edge','Right edge','At touch'])edge.add(new Option(t,t))
 const undo=[],redo=[],styles=drawing.styles
 const snapshot=()=>({marks:marks.map(m=>m.slice()),styles:styles.slice(),fingers:info.fingers?.value})
 function restore(state){marks.splice(0,marks.length,...state.marks.map(m=>m.slice()));styles.splice(0,styles.length,...state.styles);if(info.fingers&&state.fingers!=null)info.fingers.value=state.fingers}
 function checkpoint(){undo.push(snapshot());redo.length=0}
 function history(from,to){if(!from.length)return;to.push(snapshot());restore(from.pop());reset()}
 function add(mark,style=display.value){
  checkpoint();marks.push(mark);styles.push(style)
 }
 function autoFill(){
  const range=info.range?.(timing)||[0,Infinity]
  if(range.length!==2||range[0]>range[1])return
  const draft=stratAuto(notes,holds,clock,marks,Number(snap.value),display.value==='dots'?'numbers':display.value,...range,guides)
  if(info.status)info.status.textContent=draft.skipped?draft.skipped+' notes need manual placement.':''
  if(!draft.marks.length)return
  const n=marks.length,before=info.fingers?.value
  if(n+draft.marks.length>20000){
   if(info.status)info.status.textContent='Too many marks. Choose a section.'
   return
  }
  checkpoint();marks.push(...draft.marks);styles.push(...draft.styles)
  const count=new Set(marks.map(mark=>mark[1])).size
  if(info.fingers&&count>Number(before))info.fingers.value=String(count)
  reset()
 }

 function near(x,y){
  let found=null,min=21
  for(const p of notes){
   const dx=Math.abs(X(p.x)-x),dist=Math.hypot(Math.max(0,dx-p.size*27),elapsed(p.y)-elapsed(y))+dx*.06
   if(dist<min){found=p;min=dist}
  }
  return found
 }
 function contact(x,y){
  if(['Scroll','Erase','Restyle'].includes(mode)||x<38||x>366)return null
  const p=near(x,y)
  return p?[stratLane(p,(x-40)/27,Number(snap.value)),p.y]:null
 }
 function connect(a,b){
  if(!b||a[0]===b[0]&&a[1]===b[1])return
  add(['line',color,...a,...b]);reset()
 }
 function marked(x,y){
  let found=null,min=24
  function test(m,lane,beat){
   const dist=Math.hypot(X(lane)-x,elapsed(beat)-elapsed(y))
   if(dist<min){min=dist;found=m}
  }
  for(const mark of marks){
   const [type,k,a,b,c,d,e]=mark
   if(type==='hold'){
    const h=holds[a]
    if(!h)continue
    const lo=b??h[0].y,hi=c??h.at(-1).y
    const t=Math.max(lo,Math.min(y,hi))
    if(Math.abs(elapsed(t)-elapsed(y))>=min)continue
    for(let i=1;i<h.length;i++){
     const l=h[i-1],r=h[i]
     if(t<l.y||t>r.y||l.y===r.y)continue
     const p=stratSample(l,r,(clock(t)-clock(l.y))/(clock(r.y)-clock(l.y)),d==null?0:d+(e-d)*(t-lo)/(hi-lo))
     test(mark,p.x,t);break
    }
   }else{test(mark,a,b);if(type==='line')test(mark,c,d)}
  }
  return found
 }
 function move(mark,x,y,originX,originY){
  if(mode==='Scroll'||mode==='Erase'||mode==='Restyle')return
  if(mark[0]==='hold'){
   const h=holds[mark[2]];if(!h||h.playable===false)return
   const lo=mark[3]??h[0].y,hi=mark[4]??h.at(-1).y
   const first=Math.abs(elapsed(originY)-elapsed(lo))<=Math.abs(elapsed(originY)-elapsed(hi))
   const beat=Math.max(h[0].y,Math.min(h.at(-1).y,Math.round(y*8)/8))
   if(first?beat>=hi:beat<=lo)return
   checkpoint();mark[3]=first?beat:lo;mark[4]=first?hi:beat;reset();return
  }
  const p=near(x,y);if(!p)return
  const lane=stratLane(p,(x-40)/27,Number(snap.value))
  checkpoint()
  if(mark[0]==='line'){
   const a=Math.hypot(X(mark[2])-originX,elapsed(mark[3])-elapsed(originY)),b=Math.hypot(X(mark[4])-originX,elapsed(mark[5])-elapsed(originY))
   const i=a<=b?2:4;mark[i]=lane;mark[i+1]=p.y
  }else{mark[2]=lane;mark[3]=p.y}
  reset()
 }
 function fingers(){
  const simple=display.value==='dots'
  finger.replaceChildren()
  for(let i=0;i<10;i++){
   if(simple&&i%5!==1)continue
   const name=(i<5?'Left':'Right')+(simple?'':' '+stratSymbol(display.value==='letters'?'letters':'numbers',i)+' · '+['Thumb','Index','Middle','Ring','Pinky'][i%5])
   finger.add(new Option(name,String(i)))
  }
  if(simple)color=color<5?1:6
  finger.value=String(color);finger.style.borderLeft='8px solid '+ink(color)
 }
 function reset(){pending=null;edge.hidden=mode!=='Follow hold'&&mode!=='Hold section';scroll.update()}
 function click(x,beat,action){
  if(mode==='Scroll')return
  // Finishing a line or hold takes priority over changing an endpoint's hand.
  const old=pending&&action==='tap'?null:marked(x,beat)
  const point=old?.[0]==='dot'&&mode==='Dot'&&action==='tap'?contact(x,beat):null
  const adjacent=point&&(point[1]!==old[3]||Math.abs(point[0]-old[2])>=.5)
  if(old&&!adjacent){
   const i=marks.indexOf(old),before=old[1],style=styles[i]
   if(mode==='Erase'){
    checkpoint();marks.splice(i,1);styles.splice(i,1)
   }else{
    checkpoint()
    if(mode==='Restyle'&&action==='tap')styles[i]=display.value
    else{
     old[1]=stratFinger(before,action==='tap'?'hand':action)
     if(action==='cycle'&&style==='dots')styles[i]=display.value==='dots'?'numbers':display.value
    }
   }
   scroll.update();return
  }
  if(mode==='Erase'||mode==='Restyle')return
  if(action!=='tap'&&pending){color=stratFinger(color,action);fingers();scroll.update();return}
  const k=action==='tap'?color:stratFinger(color,action)
  let nearest=null,best=Infinity,hit
  const slide=mode==='Follow hold'||mode==='Hold section',lane=(x-40)/27
  function test(p,id){
   const dx=Math.abs(X(p.x)-x),dy=Math.abs(elapsed(p.y)-elapsed(beat))
   const dist=Math.hypot(Math.max(0,dx-p.size*27),dy)+dx*.06
   if(dist<best&&dist<19){nearest=id;hit=p;best=dist}
  }
  if(slide){
   holds.forEach((h,index)=>{
    if(h.playable===false||pending&&pending[2]!==index)return
    for(let i=1;i<h.length;i++){
     const a=h[i-1],b=h[i],t=Math.min(1,Math.max(0,(clock(beat)-clock(a.y))/(clock(b.y)-clock(a.y)||1)))
     test({...stratSample(a,b,t),y:Math.max(a.y,Math.min(b.y,beat))},index)
    }
   })
  }else for(const p of notes)test(p,p)
  if(nearest===null)return
  if(slide){
   const h=holds[nearest],offset=[0,-1,1,Math.max(-1,Math.min(1,(lane-hit.x)/Math.max(.25,hit.size-.25)))][edge.selectedIndex]
   const pos=[hit.x+offset*Math.max(0,hit.size-.25),Math.max(0,hit.y),nearest,offset]
   if(mode==='Follow hold')add(['hold',k,nearest,Math.max(0,h[0].y),h.at(-1).y,offset,offset])
   else if(!pending)pending=pos
   else if(pending[1]!==pos[1]){
    const [a,b]=pending[1]<pos[1]?[pending,pos]:[pos,pending]
    add(['hold',k,nearest,a[1],b[1],a[3],b[3]]);pending=null
   }
  }else{
   const pos=[stratLane(nearest,lane,Number(snap.value)),nearest.y]
   if(mode==='Dot')add(['dot',k,...pos],action==='cycle'&&display.value==='dots'?'numbers':display.value)
   else if(!pending)pending=pos
   else{add(['line',k,...pending,...pos]);pending=null}
  }
  scroll.update()
 }
 fingers();edge.hidden=true
 tools.classList.add('xx-tools')
 const actions=make('div','xx-tool-actions')
 actions.append(btn('Auto',autoFill),btn('Undo',()=>history(undo,redo)),btn('Redo',()=>history(redo,undo)))
 tools.append(display,tool,finger,edge,jump,snap,actions)
 root.replaceChildren(tools,box)
 const scroll=stratScroll(box,render,last,start?timing.at(start):0,click,axis,{note:contact,marked:(x,y)=>mode==='Scroll'?null:marked(x,y),move,ink:()=>ink(color),connect})
 jump.onchange=()=>scroll.jump(timing.at(+jump.value))
 display.onchange=()=>{fingers();reset()}
 tool.onchange=()=>{mode=tool.value;reset()}
 finger.onchange=()=>{color=Number(finger.value);finger.style.borderLeft='8px solid '+ink(color);reset()}
 return n=>scroll.jump(timing.at(n))
}
async function stratRequest(path,options){
 const get=()=>fetch(path,{cache:'no-store',...options})
 let r=await get()
 if(!options&&path.startsWith('/api/patterns?')&&r.status===503){
  await r.body?.cancel()
  await new Promise(resolve=>setTimeout(resolve,1500))
  r=await get()
 }
 const value=await r.json()
 if(!r.ok)throw Error(value.error||'Strategy unavailable.')
 return value
}
function patternKey(p){return (p.image||[p.title,p.explanation].join(' · ')).slice(0,2048)}
async function patternChoices(api){
 return (await stratRequest(api.replace('/api/strategies?','/api/patterns?'))).entries
}
function strategyForm(apiPath,chartPath,part,refresh,info){
 const dialog=editorDialog('Add strategy'),form=make('form','xx-strat-form')
 dialog.append(form)
 function field(label,tag='input',type='text'){
  const wrap=make('label','',label),input=make(tag)
  if(tag==='input')input.type=type
  wrap.append(input);form.append(wrap);return input
 }
 const scope=field('Scope','select')
 scope.add(new Option('Full chart','full'));scope.add(new Option('Section','section'))
 const fingers=field('Fingers','input','number'),top=make('div','xx-short')
 fingers.min='1';fingers.max='10';fingers.value='2';fingers.required=true
 top.append(scope.parentElement,fingers.parentElement);form.append(top)
 const section=field('Section name'),pair=make('div','xx-combos')
 section.maxLength=64
 pair.append(section.parentElement)
 const ranges=['From','To'].map((key,i)=>{
  const input=field('Combo '+key.toLowerCase(),'input','number')
  input.min='0';input.value=part.combo?.[i]??'';pair.append(input.parentElement);return input
 })
 form.append(pair)
 if(part.section){scope.value='section';section.value=part.section}
 let chart,seek
 const load=()=>chart??=stratLoad(chartPath).catch(e=>{chart=null;throw e})
 ranges[0].onchange=()=>seek?.(Number(ranges[0].value))
 scope.onchange=()=>{
  const full=scope.value==='full'
  pair.hidden=full;section.disabled=full;section.required=!full
  for(const input of ranges){input.disabled=full;input.required=!full}
  seek?.(full?1:Number(ranges[0].value))
 }
 scope.onchange()
 const description=field('Instructions','textarea')
 description.maxLength=3000;description.rows=1;description.placeholder='Instructions (optional)'
 description.setAttribute('aria-label','Instructions')
 description.parentElement.replaceChildren(description)
 const reference=field('Pattern reference','select'),sample=make('div')
 reference.add(new Option('None',''));reference.parentElement.hidden=true;form.append(sample)
 patternChoices(apiPath).then(entries=>{
  if(!entries.length)return;reference.parentElement.hidden=false
  entries.forEach((entry,i)=>reference.add(new Option((i+1)+' · '+(entry.title||entry.explanation||'Chart image').slice(0,85),patternKey(entry))))
  reference.onchange=()=>{
   sample.replaceChildren()
   if(reference.selectedIndex>0)sample.append(patternCard(entries[reference.selectedIndex-1]))
  }
 }).catch(()=>{sample.textContent='Pattern references unavailable.'})
 const media=field('Illustration','select')
 for(const [k,v] of [['none','Text only'],['draw','Draw on chart'],['file','Attach image']])media.add(new Option(v,k))
 const options=make('div','xx-pair')
 options.append(media.parentElement,reference.parentElement);form.insertBefore(options,sample)
 const file=field('PNG, JPEG or WebP up to 4 MB','input','file')
 file.accept='image/png,image/jpeg,image/webp'
 const board=make('div'),status=make('p','sb-prose'),save=make('button','button primary','Publish strategy')
 const drawing={marks:[],styles:[],mode:'dots'}
 function autoRange(chartTiming){
  if(scope.value==='full')return [0,Infinity]
  const [a,b]=ranges.map(input=>input.valueAsNumber)
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<a||b>chartTiming.beats.length){
   status.textContent='Choose a combo range from 1 to '+chartTiming.beats.length+'.'
   return []
  }
  return [chartTiming.at(a),chartTiming.at(b)]
 }
 const actions=make('div','xx-actions'),preview=btn('Preview',async()=>{
  if(!drawing.revision)return
  const combo=scope.value==='section'&&ranges.every(r=>r.value!=='')?ranges.map(x=>+x.value):null
  const dialog=editorDialog('Preview'),panel=make('div','xx-strat-view')
  dialog.append(panel)
  try{await strategyBoard(panel,chartPath,drawing,false,null,null,load(),combo,info)}
  catch(e){panel.textContent=e.message}
 })
 actions.append(preview,save)
 let loaded=false
 media.onchange=async()=>{
  file.parentElement.hidden=media.value!=='file';board.hidden=preview.hidden=media.value!=='draw'
  if(!board.hidden&&!loaded){
   loaded=true
   try{seek=await strategyBoard(board,chartPath,drawing,true,scope.value==='full'?1:Number(ranges[0].value),null,load(),null,{range:autoRange,fingers,status})}
   catch(e){loaded=false;board.textContent=e.message}
  }
 }
 form.append(board,status,actions)
 media.value='draw';media.onchange()
 form.onsubmit=async e=>{
  e.preventDefault();save.disabled=true;status.textContent='Saving…'
  try{
   const combo=scope.value==='section'?ranges.map(x=>Number(x.value)):null
   let measures=null
   if(combo){
    if(combo[1]<combo[0])throw Error('Check combo order.')
    if(part.measures&&part.combo?.every((n,i)=>n===combo[i]))measures=part.measures
    else{
     const {timing}=await load()
     if(combo[1]>timing.beats.length)throw Error('Last combo is '+timing.beats.length+'.')
     measures=timing.range(combo)
    }
   }
   const data={pattern:reference.value,description:description.value,section:combo?section.value:'',measures,combo,fingers:Number(fingers.value)}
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
 const label={song:window.xxSongTitles.pick(s)||s.displayTitle||s.id,subtitle:[names[d],s[d+'Charters']&&'Chart by '+s[d+'Charters']].filter(Boolean).join('  ')}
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
   let part=parts.find(p=>p.section===item.section&&(p.combo&&item.combo?p.combo.join()===item.combo.join():stratCaption(p)===stratCaption(item)))
   if(!part){part={...item,entries:[]};parts.push(part)}
   part.entries.push({...item,local:true})
   if(item.key===selected)current=parts.indexOf(part)
  }
  if(!selected&&!parts[0].entries.length&&parts.length>1)current=1
  const selectPart=make('select'),bar=make('div','xx-strat-bar'),list=make('div')
  parts.forEach((p,i)=>selectPart.add(new Option((p.section||'Full chart')+' ('+p.entries.length+')',String(i))))
  selectPart.value=String(current);selectPart.setAttribute('aria-label','Strategy section')
  root.replaceChildren(bar,list);bar.append(selectPart)
  if(ours.value?.viewer)bar.append(btn('Add strategy',()=>strategyForm(apiPath,chartPath,parts[Number(selectPart.value)],refresh,label)))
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
    const title=entry.local?part.section:entry.title||part.section||'',card=make('article','xx-method')
    const header=make('div','xx-method-head'),author=make('div')
    if(title)author.append(make('strong','',title))
    author.append(make('small','',[entry.local?'XX!':'Sbotga',entry.author,entry.fingers&&entry.fingers+' fingers'].filter(Boolean).join(' · ')))
    header.append(author);card.append(header);list.append(card)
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
       try{await strategyBoard(board,chartPath,data.drawing,false,null,null,null,data.combo,label)}catch(e){board.textContent=e.message}
      }
     }catch(e){open.disabled=false;open.textContent='Retry'}
    })
    card.append(open)
    if(entry.owner===ours.value?.viewer)header.append(btn('Delete',async()=>{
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
.xx-strat-form{display:grid;gap:6px;min-width:0;grid-template-columns:minmax(0,1fr)}
.xx-strat-form label{display:grid;gap:2px;font-size:12px;font-weight:600;min-width:0}
.xx-strat-form [hidden]{display:none!important}
.xx-strat-form textarea,.xx-strat-form select,.xx-strat-form input{width:100%;min-width:0;box-sizing:border-box}
.xx-strat-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0}
.xx-strat-bar:empty{display:none}
.xx-strat-bar label,.xx-strat-bar select{flex:1;min-width:90px;max-width:100%}
.xx-strat-bar input[type=number]{width:72px}
.xx-strat-form>p:empty,.xx-strat-form>div:empty{display:none}
.xx-strat-form .xx-tools,.xx-short,.xx-combos,.xx-pair{display:grid;gap:5px;align-items:end;grid-template-columns:minmax(0,1fr) 78px}
.xx-strat-form .xx-combos{grid-template-columns:minmax(0,1fr) 22% 22%}
.xx-strat-form .xx-pair{display:flex;align-items:end}
.xx-pair>label{flex:1}
.xx-strat-form .xx-tools{grid-template-columns:repeat(3,minmax(0,1fr));align-items:center;margin:0 0 6px}
.xx-strat-form .xx-tools select,.xx-strat-form .xx-tools label,.xx-strat-form .xx-tools input[type=number]{min-width:0;width:100%}
.xx-strat-form .xx-strat-bar label{display:flex;align-items:center;justify-content:center;gap:4px}
.xx-strat-form .xx-strat-bar input[type=checkbox]{width:17px;height:17px;accent-color:var(--accent);margin:0}
.sb-editor-dialog:has(.xx-strat-form){padding:12px;width:min(560px,96vw);max-height:94dvh}
.sb-editor-dialog .xx-strat-form :is(input,select,textarea,button){padding:6px 7px;font-size:13px;min-height:32px;max-width:100%;text-overflow:ellipsis}
.xx-strat-form textarea{resize:vertical;field-sizing:content;max-height:120px}
.xx-strat-form .xx-tools select:not([hidden]):nth-of-type(4){grid-column:span 3}
.xx-strat-form .xx-crop{height:min(56dvh,600px)}
.xx-tool-actions{display:flex;gap:3px}
.xx-strat-form .xx-tools .xx-tool-actions button{flex:1;min-width:0;padding:5px 1px;font-size:10px}
.xx-method-head{display:flex;align-items:flex-start;justify-content:space-between;gap:6px}
.xx-method-head>div{min-width:0}
.xx-strat-view .xx-method .xx-method-head>button{margin:0;flex:none;padding:5px 9px}
.xx-actions{display:flex;gap:6px}
.xx-actions button.primary{flex:1}
.xx-strat-view button.xx-guide-image{width:100%;padding:0;background:transparent;overflow:auto;max-height:64vh}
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

