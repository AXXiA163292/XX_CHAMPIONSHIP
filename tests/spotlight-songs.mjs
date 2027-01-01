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

{
 const {missingAlternates}=await import('../src/custom-editor-fields.ts')
 const main=charts[0],alt={...charts[1],difficulty:'EXPERT',rating:30,noteCount:1050}
 const song={...main,alternateCharts:[alt]}
 const xx=[['id','cover','input','Ranked','privacy','Judgement_en'],['XW27S2','',main.url,'TRUE','Unlisted','High']]
 const pending=missingAlternates([song,song],xx,[])
 assert.equal(pending.size,1)
 assert.equal([...pending.values()][0].songId,'XW27S2')
 assert.equal(missingAlternates([song],xx,[['1','',alt.url]]).size,0)
 xx.push(['XW27S2','',alt.url,'FALSE','Unlisted','Last Place'])
 assert.equal(missingAlternates([song],xx,[]).size,0)
 const pool=spotlightCharts([{...edition,qualification:{A:[song],B:[]}}],()=>1,true)
 const dual=spotlightSongs(xx,pool,true).get('XW27S2')
 assert.equal(dual.exTotalNoteCount,'1050')
 assert.equal(dual.exJudgment_en,'Last Place**')
 assert.equal(dual.msJudgment_en,'High**')
 assert.equal(spotlightSongs(xx,pool).get('XW27S2').exLevelLink,undefined)
 console.log('Independent Spotlight difficulties and registration deduplication passed')
}
