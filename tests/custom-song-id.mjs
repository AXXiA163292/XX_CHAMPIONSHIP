import assert from 'node:assert/strict'
import {customSongGroupId,mergeCustomSongIndex} from '../src/custom-song-id.ts'
import {buildAdminCatalog} from '../src/custom-editor-catalog.ts'
import {spotlightSongs} from '../src/spotlight-songs.ts'
import {songRoute,pack} from '../src/songs.ts'
import {ratingIndex} from '../src/chart-ratings.ts'
import {championshipReleased} from '../src/sheets.ts'

const id='60111',alias='XW27F3_60111'
assert.equal(customSongGroupId(alias),id)
assert.equal(customSongGroupId('XW27F3'),'XW27F3')
assert.equal(championshipReleased('XW27S1_60111','Unlisted',false),false)
assert.equal(championshipReleased('XW27S1_60111','Unlisted',true),true)
const master='https://untitledcharts.com/levels/UnCh-'+'1'.repeat(32)
const expert='https://untitledcharts.com/levels/UnCh-'+'2'.repeat(32)
const jacket='https://example.test/cover.png'
const base={id,row:2,displayTitle:'Original song',jacketUrl:jacket,msPlayLevel:'32',msTotalNoteCount:'1000',msRankedEligible:'true',msLevelLink:master}
const header=['id','input','privacy','Ranked','title','jacketUrl','difficulty','playLevel','TotalNoteCount']
const row=[alias,expert,'Unlisted','FALSE','Alternative chart',jacket,'EXPERT','29','700']
const makeOverlays=(admin=false)=>spotlightSongs([header,row],new Map(),admin)
assert.equal(makeOverlays().size,0)
const admin=makeOverlays(true)
assert.equal(admin.size,1)
const [merged]=mergeCustomSongIndex([base],admin.values())
assert.equal(merged.id,id)
assert.equal(merged.displayTitle,'Original song')
assert.equal(merged.msLevelLink,master)
assert.equal(merged.exLevelLink,expert)
assert.equal(merged.exSourceId,alias)
assert.equal(merged.exRankedEligible,'false')
const catalogs=buildAdminCatalog([
 {row:2,fields:{id,input:master,difficulty:'MASTER',playLevel:'32',Ranked:'TRUE',title:'Original song'}},
 {row:1000003,fields:{id:alias,input:expert,difficulty:'EXPERT',playLevel:'29',Ranked:'FALSE',title:'Alternative chart'}}
])
assert.equal(catalogs.length,1)
assert.equal(catalogs[0].id,id)
assert.deepEqual(catalogs[0]._adminRows,{ms:2,ex:1000003})
assert.equal(catalogs[0].exSourceId,alias)

const chunks=[]
chunks[2]=new TextEncoder().encode(JSON.stringify(base))
const data=pack([base],chunks)
const bucket={get:async(_key,opt)=>{const {offset=0,length=data.length}=opt?.range||{}
 const body=data.slice(offset,offset+length)
 return {etag:'test',body:new Response(body).body,arrayBuffer:async()=>body.buffer,json:async()=>JSON.parse(new TextDecoder().decode(body))}
}}
globalThis.caches={default:{}}
const listUrl=new URL('https://xx.example/api/songs?kind=custom')
const detailUrl=new URL(listUrl);detailUrl.searchParams.set('row','2');detailUrl.searchParams.set('id',id)
const read=async(url,overlays)=>{const r=await songRoute(url,bucket,undefined,overlays);assert.equal(r.status,200);return r.json()}
for(const [url,list] of [[listUrl,true],[detailUrl,false]]){
 const hidden=await read(url,makeOverlays())
 const song=list?hidden[0]:hidden
 assert.equal(song.msPlayLevel,'32')
 assert.equal(song.exPlayLevel,undefined)
 const visible=await read(url,admin)
 const visibleSong=list?visible[0]:visible
 assert.equal(visibleSong.msLevelLink,master)
 assert.equal(visibleSong.exLevelLink,expert)
 assert.equal(visibleSong.exSourceId,alias)
 if(list)assert.equal(visible.length,1)
}
row[3]='TRUE'
const released=await read(listUrl,makeOverlays())
assert.equal(released.length,1)
assert.equal(released[0].exRankedEligible,'true')
const lookup=ratingIndex([],released)
assert.equal(lookup('custom:'+alias,'EXPERT').chart,'custom:'+id)
assert.equal(lookup('custom:'+id,'MASTER').link,master.toLowerCase())
row[4]='';row[5]=''
const withoutMetadata=await read(listUrl,makeOverlays())
assert.equal(withoutMetadata[0].exPlayLevel,'29')
assert.equal(withoutMetadata[0].jacketUrl,jacket)
row[2]='Private'
assert.equal((await read(listUrl,makeOverlays()))[0].exPlayLevel,undefined)
console.log('Linked championship difficulties retain the base song and independent visibility, source sheet identity and rating lookup.')
