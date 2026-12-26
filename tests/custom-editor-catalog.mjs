import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {adminColumnPlan,adminColumnRows,buildAdminCatalog} from '../src/custom-editor-catalog.ts'
const plan=adminColumnPlan(['id','input','Ranked','jacketUrl','difficulty','playLevel','title'])
assert.deepEqual(plan.map(p=>p.range),['A2:A','B2:B','G2:G','E2:E','F2:F','C2:C','D2:D'])
const rows=adminColumnRows([{key:'id'},{key:'input'}],[[['60001'],[],['60002']],[['https://chart.one'],[],['https://chart.two']]])
assert.equal(rows[2].row,4);assert.equal(rows[2].fields.id,'60002')
const fields=(id,difficulty,playLevel,input,Ranked='false')=>({id,title:'Test '+id,difficulty,playLevel,input,Ranked,jacketUrl:'https://example.test/cover.png'})
const songs=buildAdminCatalog([
 {row:2,fields:fields('60001','MASTER','32','https://example.test/master','TRUE')},
 {row:3,fields:fields('60001','EXPERT','28','https://example.test/expert')},
 {row:4,fields:fields('60001','MASTER','34','https://example.test/another')},
 {row:5,fields:fields('60002','-','37','https://example.test/unknown')},
 {row:6,fields:fields('60003','APPEND','35','')},
 {row:7,fields:{...fields('60004','-','31','https://example.test/tag'),description:'Custom Tags: MASTER'}}
])
assert.equal(songs.length,4)
assert.deepEqual(songs[0]._adminRows,{ms:2,ex:3})
assert.equal(songs[0].msRankedEligible,'true');assert.equal(songs[0].exRankedEligible,'false');assert.equal(songs[0].jacketUrl,'https://example.test/cover.png')
assert.equal(songs[1]._adminKey,'admin-4');assert.equal(songs[1].msPlayLevel,'34')
assert.equal(songs[2].otherPlayLevel,'37');assert.equal(songs[3].msPlayLevel,'31')
const server=readFileSync(new URL('../src/index.ts',import.meta.url),'utf8')
assert.ok(server.includes("if(path.startsWith('/api/admin/custom-editor/'))"))
const ui=readFileSync(new URL('../src/songs-ui.ts',import.meta.url),'utf8')
assert.ok(!ui.includes('Manage custom charts'))
assert.ok(ui.includes('id="sbAdminEye"'))
assert.ok(ui.includes('async function openCustomEditor(info,s,selectedDifficulty)'))
assert.ok(ui.includes("if(next==='custom'&&adminCatalogOpen)adminCatalogSongs=songs;else pools[next]=songs"))
console.log('Admin catalog grouping, alternate same-difficulty rows, unknown difficulty, jacket data and inline editor passed')
