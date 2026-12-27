import assert from 'node:assert/strict'
import {judgmentConstant,currentPoolConstant} from '../src/sheets.ts'
import {chartRating,ratingIndex} from '../src/chart-ratings.ts'
import {rankedCustomOnly} from '../src/songs.ts'

// The ranked constants for level 31 and 31+ differ by exactly 0.5.
for(const d of ['ms','ap']){
 for(const [tier,normal,plus] of [['Top+',32.4,32.9],['Top',31.8,32.3],['High',31.4,31.9],['Appropriate',31,31.5],['Lower',30.6,31.1],['Last Place',30.2,30.7],['Lowest-',29.5,30]]){
  assert.equal(judgmentConstant(31,tier,d,false),normal)
  assert.equal(judgmentConstant(31,tier+'*',d,true),plus)
  const song={id:'42',[d+'PlayLevel']:31,[d+'Judgment_en']:tier,[d+'IsPlus']:true,[d+'Ranked']:'99'}
  assert.equal(chartRating(song,d),plus)
  const difficulty=d==='ms'?'MASTER':'APPEND'
  assert.equal(ratingIndex([song],[])('42',difficulty).rating,plus)
  assert.equal(rankedCustomOnly({...song,[d+'RankedEligible']:'true'})[d+'Ranked'],String(plus))
  assert.equal(currentPoolConstant({id:'42',url:'',address:'',name:'',difficulty,playLevel:31,isPlus:true,judgment:tier,constantSource:'judgment',constant:99}).constant,plus)
 }
}
for(const d of ['hr','ex']){
 assert.equal(judgmentConstant(31,'Top+',d,false),32.4)
 assert.equal(judgmentConstant(31,'Top',d,false),31.8)
}
// Do not overwrite explicitly independent constants such as 39s.
const external={id:'42',url:'',address:'',name:'',difficulty:'MASTER',playLevel:31,judgment:'Top+',constantSource:'39s',constant:32.5}
assert.equal(currentPoolConstant(external),external)
assert.equal(judgmentConstant(31,'unknown','ms',false),null)
console.log('Judgment scale, plus offsets, catalog ratings and cached pools: PASS')
