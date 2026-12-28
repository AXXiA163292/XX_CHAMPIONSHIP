import assert from 'node:assert/strict'
import {hololiveRows,hololiveConstant} from '../src/hololive.ts'
import {fillMissingJudgments} from '../src/sheets.ts'
const headers=['id','displayTitle'],values=['m0321','Test']
for(const [d,mode] of Object.entries({ez:'easy',nm:'normal',hr:'hard',ex:'expert'})){
 headers.push(d+'PlayLevel',d+'TotalNoteCount',d+'LevelLink')
 values.push('30','200','https://sonolus.holodori.best/levels/holodori-m0321-'+mode)
}
const [song]=hololiveRows([headers,values],[['jacket','id','hrJudgment','exJudgment'],['','m0321','-','High']])
assert.equal(song.exJudgment_en,'High**')
assert.equal(song.hrJudgment_en,undefined)
assert.equal(Number(song.exRanked),hololiveConstant(30,'High'))
const labels=Array(99).fill(''),row=labels.slice()
labels[1]='id'
row[1]='707'
for(const [index,d] of [[2,'hr'],[34,'ex'],[66,'ms'],[98,'ap']]){
 labels[index]=d+'Judgment_XX!'
 row[index]='Lower'
}
const header=['id','msJudgment_en'],data=[['707','Top']]
fillMissingJudgments(header,data,[labels,row])
assert.equal(data[0][1],'Top')
for(const d of ['hr','ex','ap'])assert.equal(data[0][header.indexOf(d+'Judgment_en')],'Lower**')
