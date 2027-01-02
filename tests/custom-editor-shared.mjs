import assert from 'node:assert/strict'
import {sharedSongState,sharedSongUpdates,splitSongChanges,sharedRows} from '../src/custom-editor-shared.ts'
import {spotlightSongs} from '../src/spotlight-songs.ts'
import {rankedCustomOnly} from '../src/songs.ts'
import {readFileSync} from 'node:fs'
const rows=[
 {row:2,xx:false,headers:['id','input','Ranked','romanizedTitle','trivia','englishLyrics'],fields:{id:'60111',input:'main',Ranked:'TRUE',romanizedTitle:'Song',trivia:'Shared',englishLyrics:'original'},formulas:['','','','','','=formula']},
 {row:7,xx:true,headers:['id','input','Ranked','romanizedTitle','trivia','englishLyrics'],fields:{id:'XW27F3_60111',input:'extra',Ranked:'FALSE',romanizedTitle:'-',trivia:'',englishLyrics:''},formulas:[]},
 {row:3,xx:false,headers:['id','input','Ranked','romanizedTitle','trivia','englishLyrics'],fields:{id:'60112',input:'different',Ranked:'TRUE',romanizedTitle:'Other song'},formulas:[]}
]
const group=sharedRows(rows,'XW27F3_60111')
assert.equal(group.length,2)
assert.equal(sharedSongState(group).fields.romanizedTitle,'Song')
assert.equal(sharedSongState(group).fields.trivia,'Shared')
assert.equal(sharedSongState(group).fields.englishLyrics,'original')
assert.deepEqual(splitSongChanges({id:'XW27F3_60111',Ranked:false,IsPlus:true,Judgement_en:'High',TotalNoteCount:'1000',gameLength:'2:00',trivia:'New',englishLyrics:'Words'}),{song:{trivia:'New',englishLyrics:'Words'},chart:{id:'XW27F3_60111',Ranked:false,IsPlus:true,Judgement_en:'High',TotalNoteCount:'1000',gameLength:'2:00'}})
assert.deepEqual(sharedSongUpdates(group,{trivia:'New',englishLyrics:'Words'}),[
 {row:2,xx:false,column:'E',value:'New'},{row:7,xx:true,column:'E',value:'New'},{row:7,xx:true,column:'F',value:'Words'}
])
assert.throws(()=>sharedSongUpdates(group,{Ranked:'true'}))
assert.deepEqual(sharedSongUpdates(group,{trivia:''}),[{row:2,xx:false,column:'E',value:''}])
const url='https://untitledcharts.com/levels/UnCh-'+'2'.repeat(32)
const hidden=spotlightSongs([['id','input','Ranked','privacy'],['XW27F3_60111',url,'FALSE','Unlisted']],new Map())
assert.equal(hidden.size,0)
const old={id:'60111',msRankedEligible:'true',msPlayLevel:'32',msLevelLink:'https://untitledcharts.com/levels/UnCh-'+'1'.repeat(32),exRankedEligible:'true',exPlayLevel:'28',exLevelLink:url}
const clean=rankedCustomOnly(old,hidden.reservedLinks)
assert.equal(clean.msPlayLevel,'32')
assert.equal(clean.exPlayLevel,undefined)
const frontend=readFileSync(new URL('../src/frontend.ts',import.meta.url),'utf8')
const editor=frontend.slice(frontend.indexOf('async function openChampionshipSheetEditor('),frontend.indexOf('function renderChampionshipChart('))
const rendered=new Function('return `'+editor+'`')()
assert.doesNotThrow(()=>new Function(rendered))
assert.ok(rendered.includes('Song metadata · All difficulties'))
const customEditor=readFileSync(new URL('../src/custom-editor.ts',import.meta.url),'utf8')
assert.ok(!customEditor.includes('Changing the X prefix requires moving the source row.'))
assert.ok(customEditor.includes('Destination identity mismatch.'))
console.log('Shared metadata, cross-sheet difficulty isolation, stale-cache gate, and editor JS syntax passed.')

import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import * as editorFields from '../src/custom-editor-fields.ts'
import * as sharedFields from '../src/custom-editor-shared.ts'
import {customSongGroupId} from '../src/custom-song-id.ts'
const headers=['id','cover','input','serverId','title','artist','charter','playLevel','difficulty','description','staffPick','Ranked','privacy','IsPlus','romanizedTitle','trivia','englishLyrics','Judgement_en','jacketUrl','audioPreLink','TotalNoteCount']
const makeRow=(id,input,difficulty,ranked,title,trivia)=>headers.map(k=>({id,input,serverId:input.split('-').at(-1),title:'Title',artist:'Artist',charter:'Author',playLevel:'32',difficulty,Ranked:ranked,privacy:'Public',romanizedTitle:title,trivia,TotalNoteCount:'1000'}[k]||''))
const main='https://untitledcharts.com/levels/UnCh-'+'1'.repeat(32)
const extra='https://untitledcharts.com/levels/UnCh-'+'2'.repeat(32)
const sheets={regular:[headers,makeRow('60111',main,'MASTER','TRUE','Shared title','Old trivia'),makeRow('60111',extra,'EXPERT','TRUE','-','')],championship:[headers]}
const colIndex=letters=>[...letters].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1
function rangeParts(range){
 const m=range.split('!').at(-1).match(/^([A-Z]+)(\d*)(?::([A-Z]+)(\d*))?$/)
 if(!m)throw Error('Unknown test range '+range)
 return [colIndex(m[1]),Number(m[2]||1)-1,colIndex(m[3]||m[1]),m[4]?Number(m[4])-1:undefined]
}
const googleSheetsRequest=async(_env,path,init={},spreadsheet=editorFields.CUSTOM_EDITOR_SHEET)=>{
 const table=spreadsheet===editorFields.CUSTOM_EDITOR_SHEET?sheets.regular:sheets.championship
 if(path.startsWith('/values:batchGet?')){
  const ranges=new URLSearchParams(path.split('?')[1]).getAll('ranges')
  return {valueRanges:ranges.map(range=>{let [a,r,b,end]=rangeParts(range);return {values:table.slice(r,end===undefined?table.length:end+1).map(row=>row.slice(a,b+1))}})}
 }
 if(path==='/values:batchUpdate'){
  for(const entry of JSON.parse(init.body).data){const [c,r]=rangeParts(entry.range);while(table.length<=r)table.push([]);entry.values[0].forEach((value,i)=>table[r][c+i]=value)}
  return {}
 }
 throw Error('Unexpected Sheets operation '+path)
}
const context={...editorFields,...sharedFields,customSongGroupId,googleSheetsRequest,CHAMPIONSHIP_SPREADSHEET_ID:'championship',championshipChartStorageRestricted:async()=>true,DurableObject:class{constructor(ctx,env){this.ctx=ctx;this.env=env}},URL,URLSearchParams,Request,Response,FormData,crypto,TextEncoder,btoa,console}
const serviceCode=customEditor.replace(/^import .*$/gm,'').replace('export class CustomEditor','class CustomEditor')
const Editor=runInNewContext(stripTypeScriptTypes(serviceCode+'\nCustomEditor',{mode:'transform'}),context)
const service=new Editor({storage:{get:async()=>null}},{})
const call=async(path,body)=>{const response=await service.fetch(new Request('https://xx.example/api/admin/custom-editor/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined));const result=await response.json();assert.equal(response.status,200,JSON.stringify(result));return result}
let rowData=await call('row',{input:extra,sheetOnly:true})
assert.equal(rowData.sharedFields.romanizedTitle,'Shared title')
assert.equal(rowData.sharedFields.trivia,'Old trivia')
await call('save',{row:rowData.row,input:extra,version:rowData.version,sharedVersion:rowData.sharedVersion,sheet:{trivia:'All difficulties'},metadata:{},description:{}})
assert.equal(sheets.regular[1][headers.indexOf('trivia')],'All difficulties')
assert.equal(sheets.regular[2][headers.indexOf('trivia')],'All difficulties')
rowData=await call('row',{input:extra,sheetOnly:true})
const moved=await call('save',{row:rowData.row,input:extra,version:rowData.version,sharedVersion:rowData.sharedVersion,sheet:{id:'XW27F3_60111',Ranked:false},metadata:{},description:{}})
assert.equal(moved.moved,true)
assert.equal(sheets.regular[1][0],'60111')
assert.equal(sheets.regular[1][2],main)
assert.equal(sheets.regular[2][0],'')
assert.equal(sheets.regular[2][2],'')
assert.equal(sheets.championship[1][0],'XW27F3_60111')
assert.equal(sheets.championship[1][2],extra)
assert.equal(sheets.championship[1][headers.indexOf('Ranked')],false)
rowData=await call('row',{input:extra,sheetOnly:true})
assert.equal(rowData.sharedFields.romanizedTitle,'Shared title')
assert.equal(rowData.sharedFields.trivia,'All difficulties')
await call('save',{row:rowData.row,input:extra,version:rowData.version,sharedVersion:rowData.sharedVersion,sheet:{trivia:'Updated from championship',IsPlus:true},metadata:{},description:{}})
assert.equal(sheets.regular[1][headers.indexOf('trivia')],'Updated from championship')
assert.equal(sheets.championship[1][headers.indexOf('trivia')],'Updated from championship')
assert.equal(sheets.championship[1][headers.indexOf('IsPlus')],true)
assert.notEqual(sheets.regular[1][headers.indexOf('IsPlus')],true)
console.log('Actual editor request flow passes shared saves, private row movement, and per-difficulty updates.')
