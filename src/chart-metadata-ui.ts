export const chartMetadataStyle=`
.sb .cm-tools{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:8px;align-items:end}
.cm-tools label{display:grid;gap:4px;min-width:0;font-size:12px;font-weight:700}
.sb .cm-tools :is(input,select,button),.cm-pager button{min-width:0;width:100%;font:inherit;background:var(--surface2);color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:9px;min-height:40px}
.cm-wrap{width:100%;min-width:0;overflow:auto;max-height:68vh;max-width:100%;border:1px solid var(--line);border-radius:12px;overscroll-behavior:contain}
.sb .cm-table{width:max-content;min-width:100%;border-spacing:0;border-collapse:separate;white-space:nowrap;table-layout:auto;font-size:13px;font-variant-numeric:tabular-nums}
.sb .cm-table :is(th,td){padding:10px;text-align:right;white-space:nowrap;word-break:normal;overflow-wrap:normal;min-width:90px;border:0;border-bottom:1px solid var(--line)}
.cm-table th{position:sticky;top:0;z-index:2;background:var(--surface2)}
.sb .cm-table :is(th,td):first-child{position:sticky;left:0;text-align:left;background:var(--surface);z-index:1;border-right:1px solid var(--line)}
.sb .cm-table th:first-child{z-index:3;background:var(--surface2)}
.sb .cm-table button{color:inherit;font:inherit;font-weight:700;background:transparent;padding:0;border:none;text-align:inherit;cursor:pointer;white-space:nowrap;word-break:normal;overflow-wrap:normal}
.sb .cm-table [aria-sort],.cm-best{color:var(--accent);font-weight:bold}
.cm-song{display:flex;align-items:center;gap:8px;width:clamp(145px,32vw,240px);white-space:normal!important;overflow-wrap:anywhere}
.cm-song small{font-weight:500;opacity:.8}
.cm-pager,.cm-chips{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0;font-size:13px}
.cm-pager button{width:auto}.cm-pager button:disabled{opacity:.45}
.cm-chips span{background:var(--surface2);border-radius:8px;padding:5px 9px}
.cm-stats{margin:12px 0}.cm-stats summary{cursor:pointer;font-weight:700}
`
export const chartMetadataScript=String.raw`
const noteLabels={tap:'Tap',flick:'Flick',trace:'Trace',holdStart:'Hold start',holdEnd:'Hold end',holdTick:'Hold checkpoint',hiddenTick:'Hold tick'}
const windows=[...Array.from({length:6},(_,i)=>['skill'+(i+1),'Skill '+(i+1)]),['feverChance','Fever Chance'],['fever','Fever ×1.5']]
function chartProse(text,m,length,bpm){
 return String(text||'').split(/\r?\n/).filter(line=>{
  const key=line.match(/^\s*(combo|length|bpm)\s*[•:]\s*[^\n]+$/i)?.[1]?.toLowerCase()
  if(key==='combo')return !m?.totalNoteCount
  if(key==='length')return !readDuration(length)
  if(key==='bpm')return !bpm||bpm==='-'
  return true
 }).join('\n').trim()
}
function readChartMetrics(value){try{return value?JSON.parse(value):null}catch{return null}}
function readDuration(raw){
 const value=String(raw||'').trim().replace(',','.')
 if(!/^(?:\d+:)?\d+(?:\.\d+)?$/.test(value))return null
 const parts=value.split(':').map(Number)
 if(parts.length===2&&parts[1]>=60)return null
 const seconds=parts.reduce((v,n)=>60*v+n,0)
 return seconds>0?seconds:null
}
function cmTime(n){
 if(!Number.isFinite(n))return '—'
 const tenths=Math.round(n*10)
 return Math.floor(tenths/600)+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+tenths%10
}
function cmValue(key,n){
 if(n==null)return '—'
 if(/Weight$/.test(key))return Number(n).toFixed(1)+'%'
 if(/Seconds$|Start$|End$/.test(key)&&!['holdStart','holdEnd'].includes(key))return cmTime(n)
 return String(n)
}
function chartStats(body,m){
 const section=make('details','cm-stats'),chips=make('div','cm-chips')
 section.append(make('summary','','Chart metadata'),chips)
 for(const [key,title] of Object.entries(noteLabels))if(m[key]!=null)chips.append(make('span','',title+' '+m[key]))
 const wrap=make('div','cm-wrap'),table=make('table','cm-table'),head=table.createTHead().insertRow()
 for(const name of ['Segment','Time','Notes','Weight'])head.append(make('th','',name))
 const rows=table.createTBody(),best=Math.max(...windows.slice(0,6).map(([k])=>m[k+'Weight']||0))
 for(const [key,title] of windows){
  if(m[key+'Start']==null)continue
  const row=rows.insertRow(),win=key.startsWith('skill')&&best>0&&best===m[key+'Weight']
  if(win)row.className='cm-best'
  for(const text of [title+(win?' · Best':''),cmTime(m[key+'Start'])+(m[key+'End']==null?'':' – '+cmTime(m[key+'End'])),m[key+'Notes']??'—',cmValue(key+'Weight',m[key+'Weight'])])row.insertCell().textContent=text
 }
 if(rows.rows.length){wrap.append(table);section.append(wrap,make('small','',best?'Weight is the share of the chart’s note score before bonuses.':'Only known segment timings are shown.'))}
 if(m.lastNoteSeconds!=null)section.append(make('p','','Last note · '+cmTime(m.lastNoteSeconds)))
 body.append(section)
}
function compareMetrics(a,b,key,dir){
 const x=a[key],y=b[key]
 if(x==null||y==null)return x==null?(y==null?0:1):-1
 return dir*(typeof x==='string'?x.localeCompare(y,undefined,{numeric:true}):x-y)
}
const cmMemory=new Map()
async function showMetadata(source,controls,results,token){
 const key=location.hash,settings=cmMemory.get(key)||{sort:'songSeconds',dir:1,page:0}
 cmMemory.set(key,settings)
 const fields={title:'Song',difficulty:'Difficulty',level:'Level',constant:'Constant',judgment:'Judgment',notesPerSecond:'Notes/s',artist:'Artist',songId:'Song ID',charter:'Charter',unit:'Unit',rankedEligible:'Ranked eligible',release:'Release date',songSeconds:'Song length',feverChanceSeconds:'Fever Chance duration',feverSeconds:'Fever duration',totalNoteCount:'Notes',lastNoteSeconds:'Last note',bpmMin:'Min BPM',bpmMax:'Max BPM',...noteLabels}
 for(const [k,v] of windows)for(const [part,text] of [['Start','start'],['End','end'],['Notes','notes'],['Weight','weight']])if(k!=='feverChance'||part!=='Weight')fields[k+part]=v+' '+text
 let rows=[]
 try{
  const lists=await Promise.all(dataSources(source).map(async kind=>{
   const [songs,stats]=await Promise.all([dataSongs(kind,source==='all'),get('/api/songs?kind='+kind+'&measurements=1').catch(()=>({}))])
   return songs.flatMap(s=>diffs(s).map(d=>{
    const m=stats[s.id+'/'+d]||{},bpm=Number(s.bpm)||null
    const duration=m.songSeconds??readDuration(s.gameLength),count=m.totalNoteCount??(Number(s[d+'TotalNoteCount'])||null),raw=s[d+'Ranked']||s[d+'Constant'];return {...m,songId:String(s.id),sourceName:s.hololive?'Hololive':kind==='custom'?'Custom':'Project SEKAI',charter:s[d+'Charters']||null,unit:s.characterGroupNames||s.unit||null,rankedEligible:s[d+'RankedEligible']==null?null:yes(s[d+'RankedEligible'])?'Yes':'No',release:s[d+'PublishedAt']||s.publishedAt_jp||s.publishedAt||s.releasedAt||null,difficulty:names[d],constant:raw&&Number.isFinite(Number(String(raw).replace(',','.')))?Number(String(raw).replace(',','.')):null,judgment:s[d+'Judgment_en']||s[d+'Judgment']||null,elements:dataElements(s,d).join(', ')||null,notesPerSecond:duration&&count?Math.round(count/duration*100)/100:null,artist:s.displayCreatorArtist||null,s,kind:s.hololive?'hololive':kind,d,title:s.displayTitle,level:Number(s[d+'PlayLevel'])+(yes(s[d+'IsPlus'])?.5:0),feverChanceSeconds:m.feverChanceSeconds??(m.feverChanceEnd!=null&&m.feverChanceStart!=null?m.feverChanceEnd-m.feverChanceStart:null),feverSeconds:m.feverSeconds??(m.feverEnd!=null&&m.feverStart!=null?m.feverEnd-m.feverStart:null),songSeconds:m.songSeconds??readDuration(s.gameLength),totalNoteCount:m.totalNoteCount??(Number(s[d+'TotalNoteCount'])||null),bpmMin:m.bpmMin??bpm,bpmMax:m.bpmMax??bpm,search:[s.id,s.displayTitle,s.title_jp,s.title_en,s.title_kr,s.title_tc,s.title_cn,s.title_id,s.searchAliases,s.romanizedTitle,s.displayCreatorArtist,s[d+'Charters']].join(' ').normalize('NFKC').toLowerCase()}
   }))
  }))
  rows=lists.flat()
 }catch{if(token===dataVersion)message(results,'Could not load songs.',()=>renderData());return}
 if(token!==dataVersion)return
 const tools=make('div','cm-tools'),difficulty=make('select')
 select(difficulty,[['','All difficulties'],...modes.map(d=>[d,names[d]])],settings.diff||'')
 label(tools,'Difficulty',difficulty);const character=make('select'),unit=make('select'),members=(s,k)=>String(s[k]||'').split(',').map(v=>v.trim()).filter(Boolean);character.multiple=true;character.size=4;if(source==='all'||source==='hololive'){for(const [input,k,title] of [[character,'characterNames','Character'],[unit,'characterGroupNames','Unit']]){const options=[...new Set(rows.flatMap(r=>members(r.s,k)))].sort((a,b)=>a.localeCompare(b));select(input,[['','All'],...options.map(n=>[n,n])],settings[k]||'');if(input===character&&Array.isArray(settings[k]))for(const o of input.options)o.selected=settings[k].includes(o.value);label(tools,title,input);input.onchange=paint}}controls.replaceChildren(tools)
 const wrap=make('div','cm-wrap'),info=make('p','cm-pager')
 wrap.tabIndex=0;wrap.setAttribute('aria-label','Scrollable chart comparison table');results.replaceChildren(info,wrap)
 let observer
 function paint(){
  observer?.disconnect();settings.diff=difficulty.value;settings.characterNames=[...character.selectedOptions].map(o=>o.value);settings.characterGroupNames=unit.value
  const k=settings.sort,dir=settings.dir,unique=new Map()
  for(const r of rows){if(settings.diff&&r.d!==settings.diff)continue;if(![...character.selectedOptions].filter(o=>o.value).every(o=>members(r.s,'characterNames').includes(o.value)))continue;if(unit.value&&!members(r.s,'characterGroupNames').includes(unit.value))continue;const id=r.kind+':'+r.s.id+':'+r.d;if(!unique.has(id)||modes.indexOf(r.d)>modes.indexOf(unique.get(id).d))unique.set(id,r)}
  const filtered=[...unique.values()].sort((a,b)=>compareMetrics(a,b,k,dir)||a.title.localeCompare(b.title))
  info.textContent=filtered.length+' charts'
  const keys=Object.keys(fields),table=make('table','cm-table'),header=table.createTHead().insertRow(),body=table.createTBody()
  table.setAttribute('aria-label','Song metadata')
  for(const field of keys){
   const th=make('th');th.scope='col'
   if(k===field)th.setAttribute('aria-sort',dir===1?'ascending':'descending')
   th.append(btn(fields[field]+(k===field?(dir===1?' ↑':' ↓'):''),()=>{settings.dir=k===field?-dir:1;settings.sort=field;paint()}));header.append(th)
  }
  let offset=0
  const sentinel=make('div');sentinel.style.height='1px'
  function append(){
   for(const r of filtered.slice(offset,offset+60)){
    const tr=body.insertRow(),open=btn('',()=>{history.pushState({},'','#songs/'+r.kind+'/'+encodeURIComponent(r.s.id)+'?difficulty='+r.d);window.dispatchEvent(new PopStateEvent('popstate'))},'cm-song')
    const img=make('img');img.loading='lazy';img.alt='';img.style.cssText='width:44px;height:44px;border-radius:6px;object-fit:cover';window.xxSongCover.set(img,r.s,r.kind,'');open.append(img,make('span','',r.title));tr.insertCell().append(open)
    for(const field of keys.slice(1))tr.insertCell().textContent=cmValue(field,r[field])
   }
   offset+=60;if(offset>=filtered.length)observer?.disconnect()
  }
  const left=wrap.scrollLeft;wrap.replaceChildren(table,sentinel);wrap.scrollTop=0;wrap.scrollLeft=left;append()
  if(offset<filtered.length){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))append()},{root:wrap,rootMargin:'300px'});observer.observe(sentinel)}
 }
 difficulty.onchange=paint;paint()
}
`
