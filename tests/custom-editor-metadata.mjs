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
console.log('Chart metadata, song identifiers, and description precedence passed')
