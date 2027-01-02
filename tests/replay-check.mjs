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
const preference=make('select')
document.getElementById=id=>id==='sbReplaySfx'?preference:null
let settings={'#NOTE_SPEED':11.11,'#SPEED':1.1,'#MIRROR':1,'#EFFECT':0,'#EFFECT_AUTO':0,'Lane Cover':.45}
const runtime={mountWatchPreview:async(stage,files,config)=>{
 if(window.fail)throw Error(window.fail)
 const recorded=settings&&Object.freeze({...settings})
 const current={'#NOTE_SPEED':10.5,'#SPEED':1,'#MIRROR':0,'#EFFECT':0,'#EFFECT_AUTO':1,'Lane Cover':0}
 const player=Object.assign(new EventTarget(),{isReplay:true,getRecordedOptions:()=>recorded,getWatchOptions:()=>({...current}),
  getOptions(){return this.optionsLocked?recorded:current},
  optionsLocked:!!recorded,config,files,sfxVolume:config.sfxVolume,changes:0,
  async setOptions(values){
   assert.ok(!('#SPEED' in values))
   this.changes++
   Object.assign(current,values)
  },
  async setOverrideReplayOptions(on){
   assert.equal(config.rememberReplayOverride,false)
   current['#SPEED']=recorded['#SPEED']
   this.optionsLocked=!on
  },
  duration:130,currentTime:0,paused:true,seek:async function(t){this.currentTime=t},pause(){this.paused=true},dispose(){this.disposed=true}})
 mounts.push(player)
 return player
}}
let effect={data:'fx-data',audio:'fx'}
const load=async()=>({ok:true,json:async()=>({effect,replay:{data:'a',configuration:'b'}})})
const source=previewScript.split('function preview(')[0].replace("import('/watch-runtime/index.js')","Promise.resolve(fakeRuntime)").replace('globalThis.document?.','document?.')
const saved=new Map()
new Function('make','btn','window','document','fakeRuntime','fetch','MutationObserver','console','localStorage',source)(make,btn,window,document,runtime,load,class{observe(){}disconnect(){}},{warn(){}},{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)})
let checked=0
const host=make('div'),tick=()=>new Promise(r=>setTimeout(r,0))
const open=()=>window.xxMountPersonalReplay(host,'id','owner',false,{onMismatch:async()=>{checked++;return false}})
let dispose=open()
await tick()
const [panel,options]=host.children
assert.equal(options.children[0].textContent,'Note speed • 11.11')
const p=mounts[0]
assert.deepEqual(p.getOptions(),{...settings,'#EFFECT':1})
assert.equal(p.getRecordedOptions()['#EFFECT'],0)
assert.equal(p.sfxVolume,1)
assert.ok(p.files.effect.audio&&p.files.effect.data)
assert.equal(preference.value,'on')
assert.equal(options.children[2].textContent,'MIRROR')
const toggle=options.children[1].children[1]
assert.equal(toggle.checked,true)
const [time,,full]=panel.children[1].children
time.valueAsNumber=53;time.oninput();p.paused=false
const prefer=value=>{preference.value=value;preference.onchange()}
prefer('off')
assert.equal(toggle.checked,false)
assert.equal(p.sfxVolume,0)
toggle.checked=true;toggle.onchange()
assert.equal(p.sfxVolume,1)
prefer('on');prefer('off')
assert.equal(toggle.checked,true)
assert.equal(p.sfxVolume,1)
toggle.checked=false;toggle.onchange()
assert.equal(p.sfxVolume,0)
assert.equal(mounts.length,1)
assert.equal(p.currentTime,53)
assert.equal(p.paused,false)
assert.equal(p.changes,1)
assert.equal(saved.get('xx.replay.sfx'),'off')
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
// The old override dies with the player. A replay already recorded with SFX
// needs no engine changes even if the viewer muted replays by default.
settings={'#NOTE_SPEED':10,'#EFFECT':1,'#SPEED':1}
dispose=window.xxMountPersonalReplay(host,'unch',null,true)
await tick()
assert.equal(host.children[1].children[0].textContent,'Note speed • 10.00')
assert.equal(mounts.at(-1).sfxVolume,0)
prefer('on')
assert.equal(mounts.at(-1).sfxVolume,1)
assert.equal(mounts.at(-1).changes,0)
dispose()
settings=null;dispose=open();await tick()
assert.equal(host.children[1].children[0].textContent,'Note speed • 10.50')
assert.equal(mounts.at(-1).getOptions()['#EFFECT'],1)
dispose()
effect=null;dispose=open();await tick()
const missing=host.children[1].children[1].children[1]
assert.equal(missing.disabled,true)
assert.equal(missing.checked,false)
dispose()
for(const reason of ['Network failure','ReplayData: Replay entity count does not match the level']){
 window.fail=reason;dispose=open();await tick();dispose()
}
assert.equal(checked,1)
console.log('Replay controls, SFX overrides without remounting, recorded precision, fullscreen fallback and mismatch handling passed')

// A missing or explicitly silent chart pack must not defeat the replay switch.
const {replayRoute,uploadedReplayRoute}=await import('../src/songs.ts')
const realFetch=globalThis.fetch,realCaches=globalThis.caches
try{
 const seen=[]
 const files={watch:'w',configuration:'c',skinData:'s',skinTexture:'t',level:'l',bgm:'m',effectData:'https://untitledcharts.com/empty',effectAudio:'https://untitledcharts.com/empty',assetProfile:'unch-v3',silentEffect:true,replayData:'r',replayConfiguration:'cfg'}
 globalThis.caches={default:{match:async()=>Response.json(files)}}
 globalThis.fetch=async url=>{seen.push(String(url));return new Response('asset')}
 const link='https://untitledcharts.com/replays/UnCh-test'
 const manifest=new URL('https://xx.test/api/user/scores?id=demo&replay=manifest')
 const uploaded=url=>uploadedReplayRoute(url,{kind:'custom',uploadedReplay:{configuration:{},data:{}}},{msLevelLink:'https://untitledcharts.com/levels/demo'},'ms')
 for(const route of [url=>replayRoute(url,link),uploaded]){
  const body=await (await route(manifest)).json()
  for(const field of ['data','audio']){
   const response=await route(new URL(body.effect[field],manifest))
   assert.equal(response.status,200)
   assert.match(seen.at(-1),/^https:\/\/cdn\.untitledcharts\.com\/resources\/official\/effect\//)
  }
  assert.notEqual(seen.at(-1),seen.at(-2))
 }
 files.silentEffect=false
 files.effectAudio='https://untitledcharts.com/normal'
 await uploaded(new URL('https://xx.test/api/user/scores?id=demo&replay=effectAudio'))
 assert.equal(seen.at(-1),files.effectAudio)
}finally{globalThis.fetch=realFetch;globalThis.caches=realCaches}
