import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {mediaUIScript} from '../src/media-ui.ts'
import {mediaAssetURL,mediaDownload} from '../src/media-download.ts'
import {songScript} from '../src/songs-ui.ts'

test('XX judgement source is italic metadata, individual differences have a single star and legends are conditional',()=>{
 const make=(tag,cls='',textContent='')=>({tag,cls,textContent,style:{},children:[],append(...items){this.children.push(...items)},get childElementCount(){return this.children.length}})
 const {judgementMeta,judgementFootnotes}=vm.runInNewContext(songScript.slice(songScript.indexOf('function judgementMeta'),songScript.indexOf(' function judgementOptions'))+';({judgementMeta,judgementFootnotes})',{make})
 const m=(...args)=>JSON.parse(JSON.stringify(judgementMeta(...args)))
 assert.deepEqual(m('High'),{label:'High',individual:false,fallback:false})
 assert.deepEqual(m('High**'),{label:'High',individual:false,fallback:true})
 assert.deepEqual(m('High**',true),{label:'High*',individual:true,fallback:true})
 assert.deepEqual(m('High***'),{label:'High*',individual:true,fallback:true})
 const parent=make('div')
 judgementFootnotes(parent,[m('High')]);assert.equal(parent.children.length,0)
 judgementFootnotes(parent,[m('High**')]);assert.equal(parent.children[0].children.length,1);assert.equal(parent.children[0].children[0].style.fontStyle,'italic')
 judgementFootnotes(parent,[m('Top*')]);assert.equal(parent.children[1].children[0].textContent,'*Chart with strong individual differences')
 assert.match(songScript,/songCopyControl\(s,'sb-detail-copy'\)/)
 assert.match(songScript,/if\(italic\)\{value.className='sb-xx-judgement';value.style.fontStyle='italic';value.style.fontSynthesis='style'/)
})

test('image tap opens viewer, navigation jackets retain their action, no hold download',()=>{
 const events={},downloads=[],views=[]
 const doc={addEventListener:(name,fn)=>events[name]=fn}
 const context=vm.createContext({document:doc,window:{XXNativeMedia:{download:(...args)=>{downloads.push(args);return true}},xxOpenImageLightbox:(...args)=>views.push(args)},location:{href:'https://test.invalid/',origin:'https://test.invalid'},URL})
 vm.runInContext(mediaUIScript,context)
 const img={tagName:'IMG',src:'https://asset3.pjsekai.moe/art.png',alt:'Cover',isConnected:true,closest:s=>s==='img,video,audio'?img:null}
 const event=()=>({target:img,pointerId:1,button:0,pointerType:'touch',isPrimary:true,clientX:0,clientY:0,preventDefault(){},stopImmediatePropagation(){}})
 events.click(event())
 assert.equal(views.length,1);assert.equal(downloads.length,0)
 img.closest=s=>s==='img,video,audio'?img:s.includes('.sb-jacket')?{}:null
 events.click(event());events.contextmenu(event())
 assert.equal(views.length,1);assert.equal(downloads.length,0)
 assert.equal(events.pointerdown,undefined)
})

test('pinch zoom tracks both fingers, drag pans, double-click resets',()=>{
 const events={},imgEvents={},style={}
 const wrap={clientWidth:320,clientHeight:480,getBoundingClientRect:()=>({left:0,top:0,width:320,height:480}),classList:{toggle(){}},addEventListener:(name,fn)=>events[name]=fn,setPointerCapture(){}}
 const img={offsetWidth:300,offsetHeight:200,style,addEventListener:(name,fn)=>imgEvents[name]=fn}
 const context=vm.createContext({document:{addEventListener(){}},window:{addEventListener(){}}})
 const install=vm.runInContext(mediaUIScript+';installImageGestures',context)
 const reset=install(wrap,img)
 const event=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,button:0})
 events.pointerdown(event(1,110,240));events.pointerdown(event(2,210,240))
 events.pointermove(event(1,60,240));events.pointermove(event(2,260,240))
 assert.match(style.transform,/scale\(2\)/)
 events.pointerup(event(2,260,240));events.pointermove(event(1,90,240))
 assert.match(style.transform,/translate3d\(30px,0px,0\) scale\(2\)/)
 events.pointerup(event(1,90,240));events.dblclick(event(1,160,240))
 assert.equal(style.transform,'translate3d(0px,0px,0) scale(1)')
 reset()
})

test('song hold plays full music without triggering tap action, scrolling cancels it',()=>{
 const events={},timers=new Map(),plays=[]
 let id=0
 const element={addEventListener:(name,fn)=>events[name]=fn}
 const bind=vm.runInNewContext(songScript.slice(songScript.indexOf('function bindSongHold'),songScript.indexOf('function cards(start)'))+';bindSongHold',{window:{xxPlayFullSong:(...args)=>plays.push(args)},stopGameAudio(){},setTimeout:f=>{timers.set(++id,f);return id},clearTimeout:k=>timers.delete(k)})
 const song={id:'128'};bind(element,song,'official')
 let suppressed=false
 const event=()=>({target:{closest:()=>null},button:0,isPrimary:true,pointerType:'touch',pointerId:1,clientX:0,clientY:0,preventDefault(){suppressed=true},stopImmediatePropagation(){}})
 events.pointerdown(event());events.pointerup(event());events.click(event())
 assert.equal(plays.length,0);assert.equal(suppressed,false)
 events.pointerdown(event());for(const f of [...timers.values()])f();events.pointerup(event());events.click(event())
 assert.deepEqual(plays,[['official',song]]);assert.equal(suppressed,true)
 events.pointerdown(event());events.pointermove({...event(),clientX:40});for(const f of [...timers.values()])f()
 assert.equal(plays.length,1)
 assert.doesNotMatch(songScript,/sb-hero-preview/)
})

test('media download fallback accepts only known HTTPS sources, media MIME types and bounded sizes',async()=>{
 assert.ok(mediaAssetURL('https://asset3.pjsekai.moe/image.png'))
 for(const url of ['http://asset3.pjsekai.moe/image.png','https://asset3.pjsekai.moe.evil.test/image.png','https://127.0.0.1/image.png','https://user@asset3.pjsekai.moe/image.png','https://asset3.pjsekai.moe:8443/image.png'])assert.equal(mediaAssetURL(url),null)
 const original=globalThis.fetch
 const path=new URL('https://test.invalid/api/media/download?url=https%3A%2F%2Fasset3.pjsekai.moe%2Fimage&name=Cover')
 try{
  globalThis.fetch=async()=>new Response('image data',{headers:{'Content-Type':'image/png'}})
  const response=await mediaDownload(path,'GET');assert.equal(response.status,200);assert.equal(response.headers.get('Content-Disposition'),'attachment; filename="Cover.png"');assert.equal(await response.text(),'image data')
  globalThis.fetch=async()=>new Response('<html>',{headers:{'Content-Type':'text/html'}});assert.equal((await mediaDownload(path,'GET')).status,404)
  globalThis.fetch=async()=>Response.redirect('https://127.0.0.1/private');assert.equal((await mediaDownload(path,'GET')).status,404)
 }finally{globalThis.fetch=original}
})
