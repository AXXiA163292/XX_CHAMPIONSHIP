import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import {liveProgramOutputScript as script} from '../src/live-program-output.ts'
import {liveArtCards} from '../src/live-art-cards.ts'
const frontend=readFileSync(new URL('../src/frontend.ts',import.meta.url),'utf8')
test('winner artwork appears after every standings page and stays long enough to read',()=>{
 const presentation=runInNewContext(script.slice(script.indexOf('function phasePresentation'),script.indexOf('function drawStandingArt'))+';phasePresentation',{stageTitle:()=> 'Finals'})
 const players=Array.from({length:9},(_,i)=>({handle:String(i+1),pp:300-i}))
 const state={session:{stage:'upper'},phaseResults:[{label:'Final',players}]}
 assert.equal(presentation(state).pages.length,2)
 assert.equal(presentation(state).duration,26000)
 assert.equal(presentation(state).winners[0].handle,'1')
 players[1].pp=300
 assert.equal(presentation(state).duration,36000)
 state.session.stage='group'
 assert.equal(presentation(state).duration,16000)
})
test('selected square is drawn from saved landscape coordinates',()=>{
 const art={naturalWidth:1280,naturalHeight:720},calls=[]
 const draw=runInNewContext(script.slice(script.indexOf('function drawStandingArt'),script.indexOf('function resultPanel'))+';drawStandingArt',{livePortrait:()=>art,cardImages:new Map([['1',{artCrop:{x:.5,y:.25,size:.5}}]])})
 assert.equal(draw({drawImage:(...args)=>calls.push(args)},'1',10,20,200,100),true)
 assert.deepEqual(calls[0],[art,640,180,360,360,60,20,100,100])
})
test('landscape and square editor crop without stretching',()=>{
 const crop=runInNewContext(frontend.slice(frontend.indexOf('function artCropRect'),frontend.indexOf('function updateArtPreview'))+';artCropRect')
 const wide=crop(1000,2000,16/9,1,.5,.5)
 assert.equal(wide.w/wide.h,16/9)
 const square=crop(1280,720,1,2,1,1)
 assert.equal(square.x,920)
 assert.equal(square.y,360)
 assert.equal(square.w,360)
})
test('character catalogue uses compact game metadata and training variants',()=>{
 assert.equal(Object.keys(liveArtCards).length,26)
 assert.ok(Object.values(liveArtCards).flat().length>1000)
 assert.ok(liveArtCards[1].some(c=>c[3]&&c[5]))
 assert.ok(liveArtCards[1].every(c=>/^res\d+_no\d+$/.test(c[1])))
})
