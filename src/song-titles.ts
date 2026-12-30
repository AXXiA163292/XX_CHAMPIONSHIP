export const songTitlesScript=String.raw`
window.xxSongTitles=(()=>{
 const fields=['displayTitle','romanizedTitle','title_en','title_jp','translatedTitle','title_kr','title_cn','title_tc']
 let field='displayTitle'
 try{const saved=localStorage.getItem('xx.songTitle');if(fields.includes(saved))field=saved}catch{}
 const valid=v=>typeof v==='string'&&!/^(?:[-–—]|n\/?a|#(?:N\/A|REF!|VALUE!)|null|undefined)?$/i.test(v.trim())?v.trim():''
 const pick=s=>s&&(valid(s[field])||fields.map(k=>valid(s[k])).find(Boolean)||valid(s.title))||''
 const links=new Map(),names=new Map(),ids=new Map(),pending=new Map()
 const norm=v=>String(v||'').trim().normalize('NFKC').toLowerCase()
 const key=url=>norm(url).split(/[?#]/)[0].replace(/\/+$/,'')
 function register(kind,rows){
  for(const s of rows){
   const id=kind+':'+s.id
   ids.set(id,s)
   for(const k of fields){
    const value=norm(valid(s[k]))
    if(value)names.set(value,names.has(value)&&names.get(value)!==id?null:id)
   }
   for(const d of ['ez','nm','hr','ex','ms','ap'])for(const suffix of ['LevelLink','LevelLinkSbuga']){
    const url=key(s[d+suffix]);if(url)links.set(url,id)
   }
  }
 }
 function lookup(chart){
  const url=key(chart?.url||chart?.levelUrl||chart?.chartUrl)
  const official=url.match(/\/levels\/(?:sss-|music-|sekai-best-)(\d+)-/)
  const id=links.get(url)||(official?'official:'+Number(official[1]):names.get(norm(chart?.title||chart?.song)))
  return ids.get(id)
 }
 function chart(c){return pick(lookup(c))||pick(c)||valid(c?.song)}
 function load(kind){
  if(!pending.has(kind))pending.set(kind,fetch('/api/songs?v=5&kind='+kind,{cache:'no-store'}).then(r=>r.json()).then(rows=>{
   if(!Array.isArray(rows))throw Error()
   register(kind,rows);return rows
  }).catch(()=>{pending.delete(kind);return []}))
  return pending.get(kind)
 }
 function ready(c){
  if(!c?.url&&!c?.levelUrl&&!c?.title)return Promise.resolve()
  const url=c.url||c.levelUrl||''
  return url?load(/untitledcharts/i.test(url)?'custom':'official'):Promise.all([load('official'),load('custom')])
 }
 const bindings=new WeakMap()
 function bind(node,c){
  const token={};bindings.set(node,token)
  node.textContent=chart(c)
  ready(c).then(()=>{if(bindings.get(node)===token)node.textContent=chart(c)})
  return node
 }
 return {pick,chart,bind,ready,load,register,field,lookup}
})();
`
