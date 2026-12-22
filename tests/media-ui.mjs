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
 assert.match(songScript,/if\(italic\)value.style.fontStyle='italic'/)
})

test('image tap opens viewer, hold downloads once, scrolling cancels download',async()=>{
 const events={},timers=new Map(),downloads=[],views=[]
 let clock=0,id=0
 const doc={addEventListener:(name,fn)=>events[name]=fn,getElementById:()=>({hidden:true,parentElement:null}),querySelectorAll:()=>[],body:{append(){}}}
 const context=vm.createContext({document:doc,window:{XXNativeMedia:{download:(...args)=>{downloads.push(args);return true}},xxOpenImageLightbox:(...args)=>views.push(args)},location:{href:'https://test.invalid/',origin:'https://test.invalid'},URL,Date:{now:()=>clock},setTimeout:f=>{timers.set(++id,f);return id},clearTimeout:k=>timers.delete(k)})
 vm.runInContext(mediaUIScript+';mediaNotice=()=>{}',context)
 const img={tagName:'IMG',src:'https://asset3.pjsekai.moe/art.png',alt:'Cover',isConnected:true,closest:s=>s==='img,video,audio'?img:null}
 const event=()=>({target:img,pointerId:1,button:0,pointerType:'touch',isPrimary:true,clientX:0,clientY:0,preventDefault(){},stopImmediatePropagation(){}})
 events.pointerdown(event());events.pointerup(event());events.click(event())
 assert.equal(views.length,1);assert.equal(downloads.length,0)
 events.pointerdown(event());clock=600;for(const f of [...timers.values()]){timers.clear();f()}events.pointerup(event());events.click(event())
 assert.equal(downloads.length,1);assert.equal(views.length,1)
 assert.equal(downloads[0][1],'art.png')
 events.pointerdown(event());events.pointermove({...event(),clientX:40});clock=1300
 for(const f of [...timers.values()])f();assert.equal(downloads.length,1)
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
