import assert from 'node:assert/strict';
import {buildCustomCatalogFromRows} from '../src/songs.ts';
const columns=['id','input','ranked','privacy','serverId','difficulty','playLevel','levelData','description','totalNoteCount'];
// Match the real custom sheet spelling and preserve ratings and individual-difference stars.
const judgmentNames=['id','displayTitle','msPlayLevel','msLevelLink','msJudgment_en'];
const judgmentRaw=[['60010','Rated chart','32','https://example.test/one','Lower'],['60011','Matching metadata','32','https://example.test/two','High'],['60012','Replaced chart','32','https://example.test/old','Top'],['60013','Unrated','32','https://example.test/four','']];
const judgmentColumns=[...columns,'Judgement_en','Tier'];
const judgmentSource=[
 ['60010','https://example.test/one','true','Public','server','master','32','https://cdn.untitledcharts.com/1','','1000','Top*','Lower'],
 ['60011','https://example.test/two/','true','Public','server','master','32','https://cdn.untitledcharts.com/2','','1000','-',''],
 ['60012','https://example.test/new','true','Public','server','master','32','https://cdn.untitledcharts.com/3','','1000','',''],
 ['60013','https://example.test/four','true','Public','server','master','32','https://cdn.untitledcharts.com/4','','1000','','Appropriate']
];
const judgmentBody=Buffer.from(buildCustomCatalogFromRows(judgmentNames,judgmentRaw,judgmentColumns,judgmentSource));
const judgmentRows=JSON.parse(judgmentBody.subarray(65536,65536+judgmentBody.readUInt32LE(0)).toString());
assert.deepEqual(judgmentRows.map(x=>x.msJudgment_en),['Top*','High',undefined,'Appropriate']);
const detailAt=row=>JSON.parse(judgmentBody.subarray(judgmentBody.readUInt32LE(row.row*8),judgmentBody.readUInt32LE(row.row*8)+judgmentBody.readUInt32LE(row.row*8+4)).toString());
assert.equal(detailAt(judgmentRows[0]).msRanked,'32.8');
assert.equal(detailAt(judgmentRows[1]).msRanked,'32.4');
assert.equal(detailAt(judgmentRows[2]).msJudgment_en,undefined);
console.log('Custom Judgement_en source, starred tiers, legacy fallback and stale-tier protection: PASS');
const {rankedCustomOnly}=await import('../src/songs.ts')
const cached=rankedCustomOnly({id:'60010',msRankedEligible:'true',msPlayLevel:'32',msJudgment_en:'Top*',msConstant:'99',msIsPlus:'true'})
assert.equal(cached.msRanked,'33.3')
assert.equal(cached.msConstant,undefined)
assert.equal(rankedCustomOnly({...cached,msPrivacy:'Unlisted'}).msRanked,'33.3')
assert.equal(rankedCustomOnly({...cached,id:'W27001',msPrivacy:'Unlisted'}).msRanked,'33.3')
const {parseCustomRows}=await import('../src/sheets.ts')
const [parsed]=parseCustomRows([
 ['id','input','serverId','privacy','difficulty','difficultyOverride','Judgement_en','Tier','IsPlus','Ranked'],
 ['60001','https://untitledcharts.com/levels/test','test','Public','MASTER','APPEND','Top*','Lower','TRUE','TRUE']
])
assert.equal(parsed.difficulty,'APPEND')
assert.equal(parsed.tier,'Top')
assert.equal(parsed.isPlus,true)
assert.equal(parsed.ranked,'TRUE')
