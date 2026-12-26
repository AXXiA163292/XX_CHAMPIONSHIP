import assert from 'node:assert/strict'
import {descriptionValues,updateDescription,unchChartId,sheetColumn} from '../src/custom-editor-fields.ts'
const description='Original comment\r\nCombo • 1300\r\nJudgement: Appropriate*\r\nOther notes'
assert.deepEqual(descriptionValues(description),{combo:'1300',judgment:'Appropriate*'})
assert.equal(updateDescription(description,{combo:'1400',judgment:'Appropriate*'},false).text,'Original comment\r\nCombo • 1400\r\nJudgement: Appropriate*\r\nOther notes')
assert.deepEqual(updateDescription(description,{bpm:'180'},false),{text:description,missing:['bpm']})
assert.equal(updateDescription(description,{bpm:'180'},true).text,description+'\r\nBPM • 180')
assert.throws(()=>updateDescription('Combo • 1\nCombo • 2',{combo:'3'},true),/Multiple/)
assert.throws(()=>updateDescription('',{combo:'0'},true),/positive/)
assert.throws(()=>updateDescription('',{length:'2:99'},true),/m:ss/)
assert.equal(unchChartId('https://untitledcharts.com/levels/UnCh-3fee7c46ac954ff98bb3c89f6e82da42'),'3fee7c46ac954ff98bb3c89f6e82da42')
assert.equal(unchChartId('https://untitledcharts.com.evil.example/levels/UnCh-3fee7c46ac954ff98bb3c89f6e82da42'),null)
assert.equal(sheetColumn(111),'DH')
console.log('Custom editor description preservation, conversion, validation and trusted chart URLs passed')
