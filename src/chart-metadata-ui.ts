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
.cm-song{display:block;position:relative;width:52px;height:52px}.cm-song img{width:52px!important;height:52px!important}.sb .cm-table :is(th,td):first-child{min-width:52px;width:52px;padding:5px}
.sb table.cm-grid{table-layout:fixed;min-width:0}
.sb table.cm-grid :is(th,td){box-sizing:border-box;text-align:center;white-space:normal;overflow-wrap:anywhere;vertical-align:middle}
.sb table.cm-grid :is(th,td):nth-child(3){text-align:left}
.sb table.cm-grid th button{width:100%;white-space:normal;overflow-wrap:anywhere}
.sb table.cm-grid :is(th,td):first-child{width:64px;min-width:64px}
.sb table.cm-grid tbody td:nth-child(odd){background:var(--surface)}
.sb table.cm-grid tbody td:nth-child(even){background:var(--surface2)}
.sb table.cm-grid th:nth-child(even){background:color-mix(in srgb,var(--accent) 12%,var(--surface2))}
.sb table.cm-grid .cm-song{container-type:inline-size;display:block;width:52px;height:52px;min-width:0;overflow:hidden;border-radius:6px}
.sb-block:has(>.cm-diff-toggles){container-type:inline-size}
.sb .cm-diff-toggles.sb-diffs{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin:6px 0}
.sb .cm-diff-toggles.sb-diffs button{padding:4px 0;min-height:36px;min-width:0;font-size:clamp(9px,2.9cqi,12px);white-space:nowrap}
.sb .cm-diff-toggles.sb-diffs button[data-d]{background:var(--dl);color:#242334;border:1px solid var(--dc)}
.sb .cm-diff-toggles.sb-diffs button[data-d][aria-pressed=true]{background:var(--dc);color:#181622}
@container(max-width:559px){
 .sb .cm-diff-toggles.sb-diffs{grid-template-columns:repeat(12,minmax(0,1fr))}
 .cm-diff-toggles button{grid-column:span 3}
 .cm-diff-toggles button:nth-child(n+5){grid-column:span 4}
}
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
 const fields={songId:'Song ID',title:'Song',difficulty:'Difficulty',level:'Level',constant:'Constant',judgment:'Judgment',release:'Release date',notesPerSecond:'Notes/s',songSeconds:'Song length',feverChanceSeconds:'Fever Chance duration',feverSeconds:'Fever duration',totalNoteCount:'Notes',lastNoteSeconds:'Last note',bpmMin:'Min BPM',bpmMax:'Max BPM',...noteLabels}
 for(const [k,v] of windows)for(const [part,text] of [['Start','start'],['End','end'],['Notes','notes'],['Weight','weight']])if(k!=='feverChance'||part!=='Weight')fields[k+part]=v+' '+text
 let rows=[]
 try{
  const lists=await Promise.all(dataSources(source).map(async kind=>{
   const [songs,stats]=await Promise.all([dataSongs(kind,source==='all'),get('/api/songs?kind='+kind+'&measurements=1').catch(()=>({}))])
   return songs.flatMap(s=>diffs(s).map(d=>{
    const m=stats[s.id+'/'+d]||{},bpm=Number(s.bpm)||null
    const duration=m.songSeconds??readDuration(s.gameLength),count=m.totalNoteCount??(Number(s[d+'TotalNoteCount'])||null),raw=s[d+'Ranked']||s[d+'Constant'];return {...m,songId:String(s.id),sourceName:s.hololive?'Hololive':kind==='custom'?'Custom':'Project SEKAI',unit:s.characterGroupNames||s.unit||null,release:s[d+'PublishedAt']||s.publishedAt_jp||s.publishedAt||s.releasedAt||null,difficulty:names[d],constant:raw&&Number.isFinite(Number(String(raw).replace(',','.')))?Number(String(raw).replace(',','.')):null,judgment:s[d+'Judgment_en']||s[d+'Judgment']||null,elements:dataElements(s,d).join(', ')||null,notesPerSecond:duration&&count?Math.round(count/duration*100)/100:null,artist:s.displayCreatorArtist||null,s,kind:s.hololive?'hololive':kind,d,title:window.xxSongTitles?.pick(s)||s.displayTitle,level:Number(s[d+'PlayLevel'])+(yes(s[d+'IsPlus'])?.5:0),feverChanceSeconds:m.feverChanceSeconds??(m.feverChanceEnd!=null&&m.feverChanceStart!=null?m.feverChanceEnd-m.feverChanceStart:null),feverSeconds:m.feverSeconds??(m.feverEnd!=null&&m.feverStart!=null?m.feverEnd-m.feverStart:null),songSeconds:m.songSeconds??readDuration(s.gameLength),totalNoteCount:m.totalNoteCount??(Number(s[d+'TotalNoteCount'])||null),bpmMin:m.bpmMin??bpm,bpmMax:m.bpmMax??bpm,search:[s.id,s.displayTitle,s.title_jp,s.title_en,s.title_kr,s.title_tc,s.title_cn,s.title_id,s.searchAliases,s.romanizedTitle,s.displayCreatorArtist,s[d+'Charters']].join(' ').normalize('NFKC').toLowerCase()}
   }))
  }))
  rows=lists.flat()
 }catch{if(token===dataVersion)message(results,'Could not load songs.',()=>renderData());return}
 if(token!==dataVersion)return
 const tools=make('div','cm-diff-toggles sb-diffs')
 const selected=new Set(settings.diffs||[])
 for(const d of ['',...modes]){const button=btn(d?names[d]:'All',()=>{if(!d)selected.clear();else if(selected.has(d))selected.delete(d);else selected.add(d);settings.diffs=[...selected];syncToggles();paint()});if(d)chip(button,d);button.dataset.diff=d;tools.append(button)}
 function syncToggles(){for(const b of tools.children)b.setAttribute('aria-pressed',String(b.dataset.diff?selected.has(b.dataset.diff):!selected.size))}
 syncToggles();controls.replaceChildren(tools)
 const wrap=make('div','cm-wrap'),info=make('p','cm-pager')
 wrap.tabIndex=0;wrap.setAttribute('aria-label','Scrollable chart comparison table');results.replaceChildren(info,wrap)
 let observer
 function paint(){
  observer?.disconnect()
  const k=settings.sort,dir=settings.dir,unique=new Map()
  for(const r of rows){if(selected.size&&!selected.has(r.d))continue;const id=r.kind+':'+r.s.id+':'+r.d;if(!unique.has(id)||modes.indexOf(r.d)>modes.indexOf(unique.get(id).d))unique.set(id,r)}
  const filtered=[...unique.values()].sort((a,b)=>compareMetrics(a,b,k,dir)||a.title.localeCompare(b.title))
  info.textContent=filtered.length+' charts'
  const keys=Object.keys(fields),table=make('table','cm-table'),header=table.createTHead().insertRow(),body=table.createTBody()
  table.classList.add('cm-grid')
  const widths=[64,...keys.map(field=>field==='title'?220:field==='songId'?88:Math.max(112,Math.min(230,fields[field].length*8+40)))]
  table.style.width=widths.reduce((sum,w)=>sum+w,0)+'px'
  const columns=document.createElement('colgroup')
  for(const w of widths){const col=document.createElement('col');col.style.width=w+'px';columns.append(col)}
  table.prepend(columns)
  table.setAttribute('aria-label','Song metadata')
  header.append(make('th','','Jacket'))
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
    const img=make('img');img.loading='lazy';img.alt='';img.style.cssText='width:44px;height:44px;border-radius:6px;object-fit:cover';window.xxSongCover.set(img,r.s,r.kind,'');const badge=make('span','score-jacket-level',level(r.s,r.d));badge.dataset.diff=r.d;open.append(img,badge);open.title=r.title+' · '+names[r.d]+' '+level(r.s,r.d);open.setAttribute('aria-label',open.title);tr.insertCell().append(open)
    for(const field of keys){
     const cell=tr.insertCell()
     if(field==='judgment'&&r.judgment){const meta=judgementMeta(r.judgment);const tint=judgementPalette[judgementKey(r.judgment)];if(tint){cell.style.background=tint[0];cell.style.color=tint[1]}cell.textContent=meta.label;if(meta.fallback)cell.style.fontStyle='italic'}
     else cell.textContent=cmValue(field,r[field])
    }
   }
   offset+=60;if(offset>=filtered.length)observer?.disconnect()
  }
  const left=wrap.scrollLeft;wrap.replaceChildren(table,sentinel);wrap.scrollTop=0;append();wrap.scrollLeft=left;requestAnimationFrame(()=>{wrap.scrollLeft=left})
  if(offset<filtered.length){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))append()},{root:wrap,rootMargin:'300px'});observer.observe(sentinel)}
 }
 paint()
}
`
