export const shellScript=String.raw`
const drawer=$('siteDrawer'),menuButton=$('siteMenu')
menuButton.onclick=()=>drawer.showModal()
drawer.onclick=e=>{if(e.target===drawer||e.target.closest('button'))drawer.close()}
drawer.addEventListener('close',()=>menuButton.setAttribute('aria-expanded','false'))
menuButton.addEventListener('click',()=>menuButton.setAttribute('aria-expanded','true'))
$('quickSettings').onclick=()=>setPage('settings')
for(const key of ['xx.start','xx.lastPage'])if(localStorage.getItem(key)==='data')localStorage.setItem(key,'community')
const titleLanguage=$('songTitleLanguage')
titleLanguage.value=window.xxSongTitles.field
titleLanguage.onchange=()=>{localStorage.setItem('xx.songTitle',titleLanguage.value);location.reload()}
const startSelect=$('startPage')
for(const tab of drawer.querySelectorAll('[data-page]'))startSelect.add(new Option(tab.lastElementChild.textContent,tab.dataset.page))
startSelect.add(new Option('Last used tab','last'))
startSelect.value=localStorage.getItem('xx.start')||'home'
startSelect.onchange=()=>localStorage.setItem('xx.start',startSelect.value)
function rememberProfile(){}
function installAdminPlayerHold(card,handle){card.dataset.xxUserHandle=String(handle)}
function avatarHandle(target){
 const img=target?.closest?.('img');if(!img)return null
 const owner=img.closest('[data-xx-user-handle],a[href^="/profile/"]')
 const handle=owner?.dataset.xxUserHandle||owner?.getAttribute('href')?.match(/^\/profile\/([0-9]{1,24})$/)?.[1]
 return /^[0-9]{1,24}$/.test(handle||'')?handle:null
}
let avatarPress=null,avatarHoldTimer=null,avatarHeld=null
function cancelAvatarHold(){clearTimeout(avatarHoldTimer);avatarHoldTimer=null;avatarPress=null}
document.addEventListener('pointerdown',e=>{
 cancelAvatarHold();avatarHeld=null
 const handle=avatarHandle(e.target);if(!state.admin||!handle||e.isPrimary===false||e.button!==0)return
 avatarPress={handle,target:e.target,id:e.pointerId,x:e.clientX,y:e.clientY}
 avatarHoldTimer=setTimeout(()=>{
  const press=avatarPress;cancelAvatarHold()
  if(!state.admin||!press?.target.isConnected)return
  avatarHeld=press;switchAdminPlayer(press.handle)
 },450)
},true)
document.addEventListener('pointermove',e=>{if(avatarPress?.id===e.pointerId&&Math.hypot(e.clientX-avatarPress.x,e.clientY-avatarPress.y)>12)cancelAvatarHold()},true)
for(const event of ['pointerup','pointercancel','scroll'])document.addEventListener(event,cancelAvatarHold,true)
document.addEventListener('contextmenu',e=>{if(state.admin&&avatarHandle(e.target))e.preventDefault()},true)
document.addEventListener('click',e=>{if(avatarHeld&&avatarHandle(e.target)===avatarHeld.handle){e.preventDefault();e.stopImmediatePropagation();avatarHeld=null}},true)
function userEditGear(handle){
 const gear=make('button','directory-admin-gear');gear.type='button';gear.title='Edit user';gear.setAttribute('aria-label','Edit user')
 gear.style.cssText='width:32px;height:32px;place-items:center;border:0;border-radius:8px;background:var(--surface2);color:var(--ink);padding:4px;cursor:pointer'
 gear.innerHTML=$('quickSettings').innerHTML;const svg=gear.querySelector('svg');if(svg){svg.setAttribute('width','18');svg.setAttribute('height','18');svg.style.width='18px';svg.style.height='18px'}
 gear.hidden=!state.admin;gear.style.display=state.admin?'grid':'none'
 gear.onclick=e=>{e.preventDefault();e.stopPropagation();if(state.admin)editPublicDirectoryUser(handle)}
 return gear
}
async function editPublicDirectoryUser(handle){
 if(!state.admin)return
 const dialog=make('dialog'),form=make('form'),title=make('h3','','Edit user'),status=make('div'),save=make('button','button primary','Save'),cancel=make('button','button','Cancel')
 dialog.style.cssText='width:min(420px,90vw);max-width:90vw;max-height:86dvh;overflow:auto;border:1px solid var(--line);border-radius:16px;padding:20px;background:var(--surface2);color:var(--ink)'
 form.style.cssText='display:grid;gap:12px'
 function field(label,value,type){
  const wrap=make('label','field'),input=make('input');wrap.style.cssText='display:grid;gap:5px';input.type=type||'text';input.value=value||'';input.style.cssText='appearance:none;border-radius:9px;min-height:44px;font:inherit;padding:10px 12px;background:var(--surface);color:var(--ink);border:1px solid var(--line)';wrap.append(make('span','',label),input);form.append(wrap);return input
 }
 form.append(title)
 const name=field('Display name',''),handleInput=field('Sonolus handle',''),discord=field('Discord UID','')
 handleInput.inputMode=discord.inputMode='numeric';handleInput.maxLength=24;discord.maxLength=32
 const ranked=make('button','button');ranked.type='button';ranked.setAttribute('role','switch');ranked.setAttribute('aria-label','Ranked Match');ranked.style.cssText='display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:9px';const rankLabel=make('span','','Ranked Match'),rankValue=make('span');ranked.append(rankLabel,rankValue);let rankedOn=false;function setRanked(value){rankedOn=value;ranked.setAttribute('aria-checked',String(value));rankValue.textContent=value?'On':'Off';rankValue.style.color=value?'var(--accent)':'var(--muted)'}ranked.onclick=()=>setRanked(!rankedOn);form.append(ranked)
 const artField=make('div','field'),artPreview=make('img'),artActions=make('div'),chooseArtButton=make('button','button small','Choose artwork'),uploadArt=make('button','button small','Upload'),removeArtButton=make('button','button small','Remove'),artFile=make('input');artPreview.style.cssText='width:100%;max-height:140px;object-fit:cover;border-radius:9px';artPreview.hidden=true;artFile.type='file';artFile.accept='image/*';artFile.hidden=true;artActions.style.cssText='display:flex;gap:6px;flex-wrap:wrap';for(const button of [chooseArtButton,uploadArt,removeArtButton])button.type='button';artActions.append(chooseArtButton,uploadArt,removeArtButton);artField.append(make('span','','Display Art'),artPreview,artActions,artFile);form.append(artField)
 const liveField=make('fieldset'),legend=make('legend','','Live card · Project SEKAI 2★ / Hololive 3★'),character=make('select'),grid=make('div'),cardStatus=make('p'),clear=make('button','button small','Remove card')
 liveField.style.cssText='min-width:0;border:1px solid var(--line);border-radius:10px;padding:10px;display:grid;gap:8px'
 grid.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;max-height:240px;overflow:auto'
 cardStatus.style.cssText='margin:0;font-size:12px';clear.type='button';character.setAttribute('aria-label','Card character')
 character.append(new Option('Choose character',''));artCharacters.forEach((v,i)=>character.append(new Option(v,String(i+1))));Object.entries(holoCharacterAssets).forEach(([name,id])=>character.append(new Option(name,String(100000+Number(id)))))
 liveField.append(legend,character,cardStatus,grid,clear);form.append(liveField)
 let liveInfo=null,selected=null,cardDirty=false,cardRequest=0
 function publishSelection(){
  clear.disabled=!selected
  for(const button of grid.querySelectorAll('button'))button.setAttribute('aria-pressed',String(Number(button.dataset.id)===selected?.id&&Number(character.value)===selected?.character))
  cardStatus.textContent=selected&&selected.character===Number(character.value)?'Selected live card #'+selected.id:'Choose a live card.'
 }
 async function loadTwoStarChoices(){
  const request=++cardRequest,char=Number(character.value);grid.replaceChildren()
  if(!char){publishSelection();return}
  cardStatus.textContent='Loading cards…'
  try{
   const cards=await api('/api/live-art/cards?character='+char+'&rarity=2')
   if(request!==cardRequest||!dialog.open)return
   for(const card of cards){
    const button=make('button','art-game-card'),img=make('img');button.type='button';button.dataset.id=String(card[0]);button.title=card[2];button.setAttribute('aria-label',card[2]);button.style.cssText='padding:3px;min-width:0;border-radius:8px'
    img.src=char>=100000?'/api/live-art/hololive?id='+encodeURIComponent(card[1]):artCardThumb(card,false);if(char>=100000)img.onerror=()=>{img.onerror=null;img.src='https://cdn.holodori.dev/assets/assetbundles/img_card_full_'+card[1]+'/img_card_full_'+card[1]+'_unsquished.webp'};img.loading='lazy';img.alt=card[2];img.style.cssText='display:block;width:100%;aspect-ratio:1;object-fit:contain';button.append(img)
    button.onclick=()=>{selected={character:char,id:card[0]};cardDirty=true;publishSelection()}
    grid.append(button)
   }
   publishSelection()
  }catch(err){if(request===cardRequest)cardStatus.textContent=err.message||'Cards unavailable.'}
 }
 character.onchange=loadTwoStarChoices
 clear.onclick=()=>{selected=null;cardDirty=true;publishSelection()}
 const actions=make('div');actions.style.cssText='display:flex;justify-content:flex-end;gap:8px';cancel.type='button';save.type='submit';save.disabled=true;actions.append(cancel,save);form.append(status,actions);dialog.append(form);document.body.append(dialog)
 cancel.onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();status.textContent='Loading…'
 try{
  const [data,cardInfo]=await Promise.all([api('/api/admin/users'),api('/api/admin/user-live-card?handle='+encodeURIComponent(handle))]),user=(data.users||[]).find(u=>String(u.handle)===String(handle))
  if(!user)throw Error('User is not in the registered directory.')
  name.value=user.displayName||'';handleInput.value=String(user.handle);handleInput.disabled=String(user.handle)==='163292';discord.value=user.discordId||'';setRanked(user.rankedMatch!==false);
  function syncArt(info){liveInfo=info;selected=info.card;cardDirty=false;character.value=String(selected?.character||info.artCharacter||'');character.disabled=false;artPreview.hidden=!info.hasArt;if(info.hasArt)artPreview.src='/api/profile/'+encodeURIComponent(handle)+'/result-art?v='+Date.now();else artPreview.removeAttribute('src');removeArtButton.disabled=!info.hasArt;loadTwoStarChoices()}
  const owner={adminArt:true,handle,liveCard:cardInfo.card,active:()=>dialog.open,onError:e=>{status.textContent=e.message},onSaved:async()=>{const info=await api('/api/admin/user-live-card?handle='+encodeURIComponent(handle));owner.liveCard=info.card;syncArt(info);status.textContent='Artwork updated.'}};
  chooseArtButton.onclick=()=>openManagedArt(owner);uploadArt.onclick=()=>artFile.click();artFile.onchange=async()=>{try{if(artFile.files[0])await openArtEditor(artFile.files[0],null,owner)}catch(e){status.textContent=e.message}finally{artFile.value=''}};removeArtButton.onclick=async()=>{try{await updateArt(null,null,owner)}catch(e){status.textContent=e.message}};
  syncArt(cardInfo);status.textContent='';save.disabled=false
  form.onsubmit=async e=>{
   e.preventDefault();if(!state.admin||save.disabled)return
   const newHandle=handleInput.value.trim();if(!/^[0-9]{1,24}$/.test(newHandle)){status.textContent='Enter a valid Sonolus handle.';return}
   const uid=discord.value.trim();if(uid&&!/^[0-9]{1,32}$/.test(uid)){status.textContent='Discord UID must contain digits only.';return}
   save.disabled=true;status.textContent='Saving…'
   try{
    const latest=await api('/api/admin/users'),users=latest.users||[]
    if(!users.some(u=>String(u.handle)===String(handle)))throw Error('User no longer exists.')
    if(uid&&users.some(u=>String(u.handle)!==String(handle)&&String(u.discordId||'')===uid))throw Error('Discord UID already exists.')
    if(users.some(u=>String(u.handle)!==String(handle)&&String(u.handle)===newHandle))throw Error('Handle already exists.')
    if(cardDirty)await api('/api/admin/user-live-card?handle='+encodeURIComponent(handle),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({card:selected})})
    await api('/api/admin/user-edit?handle='+encodeURIComponent(handle),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:newHandle,displayName:name.value.trim(),discordId:uid,rankedMatch:rankedOn})})
    publicDirectoryPromise=null;publicDirectoryAt=0;dialog.close();if(state.page==='users')loadPublicDirectory();if($('publicPlayer').open&&profilePath()===String(handle))showPublicPlayer(newHandle)
   }catch(err){status.textContent=err.message||'Could not save user.';save.disabled=false}
  }
 }catch(err){status.textContent=err.message||'Could not load user.'}
}
let directoryLoading=false
async function loadPublicDirectory(){
 if(directoryLoading)return
 directoryLoading=true
 const root=$('publicUsers')
 try{
  const data=await publicDirectory()
  const users=data.slice().sort((a,b)=>a.displayName.localeCompare(b.displayName))
  root.replaceChildren(...users.map(u=>{
   const card=playerLink(u.handle,'','public-user-card'),img=make('img'),name=make('strong','',u.displayName)
   img.alt='';img.loading='lazy';if(u.avatar)img.src=u.avatar;else img.style.visibility='hidden'
   img.onerror=()=>{img.style.visibility='hidden'}
   name.title=u.displayName;card.append(img,name);installAdminPlayerHold(card,u.handle)
   const wrap=make('div'),gear=userEditGear(u.handle);wrap.style.cssText='position:relative;min-width:0';gear.style.cssText+=';position:absolute;top:4px;right:4px;z-index:2';wrap.append(card,gear);return wrap
  }))
 }catch{root.textContent='Unable to load users.'}
 finally{directoryLoading=false}
}
// Authentication can finish after the public directory has already rendered.
function syncDirectoryAdminControls(){
 const admin=!!state.admin
 for(const gear of document.querySelectorAll('.directory-admin-gear')){
  gear.hidden=!admin;gear.style.display=admin?'grid':'none'
 }
}

window.addEventListener('xx-page',e=>{if(e.detail==='users')loadPublicDirectory()})
if(location.hash.split('/')[0]==='#users')loadPublicDirectory()
const prefs=JSON.parse(localStorage.getItem('xx.catalog.controls')||'{}')
const savePrefs=()=>localStorage.setItem('xx.catalog.controls',JSON.stringify(prefs))
window.xxRestoreCatalogControls=()=>{Object.assign(prefs,JSON.parse(localStorage.getItem('xx.catalog.controls')||'{}'));catalogRegion.value=prefs.region||'';startSelect.value=localStorage.getItem('xx.start')||'home';for(const key of ['upcoming'])$('notify-'+key).checked=!!prefs[key];window.xxRegionFilter=!!prefs.region;renderUpdates()};
function reloadCatalogPreferences(){window.xxRegionFilter=!!prefs.region;window.dispatchEvent(new Event('xx-catalog-preferences'));renderUpdates()}
const catalogRegion=$('catalogRegion')
catalogRegion.value=prefs.region||''
catalogRegion.onchange=()=>{prefs.region=catalogRegion.value;savePrefs();reloadCatalogPreferences()}
for(const key of ['upcoming']){
 const input=$('notify-'+key)
 input.checked=prefs[key]??(key==='playable'||key==='changes'||key==='ranked')
 prefs[key]=input.checked
 input.onchange=()=>{
  prefs[key]=input.checked;savePrefs();
  if(key==='upcoming'){if(!input.checked){prefs.announced=false;savePrefs()}reloadCatalogPreferences()}
  else if(key==='announced'&&input.checked&&!prefs.upcoming){prefs.upcoming=true;savePrefs();reloadCatalogPreferences()}
  else renderUpdates()
 }
}
function catalogVisible(song){
 if(song.hololive)return true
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
const unreadKey='xx.unread.navigation';
let unreadPages=new Set(JSON.parse(localStorage.getItem(unreadKey)||'[]'));
function paintUnread(){menuButton.classList.toggle('new-updates',unreadPages.size>0);for(const tab of drawer.querySelectorAll('[data-page]'))tab.classList.toggle('new-updates',unreadPages.has(tab.dataset.page));localStorage.setItem(unreadKey,JSON.stringify([...unreadPages]))}
function markUnread(page){if(location.hash.split('/')[0]!=='#'+page)unreadPages.add(page);paintUnread()}
const newsId=p=>String(p.id||p.title+'|'+p.time)
const newsKey='xx.news.unread'
let unreadNews=new Set(JSON.parse(localStorage.getItem(newsKey)||'[]'))
function syncNews(){
 localStorage.setItem(newsKey,JSON.stringify([...unreadNews]))
 if(unreadNews.size)unreadPages.add('news');else unreadPages.delete('news')
 paintUnread()
}
window.addEventListener('xx-page',e=>{if(e.detail!=='news')unreadPages.delete(e.detail);paintUnread()})
window.xxTrackNews=posts=>{
 if(!posts.length)return
 const key='xx.news.snapshot',old=JSON.parse(localStorage.getItem(key)||'null'),ids=posts.map(newsId)
 const migrate=!localStorage.getItem(newsKey)&&unreadPages.has('news')
 unreadNews=new Set(ids.filter((id,i)=>unreadNews.has(id)||(old&&!old.includes(id))||((!old||migrate)&&Date.now()-(Number(posts[i].time)||Date.parse(posts[i].time))<86400000)))
 localStorage.setItem(key,JSON.stringify(ids));syncNews()
}
window.xxHighlightNews=(card,post)=>{
 card.dataset.newsId=newsId(post)
 if(unreadNews.has(newsId(post))){card.classList.add('xx-unread-news');card.setAttribute('aria-description','Unread')}
}
window.xxReadNews=post=>{
 if(!unreadNews.delete(newsId(post)))return
 for(const card of document.querySelectorAll('.xx-unread-news'))if(card.dataset.newsId===newsId(post)){card.classList.remove('xx-unread-news');card.removeAttribute('aria-description')}
 syncNews()
}
paintUnread();
// Keep unread state per feed entry so opening Home does not clear unrelated updates.
function updateReleaseHighlights(scope,entries,keyOf){
 const storageKey=feedKey+'.itemDots.'+scope,now=Date.now(),day=86400000
 const saved=localStorage.getItem(storageKey),first=saved===null
 let rows
 try{rows=new Map(JSON.parse(saved||'[]'))}catch{rows=new Map()}
 for(const [key,value] of rows)if(value.at<now-30*day)rows.delete(key)
 for(const entry of entries){
  const at=Number(entry.at),key=keyOf(entry)
  if(!Number.isFinite(at)||at>now||at<now-30*day||rows.has(key))continue
  rows.set(key,{at,unread:!first||at>=now-day})
 }
 if(entries.length||saved!==null)localStorage.setItem(storageKey,JSON.stringify([...rows]))
 return (entry,link)=>{
  const key=keyOf(entry)
  if(!rows.get(key)?.unread)return
  // Highlight the whole row without shifting its contents or changing its height.
  link.classList.add('xx-unread-release')
  link.setAttribute('aria-description','New update')
  Object.assign(link.style,{background:'color-mix(in srgb,var(--accent,#b52d75) 20%,transparent)',borderRadius:'10px',marginInline:'-6px',paddingInline:'6px'})
  link.addEventListener('click',()=>{
   // Read only the opened entry, preserving other highlights and subsequent updates.
   let latest
   try{latest=new Map(JSON.parse(localStorage.getItem(storageKey)||'[]'))}catch{latest=rows}
   if(latest.has(key)){latest.get(key).unread=false;localStorage.setItem(storageKey,JSON.stringify([...latest]))}
   link.classList.remove('xx-unread-release');link.removeAttribute('aria-description');for(const prop of ['background','borderRadius','marginInline','paddingInline'])link.style[prop]=''
  },{once:true})
 }
}
function releaseHighlightKey(entry){return JSON.stringify([entry.kind,entry.song.id,entry.d||'',entry.at])}
function releaseDate(song,region){
 if(song.hololive){const raw=song.releaseDate||song.publishedAt||song.releasedAt;const n=Number(raw);return n>0?(n<1e12?n*1000:n):Date.parse(raw)||0}
 const dates=['jp','en','kr','cn','tc'].map(r=>Number(song['stamp_'+r])).filter(n=>Number.isFinite(n)&&n>0);if(region)return Number(song['stamp_'+region])||0
 return dates.length?Math.min(...dates):0
}
async function rankedReleases(songs){
 const additions=await api('/api/ranked/additions')
 const customs=additions.some(a=>a.custom)?await api('/api/songs?v=5&kind=custom'):[]
 const lookup=new Map([...songs.filter(catalogVisible).map(s=>['official:'+s.id,s]),...customs.map(s=>['custom:'+s.id,s])])
 return additions.filter(a=>a.custom).flatMap(a=>{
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

 const visible=latestReleases.filter(r=>r.at>=Date.now()-30*86400000&&(r.at<=Date.now()||r.type!=='ranked')).slice(0,12)
 const releaseHighlights=updateReleaseHighlights('releases',visible.filter(x=>x.type!=='ranked'),releaseHighlightKey)
 const rankedHighlights=updateReleaseHighlights('ranked',visible.filter(x=>x.type==='ranked'),releaseHighlightKey)
 for(const entry of visible){
  const {song,kind,d,at,label}=entry,link=make('a','xx-release'),img=make('img'),copy=make('span')
  link.href='#songs/'+kind+'/'+encodeURIComponent(song.id)+(d?'?difficulty='+d:'')
  img.loading='lazy';img.alt='';window.xxSongCover.set(img,song,kind,UNKNOWN_JACKET)
  const meta=make('small','',entry.type==='ranked'?'Added to ranked match pool':(at>Date.now()?'Upcoming · ':'')+new Date(at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}))
  const levels=make('span','xx-levels')
  for(const mode of Object.keys(personalScoreModes).reverse().filter(m=>scoreLevel(song,m)>0).sort((a,b)=>scoreLevel(song,b)-scoreLevel(song,a))){
   const value=scoreLevel(song,mode),number=make('b','',String(song[mode+'PlayLevel'])+(value>Number(song[mode+'PlayLevel'])?'+':''))
   number.dataset.diff=mode
   number.title=personalScoreModes[mode]
   levels.append(number)
  }
  if(levels.childElementCount)meta.append(levels)
  copy.append(make('strong','',window.xxSongTitles.pick(song)),meta)
  const cover=make('div');cover.style.cssText='position:relative;flex:0 0 44px;width:44px;height:44px;overflow:hidden;border-radius:8px';cover.append(img);if(d){const badge=make('span','score-jacket-level',song[d+'PlayLevel']+(String(song[d+'IsPlus'])==='true'?'+':''));badge.dataset.diff=d;badge.style.cssText='position:absolute;top:0;left:0;font-size:7px;width:30%;height:auto;min-width:0;min-height:0;box-sizing:border-box;padding:1px 0;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.1;white-space:nowrap;z-index:1';cover.append(badge)};(entry.type==='ranked'?rankedHighlights:releaseHighlights)(entry,link);link.append(cover,copy);list.append(link)
 }
 $('updatesPanel').hidden=!list.childElementCount
}
$('updateSettings')?.remove()
renderUpdates()
async function renderCatalogChanges(){
 const results=await Promise.all(['official','custom'].map(async kind=>{
  const data=await api('/api/songs?kind='+kind+'&changes=1')
  return (data.changes||[]).map(change=>({...change,kind:change.hololive?'hololive':kind,at:data.at}))
 }))
 const changes=results.flat(),changeKey=feedKey+'.changesSnapshot',signature=JSON.stringify(changes.map(x=>[x.kind,x.id,x.d,x.from,x.to,x.at])),previous=localStorage.getItem(changeKey);if(previous!==null&&previous!==signature&&changes.length)markUnread('home');localStorage.setItem(changeKey,signature);
 const root=$('judgmentChangesList')
 root.replaceChildren()
 const format=(node,v)=>{if(v.level)node.append(document.createTextNode(String(v.level)+' '));if(v.judgment)node.append(make('i','',String(v.judgment).replace(/\*\*/g,'')));if(v.constant)node.append(document.createTextNode(' ('+String(v.constant).replace(',','.')+')'))}
 for(const entry of results.flat().sort((a,b)=>b.at-a.at)){
  const link=make('a','xx-release'),copy=make('span')
  link.href='#songs/'+entry.kind+'/'+encodeURIComponent(entry.id)+'?difficulty='+entry.d
  const change=make('small');change.style.display='block';if(entry.from?.judgment){format(change,entry.from);change.append(document.createTextNode(' → '));}format(change,entry.to);copy.append(make('strong','',window.xxSongTitles.pick(entry)),change)
  const tiers=['lowest-','last place','lower','appropriate','high','top','top+'],num=v=>{const s=String(v??'').trim().replace(',','.');return s?Number(s):NaN},level=v=>{const s=String(v??'').trim();return s?parseFloat(s)+(s.endsWith('+')?0.5:0):NaN},rank=v=>tiers.indexOf(String(v??'').replaceAll('**','').trim().toLowerCase().replaceAll(' ','').replace('lastplace','last place')),before=entry.from||{},after=entry.to||{};
  const added=!before.level&&!before.constant&&!before.judgment,newJudgment=rank(before.judgment)<0&&rank(after.judgment)>=0,base=rank('Appropriate'),delta=(num(after.constant)-num(before.constant))||(level(after.level)-level(before.level))||(rank(after.judgment)-rank(before.judgment)),type=added?'add':newJudgment?'add':delta>0?'buff':delta<0?'nerf':'change';
  if(type==='change')continue;const badge=make('span');badge.setAttribute('aria-label',type);badge.style.cssText='display:flex;align-items:center;justify-content:center;flex:0 0 32px;width:32px;height:32px;border-radius:10px;background:'+((entry.kind==='custom'||String(after.judgment||before.judgment||'').includes('**'))?(type==='nerf'?'#b52d75;color:#fbd0e5':'#fbd0e5;color:#b52d75'):type==='add'?'#ffdfb8;color:#b85b00':type==='buff'?'#c9e4ff;color:#1768bd':'#ffd0d5;color:#bd2639');const glyph=document.createElementNS('http://www.w3.org/2000/svg','svg');glyph.setAttribute('viewBox','0 0 24 24');glyph.setAttribute('width','19');glyph.setAttribute('height','19');glyph.setAttribute('aria-hidden','true');const shape=document.createElementNS('http://www.w3.org/2000/svg','path');shape.setAttribute('d',type==='add'?'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z':type==='buff'?'M12 5 21 19H3Z':'M3 5h18L12 19Z');shape.setAttribute('fill','currentColor');glyph.append(shape);badge.append(glyph);
  const cover=make('div'),img=make('img');cover.style.cssText='position:relative;flex:0 0 44px;width:44px;height:44px;overflow:hidden;border-radius:8px';img.loading='lazy';img.alt='';window.xxSongCover.set(img,{id:entry.id,row:entry.row,jacketUrl:entry.jacketUrl,hololive:entry.kind==='hololive'},entry.kind,UNKNOWN_JACKET);cover.append(img);const difficulty=make('span','score-jacket-level',String(after.level||before.level||''));difficulty.dataset.diff=entry.d;difficulty.style.cssText='position:absolute;top:0;left:0;font-size:10px;min-width:0;min-height:0;padding:2px 4px;line-height:1.1;z-index:1';cover.append(difficulty);link.append(badge,cover,copy);root.append(link)
 }
 if(!root.childElementCount)root.append(make('p','','No recent changes'))
 $('judgmentChangesPanel').hidden=false
}
let checkingCatalog=false
async function checkCatalog(){
 if(checkingCatalog||document.hidden)return
 checkingCatalog=true
 renderCatalogChanges().catch(()=>{$('judgmentChangesList').textContent='Unable to load changes.'})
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
   const title=window.xxSongTitles.pick(s)||s.id
   if(!old[s.id])batch.push({type:tba?'announced':'playable',text:(tba?'Upcoming':'Now playable')+' · '+title})
   else for(const [d,value] of Object.entries(values)){
    const before=old[s.id][d]
    if(before&&before!==value)batch.push({type:'changes',text:title+' · '+d.toUpperCase()+' · '+before+' → '+value})
   }
  }
  if(!Object.keys(next).length)return
  const releases=rows.filter(s=>catalogVisible(s)&&!String(s.id).startsWith('tba-')&&next[s.id]).map(song=>({song,kind:song.hololive?'hololive':'official',at:releaseDate(song,prefs.region),label:'New release'})).filter(x=>x.at>=Date.now()-30*86400000).sort((a,b)=>b.at-a.at).slice(0,12)
  latestReleases=releases;renderUpdates()
  try{
   const ranked=await rankedReleases(rows)
   const stampKey=feedKey+'.rankedAt',previous=localStorage.getItem(stampKey)
   if(previous)for(const x of ranked)if(x.at>Number(previous))batch.push({type:'ranked',text:x.text})
   localStorage.setItem(stampKey,String(Math.max(Number(previous),...ranked.map(x=>x.at))))
   latestReleases=releases.concat(ranked).sort((a,b)=>b.at-a.at)
  }catch{}
  const news=batch.filter(x=>x.type!=='announced'||prefs.upcoming)
  updates=news.concat(updates).slice(0,60)
  localStorage.setItem(feedKey,JSON.stringify(updates))
  localStorage.setItem(key,JSON.stringify(next))
  renderUpdates()
  if(news.length){$('updateList').setAttribute('role','status');markUnread('home')}
  
 }catch{}finally{checkingCatalog=false}
}
setTimeout(checkCatalog,250)
setInterval(checkCatalog,900000)
`
