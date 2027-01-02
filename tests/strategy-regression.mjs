import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../src/strategy.ts',import.meta.url),'utf8')
const {stratAuto,stratModel}=new Function(source.slice(source.indexOf('function stratModel'),source.indexOf('function stratClock'))+';return {stratAuto,stratModel}')()
const clock=x=>x
const p=(x,y,trace=false)=>({x,y,size:.5,trace})
const slide=stratAuto([p(2,0),p(2.5,.04,true),p(3,.08,true)],[],clock,[],.5,'numbers')
assert.equal(slide.marks.length,2)
assert.ok(slide.marks.every(m=>m[0]==='line'&&m[1]===slide.marks[0][1]))
assert.equal(slide.styles.length,slide.marks.length)
const cross=stratAuto([],[[p(2,0),p(10,2)],[p(10,0),p(2,2)]],clock,[],.5,'numbers')
assert.equal(cross.marks.length,4)
for(const id of [0,1]){
 const [a,b]=cross.marks.filter(m=>m[2]===id)
 assert.equal(b[1],(a[1]+5)%10)
 assert.ok(Math.abs(a[4]-1)<1e-5)
 assert.equal(a[4],b[3])
}
const model=stratModel([{connections:[{type:'start',beat:0,lane:-2,size:1},{type:'mid',beat:.25,lane:0,size:1},{type:'attach',beat:.5,critical:false},{type:'end',beat:1,lane:2,size:1}]}])
assert.deepEqual(model.notes.filter(n=>n.tick).map(n=>n.y),[.5])
assert.equal(model.holds[0].length,3)
const guide=[p(2,0),p(3,1)];guide.playable=false
assert.equal(stratAuto([], [guide],clock,[],.5,'numbers').marks.length,0)
console.log('Strategy regression checks passed')
