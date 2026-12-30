import assert from 'node:assert/strict'
import {scoreMetadata} from '../public/chart-converter/converter.mjs'
import {CREATION_SHEET_FIELDS,validSongId,descriptionValues,updateDescription} from '../src/custom-editor-fields.ts'
assert.deepEqual(scoreMetadata(1300,{notes:[{kind:'Bpm',bpm:180},{kind:'Bpm',bpm:240},{kind:'Bpm',bpm:180},{kind:'Single',bpm:999}]}),{combo:1300,bpm:'180–240'})
assert.deepEqual(scoreMetadata(12,{notes:[{kind:'Bpm',bpm:123.45}]}),{combo:12,bpm:'123.45'})
assert.deepEqual(scoreMetadata(0,{notes:[{kind:'Bpm',bpm:0}]}),{combo:null,bpm:''})
assert.equal(scoreMetadata(24,{notes:[]}).bpm,'')
assert.ok(CREATION_SHEET_FIELDS.includes('Ranked'))
assert.ok(CREATION_SHEET_FIELDS.includes('trivia'))
assert.ok(!CREATION_SHEET_FIELDS.includes('id'))
assert.ok(!CREATION_SHEET_FIELDS.includes('TotalNoteCount'))
assert.ok(validSongId('60012'))
assert.ok(!validSongId('=A1'))
assert.equal(descriptionValues(updateDescription('Custom info',{combo:'1300',bpm:'180–240',length:'2:21',judgment:'Appropriate*'},true).text).judgment,'Appropriate*')
const bpmDisplay=values=>scoreMetadata(10,{notes:values.map(bpm=>({kind:'Bpm',bpm}))}).bpm
assert.equal(bpmDisplay([220,440]),'220*')
assert.equal(bpmDisplay([440,110,220,440]),'110*')
assert.equal(bpmDisplay([110,440]),'110*')
assert.equal(bpmDisplay([123.45,246.9]),'123.45*')
assert.equal(bpmDisplay([220,220]),'220')
assert.equal(bpmDisplay([180,200,360]),'180–360')
assert.equal(bpmDisplay([220,439.9999]),'220–439.9999')
assert.equal(bpmDisplay([100,300]),'100–300')
assert.equal(bpmDisplay([0,-1,'bad',220,440]),'220*')
const original={notes:[{kind:'Bpm',beat:0,bpm:220},{kind:'Bpm',beat:64,bpm:440}]}
const before=structuredClone(original)
assert.equal(scoreMetadata(10,original).bpm,'220*')
assert.deepEqual(original,before)
assert.equal(descriptionValues(updateDescription('BPM • 220–440',{bpm:'220*'},true).text).bpm,'220*')
console.log('Chart metadata, song identifiers, and description precedence passed')
const {missingChartFields}=await import('../src/custom-editor-fields.ts')
const chart={description:'BPM • 120\nCombo: 1200\nLength: 2:10',jacketUrl:'https://cdn.untitledcharts.com/ab/cd',previewUrl:'https://cdn.untitledcharts.com/ab/ef'}
const columns=['jacketUrl','audioPreLink','TotalNoteCount','gameLength','bpm']
assert.deepEqual(missingChartFields(chart,columns,[]).sort((a,b)=>a.index-b.index).map(x=>x.value),[chart.jacketUrl,chart.previewUrl,1200,'2:10','120'])
assert.deepEqual(missingChartFields(chart,columns,['=formula','manual',1234,''],{gameLength:'2:00'}),[{index:4,value:'120'}])
