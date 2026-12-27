export const progressScript=String.raw`
function chartProgress(records,index,kind){
 const byChart=new Map(),groups=new Map(),bests=new Map()
 for(const [key,item] of index.ids){
  if((item.song.hololive?'hololive':item.kind)!==kind||String(item.song.id).startsWith('tba-'))continue
  for(const [d,diff] of Object.entries(personalScoreModes)){
   const level=Number(item.song[d+'PlayLevel'])
   if(!(level>0))continue
   const plus=/^(1|true|yes)$/i.test(item.song[d+'IsPlus']),number=level+(plus?.5:0)
   const group=diff+':'+number
   if(!groups.has(group))groups.set(group,{diff,number,label:level+(plus?'+':''),charts:[]})
   const chart={item,d,diff,played:false,clear:false,fc:null,ap:null}
   byChart.set(key+':'+diff,chart)
   groups.get(group).charts.push(chart)
  }
 }
 for(const score of records){
  const info=personalScoreIdentity(score,index),chart=byChart.get(info.key)
  if(!chart||Number(score.speed??1)!==1)continue
  chart.played=true
  const grade=personalScoreGrade(score)[0]
  const order=['AP','FC','CLEAR','PASS','FAIL'];if(order.includes(grade)&&(!chart.grade||order.indexOf(grade)<order.indexOf(chart.grade)||grade===chart.grade&&Number(score.pp)>Number(chart.bestScore?.pp||0))){chart.grade=grade;chart.bestScore=score}
  if(grade==='AP'||grade==='FC'||grade==='CLEAR')chart.clear=true
  for(const type of ['fc','ap']){
   if(grade!=='AP'&&(type==='ap'||grade!=='FC'))continue
   if(!chart[type]||Number(score.pp)>Number(chart[type].pp))chart[type]=score
  }
 }
 for(const chart of byChart.values()){
  for(const type of ['fc','ap']){
   const score=chart[type]
   if(!score)continue
   const base=Number(chart.item.song[chart.d+'Ranked']||score.rating)
   if(!(base>0))continue
   const constant=chart.d==='ap'?base*Math.pow(1+((39-base)/13)**2,1/13.06):base
   for(const scope of ['All',chart.diff]){
    const key=scope+type,old=bests.get(key)
    if(!old||constant>old.constant)bests.set(key,{constant,scores:[score]})
    else if(constant===old.constant)old.scores.push(score)
   }
  }
 }
 return {groups:[...groups.values()].sort((a,b)=>b.number-a.number),bests}
}
function showChartProgress(root,records,index,readOnly,initial='official'){
 const source=make('select'),difficulty=make('select'),panel=make('div','xx-progress'),content=make('div')
 source.setAttribute('aria-label','Song catalogue')
 for(const k of ['official','custom','hololive'])source.add(new Option(k==='official'?'Project Sekai':k==='hololive'?'Hololive':'Custom',k))
 source.value=initial
 difficulty.setAttribute('aria-label','Completion difficulty')
 const title=make('div','xx-progress-line')
 const sourcePicker=make('div','xx-progress-switch');for(const k of ['official','custom','hololive']){const b=make('button','',k==='official'?'Project Sekai':k==='hololive'?'Hololive':'Custom');b.type='button';b.setAttribute('aria-pressed',String(k===initial));b.onclick=()=>{source.value=k;for(const x of sourcePicker.children)x.setAttribute('aria-pressed',String(x===b));paint()};sourcePicker.append(b)}
 title.append(make('h3','','Chart progress'),sourcePicker)
 panel.append(title,content)
 root.replaceChildren(panel)
 function paint(){
  const {groups,bests}=chartProgress(records,index,source.value)
  content.replaceChildren()
  if(!groups.length){content.append(make('p','muted','No charts available.'));return}
  const modes=['APPEND','MASTER','EXPERT','HARD','NORMAL','EASY'].filter(d=>groups.some(g=>g.diff===d))
  const previous=difficulty.value
  difficulty.replaceChildren(...modes.map(d=>new Option(d,d)))
  if(modes.includes(previous||'MASTER'))difficulty.value=previous||'MASTER'
  const table=make('div','xx-records'),details=make('div','xx-record-detail')
  table.append(make('h4','xx-record-heading-title','Best performances'),make('strong','xx-record-heading','Full Combo'),make('strong','xx-record-heading','All Perfect'))
  for(const scope of ['APPEND','MASTER','EXPERT']){
   if(!groups.some(g=>g.diff===scope))continue
   const label=make('strong','xx-record-diff',scope);label.dataset.diff=scope;table.append(label)
   for(const type of ['fc','ap']){
    const entry=bests.get(scope+type)
    if(!entry){table.append(make('span','muted','–'));continue}
    const button=make('button','',entry.constant.toFixed(entry.scores[0].difficulty==='APPEND'?2:1))
    button.type='button';button.dataset.grade=type;button.dataset.diff=scope
    button.onclick=()=>{
     const open=button.getAttribute('aria-expanded')==='true'
     for(const row of table.querySelectorAll('button'))row.setAttribute('aria-expanded','false')
     details.replaceChildren()
     if(open)return
     button.setAttribute('aria-expanded','true')
     details.append(make('strong','',scope+' · Best '+type.toUpperCase()))
     for(const score of entry.scores)details.append(personalScoreRow(score,null,index,readOnly))
    }
    table.append(button)
   }
  }
  if(table.childElementCount>3)content.append(table,details)
  const bar=make('div','xx-progress-line'),levels=make('div'),picker=make('div','xx-progress-difficulties'),statusPicker=make('div','xx-progress-switch xx-completion-switch');let completionField='ap'
  picker.setAttribute('role','group');picker.setAttribute('aria-label','Completion difficulty')
  for(const mode of modes){const button=make('button','');button.append(make('span','xx-completion-label',mode));button.type='button';button.dataset.diff=mode;button.setAttribute('aria-pressed',String(difficulty.value===mode));button.onclick=()=>{difficulty.value=mode;for(const b of picker.children)b.setAttribute('aria-pressed',String(b===button));draw()};const count=make('span','xx-completion-count');button.append(count);picker.append(button)}
  function updateCounts(){for(const b of picker.children){const charts=groups.filter(g=>g.diff===b.dataset.diff).flatMap(g=>g.charts);b.querySelector('.xx-completion-count').textContent=charts.filter(c=>c[completionField]).length+'/'+charts.length;}}
  for(const [field,label] of [['played','Played'],['clear','Clear'],['fc','Full Combo'],['ap','AP']]){const b=make('button','',label);b.type='button';b.setAttribute('aria-pressed',String(field===completionField));b.onclick=()=>{completionField=field;for(const x of statusPicker.children)x.setAttribute('aria-pressed',String(x===b));updateCounts()};statusPicker.append(b)}
  updateCounts()
  bar.append(make('h4','','Completion'))
  content.append(bar,statusPicker,picker,levels)
  function draw(){
   const selected=groups.filter(g=>g.diff===difficulty.value)
   levels.replaceChildren()
   const more=make('details','xx-level-breakdown')
   more.append(make('summary','','View all '+selected.length+' levels'))
   for(const group of [{label:'All',charts:selected.flatMap(g=>g.charts)},...selected]){
    const wrap=make('details','xx-level'),line=make('summary'),n=group.charts.length
    line.append(make('strong','',group.label),make('span','',n+' charts'))
    for(const [field,label] of [['played','Played'],['clear','Clear'],['fc','FC'],['ap','AP']]){
     const value=group.charts.filter(c=>c[field]).length
     const cell=make('span','',label+' '+value+'/'+n),meter=make('progress')
     meter.max=n;meter.value=value;meter.setAttribute('aria-label',label+' '+Math.round(100*value/n)+'%')
     cell.dataset.grade=field;cell.append(meter);if(group.label==='All')cell.append(make('small','',Math.round(1000*value/n)/10+'%'));line.append(cell)
    }
    wrap.append(line)
    wrap.ontoggle=()=>{
     if(!wrap.open||wrap.childElementCount>1)return
     const list=make('div','xx-goals'),order=['AP','FC','CLEAR','PASS','FAIL','UNPLAYED']
     const constant=c=>Number(c.item.song[c.d+'Ranked']||c.item.song[c.d+'PlayLevel']||0)
     const detail=make('div','xx-record-detail')
     for(const chart of group.charts.slice().sort((a,b)=>order.indexOf(a.grade||'UNPLAYED')-order.indexOf(b.grade||'UNPLAYED')||constant(b)-constant(a))){
       const s=chart.item.song,a=make('a','personal-result-jacket xx-completion-jacket'),grade=chart.grade||'UNPLAYED',img=make('img')
       img.alt=s.displayTitle||String(s.id);img.loading='lazy';window.xxSongCover.set(img,s,source.value,UNKNOWN_JACKET);a.append(img)
       const levelText=String(s[chart.d+'PlayLevel'])+(/^(true|1|yes)$/i.test(s[chart.d+'IsPlus']||'')?'+':'');const level=make('span','score-jacket-level',levelText);level.dataset.diff=chart.d;level.setAttribute('aria-label',chart.diff+' '+levelText);a.append(level);
       a.title=img.alt+' · '+grade;a.setAttribute('aria-label',a.title)
       if(chart.grade){const marker=make('span','personal-result-status');marker.dataset.grade=grade.toLowerCase();marker.dataset.diff=chart.d;marker.setAttribute('role','img');marker.setAttribute('aria-label',grade);a.append(marker)}
       a.href='#songs/'+source.value+'/'+encodeURIComponent(s.id)+'?difficulty='+chart.d
       a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(chart.bestScore){const selected=a.getAttribute('aria-expanded')==='true';for(const x of list.querySelectorAll('.xx-completion-jacket'))x.setAttribute('aria-expanded','false');detail.replaceChildren();detail.remove();if(!selected){a.setAttribute('aria-expanded','true');const jackets=Array.from(list.querySelectorAll('.xx-completion-jacket')),position=jackets.indexOf(a),end=Math.min(jackets.length-1,Math.floor(position/6)*6+5);jackets[end].after(detail);const row=personalScoreRow(chart.bestScore,null,index,readOnly);row.open=true;detail.append(row)}return}history.pushState({},'','/'+a.getAttribute('href'));window.dispatchEvent(new PopStateEvent('popstate'))}
       list.append(a)
     }
     wrap.append(list)
    }
    if(group.label==='All'||root.id==='dataCompletion')levels.append(wrap);else more.append(wrap)
   }
   if(root.id!=='dataCompletion')levels.append(more)
  }
  difficulty.onchange=draw;draw()
 }
 source.onchange=paint;paint()
}
`
export const progressStyle=`
.xx-progress{margin:12px 0;padding:12px;background:var(--surface2);border-radius:14px;text-align:left;min-width:0}
.xx-progress h3,.xx-progress h4{margin:9px 0}
.xx-progress .xx-progress-line{display:flex;align-items:center;justify-content:space-between;gap:6px}
.xx-progress-switch{display:flex;gap:3px;background:var(--surface);border-radius:8px;padding:3px}.xx-progress-switch button{border:0;border-radius:6px;padding:7px 9px;background:transparent;color:var(--ink);font:800 12px var(--display)}.xx-progress-switch button[aria-pressed=true]{background:var(--accent);color:var(--surface)}.xx-progress select{width:auto;max-width:60%;padding:7px 10px;font-size:12px}
.xx-progress-difficulties{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 10px}.xx-progress-difficulties button{flex:1;padding:7px 4px;border:2px solid transparent;border-radius:7px;font:800 11px var(--display);color:var(--diff-ink);opacity:.85}.xx-progress-difficulties button[aria-pressed=true]{opacity:1;border-color:currentColor}.xx-progress-difficulties [data-diff=APPEND]{background:#f8dce9;--diff-ink:#a64e80}.xx-progress-difficulties [data-diff=MASTER]{background:#e8ddfa;--diff-ink:#8253bd}.xx-progress-difficulties [data-diff=EXPERT]{background:#fbdada;--diff-ink:#bd4848}.xx-progress-difficulties [data-diff=HARD]{background:#ffead2;--diff-ink:#ad691d}.xx-progress-difficulties [data-diff=NORMAL]{background:#e0f2d5;--diff-ink:#4e8439}.xx-progress-difficulties [data-diff=EASY]{background:#dcecff;--diff-ink:#4079b9}
.xx-records{display:grid;grid-template-columns:1fr 1.2fr 1.2fr;gap:5px;align-items:center;font-size:12px}
.xx-records button{padding:7px 2px;min-height:36px;border:0;border-radius:8px;font:800 12px var(--display);color:#322340;background:#f598c8}
.xx-records button[data-grade=ap]{background:linear-gradient(135deg,#ff80c8 0%,#9d8cff 50%,#5ce6ff 100%)}
.xx-records button[aria-expanded=true]{outline:2px solid var(--accent)}
.xx-record-detail:not(:empty){display:grid;gap:6px;margin:12px 0}
.xx-level{border-top:1px solid var(--line);padding:9px 0}
.xx-level summary{cursor:pointer;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px 4px;font-size:clamp(10px,2.7vw,12px);font-variant-numeric:tabular-nums}
.xx-level summary strong,.xx-level summary>span:first-of-type{grid-column:span 2;font-size:13px}
.xx-level summary strong:before{content:'▸ ';color:var(--accent)}
.xx-level[open] summary strong:before{content:'▾ '}
.xx-level-breakdown>summary{cursor:pointer;color:var(--accent);font-weight:800;font-size:13px;padding:8px 0}
.xx-level summary small{display:block;color:var(--muted);font-size:11px;margin-top:3px}
.xx-level progress{display:block;width:100%;height:7px;accent-color:var(--accent)}
.xx-level [data-grade=fc] progress{accent-color:#e168a2}
.xx-level [data-grade=ap] progress{accent-color:#9974dc}
.xx-goals{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:9px;padding:8px 4px 12px}.xx-goals>.xx-record-detail{grid-column:1/-1;min-width:0;margin:3px 0 6px}.xx-goals a.xx-completion-jacket{display:block;position:relative;width:100%;height:auto;aspect-ratio:1;padding:0;min-width:0;border-radius:4px;overflow:visible}.xx-completion-jacket img{display:block;width:100%;height:100%;object-fit:cover}.xx-completion-jacket[aria-expanded=true]{outline:2px solid var(--accent)}.xx-goals a{display:flex;justify-content:space-between;align-items:center;gap:8px}.xx-chart-grade{font-size:11px;color:var(--muted);white-space:nowrap}.xx-chart-grade[data-grade=ap]{color:#b79af8}.xx-chart-grade[data-grade=fc]{color:#e168a2}.xx-chart-grade[data-grade=clear]{color:#69bd88}.xx-completion-count{display:block;font-size:12px;margin-top:5px}.xx-progress-difficulties button{min-width:0;font-size:clamp(8px,2.1vw,11px)}.xx-progress-difficulties [data-diff=EASY]{background:#b9f4d0;--diff-ink:#087c43}.xx-progress-difficulties [data-diff=NORMAL]{background:#b6edff;--diff-ink:#087ca5}.xx-progress-difficulties [data-diff=HARD]{background:#ffe5a0;--diff-ink:#986400}
.xx-goals a{padding:9px 0;color:inherit;font-weight:700;font-size:13px}

.xx-completion-switch{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%;box-sizing:border-box}
.xx-completion-switch button{min-width:0;padding:8px 2px;font-size:clamp(10px,2.7vw,13px)}
.xx-progress-difficulties{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.xx-progress-difficulties button{display:flex;flex-direction:column;align-items:center;background:transparent!important;border:0;padding:0;gap:4px;color:var(--ink);opacity:1}
.xx-completion-label{display:block;width:100%;box-sizing:border-box;padding:6px 0;border-radius:5px;color:var(--diff-ink);background:var(--completion-bg)}
.xx-progress-difficulties button[aria-pressed=true] .xx-completion-label{outline:2px solid var(--diff-ink);outline-offset:-2px}
.xx-progress-difficulties [data-diff=EASY]{--completion-bg:#b9f4d0}.xx-progress-difficulties [data-diff=NORMAL]{--completion-bg:#b6edff}.xx-progress-difficulties [data-diff=HARD]{--completion-bg:#ffe5a0}.xx-progress-difficulties [data-diff=EXPERT]{--completion-bg:#fbdada}.xx-progress-difficulties [data-diff=MASTER]{--completion-bg:#e8ddfa}.xx-progress-difficulties [data-diff=APPEND]{--completion-bg:#f8dce9}
.xx-completion-count{font-size:clamp(10px,2.7vw,14px);margin:0;color:var(--ink)}
.xx-level progress{appearance:none;-webkit-appearance:none;border:0;border-radius:999px;height:10px;background:var(--line);overflow:hidden;--fill:var(--accent)}
.xx-level [data-grade=clear] progress{--fill:#f4c84e}.xx-level [data-grade=fc] progress{--fill:#e168a2}.xx-level [data-grade=ap] progress{--fill:#9974dc}
.xx-level progress::-webkit-progress-bar{background:var(--line);border-radius:999px}
.xx-level progress::-webkit-progress-value{background:var(--fill);border-radius:999px}
.xx-level progress::-moz-progress-bar{background:var(--fill);border-radius:999px}

.xx-record-heading{text-align:center}.xx-record-diff{display:block;text-align:center;padding:8px 2px;border-radius:7px;font:800 12px var(--display)}.xx-record-diff[data-diff=APPEND]{background:#f8dce9;color:#a64e80}.xx-record-diff[data-diff=MASTER]{background:#e8ddfa;color:#8253bd}.xx-record-diff[data-diff=EXPERT]{background:#fbdada;color:#bd4848}.xx-records>span.muted{text-align:center}

.xx-records{grid-template-columns:minmax(0,1.65fr) minmax(0,1fr) minmax(0,1fr);gap:5px}
.xx-record-heading-title{font-size:clamp(10px,2.8vw,15px);white-space:nowrap;margin:9px 0}
.xx-record-heading{font-size:clamp(9px,2.5vw,12px);white-space:nowrap}
.xx-records button,.xx-records button[data-grade=ap]{background:transparent;font-size:16px;font-weight:800}
.xx-records button[data-diff=APPEND]{color:#d5a7bb}.xx-records button[data-diff=MASTER]{color:#b6a7d5}.xx-records button[data-diff=EXPERT]{color:#e99999}
`
