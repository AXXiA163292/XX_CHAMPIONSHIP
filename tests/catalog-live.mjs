import assert from 'node:assert/strict'
import vm from 'node:vm'
import {catalogScore,ratingIndex} from '../src/chart-ratings.ts'
import {liveRendererScript} from '../src/live-renderer.ts'
import {shellScript} from '../src/site-shell.ts'
import {livePage} from '../src/live-page.ts'

const lookup=ratingIndex([{id:'42',msPlayLevel:32,msTotalNoteCount:1200}],[{id:'xyz',msPlayLevel:31,msRankedEligible:'true',msTotalNoteCount:1000,msLevelLink:'https://untitledcharts.com/levels/UnCh-test'}])
const valid=(chart,noteCount,chartUrl)=>catalogScore(lookup(chart,'MASTER'),{chart,noteCount,chartUrl})
assert.equal(valid('42',1200),true)
assert.equal(valid('42',1199),false)
assert.equal(valid('42',1200,'https://world-dai-star.example/levels/music-42-master'),false)
assert.equal(valid('World Dai Star::42',1200),false)
assert.equal(valid('custom:xyz',1000),true)
assert.equal(valid('custom:xyz',1000,'https://untitledcharts.com/levels/UnCh-other'),false)
assert.equal(valid('custom:missing',1000),false)
const prefs={region:'tc',upcoming:false}
const visible=vm.runInNewContext(shellScript.slice(shellScript.indexOf('function catalogVisible'),shellScript.indexOf('window.xxCatalogVisible'))+';catalogVisible',{prefs})
assert.equal(visible({id:'tba-12'}),false)
assert.equal(visible({id:'12',stamp_jp:1}),false)
assert.equal(visible({id:'12',stamp_tc:Date.now()+10000}),false)
assert.equal(visible({id:'12',stamp_tc:1}),true)
prefs.upcoming=true
assert.equal(visible({id:'tba-12'}),true)
for(const studio of [true,false])for(const x of livePage(studio).matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(x[1])
let calls=0
const share=vm.runInNewContext(liveRendererScript+';shareLiveFiles',{URL,AbortController,location:{origin:'https://test.invalid'},fetch:async()=>{calls++;return new Response('asset')}})
const entries=Array.from({length:6},(_,i)=>({abort:new AbortController(),files:{identities:{level:'same',skinData:'sameSkin'},level:'/api/live/state?replay=level&handle='+i,skin:{data:'/api/live/state?replay=skinData&handle='+i},replay:{data:'/api/live/state?replay=replayData&handle='+i}}}))
await Promise.all(entries.map(e=>share(e.files,e,'test')))
assert.equal(calls,2)
assert.equal(new Set(entries.map(e=>e.files.level)).size,1)
assert.equal(new Set(entries.map(e=>e.files.replay.data)).size,6)
entries[0].abort.abort()
assert.equal(await (await fetch(entries[1].files.level)).text(),'asset')
entries.forEach(e=>e.abort.abort())
await assert.rejects(fetch(entries[1].files.level))
