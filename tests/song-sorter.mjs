import vm from 'node:vm';import assert from 'node:assert/strict';
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts';
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false});
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
for(const source of scripts)new vm.Script(source);
const script=scripts.find(source=>source.includes('function sorterNewSession'));assert.ok(script);const ctx=vm.createContext({console,sorterState:null});vm.runInContext(script.slice(script.indexOf('function sorterIdentity'),script.indexOf('function sorterVersionType')),ctx);const tiers=['SSS','SS','S','A','B','C','D','E'];
// Rating ends without auto-ranking. Manage applies explicit, tier-local moves.
let keys=Array.from({length:200},(_,i)=>'official:'+i)
let root={kind:'all',ranked:['official:old'],pending:[],tierAssignments:{},sessions:{}}
let session=ctx.sorterNewSession(root,'all',keys)
root.sessions.all=session
for(let i=0;i<keys.length;i++){
 assert.equal(session.phase,'tiers')
 const key=session.pending[0],tier=tiers[i%tiers.length]
 assert.ok(ctx.sorterAssignTier(root,session,tier))
 assert.equal(ctx.sorterTier(root,key),tier)
 if(i===99){root=JSON.parse(JSON.stringify(root));session=root.sessions.all}
}
assert.equal(session.phase,'done')
assert.equal(session.comparisons,0)
assert.deepEqual(Array.from(root.ranked),['official:old'])
for(const key of keys)assert.ok(ctx.sorterSetRank(root,key,1))
const expected=tiers.flatMap(t=>keys.filter(k=>ctx.sorterTier(root,k)===t))
assert.deepEqual(Array.from(root.ranked),[...expected,'official:old'])
assert.equal(ctx.sorterSetRank(root,expected[0],-1),false)
assert.equal(ctx.sorterSetRank(root,expected[0],{anchor:expected[25]}),false)
assert.ok(ctx.sorterSetRank(root,expected[1],-1))
assert.deepEqual(Array.from(root.ranked.slice(0,2)),[expected[1],expected[0]])
assert.ok(ctx.sorterSetRank(root,expected[0],0))
assert.equal(root.ranked.includes(expected[0]),false)
assert.equal(ctx.sorterNewSession(root,'all',keys).pending.length,0)
console.log('200 song ratings, resume, manual ordering and tier boundaries passed')
// PP chart data must use XX!, not the unrelated 39S constant, and must not double APPEND.
let pp=vm.createContext({});vm.runInContext(script.slice(script.indexOf('var ppModes='),script.indexOf('function ppSearchText'))+script.slice(script.indexOf('function ppChartValues'),script.indexOf('function ppSetDifficultyOptions')),pp);const actual=pp.ppChartValues({apPlayLevel:'35',apRanked:'35.4',apConstant:'34.8',apTotalNoteCount:'1731'},'official','APPEND');assert.equal(actual.rating,35.4);assert.equal(actual.noteCount,1731);assert.equal(pp.ppChartValues({msPlayLevel:'32',msRanked:'32.4',msConstant:'99',msTotalNoteCount:'1500'},'custom','MASTER').rating,32.4);assert.equal(pp.ppChartValues({msPlayLevel:'32'},'official','MASTER'),null);console.log('PP chart metadata: PASS');

// Rank a subset without rating the entire catalog, then extend the existing order.
let partialRoot={kind:'all',ranked:[],tierAssignments:{'official:0':'A','official:1':'A','official:2':'S'},sessions:{}}
let partialKeys=Array.from({length:10},(_,i)=>'official:'+i)
let partial=ctx.sorterPrepareSession(partialRoot,'all',partialKeys,true)
assert.equal(partial.kind,'rated:all');assert.equal(partial.keys.length,3);assert.equal(partial.pending.length,0)
ctx.sorterAdvance(partialRoot,partial);assert.equal(partial.phase,'done');for(const key of partial.keys)ctx.sorterSetRank(partialRoot,key,1)
assert.equal(partialRoot.ranked.length,3)
let standard=ctx.sorterPrepareSession(partialRoot,'all',partialKeys,false);assert.equal(standard.pending.length,7)
ctx.sorterRetier(partialRoot,'official:1','');assert.equal(partialRoot.tierAssignments['official:1'],undefined);assert.equal(partialRoot.ranked.includes('official:1'),false);assert.equal(partialRoot.sessions['rated:all'].keys.length,2);assert.ok(partialRoot.sessions.all.pending.includes('official:1'))
console.log('Partial favorites ranking, resume tier assignment and removal: PASS')

// Old completed orders remain recoverable without overriding manual edits.
const {recoverFavoriteRanks}=await import('../src/favorite-ranking.ts')
const first='official:1',second='official:2'
const legacy={tierVersion:1,kind:'all',tierAssignments:{[first]:'S',[second]:'S'},sessions:{all:{kind:'all',orders:{S:[first,second]}}}}
assert.deepEqual(recoverFavoriteRanks({...legacy,ranked:[]}),[first,second])
assert.deepEqual(recoverFavoriteRanks({...legacy,ranked:[second,first]}),[second,first])

// Swiping must not interrupt playback or persist a preference for a single vocal.
let stops=0,labels=[],plays=[],preferences=[],trackList=[{id:'one',label:'SEKAI',src:'one'}];
const playback=vm.createContext({document:{hidden:false},window:{},favoritePlaybackState(){},sorterCatalog:new Map([['official:1',{}]]),sorterAudioVersion:0,sorterAudio:null,sorterHeard:new Set(),sorterGetTracks:async()=>trackList,sorterTrackIndex:()=>0,sorterPreferenceKey:k=>k,localStorage:{setItem:(k,v)=>preferences.push([k,v])},sorterUpdateBadge:(k,t)=>labels.push(t),setStatus:()=>{},$:()=>null,Audio:class{constructor(src){this.src=src;this.readyState=1;}async play(){plays.push(this.src)}pause(){}addEventListener(){}}});
playback.takeGamePreview=(key,src)=>new playback.Audio(src);
playback.sorterStop=()=>{stops++;playback.sorterAudioVersion++};
vm.runInContext(script.slice(script.indexOf('async function sorterPlay'),script.indexOf('function sorterCard')),playback);
await playback.sorterPlay('official:1',1);assert.equal(stops,0);assert.equal(plays.length,0);assert.equal(preferences.length,0);
await playback.sorterPlay('official:1');assert.equal(stops,1);assert.equal(labels.at(-1),null);
trackList=[...trackList,{id:'two',label:'Virtual Singer',src:'two'}];await playback.sorterPlay('official:1',1);assert.equal(stops,2);assert.equal(plays.at(-1),'two');assert.equal(labels.at(-1).id,'two');
console.log('Single-vocal swipe no-op, hidden version label, multiple-vocal switch: PASS')
const markers=vm.runInNewContext(script.slice(script.indexOf('window.xxChorus='),script.indexOf('window.xxPreviewFadeAtEnd=function'))+';window.xxChorus',{window:{}})
assert.deepEqual({...markers({chorusStart:'48,122',chorusEnd:'75,076'})},{start:48.122,end:75.076})
assert.equal(markers({}).end,30)
trackList=[{type:'hololive',src:'fixture',start:48.122,end:75.076}]
let stopAt
playback.window.xxPreviewFadeAtEnd=(_,end)=>{stopAt=end}
await playback.sorterPlay('official:1')
assert.equal(playback.sorterAudio.currentTime,48.122)
assert.equal(stopAt,75.076)
