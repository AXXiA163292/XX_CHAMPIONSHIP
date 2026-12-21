export const shellScript=String.raw`
const drawer=$('siteDrawer'),menuButton=$('siteMenu')
menuButton.onclick=()=>drawer.showModal()
drawer.onclick=e=>{if(e.target===drawer||e.target.closest('button'))drawer.close()}
drawer.addEventListener('close',()=>menuButton.setAttribute('aria-expanded','false'))
menuButton.addEventListener('click',()=>menuButton.setAttribute('aria-expanded','true'))
$('quickSettings').onclick=()=>setPage('settings')
const startSelect=$('startPage')
for(const tab of drawer.querySelectorAll('[data-page]'))startSelect.add(new Option(tab.lastElementChild.textContent,tab.dataset.page))
startSelect.value=localStorage.getItem('xx.start')||'home'
startSelect.onchange=()=>localStorage.setItem('xx.start',startSelect.value)
$('findPlayer').onsubmit=e=>{
 e.preventDefault()
 const handle=$('findHandle').value.trim().split('#').pop()
 if(!/^[0-9]{1,24}$/.test(handle))return
 history.pushState({xxProfile:true},'','/profile/'+handle+location.hash)
 showPublicPlayer(handle)
}
function rememberProfile(handle,name){
 const recent=$('recentPlayers'),key='xx.recentPlayers'
 let players=JSON.parse(sessionStorage.getItem(key)||'[]')
 if(handle){
  players=[[String(handle),name],...players.filter(x=>x[0]!==String(handle))].slice(0,8)
  sessionStorage.setItem(key,JSON.stringify(players))
 }
 recent.hidden=!players.length
 recent.querySelector('div').replaceChildren(...players.map(([id,label])=>playerLink(id,label,'button small')))
}
rememberProfile()
const prefs=JSON.parse(localStorage.getItem('xx.catalog.controls')||'{}')
const savePrefs=()=>localStorage.setItem('xx.catalog.controls',JSON.stringify(prefs))
const catalogRegion=$('catalogRegion')
catalogRegion.value=prefs.region||''
catalogRegion.onchange=()=>{prefs.region=catalogRegion.value;savePrefs();location.reload()}
for(const key of ['upcoming','playable','announced','changes','ranked']){
 const input=$('notify-'+key)
 input.checked=prefs[key]??(key==='playable'||key==='changes'||key==='ranked')
 prefs[key]=input.checked
 input.onchange=()=>{
  prefs[key]=input.checked;savePrefs()
  if(key==='upcoming'){if(!input.checked){prefs.announced=false;savePrefs()}location.reload()}
  else if(key==='announced'&&input.checked&&!prefs.upcoming){prefs.upcoming=true;savePrefs();location.reload()}
  else renderUpdates()
 }
}
function catalogVisible(song){
 if(String(song.id).startsWith('tba-'))return prefs.upcoming
 if(!prefs.region)return true
 const stamp=Number(song['stamp_'+prefs.region])
 return stamp>0&&stamp<=Date.now()
}
window.xxCatalogVisible=catalogVisible
window.xxRegionFilter=!!prefs.region
const feedKey='xx.updates.'+(prefs.region||'all')
let updates=JSON.parse(localStorage.getItem(feedKey)||'[]')
let latestReleases=[]
function releaseDate(song,region){
 const dates=(region?[region]:['jp','en','kr','cn','tc']).map(r=>Number(song['stamp_'+r])).filter(n=>n>0)
 return dates.length?Math.min(...dates):0
}
async function rankedReleases(songs){
 const additions=await api('/api/ranked/additions')
 const customs=additions.some(a=>a.custom)?await api('/api/songs?v=5&kind=custom'):[]
 const lookup=new Map([...songs.filter(catalogVisible).map(s=>['official:'+s.id,s]),...customs.map(s=>['custom:'+s.id,s])])
 return additions.flatMap(a=>{
  const kind=a.custom?'custom':'official',song=lookup.get(kind+':'+a.id)
  const d=Object.keys(personalScoreModes).find(d=>personalScoreModes[d]===a.difficulty)
  if(!song||!d||!Number(song[d+'PlayLevel']))return []
  const label='Ranked Match · '+a.difficulty+' '+song[d+'PlayLevel']+(String(song[d+'IsPlus'])==='true'?'+':'')
  return [{type:'ranked',kind,song,d,label,at:a.at,text:label+' · '+song.displayTitle}]
 })
}
function renderUpdates(){
 const list=$('updateList')
 list.replaceChildren()
 const messages=updates.filter(x=>prefs[x.type]&&(x.type!=='announced'||prefs.upcoming))
 for(const entry of messages.filter(x=>!latestReleases.some(r=>r.text===x.text||x.type==='playable'&&x.text==='Now playable · '+r.song.displayTitle)).slice(0,6)){
  const line=make('p','',entry.text)
  list.append(line)
 }
 $('clearUpdates').hidden=!list.childElementCount
 for(const entry of latestReleases.filter(r=>r.type!=='ranked'||prefs.ranked).slice(0,12)){
  const {song,kind,d,at,label}=entry,link=make('a','xx-release'),img=make('img'),copy=make('span')
  link.href='#songs/'+kind+'/'+encodeURIComponent(song.id)+(d?'?difficulty='+d:'')
  img.loading='lazy';img.alt='';window.xxSongCover.set(img,song,kind,UNKNOWN_JACKET)
  copy.append(make('strong','',song.displayTitle),make('small','',label+' · '+new Date(at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})))
  link.append(img,copy);list.append(link)
 }
 $('updatesPanel').hidden=!list.childElementCount
}
$('clearUpdates').onclick=()=>{updates=[];$('siteMenu').classList.remove('new-updates');localStorage.removeItem(feedKey);renderUpdates()}
$('updateSettings').onclick=()=>setPage('settings')
renderUpdates()
let checkingCatalog=false
async function checkCatalog(){
 if(checkingCatalog||document.hidden)return
 checkingCatalog=true
 try{
  const response=await fetch('/api/songs?v=5&kind=official')
  if(!response.ok)return
  const rows=await response.json()
  if(!Array.isArray(rows)||!rows.length)return
  const key='xx.baseline.'+(prefs.region||'all'),old=JSON.parse(localStorage.getItem(key)||'null'),next={},batch=[]
  for(const s of rows){
   const tba=String(s.id).startsWith('tba-')
   if(!tba&&!catalogVisible(s))continue
   const values={}
   for(const d of ['ez','nm','hr','ex','ms','ap'])if(Number(s[d+'PlayLevel'])>0)
    values[d]=[s[d+'Judgment_en']||s[d+'Judgment'],s[d+'Ranked']||s[d+'Constant'],s[d+'PlayLevel']+(String(s[d+'IsPlus'])==='true'?'+':'')].filter(Boolean).join(' · ')
   if(!tba&&!Object.keys(values).length)continue
   next[s.id]=values
   if(!old)continue
   const title=s.displayTitle||s.romanizedTitle||s.id
   if(!old[s.id])batch.push({type:tba?'announced':'playable',text:(tba?'Upcoming':'Now playable')+' · '+title})
   else for(const [d,value] of Object.entries(values)){
    const before=old[s.id][d]
    if(before&&before!==value)batch.push({type:'changes',text:title+' · '+d.toUpperCase()+' · '+before+' → '+value})
   }
  }
  if(!Object.keys(next).length)return
  const releases=rows.filter(s=>catalogVisible(s)&&!String(s.id).startsWith('tba-')&&next[s.id]).map(song=>({song,kind:'official',at:releaseDate(song,prefs.region),label:'New release'})).filter(x=>x.at>0&&x.at<=Date.now()).sort((a,b)=>b.at-a.at).slice(0,12)
  latestReleases=releases;renderUpdates()
  try{
   const ranked=await rankedReleases(rows)
   const stampKey=feedKey+'.rankedAt',previous=localStorage.getItem(stampKey)
   if(previous)for(const x of ranked)if(x.at>Number(previous))batch.push({type:'ranked',text:x.text})
   localStorage.setItem(stampKey,String(Math.max(Number(previous),...ranked.map(x=>x.at))))
   latestReleases=releases.concat(ranked).sort((a,b)=>b.at-a.at)
  }catch{}
  const news=batch.filter(x=>prefs[x.type]&&(x.type!=='announced'||prefs.upcoming))
  updates=news.concat(updates).slice(0,60)
  localStorage.setItem(feedKey,JSON.stringify(updates))
  localStorage.setItem(key,JSON.stringify(next))
  renderUpdates()
  if(news.length){$('updateList').setAttribute('role','status');$('siteMenu').classList.add('new-updates')}
  if(news.length&&prefs.device&&window.Notification?.permission==='granted')new Notification('XX! · Song updates',{body:news[0].text+(news.length>1?' (+'+(news.length-1)+')':''),tag:'xx-songs'})
 }catch{}finally{checkingCatalog=false}
}
const device=$('notify-device')
device.disabled=!window.Notification
if(device.disabled)device.parentElement.style.display='none'
device.checked=!!prefs.device&&window.Notification?.permission==='granted'
device.onchange=async()=>{try{prefs.device=device.checked&&(await Notification.requestPermission())==='granted'}catch{prefs.device=false}device.checked=prefs.device;savePrefs()}
setTimeout(checkCatalog,250)
setInterval(checkCatalog,900000)
`
