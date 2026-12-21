import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {previewScript} from '../src/songs-preview.ts'
import {songScript} from '../src/songs-ui.ts'

test('All preserves source when two charts have the same ID',async()=>{
 const covers=[],links=[],cards=[],requests=[]
 function make(){return {value:'',options:[],selectedOptions:[],setAttribute(){},append(){},replaceChildren(){}}}
 function btn(text,click,style){if(style==='sb-data-card')cards.push(click);return make()}
 const context={
  location:{hash:'#data/all/rankings'},document:{getElementById:make},make,btn,
  history:{pushState(a,b,url){links.push(url)}},PopStateEvent:class{},
  window:{dispatchEvent(){},xxSongCover:{set(img,s,source){covers.push(source)}}},
  get:async url=>{requests.push(url);return [{id:'42',displayTitle:'Shared',msPlayLevel:30}]},
  diffs:()=>['ms'],yes:()=>false,select(){},judgementOptions:()=>[],chip:make,
  judgementKey:()=>'',judgementFootnotes(){},judgementResultRank:()=>0,names:{},level(){},tintJudgement(){},judgementPalette:{},unknown:''
 }
 const code=songScript.slice(songScript.indexOf('let dataVersion=0'),songScript.indexOf(previewScript,songScript.indexOf('async function renderData()')))
 await runInNewContext(code+';renderData()',context)
 assert.deepEqual(requests,['/api/songs?v=5&kind=official','/api/songs?v=5&kind=custom'])
 assert.deepEqual(covers,['official','custom'])
 cards.forEach(click=>click())
 assert.deepEqual(links,['#songs/official/42?difficulty=ms','#songs/custom/42?difficulty=ms'])
})
