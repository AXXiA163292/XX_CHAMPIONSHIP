import assert from 'node:assert/strict'
import {strategies,validateStrategy} from '../src/strategy-store.ts'
import {strategyScript} from '../src/strategy.ts'
import {songScript} from '../src/songs-ui.ts'

const objects=new Map()
const bucket={
 put:async (key,body,options)=>objects.set(key,{key,...options,json:async()=>JSON.parse(body)}),
 get:async key=>objects.get(key),
 delete:async key=>objects.delete(key),
 list:async({prefix})=>({objects:[...objects.values()].filter(o=>o.key.startsWith(prefix)),truncated:false})
}
const owner={handle:'42',displayName:'Player'},other={handle:'100'}
const song={id:'3',msPlayLevel:32,msTotalNoteCount:1024}
const lookup=async u=>Response.json(u.searchParams.has('id')?song:[song])
const call=(source,method='GET',user=null,body,extra='')=>strategies(new Request('https://xx.test/api/strategies?id=3&kind='+source+'&d=ms'+extra,{method,headers:{Origin:'https://xx.test'},body:body&&JSON.stringify(body)}),bucket,user,lookup)
const base={title:'Cross hands',fingers:2,description:'Use left index.',owner:'spoof'}
const part={...base,pattern:'https://xx.test/pattern1',section:'Outro',measures:[25,30],combo:[850,1024],drawing:{revision:'a'.repeat(64),marks:[['dot',0,2,100],['hold',1,12],['line',2,3,101,6,102]]}}
assert.equal((await call('official','POST',null,base)).status,403)
assert.equal((await call('official','POST',owner,base)).status,201)
for(const src of ['official','custom']){
 const r=await call(src,'POST',owner,part)
 assert.equal(r.status,201)
 const {key}=await r.json()
 const list=await (await call(src)).json()
 assert.equal(list.items.length,src==='custom'?1:2)
 const detail=await (await call(src,'GET',null,null,'&key='+key)).json()
 assert.equal(detail.owner,'42')
 assert.deepEqual(detail.drawing,part.drawing)
 assert.equal(detail.section,'Outro')
 assert.equal(detail.pattern,part.pattern)
 assert.equal((await call(src,'DELETE',other,null,'&key='+key)).status,403)
 assert.deepEqual((await (await call(src,'GET',null,null,'&index=1')).json()).available,['3/ms'])
 song.msPlayLevel=0
 assert.equal((await call(src)).status,404)
 assert.equal((await call(src,'GET',null,null,'&key='+key)).status,404)
 assert.deepEqual((await (await call(src,'GET',null,null,'&index=1')).json()).available,[])
 song.msPlayLevel=32
 assert.equal((await call(src,'DELETE',owner,null,'&key='+key)).status,200)
}
for(const bad of [{combo:[3,2]},{measures:[-1,4]},{combo:[3,1025]},{image:'data:image/svg+xml;base64,YQ=='},{drawing:{revision:'a'.repeat(64),marks:[['dot',0,-1,1]]}}])assert.throws(()=>validateStrategy({...part,...bad},1024))
assert.ok(validateStrategy({...base,image:'data:image/png;base64,iVBORw0KGgoAAA=='},1024).image)
const {stratModel,stratCurve}=new Function(strategyScript+';return {stratModel,stratCurve}')()
const {notes,holds}=stratModel([{type:'single',lane:-3.5,beat:3,size:.5},{type:'slide',connections:[{type:'start',lane:-4,beat:14,ease:'in'},{type:'invisible',lane:4,beat:18,ease:'out'},{type:'end',lane:0,beat:20}]}])
assert.equal(notes.length,3);assert.equal(notes[0].x,2.5)
assert.ok(Math.abs(stratCurve(holds[0][0],holds[0][1],.5)-4.22453)<.00001)
assert.ok(Math.abs(stratCurve(holds[0][1],holds[0][2],.5)-7.11226)<.00001)
const curve=stratModel([{connections:[{type:'start',lane:-4,beat:0,ease:'outin'},{type:'attach',beat:1},{type:'attach',beat:3},{type:'end',lane:4,beat:4}]}])
assert.equal(curve.holds[0].length,2)
assert.deepEqual(curve.notes.slice(2).map(n=>n.x),[5,7])
assert.ok(songScript.indexOf('parent.append(strategies)')>songScript.indexOf('parent.append(patterns)'))
console.log('XX! strategy authorship, visibility, source separation, sections, drawing and easing passed')
const {stratSample,stratInk}=new Function(strategyScript+';return {stratSample,stratInk}')()
const wide={x:4,size:3,ease:'in',y:0},narrow={x:8,size:1,y:4}
assert.ok(Math.abs(stratSample(wide,narrow,.5,1).x-7.30613)<.001)
assert.ok(stratSample(wide,narrow,.5,-1).x<3.1)
for(const mode of ['dots','numbers','colors']){
 assert.equal(new Set(Array.from({length:10},(_,i)=>stratInk(mode,i))).size,mode==='colors'?10:2)
 const drawing={...part.drawing,mode,marks:[['hold',9,0,1.25,4,-1,1]]}
 assert.deepEqual(validateStrategy({...part,drawing},1024).drawing,drawing)
 for(const mark of [['hold',10,0],['hold',1,0,3,2,0,1],['hold',1,0,1,2,-2,0]])assert.throws(()=>validateStrategy({...part,drawing:{...drawing,marks:[mark]}},1024))
}
import {patternRow,indexPatterns,patternRoute} from '../src/custom-patterns.ts'
import {patternData} from '../src/song-patterns.ts'
const headers=['Song','Notes','MASTER','msPatternUrl','msPatternDesc','APPEND','apPatternUrl','apPatternDesc','id','reference','order']
const pictures=['https://xx.test/crop','https://xx.test/mv']
const sheetRows=[headers,patternRow(headers,song,'ms','Late','2','25',[]),patternRow(headers,song,'ms','First','1','6',pictures)]
const custom=indexPatterns(sheetRows).get('3')
const data=patternData(custom,'ms')
assert.deepEqual(data.entries.map(p=>p.title),['First','Late'])
assert.deepEqual(data.entries[0].images,pictures)
assert.deepEqual(patternData(custom,'ap').entries,[])
assert.deepEqual(patternData({msPatterns:JSON.stringify(pictures.map(image=>({image,explanation:'Same move'})))},'ms').entries[0].images,pictures)
for(const [kind,admin,origin] of [['custom',false,'https://xx.test'],['official',true,'https://xx.test'],['custom',true,'https://other.test']]){
 const req=new Request('https://xx.test/api/patterns?id=3&kind='+kind+'&d=ms',{method:'POST',headers:{Origin:origin}})
 assert.equal((await patternRoute(req,{},admin,lookup)).status,403)
}
const bounds=new Function(strategyScript+';return patternBounds')()
const crossing=[[{y:7},{y:17}],[{y:16},{y:20}],[{y:20},{y:25}]]
assert.deepEqual(bounds(18,15,crossing,true),[7,20])
assert.deepEqual(bounds(18,15,crossing,false),[15,18])
assert.doesNotMatch(strategyScript,/With strategies|Strategies by Sbotga and contributors/)
const {stratFinger,stratLane,stratTiming,stratClock}=new Function(strategyScript+';return {stratFinger,stratLane,stratTiming,stratClock}')()
assert.equal(stratFinger(1,'hand'),6)
assert.equal(stratFinger(9,'hand'),4)
for(const start of [1,6]){
 let k=start
 for(const n of [3,4,5,1,2]){k=stratFinger(k,'cycle');assert.equal(k%5+1,n);assert.equal(k>=5,start>=5)}
}
const clock=stratClock([{beat:0,bpm:120},{beat:8,bpm:240}])
assert.equal(clock(12),5);assert.equal(clock.beat(5),12)
const guides=stratModel([{midpoints:[{beat:0,lane:-5,size:1},{beat:4,lane:1,size:2}],color:'yellow'},{critical:true,connections:[{type:'start',beat:1,lane:1},{type:'tick',critical:null,lane:2,beat:2},{type:'attach',critical:false,beat:3},{type:'end',lane:3,beat:4}]}])
assert.equal(guides.guides[0].critical,true);assert.equal(guides.notes.length,3);assert.ok(guides.notes.every(n=>n.critical))
assert.doesNotMatch(strategyScript,/Option\('Auto'|Option\('Alternate'/)
assert.equal(stratLane({x:4,size:2},4.33,true),4.5)
assert.equal(stratLane({x:4,size:2},4.33,false),4.33)
const timing=stratTiming(new TextEncoder().encode('#00002: 3\n#00202: 4'),[6,0,1.5,2,3,5.5,6.5],8)
assert.deepEqual(timing.range([3,6]),[1,3])
assert.deepEqual(timing.range([4,5]),[2,2])
assert.doesNotThrow(()=>validateStrategy({description:'Cross hands',fingers:2},50))
assert.doesNotMatch(strategyScript,/Strategy title|Select two notes|Starting measure|Measures · From/)
const {stratTicks,stratSprites}=new Function(strategyScript+';return {stratTicks,stratSprites}')()
assert.deepEqual(stratTicks([{y:1},{y:1,tick:true},{y:1.125,tick:true},{y:1.25}]).at(-1),[1,'/4'])
assert.equal(stratSprites({trace:true,hold:true,direction:'left',size:1})[0],4)
assert.equal(stratSprites({trace:true,direction:'left',size:1})[0],6)
let attempts=0
const retry=new Function('fetch','setTimeout',strategyScript+';return stratRequest')(
 async()=>++attempts===2?Response.json({entries:[]}):Response.json({error:'Unavailable'},{status:503}),f=>f())
assert.deepEqual(await retry('/api/patterns?kind=custom'),{entries:[]})
await assert.rejects(retry('/api/patterns?kind=custom',{method:'POST'}),/Unavailable/)
assert.equal(attempts,3)

// Exercise pointer events against an existing drawing, without a previous tap.
{
 const node=()=>({style:{},classList:{add(){}},add(){},setAttribute(){},append(){},replaceChildren(){},
  setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0})})
 let track,undo,longPress
 const board=new Function('make','btn','document','Option','setTimeout','clearTimeout','attach',strategyScript+`
  stratSprite=async()=>({})
  stratScroll=(box,render,last,start,tap,axis,g)=>{
   const track=make()
   attach(track)
   stratPointers(track,box,e=>[e.clientX,e.clientY],tap,g)
   return {update(){}}
  }
  return strategyBoard
 `)(node,(name,fn)=>{if(name==='Undo')undo=fn},{createTextNode:()=>''},class{},fn=>{longPress=fn},()=>{longPress=null},t=>{track=t})
 const point=(lane,beat=1)=>({isPrimary:true,button:0,pointerId:1,clientX:40+27*lane,clientY:beat})
 const tap=p=>{track.onpointerdown(p);track.onpointerup(p)}
 for(const mode of ['dots','numbers','colors']){
  const marks=[['dot',2,5,1]]
  const notes=[{x:5,size:2,y:1},{x:8,size:1,y:2}]
  await board(node(),'test',{mode,marks},true,null,null,{clock,notes,holds:[],guides:[],last:4,timing})
  const a=point(5),b=point(8,2)
  tap(a)
  assert.deepEqual(marks,[['dot',7,5,1]])
  undo();assert.equal(marks[0][1],2)
  tap(a);tap(a);assert.equal(marks[0][1],2)
  track.onpointerdown(a);longPress();track.onpointerup(a)
  assert.equal(marks[0][1],3)
  tap(point(5.5));assert.deepEqual(marks[1],['dot',1,5.5,1])
  track.onpointerdown(a);track.onpointermove(b);track.onpointerup(b)
  assert.equal(marks[0][1],3)
  assert.deepEqual(marks[2],['line',1,5,1,8,2])
  tap(b);assert.equal(marks[2][1],6)
 }
}

const {stratAuto,stratStyle,stratSymbol}=new Function(strategyScript+';return {stratAuto,stratStyle,stratSymbol}')()
assert.equal(stratLane({x:4,size:2},4.33,1),4)
assert.equal(stratLane({x:4,size:2},4.33,.5),4.5)
assert.equal(stratLane({x:4,size:2},4.33,0),4.33)
assert.equal(Array.from({length:10},(_,i)=>stratSymbol('letters',i)).join(''),'TIMRPTIMRP')
const mixed={mode:'dots',revision:'a'.repeat(64),marks:[['dot',1,2,1],['dot',6,6,2],['hold',7,0],['line',2,3,3,4,4]],styles:['dots','letters','numbers','colors']}
assert.deepEqual(mixed.marks.map((_,i)=>stratStyle(mixed,i,'original')),mixed.styles)
for(const v of ['letters','numbers','colors'])assert.deepEqual(mixed.marks.map((_,i)=>stratStyle(mixed,i,v)),['dots',v,v,v])
assert.equal(stratStyle({mode:'numbers'},0),'numbers')
assert.equal(stratStyle({},0),'dots')
for(const styles of [[],['dots','letters','invalid','colors'],'letters'])assert.throws(()=>validateStrategy({...part,drawing:{...mixed,styles}},1024))
const post=await call('custom','POST',owner,{...base,drawing:mixed})
assert.equal(post.status,201)
const view=await call('custom','GET',null,null,'&key='+(await post.json()).key)
assert.deepEqual((await view.json()).drawing,mixed)

const single=(x,y)=>({type:'single',lane:x-6,beat:y,size:.5})
const chart=stratModel([single(2,0),single(10,1),single(3,2),single(7,2),single(10,2),
 {connections:[{type:'start',lane:-4,size:1,beat:3,ease:'in'},{type:'attach',beat:4},{type:'end',lane:-2,size:1,beat:6}]},
 single(8,4),single(2,5),single(10,5),single(2,7)])
const draft=existing=>stratAuto(chart.notes,chart.holds,clock,existing,.5,'letters')
const auto=draft([])
assert.equal(auto.marks.length,10)
assert.equal(auto.skipped,0)
assert.deepEqual(auto.marks.slice(0,2),[['dot',1,2,0],['dot',6,10,1]])
assert.deepEqual(auto.styles.slice(0,5),['dots','dots','dots','letters','letters'])
assert.deepEqual(auto.marks[5],['hold',1,0,3,6,0,0])
assert.equal(auto.styles[5],'letters')
assert.equal(auto.marks[6][1],6)
assert.equal(auto.marks[7][1],2)
assert.equal(auto.styles[9],'dots')
assert.equal(draft(auto.marks).marks.length,0)
assert.equal(draft([['dot',6,2,0]]).marks.length,9)
const cropped=stratAuto(chart.notes,chart.holds,clock,[],1,'numbers',4,5)
assert.deepEqual(cropped.marks[0],['hold',1,0,4,5,0,0])
assert.equal(cropped.marks.length,4)
const dense=stratAuto(Array.from({length:12},(_,i)=>({x:i+.5,y:1,size:.5})),[],clock,[],.5,'numbers')
assert.equal(new Set(dense.marks.map(m=>m[1])).size,10)
assert.equal(dense.skipped,2)

// Integrate Auto, per-mark editing and the published renderer on a long chart.
{
 const captures=[],text=[],tools={}
 const make=tag=>({
  tag,children:[],style:{},classList:{add(){}},add(){},setAttribute(){},
  append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},
  getContext:()=>new Proxy({fillText:s=>text.push(s)},{get:(obj,key)=>obj[key]||(()=>{})}),
  toDataURL(){captures.push([this.width,this.height]);return 'data:image/webp,preview'}
 })
 const board=new Function('make','btn','Option','Image','capture',strategyScript+`
  stratSprite=async()=>({})
  stratScroll=(box,render,last,start,tap)=>{capture(tap);return {update(){}}}
  return strategyBoard
 `)(make,(label,action)=>{tools[label]=action;return make('button')},class{},class{async decode(){}},tap=>{tools.tap=tap})
 const root=make('div'),drawing={marks:[]},fingers={value:'2'}
 const revision='b'.repeat(64),loaded={...chart,clock,revision,timing:stratTiming(new ArrayBuffer(0),[0,1,2],800)}
 await board(root,'/test',drawing,true,null,null,loaded,null,{fingers})
 const [display,tool,,,,snap]=root.children[0].children
 assert.equal(display.value,'dots')
 assert.equal(snap.value,'0.5')
 tools.Auto()
 assert.equal(drawing.marks.length,10)
 assert.equal(drawing.styles.length,10)
 assert.equal(fingers.value,'4')
 tools.Auto();assert.equal(drawing.marks.length,10)
 tools.Undo()
 assert.equal(fingers.value,'2')
 assert.deepEqual(drawing.marks,[])
 assert.deepEqual(drawing.styles,[])
 tools.Auto()
 const tap=()=>tools.tap(40+27*2,0,'tap')
 display.value='letters';display.onchange()
 assert.equal(drawing.styles[0],'dots')
 tool.value='Restyle';tool.onchange();tap()
 assert.equal(drawing.styles[0],'letters')
 assert.equal(drawing.styles[1],'dots')
 tool.value='Erase';tool.onchange();tap()
 assert.equal(drawing.marks.length,9)
 assert.equal(drawing.styles.length,9)
 tools.Undo()
 assert.equal(drawing.styles[0],'letters')
 const saved=JSON.stringify(drawing)
 await board(root,'/test',drawing,false,null,null,loaded)
 assert.equal(captures.length,1)
 assert.equal(root.children[1].children.length,1)
 assert.ok(captures[0][0]>8000&&captures[0][0]<=15000)
 assert.ok(text.includes('I'))
 const picker=root.children[0]
 text.length=0;picker.value='numbers';picker.onchange()
 assert.ok(!text.includes('I'))
 assert.equal(root.children[1].children.length,1)
 assert.equal(JSON.stringify(drawing),saved)
 await board(root,'/test',{mode:'dots',revision,marks:[['dot',1,2,0]]},false,null,null,loaded)
 assert.equal(root.children.length,1)
}
