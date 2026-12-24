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
async function downloadMedia(value,alt='',type='',filename=''){
 const url=downloadableURL(value);if(!url)return
 const name=filename||mediaFilename(url,alt,type)
 try{
  if(url.protocol==='https:'&&window.XXNativeMedia?.download(url.href,name,type)){mediaNotice('Download started');return}
  if(url.protocol==='blob:'||url.protocol==='data:'){if(window.XXNativeMedia?.beginBlob){const blob=await (await fetch(url.href)).blob();await saveMediaBlob(blob,filename||mediaFilename(url,alt,blob.type||type));return}downloadLink(url.href,name);return}
  if(url.origin===location.origin){downloadLink(url.href,name);mediaNotice('Download started');return}
  try{
   const response=await fetch(url.href,{credentials:'omit'})
   if(!response.ok)throw Error('Media unavailable')
   const blob=await response.blob(),object=URL.createObjectURL(blob)
   downloadLink(object,filename||mediaFilename(url,alt,blob.type||type));setTimeout(()=>URL.revokeObjectURL(object),60000);mediaNotice('Download started');return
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
 if(!el||el.closest('[data-no-media-viewer]')||!mediaURL(el)||el.closest('.topbar,.brand-link-icon,.sb-chart-play,.sb-vocalists'))return null
 return el
}
// Navigation covers and dedicated interactive controls retain their own click action.
function mediaOpensImage(el){return el.tagName==='IMG'&&el.id!=='imageLightboxImg'&&!el.closest('.sb-jacket,.sb-game-info,.xx-preview-cover,.sb-card,.sb-data-card,.art-game-card,.profile-avatar-button,.user-card,.sb-pattern-image,.xx-guide-image,a,button,[role="button"],summary')}
document.addEventListener('click',e=>{
 const el=mediaTarget(e.target);if(!el)return
 if(mediaOpensImage(el)){e.preventDefault();e.stopImmediatePropagation();window.xxOpenImageLightbox?.(mediaURL(el),el.alt||el.title||'')}
},true)
// Image download is an explicit action in the viewer, never a long-press gesture.
document.addEventListener('contextmenu',e=>{if(e.pointerType==='touch'&&mediaTarget(e.target))e.preventDefault()},true)
function imagePanLimit(state,width,height,viewportWidth,viewportHeight){
 const xMax=Math.max(0,(width*state.scale-viewportWidth)/2),yMax=Math.max(0,(height*state.scale-viewportHeight)/2)
 return {scale:state.scale,x:Math.max(-xMax,Math.min(xMax,state.x)),y:Math.max(-yMax,Math.min(yMax,state.y))}
}
function imageZoomAt(state,scale,from,to=from){
 scale=Math.max(1,Math.min(8,scale))
 const ratio=scale/state.scale
 return {scale,x:to.x-(from.x-state.x)*ratio,y:to.y-(from.y-state.y)*ratio}
}
function installImageGestures(wrap,img){
 let state={scale:1,x:0,y:0},initial=null
 const pointers=new Map()
 const center=p=>{const r=wrap.getBoundingClientRect();return {x:p.x-r.left-r.width/2,y:p.y-r.top-r.height/2}}
 function render(next){
  state=imagePanLimit(next,img.offsetWidth,img.offsetHeight,wrap.clientWidth,wrap.clientHeight)
  img.style.transform='translate3d('+state.x+'px,'+state.y+'px,0) scale('+state.scale+')'
  wrap.classList.toggle('zoomed',state.scale>1)
 }
 function snapshot(){
  const p=[...pointers.values()]
  if(!p.length){initial=null;return}
  const a=p[0],b=p[1],mid=b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:a
  initial={state:{...state},position:center(mid),distance:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0}
 }
 function reset(){pointers.clear();initial=null;render({scale:1,x:0,y:0})}
 wrap.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointers.size>=2)return
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});wrap.setPointerCapture?.(e.pointerId);snapshot()
 })
 wrap.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!initial)return
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const [a,b]=pointers.values()
  if(b&&initial.distance){
   const mid=center({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
   render(imageZoomAt(initial.state,initial.state.scale*Math.hypot(a.x-b.x,a.y-b.y)/initial.distance,initial.position,mid))
  }else if(!b){const at=center(a);render({...initial.state,x:initial.state.x+at.x-initial.position.x,y:initial.state.y+at.y-initial.position.y})}
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])wrap.addEventListener(event,e=>{if(pointers.delete(e.pointerId))snapshot()})
 wrap.addEventListener('wheel',e=>{e.preventDefault();const p=center({x:e.clientX,y:e.clientY});render(imageZoomAt(state,state.scale*Math.exp(-e.deltaY*.002),p))},{passive:false})
 wrap.addEventListener('dblclick',e=>{const p=center({x:e.clientX,y:e.clientY});render(imageZoomAt(state,state.scale>1?1:2.5,p))})
 img.addEventListener('dragstart',e=>e.preventDefault())
 img.addEventListener('load',reset)
 window.addEventListener('resize',()=>render(state))
 return reset
}
`
