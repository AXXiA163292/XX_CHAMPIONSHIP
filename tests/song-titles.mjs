import assert from 'node:assert/strict'
import vm from 'node:vm'
import {songTitlesScript} from '../src/song-titles.ts'
import {songSearchScript} from '../src/song-search.ts'
import {previousValue} from '../src/songs.ts'
import {shellScript} from '../src/site-shell.ts'
const song={id:'60241',displayTitle:'Posinega*Mistakers',title_jp:'-',title_en:'English',romanizedTitle:'Romaji',msLevelLink:'https://untitledcharts.com/levels/test'}
for(const [field,expected] of [['displayTitle',song.displayTitle],['title_jp',song.displayTitle],['romanizedTitle','Romaji'],['title_en','English']]){
 const window={}
 vm.runInNewContext(songSearchScript+songTitlesScript+'\n(()=>{})()', {window,localStorage:{getItem:()=>field},fetch:async()=>({json:async()=>[song]})})
 const titles=window.xxSongTitles
 assert.equal(titles.pick(song),expected)
 const chart={title:'Raw',url:song.msLevelLink+'/'}
 await titles.ready(chart)
 assert.equal(titles.chart(chart),expected)
 for(const q of ['Romaji','English','Posinega Mistakers'])assert.equal(window.xxSongSearch.score(window.xxSongSearch.index(song),q),0)
}
const old={level:'34',judgment:'Appropriate**',constant:'34.5'},next={...old,judgment:'High'}
assert.equal(previousValue(old,next,'ms',false).constant,'34.0')
assert.equal(previousValue({...old,constant:'34.1'},next,'ms',false).constant,'34.1')
assert.equal(previousValue({...old,level:'34+',judgment:'Last Place'},next,'ms',false).constant,'33.7')
const mem=new Map(),window={addEventListener(){}},toggle=()=>{}
vm.runInNewContext(shellScript.slice(shellScript.indexOf('const unreadKey='),shellScript.indexOf('// Keep unread state')),{
 window,menuButton:{classList:{toggle}},drawer:{querySelectorAll:()=>[]},document:{querySelectorAll:()=>[]},
 localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
})
const posts=[{id:'one',time:Date.now()},{id:'two',time:Date.now()}]
window.xxTrackNews(posts)
window.xxReadNews(posts[0])
window.xxTrackNews(posts)
assert.deepEqual(JSON.parse(mem.get('xx.news.unread')),['two'])
const {officialTierLocked,currentSongRoute}=await import('../src/songs.ts')
for(const tier of ['Top','Top*','Last Place','Unclear'])assert.equal(officialTierLocked(tier),true)
for(const tier of ['Top**','High***','None','-',''])assert.equal(officialTierLocked(tier),false)
globalThis.caches={default:{match:async()=>new Response(JSON.stringify([{id:'247',msPlayLevel:'25',msJudgment_en:'Top',exPlayLevel:'23',exJudgment_en:'Top**'}]))}}
const bucket={list:async()=>({objects:['ms','ex'].map(d=>({key:'songs/judgment-overrides/official/247/'+d,customMetadata:{tier:'High'}}))})}
const [copycat]=await (await currentSongRoute(new URL('https://xx.example/api/songs?kind=official'),bucket)).json()
assert.equal(copycat.msJudgment_en,'Top')
assert.equal(copycat.exJudgment_en,'High**')
const {musicImageScript}=await import('../src/live-program-output.ts')
const titles=[]
const canvas=new Proxy({createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:100}),createLinearGradient:()=>({addColorStop(){}}),fillText:v=>titles.push(v)},{get:(target,k)=>target[k]||(()=>{})})
const context={document:{createElement:()=>({getContext:()=>canvas})},xxSongTitles:{chart:()=> 'Localized'},canvas}
vm.runInNewContext(musicImageScript+"\nmusicReveal(canvas,2000,{title:'Raw',rating:30,difficulty:'MASTER'},null,true)",context)
assert.ok(titles.includes('Localized'))
assert.ok(!titles.includes('Raw'))
const {songScript}=await import('../src/songs-ui.ts')
const bindings=songScript.slice(songScript.indexOf('function bindTierHold('),songScript.indexOf('function facts('))
vm.runInNewContext(bindings+"\nbindTierHold({}, {msPlayLevel:25,msJudgment_en:'Top'}, 'ms','Top',false,'official',false)",{judgementKey:v=>v.toLowerCase(),judgementPalette:{top:[]},judgementMeta:()=>({fallback:false})})
