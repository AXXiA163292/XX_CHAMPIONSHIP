export const strategyScript=String.raw`
const strategyBase='https://raw.githubusercontent.com/Sbotga/strategies/refs/heads/main/'
const strategyCache=new Map()
async function guideFile(path){
 if(!strategyCache.has(path))strategyCache.set(path,get(strategyBase+path).catch(error=>{strategyCache.delete(path);throw error}))
 return strategyCache.get(path)
}
async function strategyBrowser(controls,results,token,selected){
 const search=make('input'),grid=make('div','xx-guides')
 search.type='search';search.placeholder='Search songs or artists';search.setAttribute('aria-label',search.placeholder)
 controls.append(search)
 addLink(controls,'Strategies by Sbotga and contributors','https://github.com/Sbotga/strategies')
 try{
  const [meta,songs]=await Promise.all([guideFile('meta.json'),dataCatalog.official||get('/api/songs?v=5&kind=official')])
  if(token!==dataVersion)return
  dataCatalog.official=songs
  const ids=new Set(meta.exists.map(String))
  const available=songs.filter(s=>ids.has(String(s.id))).map(song=>({song,index:window.xxSongSearch.index(song,[artist(song)])}))
  function draw(){
   grid.replaceChildren()
   for(const {song:s,index} of available){
    if(!Number.isFinite(window.xxSongSearch.score(index,search.value)))continue
    const row=make('details','xx-guide'),heading=make('summary'),img=make('img'),body=make('div')
    img.loading='lazy';img.alt='';window.xxSongCover.set(img,s,'official',unknown)
    heading.append(img,make('strong','',s.displayTitle||s.id))
    row.append(heading,body);grid.append(row)
    row.ontoggle=async()=>{
     if(!row.open||row.dataset.loaded)return
     row.dataset.loaded='1';body.textContent='Loading strategy…'
     try{
      const data=await guideFile(s.id+'/meta.json')
      if(!row.isConnected||token!==dataVersion)return
      const picker=make('div','sb-diffs'),guide=make('div')
      body.replaceChildren(picker,guide)
      function image(path,title){
       const url=new URL(String(s.id)+'/'+path,strategyBase)
       if(!url.href.startsWith(strategyBase+s.id+'/'))return make('span')
       const photo=make('img'),zoom=btn('',()=>window.xxOpenImageLightbox(url.href,title),'xx-guide-image')
       photo.loading='lazy';photo.alt=title;photo.src=url.href
       photo.onerror=()=>{zoom.textContent='Image unavailable'}
       zoom.append(photo);return zoom
      }
      function cards(items){
       for(const entry of items||[]){
        const card=make('article','xx-method'),title=entry.title||'Full chart'
        card.append(make('strong','',title),make('small','',[entry.author,entry.fingers&&entry.fingers+' fingers'].filter(Boolean).join(' · ')))
        if(entry.description)card.append(make('p','sb-prose',entry.description))
        card.append(image(entry.path,title));guide.append(card)
       }
      }
      function show(d){
       guide.replaceChildren()
       for(const b of picker.children)b.setAttribute('aria-pressed',String(b.dataset.d===d))
       const info=data[names[d].toLowerCase()],sections=Object.entries(info.sections||{})
       const choices=make('select')
       choices.setAttribute('aria-label','Chart section')
       if(info.strats?.length)choices.add(new Option('Full chart','all'))
       sections.forEach(([label],i)=>choices.add(new Option(label,String(i))))
       function section(){
        guide.replaceChildren()
        if(choices.options.length>1)guide.append(choices)
        if(choices.value==='all'){cards(info.strats);return}
        const part=sections[Number(choices.value)]?.[1]
        if(!part)return
        const caption=[part.start_measure!=null&&'Measures '+part.start_measure+'–'+part.end_measure,part.start_combo!=null&&'Combo '+part.start_combo+'–'+part.end_combo].filter(Boolean).join(' · ')
        guide.append(make('p','',caption))
        if(part.raw){const raw=make('details');raw.append(make('summary','','Original chart'),image(part.raw,caption));guide.append(raw)}
        cards(part.strategies)
       }
       choices.onchange=section;section()
      }
      const modes=Object.keys(names).filter(d=>data[names[d].toLowerCase()])
      for(const d of modes)picker.append(chip(btn(names[d]+' '+level(s,d),()=>show(d)),d))
      if(modes.length)show(modes[0]);else body.textContent='No guides available.'
     }catch{delete row.dataset.loaded;body.textContent='Could not load this guide. Reopen to retry.'}
    }
    if(String(s.id)===selected)row.open=true
   }
   if(!grid.childElementCount)grid.append(make('p','','No matching strategies.'))
  }
  search.oninput=draw;results.replaceChildren(grid);draw()
 }catch{if(token===dataVersion)results.replaceChildren(btn('Retry loading strategies',()=>renderData()))}
}
`
export const strategyStyle=`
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
