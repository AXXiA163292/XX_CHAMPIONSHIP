import assert from 'node:assert/strict'
import {ratingIndex} from '../src/chart-ratings.ts'
import {importSheetsScores} from '../src/sheets-score-import.ts'
const objects=new Map()
const bucket={async list({prefix}){return {objects:[...objects.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}},async get(key){return objects.has(key)?{json:async()=>JSON.parse(objects.get(key))}:null},async put(key,value){objects.set(key,value)},async delete(keys){for(const key of [keys].flat())objects.delete(key)}}
const lookup=ratingIndex([{id:'42',displayTitle:'snooze',msPlayLevel:32,msTotalNoteCount:100}],[])
const example={chart:'42',difficulty:'MASTER',noteCount:100,perfect:75,great:25,good:0,bad:0,miss:0,combo:100,playedAt:0,speed:1,comment:'Speed: 1.00× · Fingers'}
objects.set('personal/163292/scores/old.json',JSON.stringify({...example,source:'scp',playedAt:Date.UTC(2025,0,1),id:'old'}))
let out=await importSheetsScores(bucket,'163292',[example,{...example,perfect:76,great:24},{...example,perfect:76,great:24,playedAt:Date.UTC(2026,0,1)},{...example,speed:1.2},{...example,chart:'999'},{...example,combo:101}],lookup)
assert.deepEqual([out.added,out.unchanged,out.rejected],[1,2,3])
assert.match(out.reasons[0],/Playback speed/)
assert.match(out.reasons[1],/Chart or difficulty not found/)
assert.match(out.reasons[2],/Judgements or combo/)
assert.equal(JSON.parse(objects.get('personal/163292/scores/old.json')).source,'scp')
const sheets=[...objects.values()].map(JSON.parse).find(x=>x.source==='sheets')
assert.equal(sheets.great,24);assert.equal(sheets.playedAt,0);assert.equal(sheets.comment,example.comment)
out=await importSheetsScores(bucket,'163292',[{...example,perfect:76,great:24}],lookup)
assert.equal(out.unchanged,1)
out=await importSheetsScores(bucket,'3227470',[example,{...example,perfect:76,great:24}],lookup)
assert.equal([...objects.keys()].filter(k=>k.startsWith('personal/3227470/scores/')).length,1)
console.log('Sheets imports retain source, exact-judgement deduplication, catalogue validation, unknown date and PB rules: PASS')
import {Script} from 'node:vm'
import {sheetPasteScript} from '../src/sheets-paste.ts'
import {adminScoreImportPage} from '../src/admin-score-import-page.ts'
const parsePaste=new Script(sheetPasteScript+';parseSheetsPaste').runInNewContext()
new Script(adminScoreImportPage().match(/<script>([\s\S]*)<\/script>/)[1])
for(const extra of [[],['N.Lv']]){
 const header=['Song Name','','','Difficulty','Lvl',...extra,'Community','ID','Rating','','Detail','','','SPD','Date','Combo','Perfect','Great','Good','Bad','Miss']
 const row=['32','F','snooze','MASTER','32',...extra.map(()=>32),'Top','No','32','32','SONOLUS','FINGERS','TABLET','1,00','18/12/2025','100','80','20','0','0','0']
 const pasted=parsePaste([header,row].map(r=>r.join('\t')).join('\n'))
 assert.equal(pasted[0].title,'snooze')
 assert.equal(pasted[0].speed,1)
 assert.equal(pasted[0].noteCount,100)
 assert.equal(pasted[0].playedAt,Date.UTC(2025,11,18))
 assert.equal(pasted[0].comment,'SONOLUS · FINGERS · TABLET')
}
const pasted=parsePaste('Song Name\t\t\tDifficulty\tSPD\tDate\tCombo\tPerfect\tGreat\tGood\tBad\tMiss\n32\tF\tSNOOZE\tMASTER\t1,00\t18/12/2025\t100\t80\t20\t0\t0\t0')
out=await importSheetsScores(bucket,'163292',pasted,lookup)
assert.equal(out.added,1)
const ambiguous=ratingIndex([{id:'42',displayTitle:'snooze',msPlayLevel:32,msTotalNoteCount:100},{id:'43',displayTitle:'SNOOZE',msPlayLevel:32,msTotalNoteCount:100}],[])
out=await importSheetsScores(bucket,'163292',pasted,ambiguous)
assert.equal(out.rejected,1)
assert.match(out.reasons[0],/No unique song match/)
console.log('Pasted spreadsheet rows, variable headers, European dates and speed, safe title matching: PASS')
