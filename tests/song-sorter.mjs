import vm from 'node:vm';import assert from 'node:assert/strict';
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts';
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false});
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
for(const source of scripts)new vm.Script(source);
const script=scripts.find(source=>source.includes('function sorterNewSession'));assert.ok(script);const ctx=vm.createContext({console,sorterState:null});vm.runInContext(script.slice(script.indexOf('function sorterIdentity'),script.indexOf('function sorterVersionType')),ctx);const tiers=['SSS','SS','S','A','B','C','D','E'];
let seed=1234567;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(let run=0;run<30;run++){
 let root={kind:'all',ranked:['official:old'],pending:[],tierAssignments:{},sessions:{}},keys=Array.from({length:200},(_,i)=>'official:'+i),scores=new Map(keys.map(k=>[k,random()]));let s=ctx.sorterNewSession(root,'all',keys);root.sessions.all=s;ctx.sorterAdvance(root,s);assert.equal(s.phase,'tiers');
 let tierOf=k=>tiers[Math.min(7,Math.floor((1-scores.get(k))*8))];while(s.phase==='tiers'){const k=s.pending[0];assert.ok(ctx.sorterAssignTier(root,s,tierOf(k)));}let pairs=new Set();while(s.phase==='merge'){let m=s.merges[s.tier],a=m.left[m.i],b=m.right[m.j];assert.equal(tierOf(a),tierOf(b));let pair=[a,b].sort().join('|');assert.ok(!pairs.has(pair),'repeat '+pair);pairs.add(pair);ctx.sorterMergeChoice(root,s,scores.get(a)>scores.get(b)?0:1);}
 assert.equal(s.phase,'done');assert.equal(root.ranked.length,201);assert.equal(new Set(root.ranked).size,201);assert.deepEqual(Array.from(root.ranked.slice(0,200)),keys.slice().sort((a,b)=>scores.get(b)-scores.get(a)));assert.ok(s.comparisons<keys.length*Math.ceil(Math.log2(keys.length)));if(run===0)console.log('200 songs across 8 tiers:',s.comparisons,'comparisons, no repeat or cross-tier comparisons');
}
// All ties: both heads are consumed, every song survives.
let root={kind:'all',ranked:[],tierAssignments:{},sessions:{}},keys=Array.from({length:31},(_,i)=>'official:'+i);let s=ctx.sorterNewSession(root,'all',keys);root.sessions.all=s;while(s.phase==='tiers')ctx.sorterAssignTier(root,s,'SSS');while(s.phase==='merge')ctx.sorterMergeChoice(root,s,2);assert.equal(root.ranked.length,31);assert.equal(new Set(root.ranked).size,31);console.log('Tie handling: PASS');
// Completed run reused without any comparisons or repeated tier assignment.
let again=ctx.sorterNewSession(root,'official',keys);root.sessions.official=again;ctx.sorterAdvance(root,again);assert.equal(again.phase,'done');assert.equal(again.comparisons,0);assert.deepEqual(Array.from(again.orders.SSS),Array.from(s.orders.SSS));console.log('Completed tier runs reused: PASS');
// PP chart data must use XX!, not the unrelated 39S constant, and must not double APPEND.
let pp=vm.createContext({});vm.runInContext(script.slice(script.indexOf('var ppModes='),script.indexOf('function ppSearchText'))+script.slice(script.indexOf('function ppChartValues'),script.indexOf('function ppSetDifficultyOptions')),pp);const actual=pp.ppChartValues({apPlayLevel:'35',apRanked:'35.4',apConstant:'34.8',apTotalNoteCount:'1731'},'official','APPEND');assert.equal(actual.rating,35.4);assert.equal(actual.noteCount,1731);assert.equal(pp.ppChartValues({msPlayLevel:'32',msRanked:'32.4',msConstant:'99',msTotalNoteCount:'1500'},'custom','MASTER').rating,32.4);assert.equal(pp.ppChartValues({msPlayLevel:'32'},'official','MASTER'),null);console.log('PP chart metadata: PASS');

// An interrupted merge can be restored exactly from the serialized session.
let resumeRoot={kind:'all',ranked:[],tierAssignments:{},sessions:{}},resumeKeys=Array.from({length:20},(_,i)=>'official:'+i);let resume=ctx.sorterNewSession(resumeRoot,'all',resumeKeys);resumeRoot.sessions.all=resume;while(resume.phase==='tiers')ctx.sorterAssignTier(resumeRoot,resume,'A');ctx.sorterMergeChoice(resumeRoot,resume,0);let saved=JSON.parse(JSON.stringify(resumeRoot));let restored=saved.sessions.all;assert.deepEqual(JSON.parse(JSON.stringify(resume)),restored);while(restored.phase==='merge')ctx.sorterMergeChoice(saved,restored,1);assert.equal(saved.ranked.length,20);console.log('Resume saved merge: PASS');
// Rank a subset without rating the entire catalog, then extend the existing order.
let partialRoot={kind:'all',ranked:[],tierAssignments:{'official:0':'A','official:1':'A','official:2':'S'},sessions:{}}
let partialKeys=Array.from({length:10},(_,i)=>'official:'+i)
let partial=ctx.sorterPrepareSession(partialRoot,'all',partialKeys,true)
assert.equal(partial.kind,'rated:all');assert.equal(partial.keys.length,3);assert.equal(partial.pending.length,0)
ctx.sorterAdvance(partialRoot,partial);while(partial.phase==='merge')ctx.sorterMergeChoice(partialRoot,partial,0)
assert.equal(partialRoot.ranked.length,3)
let standard=ctx.sorterPrepareSession(partialRoot,'all',partialKeys,false);assert.equal(standard.pending.length,7)
ctx.sorterRetier(partialRoot,'official:1','');assert.equal(partialRoot.tierAssignments['official:1'],undefined);assert.equal(partialRoot.ranked.includes('official:1'),false);assert.equal(partialRoot.sessions['rated:all'].keys.length,2);assert.ok(partialRoot.sessions.all.pending.includes('official:1'))
console.log('Partial favorites ranking, resume tier assignment and removal: PASS')

// Completed ranks appear before the other tiers finish, including after reload.
let progressRoot={tierVersion:1,kind:'all',ranked:[],tierAssignments:{'official:1':'S','official:2':'S','official:3':'A','official:4':'A','official:5':'A'},sessions:{}}
let progress=ctx.sorterNewSession(progressRoot,'all',Object.keys(progressRoot.tierAssignments));progressRoot.sessions.all=progress;ctx.sorterAdvance(progressRoot,progress);assert.equal(progress.tier,'S');const first=progress.merges.S.left[0],second=progress.merges.S.right[0];ctx.sorterMergeChoice(progressRoot,progress,0);assert.equal(progress.phase,'merge');assert.deepEqual(Array.from(progressRoot.ranked),[first,second]);
const {recoverFavoriteRanks}=await import('../src/favorite-ranking.ts');assert.deepEqual(recoverFavoriteRanks({...progressRoot,ranked:[]}),[first,second]);assert.deepEqual(recoverFavoriteRanks({...progressRoot,ranked:[second,first]}),[second,first]);
assert.ok(ctx.sorterSetRank(progressRoot,second,-1));assert.deepEqual(Array.from(progressRoot.ranked),[second,first]);assert.equal(ctx.sorterSetRank(progressRoot,'official:5',0,3),false);assert.equal(ctx.sorterSetRank(progressRoot,first,1),false);assert.deepEqual(Array.from(progressRoot.ranked),[second,first]);while(progress.phase==='merge')ctx.sorterMergeChoice(progressRoot,progress,0);assert.equal(progressRoot.ranked.length,5);assert.deepEqual(Array.from(progressRoot.ranked.slice(0,2)),[second,first]);
console.log('Live rank positions, old-save recovery and adjacent reorder: PASS')

// Swiping must not interrupt playback or persist a preference for a single vocal.
let stops=0,labels=[],plays=[],preferences=[],trackList=[{id:'one',label:'SEKAI',src:'one'}];
const playback=vm.createContext({sorterCatalog:new Map([['official:1',{}]]),sorterAudioVersion:0,sorterAudio:null,sorterHeard:new Set(),sorterGetTracks:async()=>trackList,sorterTrackIndex:()=>0,sorterPreferenceKey:k=>k,localStorage:{setItem:(k,v)=>preferences.push([k,v])},sorterUpdateBadge:(k,t)=>labels.push(t),setStatus:()=>{},$:()=>null,Audio:class{constructor(src){this.src=src;}async play(){plays.push(this.src)}pause(){}}});
playback.sorterStop=()=>{stops++;playback.sorterAudioVersion++};
vm.runInContext(script.slice(script.indexOf('async function sorterPlay'),script.indexOf('function sorterCard')),playback);
await playback.sorterPlay('official:1',1);assert.equal(stops,0);assert.equal(plays.length,0);assert.equal(preferences.length,0);
await playback.sorterPlay('official:1');assert.equal(stops,1);assert.equal(labels.at(-1),null);
trackList=[...trackList,{id:'two',label:'Virtual Singer',src:'two'}];await playback.sorterPlay('official:1',1);assert.equal(stops,2);assert.equal(plays.at(-1),'two');assert.equal(labels.at(-1).id,'two');
console.log('Single-vocal swipe no-op, hidden version label, multiple-vocal switch: PASS')
