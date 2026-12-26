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
