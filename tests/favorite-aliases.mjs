import assert from 'node:assert/strict'
import vm from 'node:vm'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false})
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);for(const source of scripts)new vm.Script(source)
const script=scripts.find(s=>s.includes('function sorterIndexAliases'))
const c=vm.createContext({sorterCatalog:new Map(),sorterAliases:new Map(),sorterCanonicalKeys:new Map(),sorterTiers:['SSS','SS','S','A','B','C','D','E']})
vm.runInContext(script.slice(script.indexOf('function sorterIdentity'),script.indexOf('var sorterTiers='))+script.slice(script.indexOf('function favoriteHasChart'),script.indexOf('function favoriteVersionText'))+script.slice(script.indexOf('function favoriteComparisonRows'),script.indexOf('function renderFavoriteComparison')),c)
const songs=[{id:'100',displayTitle:'Hao',exPlayLevel:'26'},{id:'101',displayTitle:'Hao',msPlayLevel:'30'},{id:'20',displayTitle:'Gekishou',msPlayLevel:'33'},{id:'560',displayTitle:'Gekishou',msPlayLevel:'33',type:'Full version'},{id:'21',displayTitle:'Regulus',msPlayLevel:'29'},{id:'600',displayTitle:'Regulus',msPlayLevel:'30',type:'Remix'},{id:'42',displayTitle:'Medley',msPlayLevel:'32'},{id:'43',displayTitle:'Different title',msPlayLevel:'32'},{id:'44',displayTitle:'Different Title',msPlayLevel:'32'}]
for(const s of songs)s.jacketUrl='https://test.invalid/'+s.displayTitle.toLowerCase()+(s.type==='Remix'?'remix':'')
const keys=songs.map(s=>{const key=`official:${s.id}:${s.displayTitle}`;c.sorterCatalog.set(key,{kind:'official',song:s});return key})
const indexed=Array.from(c.sorterIndexAliases('official',keys));assert.equal(indexed.length,6);assert.equal(c.sorterIdentity(keys[0]),'official:101');assert.equal(c.sorterIdentity(keys[3]),'official:20');assert.notEqual(c.sorterIdentity(keys[4]),c.sorterIdentity(keys[5]));assert.equal(c.sorterIdentity(keys[7]),c.sorterIdentity(keys[8]));assert.equal(c.favoriteHasChart(songs[6]),false)
const state={ranked:[keys[0],keys[1],keys[6],keys[3]],tierAssignments:{'official:100':'A','official:101':'S','official:560':'SS'},sessions:{}}
c.sorterNormalizeState(state);assert.deepEqual(Array.from(state.ranked),[keys[1],keys[2]]);assert.equal(state.tierAssignments['official:101'],'S');assert.equal(state.tierAssignments['official:20'],'SS')
const compare=c.favoriteComparisonRows(indexed.filter(k=>c.favoriteHasChart(c.sorterCatalog.get(k).song)),state.tierAssignments,{'official:100':'A','official:20':'SS','official:21':'S'});assert.equal(compare.length,2);assert.equal(compare[0].diff,0);assert.equal(compare[1].diff,1)
assert.ok(html.includes('id="favoriteComparison"'));assert.ok(html.includes('Share with other users'))
const cross=['official:m0021:Story','custom:701:Story','custom:702:Story','official:703:Other']
cross.forEach((key,i)=>c.sorterCatalog.set(key,{kind:key.split(':')[0],song:{id:key.split(':')[1],hololive:i===0,displayTitle:i===3?'Other':'Story',exPlayLevel:'26',jacketUrl:'https://test.invalid/'+(i===3?0:i),favoriteMatches:['custom:701','official:m0021','',''][i]}}))
assert.equal(c.sorterIndexAliases('all',cross).length,3)
assert.equal(c.sorterIdentity(cross[1]),'official:m0021')
assert.equal(c.sorterIdentity(cross[2]),'custom:702')
assert.equal(c.sorterIdentity(cross[3]),'official:703')
assert.equal(c.sorterNormalizeAssignments({'custom:701':'SS'})['official:m0021'],'SS')
let now=0,tick,paused=0;const audio={volume:1,paused:false,ended:false,pause(){paused++}};const f=vm.createContext({window:{},Date:{now:()=>now},setInterval:cb=>{tick=cb;return 1},clearInterval:()=>{}});vm.runInContext(script.slice(script.indexOf('var xxFadingPreviews='),script.indexOf('function sorterStop')),f);f.window.xxFadePreview(audio);now=1000;tick();assert.equal(audio.volume,0.5);now=2000;tick();assert.equal(paused,1);assert.equal(audio.volume,1)
console.log('Canonical songs, legacy ratings, remix/medley exceptions, tier comparison and 2-second fade: PASS')
