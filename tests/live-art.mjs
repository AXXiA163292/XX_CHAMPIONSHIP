import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import {liveProgramOutputScript as script} from '../src/live-program-output.ts'
import {liveArtCards} from '../src/live-art-cards.ts'
const frontend=readFileSync(new URL('../src/frontend.ts',import.meta.url),'utf8')
test('phase standings retain eight seconds per page without separate winner scene',()=>{
 const presentation=runInNewContext(script.slice(script.indexOf('function phasePresentation'),script.indexOf('function drawStandingArt'))+';phasePresentation',{stageTitle:()=> 'Finals'})
 const players=Array.from({length:9},(_,i)=>({handle:String(i+1),pp:300-i}))
 const state={session:{stage:'upper'},phaseResults:[{label:'Final',players}]}
 assert.equal(presentation(state).pages.length,2)
 assert.equal(presentation(state).duration,16000)
 assert.equal(presentation(state).winners[0].handle,'1')
 players[1].pp=300
 assert.equal(presentation(state).duration,16000)
 state.session.stage='group'
 assert.equal(presentation(state).duration,16000)
})
test('standing art uses the assigned card without cropping winner artwork',()=>{
 const card={naturalWidth:156,naturalHeight:156},avatar={naturalWidth:64,naturalHeight:64},calls=[],ctx={}
 const fallback={naturalWidth:156,naturalHeight:156}
 const makeDraw=(entries,defaultLiveCard=fallback)=>runInNewContext(script.slice(script.indexOf('function drawStandingArt'),script.indexOf('function resultPanel'))+';drawStandingArt',{defaultLiveCard,livePortrait:()=>avatar,loadedPortrait:v=>v,fitImage:(...args)=>calls.push(args),cardImages:new Map(entries)})
 assert.equal(makeDraw([['1',{card,art:{naturalWidth:1280,naturalHeight:720}}]])(ctx,'1',10,20,200,100),true)
 assert.deepEqual(calls[0],[ctx,card,10,20,200,100,false])
 assert.equal(makeDraw([])(ctx,'1',10,20,200,100),true)
 assert.deepEqual(calls[1],[ctx,fallback,10,20,200,100,false])
 assert.equal(makeDraw([],null)(ctx,'1',10,20,200,100),false)
 assert.equal(calls.length,2)
})
test('Display Art editor shows the banner and low-rarity live cards, not crop sliders',()=>{
 const editor=frontend.slice(frontend.indexOf('<dialog id="artEditor"'),frontend.indexOf('</dialog>',frontend.indexOf('<dialog id="artEditor"')))
 assert.ok(editor.includes('artLiveCardGrid'))
 assert.ok(editor.includes('Banner · 16:9'))
 assert.ok(!editor.includes('type="range"'))
 assert.ok(!editor.includes('artSquare'))
 assert.ok(frontend.includes("'/api/live-art/cards?character='+character+'&rarity=2'"))
 const index=readFileSync(new URL('../src/index.ts',import.meta.url),'utf8')
 assert.ok(index.includes('broadcastCard(data?.card,character)'))
 assert.ok(index.includes('renderApprovedGameArt(selected,fullArtRect,1280,720)'))
})
test('character catalogue uses compact game metadata and training variants',()=>{
 assert.equal(Object.keys(liveArtCards).length,26)
 assert.ok(Object.values(liveArtCards).flat().length>1000)
 assert.ok(liveArtCards[1].some(c=>c[3]&&c[5]))
 assert.ok(liveArtCards[1].every(c=>/^res\d+_no\d+$/.test(c[1])))
})

test('only AP and FC receive a name band',()=>{
 const band=runInNewContext(script.slice(script.indexOf('function resultBand'),script.indexOf('function replayTitleCard'))+';resultBand')
 assert.equal(band('AP'),'#b8e4ff')
 assert.equal(band('FC'),'#ffd0e7')
 assert.equal(band('clear'),null)
})
test('hold at the final highlight boundary only',()=>{
 const ended=runInNewContext(script.slice(script.indexOf('function finalHighlightEnded'),script.indexOf('function renderProgramFrame'))+';finalHighlightEnded')
 const schedule={startsAt:100,segments:[{kind:'highlight',endMs:900}]}
 assert.equal(ended(schedule,999),false)
 assert.equal(ended(schedule,1000),true)
 schedule.segments.push({kind:'slides',endMs:1200})
 assert.equal(ended(schedule,1300),false)
 assert.equal(ended(null,1300),false)
})
