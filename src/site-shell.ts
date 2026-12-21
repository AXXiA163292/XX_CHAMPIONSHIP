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
for(const key of ['upcoming','playable','announced','changes']){
 const input=$('notify-'+key)
 input.checked=prefs[key]??(key==='playable'||key==='changes')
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
function renderUpdates(){
 const list=$('updateList')
 list.replaceChildren()
 for(const entry of updates.filter(x=>prefs[x.type]&&(x.type!=='announced'||prefs.upcoming)).slice(0,20)){
  const line=make('p','',entry.text)
  list.append(line)
 }
 $('clearUpdates').hidden=!list.childElementCount
 if(!list.childElementCount)list.append(make('p','muted','No new song updates.'))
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
setTimeout(checkCatalog,2000)
setInterval(checkCatalog,900000)
`
