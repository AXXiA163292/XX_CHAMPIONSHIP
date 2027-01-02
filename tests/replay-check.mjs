import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {confirmedMismatch,replaySettings} from '../src/replay-check.ts'
import {previewScript} from '../src/songs-preview.ts'
const score={uploadedReplay:{data:{entities:[{},{}]},configuration:{optionNames:['#SPEED','#MIRROR','#NOTE_SPEED'],options:[1,1,11]}}}
const file=n=>new Response(gzipSync(JSON.stringify({entities:Array(n).fill({})})))
assert.deepEqual(replaySettings(score),{mirror:true,noteSpeed:11})
assert.deepEqual(replaySettings({uploadedReplay:{configuration:{options:[1,11]}}}),{})
assert.equal(await confirmedMismatch(score,async()=>file(2)),false)
assert.equal(await confirmedMismatch(score,async()=>file(3)),true)
assert.equal(await confirmedMismatch({},async key=>file(key==='level'?2:3)),true)
for(const fn of [()=>file(0),()=>new Response('not gzip'),()=>new Response(null,{status:503}),()=>{throw Error('offline')}]){
 assert.equal(await confirmedMismatch(score,fn),false)
}
console.log('Replay metadata, confirmed mismatches and safe handling of missing or broken resources passed')

class Element extends EventTarget{
 constructor(tag,cls='',text=''){
  super();this.tag=tag;this.className=cls;this.textContent=text;this.children=[];this.isConnected=true
  this.classList={contains:name=>cls.split(' ').includes(name),toggle(){}};this.style={setProperty(){}}
 }
 append(...children){for(const node of children){node.parentElement=this;this.children.push(node)}}
 setAttribute(){}
 replaceChildren(...children){this.children=[];this.append(...children)}
 replaceWith(node){this.parentElement.replaceChildren(node)}
 querySelector(){return null}
 after(node){this.parentElement.append(node)}
 remove(){this.isConnected=false}
 showModal(){this.open=true}
 close(){this.open=false}
}
const make=(...args)=>new Element(...args)
const btn=(text,action,cls)=>Object.assign(make('button',cls,text),{onclick:action})
const window=new EventTarget(),document=new EventTarget(),mounts=[]
const runtime={mountWatchPreview:async(stage,files)=>{
 mounts.push(!!files.effect)
 if(window.fail)throw Error(window.fail)
 return Object.assign(new EventTarget(),{isReplay:true,getWatchOptions:()=>({'#NOTE_SPEED':11,'#MIRROR':1}),
 duration:130,currentTime:0,paused:true,seek:async function(t){this.currentTime=t},pause(){},dispose(){}})
}}
const load=async()=>({ok:true,json:async()=>({effect:{audio:'fx'},replay:{data:'a',configuration:'b'}})})
const source=previewScript.split('function preview(')[0].replace("import('/watch-runtime/index.js')","Promise.resolve(fakeRuntime)")
new Function('make','btn','window','document','fakeRuntime','fetch','MutationObserver','console',source)(make,btn,window,document,runtime,load,class{observe(){}disconnect(){}},{warn(){}})
let checked=0
const host=make('div'),tick=()=>new Promise(r=>setTimeout(r,0))
const open=()=>window.xxMountPersonalReplay(host,'id','owner',false,{onMismatch:async()=>{checked++;return false}})
let dispose=open()
await tick()
const [panel,options]=host.children
assert.equal(options.children[0].textContent,'Note speed • 11.0')
assert.equal(options.children[2].textContent,'MIRROR')
const toggle=options.children[1].children[1]
assert.equal(toggle.checked,true)
const [time,,full]=panel.children[1].children
time.valueAsNumber=53;time.oninput()
toggle.checked=false;toggle.onchange();await tick()
assert.deepEqual(mounts,[true,false])
assert.equal(time.value,'53')
document.fullscreenEnabled=true
panel.requestFullscreen=async()=>{throw Error('denied')}
await full.onclick();assert.equal(panel.parentElement.open,true)
await full.onclick();assert.equal(panel.parentElement,host)
panel.requestFullscreen=async()=>{document.fullscreenElement=panel}
document.exitFullscreen=()=>{document.fullscreenElement=null}
await full.onclick();assert.equal(document.fullscreenElement,panel)
await full.onclick();assert.equal(document.fullscreenElement,null)
window.XXNativeMusic={}
await full.onclick();assert.equal(panel.parentElement.open,true);assert.equal(document.fullscreenElement,null)
await full.onclick();assert.equal(panel.parentElement,host)
dispose()
for(const reason of ['Network failure','ReplayData: Replay entity count does not match the level']){
 window.fail=reason;dispose=open();await tick();dispose()
}
assert.equal(checked,1)
console.log('Replay controls, SFX switching and time restoration, fullscreen fallback and mismatch handling passed')
