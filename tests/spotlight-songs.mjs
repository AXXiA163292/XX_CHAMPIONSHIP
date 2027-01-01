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
 const {readFileSync}=await import('node:fs')
 const {stripTypeScriptTypes}=await import('node:module')
 const {runInNewContext}=await import('node:vm')
 const {normalizedLink}=await import('../src/chart-ratings.ts')
 const {currentSongRoute}=await import('../src/songs.ts')
 const src=readFileSync(new URL('../src/index.ts',import.meta.url),'utf8')
 const helper=src.slice(src.indexOf('async function visibleSongResponse'),src.indexOf('async function releasedScoreCharts'))
 const route=src.slice(src.indexOf("if(path==='/api/tier-suggestions')"),src.indexOf("if (path === '/api/songs' && req.method === 'GET')"))
 const writes=[],bucket={list:async()=>({objects:[]}),put:async()=>{}}
 let admin=true
 const context={URL,Headers,Response,normalizedLink,currentSongRoute,spotlightRows:new WeakMap(),
  releasedScoreCharts:async()=>new Set(),releasedSongs:async(env,allowed)=>spotlightSongs(xx,pool,allowed),
  isWebsiteAdmin:async()=>admin,effectiveWebsiteUser:async()=>({handle:admin?'1':'2'}),
  TOURNAMENT_HOST_HANDLE:'1',CHAMPIONSHIP_SPREADSHEET_ID:'championship',
  message:(status,msg)=>new Response(msg,{status}),individualTierSuggestionAllowed:()=>true,hasIndividualTierMarker:()=>false,
  googleSheetsRequest:async(env,path,init,sheet)=>{
   assert.equal(sheet,'championship')
   if(init.method)writes.push(decodeURIComponent(path).split('?')[0])
   return {values:xx}
  }}
 const handle=runInNewContext(stripTypeScriptTypes(helper+"\nasync function submit(req,env){const url=new URL(req.url),path=url.pathname;"+route+"}\nsubmit"),context)
 const submit=d=>handle(new Request('https://xx.example/api/tier-suggestions?kind=custom&id=XW27S2&d='+d,{method:'POST',body:JSON.stringify({tier:'lower'})}),{COMMUNITY_BUCKET:bucket,SONOLUS_ASSETS_BUCKET:bucket})
 for(const d of ['ms','ex'])assert.equal((await submit(d)).status,200)
 admin=false
 assert.equal((await submit('ms')).status,200)
 assert.equal((await submit('ex')).status,400)
 assert.deepEqual(writes,["/values/'custom_XX!'!F2","/values/'custom_XX!'!F3"])
}
