import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../src/frontend.ts',import.meta.url),'utf8')
const script=source.slice(source.indexOf('async function favoritePlay('),source.indexOf('${favoritePlayerScript}',source.indexOf('async function favoritePlay(')))
function setup(track){
 const calls=[],instances=[]
 class Audio extends EventTarget{
  constructor(src){super();this.src=src;this.currentTime=0;this.readyState=0;this.seeking=true;instances.push(this)}
  async play(){calls.push([this.src,this.currentTime]);if(this.src==='broken')throw Error('Unavailable')}
  pause(){}
 }
 const ctx={Audio,window:{xxPreviewFadeAtEnd(){}},sorterCanonicalKey:k=>k,musicPlayer:{},favoritePlayingKey:null,sorterAudioVersion:0,
  sorterCatalog:new Map([['a',{song:{audioPreLink:'clip'}}]]),sorterStop(){ctx.sorterAudioVersion++},musicPauseForPreview(){},
  sorterGetTracks:async()=>[track],sorterTrackIndex:()=>0,favoritePlaybackState(){},setTimeout:()=>1,clearTimeout(){},musicStart:()=>calls.push('full')}
 const play=runInNewContext(script+';favoritePlay',ctx)
 return {play,calls,instances,ctx}
}
test('first tap waits for metadata and the chorus seek before playback',async()=>{
 const {play,calls,instances}=setup({type:'hololive',src:'marked',start:47,end:63})
 const pending=play('a',false)
 await new Promise(setImmediate)
 const audio=instances[0]
 assert.deepEqual(calls,[])
 audio.dispatchEvent(new Event('loadedmetadata'))
 await new Promise(setImmediate)
 assert.deepEqual(calls,[])
 assert.equal(audio.currentTime,47)
 audio.dispatchEvent(new Event('seeked'))
 await pending
 assert.deepEqual(calls,[['marked',47]])
})
test('a late metadata event cannot restart a cancelled preview',async()=>{
 const {play,calls,instances,ctx}=setup({type:'hololive',src:'marked',start:47,end:63})
 const pending=play('a',false)
 await new Promise(setImmediate)
 ctx.sorterStop()
 instances[0].dispatchEvent(new Event('loadedmetadata'))
 await pending
 assert.deepEqual(calls,[])
})
test('failed clip uses a preview link and full playback stays explicit',async()=>{
 const {play,calls}=setup({type:'custom',src:'broken',fallback:'full-song'})
 await play('a',false)
 assert.deepEqual(calls,[['broken',0],['clip',0]])
 await play('a',true)
 assert.equal(calls.at(-1),'full')
})
