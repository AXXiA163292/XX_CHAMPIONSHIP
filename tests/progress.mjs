import assert from 'node:assert/strict'
import vm from 'node:vm'
import {fillMissingJudgments,poolAdditions} from '../src/sheets.ts'
import {chartRating} from '../src/chart-ratings.ts'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
import {progressScript} from '../src/profile-progress.ts'
import {shellScript} from '../src/site-shell.ts'

const header=['id','msJudgment_en','exJudgment_en','apJudgment_en','hrJudgment_en','hrJudgment']
const rows=[['707','-','High','','','既存'],['3','Top','','','-','']]
fillMissingJudgments(header,rows,[['jacket','id','hrJudgment_XX!','exJudgment_XX!','msJudgment_XX!','apJudgment_XX!'],['','3','-','','Lower','-'],['','707','Lower','Appropriate','Top','Lower']])
assert.deepEqual(rows,[['707','Top**','High','Lower**','','既存'],['3','Top','','','-','']])
assert.equal(chartRating({msPlayLevel:31,msJudgment_en:rows[0][1]},'ms'),31.8)
const fallbackHeader=['id','exJudgment_en','msJudgment_en','exConstant','msConstant']
const fallbackRows=[['708','-','-','30.1','35.2']]
fillMissingJudgments(fallbackHeader,fallbackRows,[['id','exJudgment_XX!','msJudgment_XX!'],['708','Lower','Last Place'],['708','-','-'],['708','','']])
assert.deepEqual(fallbackRows,[['708','Lower**','Last Place**','30.1','35.2']])
assert.equal(chartRating({exPlayLevel:30,exJudgment_en:fallbackRows[0][1]},'ex'),29.9)
assert.equal(chartRating({msPlayLevel:35,msJudgment_en:fallbackRows[0][2]},'ms'),34.2)
const old={id:'707-ms',difficulty:'MASTER'}
const added={id:'707-ap',difficulty:'APPEND'}
assert.deepEqual(poolAdditions([old],[old,added,added],false,120),[{id:'707',difficulty:'APPEND',custom:false,at:120}])
assert.equal(poolAdditions([added],[added],false,130).length,0)
assert.equal(poolAdditions([],[{id:'foo',difficulty:'MASTER',playLevel:38}],true,0).length,0)
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false})
assert.ok(!html.includes('No new song updates.'))
assert.ok(html.includes('Latest releases')&&html.includes('strategyBrowser('))
const date=vm.runInNewContext(shellScript.slice(shellScript.indexOf('function releaseDate'),shellScript.indexOf('async function rankedReleases'))+';releaseDate')
assert.equal(date({stamp_en:100,stamp_jp:120},''),100)
assert.equal(date({stamp_en:100,stamp_jp:120},'jp'),120)
const script=html.slice(html.indexOf('function personalScoreLinkKey'),html.indexOf('function personalScoreRow'))
const {chartProgress,personalScoreCatalogIndex}=vm.runInNewContext(script+progressScript+';({chartProgress,personalScoreCatalogIndex})',{personalScoreModes:{ms:'MASTER',ap:'APPEND'}})
const items=['1','2','3','4'].map(id=>({kind:'official',song:{id,displayTitle:id,msPlayLevel:31,msRanked:31.4,msIsPlus:id==='4'}}))
const index=personalScoreCatalogIndex(items)
const fc={chart:'1',difficulty:'MASTER',grade:'FC',pp:402}
const result=chartProgress([fc,fc,{...fc,chart:'2',grade:'AP'},{...fc,chart:'unknown'},{...fc,chart:'3',speed:2}],index,'official')
assert.equal(result.groups.length,2)
assert.equal(result.groups[0].label,'31+')
assert.equal(result.groups[1].charts.length,3)
assert.equal(result.groups[1].charts.filter(c=>c.fc).length,2)
assert.equal(result.bests.get('MASTERfc').scores.length,2)
assert.equal(result.bests.get('Allap').scores.length,1)
assert.equal(result.bests.get('Allfc').constant,31.4)

import {liveProgramOutputScript} from '../src/live-program-output.ts'
const images=[],labels=[],requests=[]
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:text=>({width:String(text).length*10}),drawImage:im=>images.push(im.src),fillText:text=>labels.push(text)},{get:(target,k)=>target[k]||(()=>{})})
const state={session:{edition:'W27',stage:'group',group:'A',handles:['1','2','3','4','5','6'],scene:'results',round:'G1'},sceneStartedAt:Date.now()-3500}
state.results=state.session.handles.map(handle=>({handle,pp:1200,combo:1000,perfect:1000,grade:'AP'}))
const renderer=vm.runInNewContext(liveProgramOutputScript.slice(0,liveProgramOutputScript.indexOf('function releaseReplayAudio'))+';renderProgramFrame',{
 performance,document:{createElement:()=>({style:{},getContext:()=>ctx}),addEventListener(){}},window:{},id:{value:'demo'},liveClockOffset:0,state,playerName:h=>'Player '+h,Image:class{complete=true;naturalWidth=960;naturalHeight=540},
 fetch:async path=>{requests.push(path);return {ok:true,json:async()=>path.includes('/1/')?{avatar:'/head.png',card:'/card.png',art:'/art.png'}:{}}}
})
renderer()
await new Promise(resolve=>setImmediate(resolve))
renderer()
assert.equal(requests.length,6)
assert.ok(images.includes('/head.png')&&images.includes('/card.png')&&!images.includes('/art.png'))
assert.ok(images.some(url=>url.endsWith('chr_ts_21.png')))
assert.equal(images.filter(url=>url==='/card.png').length,1)
assert.ok(labels.includes('Player 6')&&labels.includes('PERFECT'))
