import assert from 'node:assert/strict'
import {spotlightCharts,spotlightSongs} from '../src/spotlight-songs.ts'
import {songRoute} from '../src/songs.ts'
import {publishedCustomRows} from '../src/sheets.ts'
const charts=[1,2,3].map(n=>({url:'https://untitledcharts.com/levels/UnCh-'+String(n).repeat(32),jacketUrl:'https://cdn.untitledcharts.com/'+n,title:'Song '+n,difficulty:'MASTER',rating:32,noteCount:1200}))
const edition={active:true,qualification:{A:charts,B:[]},groupStage:{A:[],B:[]},finalsCharts:{standard:[],upper:[],middle:[],lower:[]}}
const rows=[['id','input','privacy','Ranked'],...charts.map((c,i)=>['XW27S'+i,c.url,'Unlisted','TRUE'])]
const songs=(n,admin=false)=>spotlightSongs(rows,spotlightCharts([edition],()=>n,admin),admin)
assert.equal(songs(0).size,0)
assert.equal(songs(0,true).size,3)
const live=songs(2)
assert.equal(live.size,2)
assert.equal(live.get('XW27S0').jacketUrl,charts[0].jacketUrl)
globalThis.caches={default:{}}
const endpoint=new URL('https://xx.example/api/songs?kind=custom&row=2&id=XW27S0')
const response=await songRoute(endpoint,undefined,undefined,live)
assert.equal(response.status,200)
assert.equal((await response.json()).msTotalNoteCount,'1200')
const candidate={id:'XW27S0',input:charts[0].url,ranked:'true',privacy:'Unlisted'}
assert.equal(publishedCustomRows([],[candidate],new Set([candidate.input])).length,1)
rows[1][3]='FALSE'
assert.equal(songs(2).size,1)
assert.equal(songs(2,true).size,3)
