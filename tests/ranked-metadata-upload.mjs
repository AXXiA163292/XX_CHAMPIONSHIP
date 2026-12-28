import test from 'node:test'
import assert from 'node:assert/strict'
import {storeRankedMetadataRows} from '../src/sheets.ts'

test('ranked metadata upload commits only complete compact snapshots',async()=>{
 const writes=[]
 const env={SONOLUS_ASSETS_BUCKET:{put:async(key,body)=>writes.push({key,value:JSON.parse(body)})}}
 const rows=[['id','displayTitle','jacketUrl','musicVocalIds','exPlayLevel','exHololiveConstant']]
 for(let i=1;i<=700;i++)rows.push([String(i),'PJSK '+i,'cover','','26',''])
 for(let i=1;i<=260;i++)rows.push(['m'+String(i).padStart(4,'0'),'Hololive '+i,'cover','','27','28.5'])
 assert.equal(await storeRankedMetadataRows(env,rows),960)
 assert.equal(writes.length,1)
 assert.equal(writes[0].key,'ranked-match/metadata-raw-v10.json')
 assert.deepEqual(writes[0].value.data,rows)
 await assert.rejects(storeRankedMetadataRows(env,rows.slice(0,701)),/Incomplete/)
 assert.equal(writes.length,1)
})
