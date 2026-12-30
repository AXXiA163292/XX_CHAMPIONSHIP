import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {previewScript} from '../src/songs-preview.ts'
import {songScript} from '../src/songs-ui.ts'

test('All preserves source when two charts have the same ID',async()=>{
 const covers=[],links=[],cards=[],requests=[]
 function make(){return {style:{setProperty(){}},value:'',options:[],selectedOptions:[],setAttribute(){},addEventListener(){},append(){},replaceChildren(){}}}
 function btn(text,click,style){if(style==='sb-data-card')cards.push(click);return make()}
 const context={
  editorAdmin:async()=>false,location:{hash:'#community/all/rankings'},document:{getElementById:make},make,btn,
  history:{pushState(a,b,url){links.push(url)}},PopStateEvent:class{},
  window:{dispatchEvent(){},xxSongCover:{set(img,s,source){covers.push(source)}}},
  get:async url=>{requests.push(url);return [{id:'42',displayTitle:'Shared',msPlayLevel:30}]},
  diffs:()=>['ms'],yes:()=>false,select(){},judgementOptions:()=>[],chip:make,
  judgementKey:()=>'',judgementFootnotes(){},judgementResultRank:()=>0,names:{},level(){},tintJudgement(){},judgementPalette:{},unknown:'',bindTierHold(){},watchTierDot(){},refreshTierSuggestions:async()=>{},judgementMeta:()=>({label:"",fallback:false}),tierSuggestions:[]
 }
 const code=songScript.slice(songScript.indexOf('let dataVersion=0'),songScript.indexOf(previewScript,songScript.indexOf('async function renderData()')))
 await runInNewContext(code+';renderData()',context)
 assert.deepEqual(requests,['/api/songs?v=5&kind=official','/api/songs?v=5&kind=custom'])
 assert.deepEqual(covers,['official','custom'])
 cards.forEach(click=>click())
 assert.deepEqual(links,['#songs/official/42?difficulty=ms','#songs/custom/42?difficulty=ms'])
})

import {chartMetadataScript} from '../src/chart-metadata-ui.ts'
import {chartMeasurements,attachMeasurements} from '../src/chart-metadata.ts'
import {buildCustomCatalogFromRows} from '../src/songs.ts'
test('Metadata sorts by numeric duration, preserves zero and puts missing results last',()=>{
 const {readDuration,compareMetrics,cmTime,chartProse}=runInNewContext(chartMetadataScript+';({readDuration,compareMetrics,cmTime,chartProse})')
 assert.equal(readDuration('01:07.5'),67.5)
 assert.equal(readDuration('00:00'),null)
 assert.equal(cmTime(59.99),'1:00.0')
 for(const dir of [1,-1]){
  const values=[null,13.2,0,2.1].map(n=>({n})).sort((a,b)=>compareMetrics(a,b,'n',dir)).map(x=>x.n)
  assert.deepEqual(values,dir===1?[0,2.1,13.2,null]:[13.2,2.1,0,null])
 }
 assert.equal(chartProse('Combo • 24\nLength • 1:59\nText',{totalNoteCount:24},'1:59'),'Text')
 assert.equal(chartProse('Combo • 24',null),'Combo • 24')
})
test('measurements match exact source and chart revision and stay out of scoring index',()=>{
 const header=['source','songId','difficulty','chartKey','totalNoteCount','tap','flick','trace','holdStart','holdEnd','holdTick','hiddenTick','feverChanceSeconds']
 const lookup=chartMeasurements([header,['custom','42','ms','abc','21','15','1','1','1','1','1','1','2,5']])
 const table={}
 attachMeasurements({id:'42',msPlayLevel:'28',msChartData:'https://cdn.untitledcharts.com/new'},true,lookup,table)
 assert.deepEqual(table,{})
 const cols=['id','title','input','ranked','privacy','serverId','difficulty','playLevel','levelData','description']
 const row=['42','Chart','https://untitledcharts.com/levels/UnCh-id','true','Public','id','MASTER','28','https://cdn.untitledcharts.com/abc','Combo • 9']
 const data=Buffer.from(buildCustomCatalogFromRows(['id'],[],cols,[row],lookup))
 const read=i=>JSON.parse(data.subarray(data.readUInt32LE(i*8),data.readUInt32LE(i*8)+data.readUInt32LE(i*8+4)))
 const index=JSON.parse(data.subarray(65536,65536+data.readUInt32LE(0)))
 assert.equal(index[0].msTotalNoteCount,'21')
 assert.equal(index[0].msMeasurements,undefined)
 assert.equal(read(1)['42/ms'].feverChanceSeconds,2.5)
 assert.deepEqual(JSON.parse(read(2).msMeasurements),read(1)['42/ms'])
 row[3]='false'
 const hidden=Buffer.from(buildCustomCatalogFromRows(['id'],[],cols,[row],lookup))
 assert.equal(hidden.subarray(hidden.readUInt32LE(8),hidden.readUInt32LE(8)+hidden.readUInt32LE(12)).toString(),'{}')
})
test('Hololive and Project Sekai stay separate, All shows both exactly once',async()=>{
 const rows=[{id:'302'},{id:'m0302',hololive:'true'}]
 const code=songScript.slice(songScript.indexOf('async function dataSongs('),songScript.indexOf('function renderPatternBrowser('))
 const dataSongs=runInNewContext(code+';dataSongs',{dataCatalog:{},get:async()=>rows})
 assert.deepEqual(await dataSongs('hololive'),[rows[1]])
 assert.deepEqual(await dataSongs('official'),[rows[0]])
 assert.deepEqual(await dataSongs('official',true),rows)
})
