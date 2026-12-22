import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {songScript} from '../src/songs-ui.ts'

test('list preview continues in details, fades in its last two seconds and loops again on return',async()=>{
 const song={id:1}
 const audio=new EventTarget()
 Object.assign(audio,{paused:false,ended:false,volume:1,currentTime:12,duration:30,pause(){this.paused=true}})
 let plays=0,fades=[],fadeIn,now=0
 const window={xxGamePreview:async()=>{plays++;return audio},xxCancelPreviewFade:a=>{a._xxFadeTimer=null;a.volume=1},xxFadePreview:(a,ms)=>{a._xxFadeTimer=1;fades.push(ms)}}
 const actions=runInNewContext(songScript.slice(songScript.indexOf('const gameHeard='),songScript.indexOf('function selectGameSong'))+
 ';({playGameAudio,finishGamePreviewOnDetails})',{document:{hidden:false},game:true,active:true,openedId:'',gameSong:song,kind:'official',songKind:s=>s._catalogKind||'official',window,$:()=>({children:[]}),refreshGameVocal(){},clearInterval(){},setInterval(cb){fadeIn=cb;return 1},Date:{now:()=>now}})
 await actions.playGameAudio()
 actions.finishGamePreviewOnDetails(song)
 assert.equal(audio.loop,false)
 assert.equal(audio.paused,false)
 assert.equal(fades.length,0)
 audio.currentTime=28;audio.dispatchEvent(new Event('timeupdate'))
 assert.deepEqual(fades,[2000])
 audio.volume=.5
 await actions.playGameAudio()
 assert.equal(plays,1)
 assert.equal(audio.loop,true)
 assert.equal(audio.currentTime,28)
 assert.equal(audio._xxFadeTimer,null)
 now=1000;fadeIn()
 assert.equal(audio.volume,1)
 audio.dispatchEvent(new Event('timeupdate'))
 assert.deepEqual(fades,[2000])
})
