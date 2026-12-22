// Shared image viewer and media actions for the website and Android WebView.
export const mediaUIScript=String.raw`
function mediaURL(node){return node?.dataset?.mediaSrc||node?.currentSrc||node?.src||node?.querySelector?.('source')?.src||''}
function downloadableURL(value){if(!value)return null;try{const u=new URL(value,location.href);return ['https:','blob:','data:'].includes(u.protocol)?u:null}catch{return null}}
function mediaFilename(url,alt='',type=''){
 let name='';try{name=decodeURIComponent(url.pathname.split('/').filter(Boolean).pop()||'')}catch{}
 if(!/\.[a-z0-9]{2,6}$/i.test(name)){
  const ext=({'image/png':'png','image/webp':'webp','image/jpeg':'jpg','image/gif':'gif','audio/mpeg':'mp3','audio/mp4':'m4a','audio/ogg':'ogg','video/mp4':'mp4','video/webm':'webm'})[type.split(';')[0]]
  name=(alt||name||'XX-media')+(ext?'.'+ext:'')
 }
 return name.replace(/[\x00-\x1f<>:"/\\|?*]/g,'_').slice(0,160)||'XX-media'
}
function mediaNotice(message){
 let el=document.getElementById('xxMediaNotice')
 if(!el){el=document.createElement('div');el.id='xxMediaNotice';el.setAttribute('role','status');document.body.append(el)}
 const modal=[...document.querySelectorAll('dialog[open]')].at(-1)
 if(modal&&!modal.contains(el))modal.append(el);else if(!modal&&el.parentElement!==document.body)document.body.append(el)
 el.textContent=message;el.hidden=false;clearTimeout(el.timer);el.timer=setTimeout(()=>{el.hidden=true},2600)
}
function downloadLink(href,name){const a=document.createElement('a');a.href=href;a.download=name;a.rel='noopener';document.body.append(a);a.click();a.remove()}
async function saveMediaBlob(blob,name){
 const native=window.XXNativeMedia
 if(!native?.beginBlob)return false
 if(!native.beginBlob(name,(blob.type||'').split(';')[0]))throw Error('Could not create download')
 let ok=false
 try{
  for(let offset=0;offset<blob.size;offset+=192000){
   const buffer=new Uint8Array(await blob.slice(offset,offset+192000).arrayBuffer())
   let text='';for(let i=0;i<buffer.length;i+=8192)text+=String.fromCharCode(...buffer.subarray(i,i+8192))
   if(!native.writeBlob(btoa(text)))throw Error('Could not write download')
  }
  ok=true
 }finally{if(!native.finishBlob(ok)||!ok)throw Error('Could not save download')}
 mediaNotice('Download saved');return true
}
window.xxSaveMediaBlob=saveMediaBlob
async function downloadMedia(value,alt='',type=''){
 const url=downloadableURL(value);if(!url)return
 const name=mediaFilename(url,alt,type)
 try{
  if(url.protocol==='https:'&&window.XXNativeMedia?.download(url.href,name,type)){mediaNotice('Download started');return}
  if(url.protocol==='blob:'||url.protocol==='data:'){if(window.XXNativeMedia?.beginBlob){const blob=await (await fetch(url.href)).blob();await saveMediaBlob(blob,mediaFilename(url,alt,blob.type||type));return}downloadLink(url.href,name);return}
  if(url.origin===location.origin){downloadLink(url.href,name);mediaNotice('Download started');return}
  try{
   const response=await fetch(url.href,{credentials:'omit'})
   if(!response.ok)throw Error('Media unavailable')
   const blob=await response.blob(),object=URL.createObjectURL(blob)
   downloadLink(object,mediaFilename(url,alt,blob.type||type));setTimeout(()=>URL.revokeObjectURL(object),60000);mediaNotice('Download started');return
  }catch{}
  const proxy='/api/media/download?url='+encodeURIComponent(url.href)+'&name='+encodeURIComponent(name)
  const response=await fetch(proxy,{method:'HEAD'})
  if(response.ok){downloadLink(proxy,name);mediaNotice('Download started');return}
  window.open(url.href,'_blank','noopener');mediaNotice('Save from the original media page')
 }catch{mediaNotice('Could not download media')}
}
window.xxDownloadMedia=downloadMedia
window.xxCopyText=async value=>{
 try{if(window.XXNativeMedia?.copy(String(value)))return true}catch{}
 try{await navigator.clipboard.writeText(String(value));return true}catch{}
 const input=document.createElement('textarea');input.value=String(value);input.style.cssText='position:fixed;opacity:0;pointer-events:none'
 const parent=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;parent.append(input);input.select()
 let copied=false;try{copied=document.execCommand('copy')}catch{}input.remove();return copied
}
window.xxMediaNotice=mediaNotice
function mediaTarget(target){
 const el=target?.closest?.('img,video,audio')
 if(!el||!mediaURL(el)||el.closest('.topbar,.brand-link-icon,.sb-chart-play,.sb-vocalists'))return null
 return el
}
// Interactive artwork (song navigation, favorites playback, card selection) keeps its primary action.
function mediaOpensImage(el){return el.tagName==='IMG'&&el.id!=='imageLightboxImg'&&!el.closest('.xx-preview-cover,.sb-card,.sb-data-card,.art-game-card,.profile-avatar-button,.user-card,.sb-pattern-image,.xx-guide-image,a,button,[role="button"],summary')}
// Favorites have their own deliberate hold-to-play gesture, so their artwork is accessible in song details.
function mediaCanHold(el){return el&&!el.closest('.favorite-jacket,.sorter-preview-jacket')}
let mediaHold=null,mediaSuppressed=null
function cancelMediaHold(){if(mediaHold)clearTimeout(mediaHold.timer);mediaHold=null}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.isPrimary===false)return
 const el=mediaTarget(e.target);if(!mediaCanHold(el))return
 cancelMediaHold();mediaSuppressed=null
 const state={el,id:e.pointerId,pointerType:e.pointerType,x:e.clientX,y:e.clientY,timer:null}
 state.timer=setTimeout(()=>{
  if(mediaHold!==state||!el.isConnected)return
  mediaHold=null;mediaSuppressed={el,id:e.pointerId,until:Date.now()+1500}
  downloadMedia(mediaURL(el),el.alt||el.title||'','')
 },550)
 mediaHold=state
},true)
document.addEventListener('pointermove',e=>{if(mediaHold?.id===e.pointerId&&Math.hypot(e.clientX-mediaHold.x,e.clientY-mediaHold.y)>12)cancelMediaHold()},true)
for(const name of ['pointerup','pointercancel'])document.addEventListener(name,e=>{if(mediaHold?.id===e.pointerId)cancelMediaHold()},true)
document.addEventListener('contextmenu',e=>{const el=mediaTarget(e.target);if(mediaCanHold(el)&&(mediaHold||mediaSuppressed?.el===el)){e.preventDefault();if(mediaHold?.el===el&&mediaHold.pointerType==='touch'){const id=mediaHold.id;cancelMediaHold();mediaSuppressed={el,id,until:Date.now()+1500};downloadMedia(mediaURL(el),el.alt||el.title||'')}}},true)
document.addEventListener('click',e=>{
 const el=mediaTarget(e.target);if(!el)return
 if(mediaSuppressed?.el===el&&Date.now()<mediaSuppressed.until){e.preventDefault();e.stopImmediatePropagation();mediaSuppressed=null;return}
 if(mediaOpensImage(el)){e.preventDefault();e.stopImmediatePropagation();window.xxOpenImageLightbox?.(mediaURL(el),el.alt||el.title||'')}
},true)
document.addEventListener('dragstart',e=>{if(mediaCanHold(mediaTarget(e.target)))e.preventDefault()},true)
`
