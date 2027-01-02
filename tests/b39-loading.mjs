import {replaySettings} from '../src/replay-check.ts'
import {resolveCatalogScore} from '../src/chart-ratings.ts'
import {JUDGMENT_SCALE_VERSION} from '../src/sheets.ts'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'

const source=readFileSync(new URL('../src/index.ts',import.meta.url),'utf8')
const server=stripTypeScriptTypes(source.slice(source.indexOf('let personalRatingCache:'),source.indexOf('async function publicProfile')))
let version='v1',catalogReads=0,indexBuilds=0,activeReads=0,maxReads=0
const assets={head:async()=>({etag:version})}
const song={id:'1',msPlayLevel:32,msTotalNoteCount:100,msLevelLink:'https://untitledcharts.com/levels/test'}
const scorePage=new Function('replaySettings','releasedSongs','snapshot','songRoute','releasedScoreCharts','ratingIndex','calculatePP','normalizedLink','catalogScore','resolveCatalogScore','JUDGMENT_SCALE_VERSION',server+';return scorePage')(replaySettings,
 async()=>new Map(), async()=>({json:async()=>{catalogReads++;return [song]}}),async()=>{catalogReads++;return Response.json([song])},async()=>new Set(),
 ()=>{indexBuilds++;return ()=>({song,d:'ms',rating:32,chart:'1'})},()=>({pp:99}),String,(item,score)=>item.chart===score.chart&&item.song.msTotalNoteCount===score.noteCount,resolveCatalogScore,JUDGMENT_SCALE_VERSION)
const keys=Array.from({length:35},(_,i)=>'personal/1/scores/'+i)
const bucket={list:async({limit,cursor})=>{assert.ok(limit<=24);const start=Number(cursor||0),end=Math.min(start+limit,keys.length);return {objects:keys.slice(start,end).map(key=>({key})),truncated:end<keys.length,cursor:String(end)}},get:async key=>({json:async()=>{activeReads++;maxReads=Math.max(activeReads,maxReads);await Promise.resolve();activeReads--;return {id:key,chart:'1',difficulty:'MASTER',noteCount:100,pp:1,uploadedReplay:{data:'large',configuration:{optionNames:['#MIRROR','#NOTE_SPEED'],options:[1,11]}},comment:'keep me'}}})}
const records=[];let cursor=null
 do{const url=new URL('https://test/api/user/scores');if(cursor)url.searchParams.set('cursor',cursor);const {page,valid}=await scorePage({SONOLUS_ASSETS_BUCKET:assets},url,bucket,'personal/1/scores/',false);records.push(...valid);cursor=page.truncated?page.cursor:null}while(cursor)
assert.equal(records.length,35);assert.equal(new Set(records.map(s=>s.id)).size,35)
assert.ok(records.every(s=>s.pp===99&&s.mirror===true&&s.noteSpeed===11&&s.hasUploadedReplay&&!s.uploadedReplay&&s.comment==='keep me'))
assert.equal(maxReads,1);assert.equal(catalogReads,2);assert.equal(indexBuilds,1)
version='v2';await scorePage({SONOLUS_ASSETS_BUCKET:assets},new URL('https://test/api/user/scores'),bucket,'personal/1/scores/',false)
assert.equal(indexBuilds,2);assert.equal(catalogReads,4)
const html=renderSitePage({base:'https://test',config:DEFAULT_SITE_CONFIG})
const script=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.includes('async function scorePageRequest('));assert.ok(script);const client=script.slice(script.indexOf('async function scorePageRequest('),script.indexOf('\n}',script.indexOf('async function scorePageRequest('))+2)
let calls=0;const delays=[]
const retry=new Function('api','setTimeout',client+';return scorePageRequest')(async path=>{assert.equal(path,'/scores?cursor=abc');if(++calls<3)throw Object.assign(Error('503'),{status:503});return {scores:[1],cursor:null}},(resolve,ms)=>{delays.push(ms);resolve()})
assert.deepEqual(await retry('/scores?cursor=abc'),{scores:[1],cursor:null});assert.equal(calls,3);assert.deepEqual(delays,[750,1500])
let authCalls=0;const unauthorized=new Function('api','setTimeout',client+';return scorePageRequest')(async()=>{authCalls++;throw Object.assign(Error('Unauthorized'),{status:401})},()=>assert.fail('401 must not retry'))
await assert.rejects(unauthorized('/scores'),/Unauthorized/);assert.equal(authCalls,1)
assert.match(html,/<input type="file" id="personalScpFile" accept="\.scp,application\/zip,application\/octet-stream" aria-label="Upload SCP">/)
assert.match(html,/\$\('personalScpFile'\)\.disabled=!!job/)
const android=readFileSync(new URL('../android/app/src/main/java/dev/axxia/xx/MainActivity.java',import.meta.url),'utf8')
assert.match(android,/Intent\.ACTION_GET_CONTENT/);assert.match(android,/params\.getMode\(\)==FileChooserParams\.MODE_OPEN_MULTIPLE/)
assert.equal((android.match(/putExtra\(Intent\.EXTRA_ALLOW_MULTIPLE,multiple\)/g)||[]).length,2)
assert.match(android,/for\(int i=0;i<clips\.getItemCount\(\);i\+\+\)/)
assert.match(android,/clips\.getItemAt\(i\)\.getUri\(\)/)
assert.match(android,/selected\.toArray\(new Uri\[0\]\)/)
assert.match(html,/<input type="file" id="personalPhotoFiles" accept="image\/\*" multiple hidden>/)
console.log('B39 bounded reads, exact pagination, ETag catalog invalidation, retry, and mobile SCP picker: PASS')
