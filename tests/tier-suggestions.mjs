import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {individualTierSuggestionAllowed,hasIndividualTierMarker,tierSuggestionOffsets} from '../src/tier-suggestions.ts'
import {judgmentConstant} from '../src/sheets.ts'
import {hololiveConstant} from '../src/hololive.ts'
import {songScript} from '../src/songs-ui.ts'
import {previewScript} from '../src/songs-preview.ts'

test('suggestion offsets match the actual rating scales',()=>{
 for(const tier of Object.keys(tierSuggestionOffsets.master)){
  assert.equal(tierSuggestionOffsets.master[tier],Math.round((judgmentConstant(30,tier,'ms',false)-30)*10))
  assert.equal(tierSuggestionOffsets.master[tier],Math.round((judgmentConstant(30,tier,'ap',true)-30.5)*10))
  assert.equal(tierSuggestionOffsets.other[tier],Math.round((judgmentConstant(30,tier,'ex',false)-30)*10))
  assert.equal(tierSuggestionOffsets.hololive[tier],Math.round((hololiveConstant(23,tier)-hololiveConstant(23))*10))
 }
})

test('admin taps toggle the current star, switching tiers uses the press duration',()=>{
 const star=runInNewContext(songScript.slice(songScript.indexOf('function adminTierStar'),songScript.indexOf('function judgementMeta'))+';adminTierStar')
 for(const prior of [true,false]){
  assert.equal(star('appropriate','appropriate',prior,false,false),!prior)
  assert.equal(star('appropriate','high',prior,false,false),false)
  assert.equal(star('appropriate','high',prior,true,false),true)
 }
 assert.equal(star('appropriate','appropriate',false,false,true),false)
})

test('starred charts block only the immediately adjacent tiers',()=>{
 const ui=runInNewContext(songScript.slice(songScript.indexOf('const suggestionTierOrder='),songScript.indexOf('function judgementDisplay'))+';individualTierSuggestionAllowed')
 const tiers=['lowest-','last place','lower','appropriate','high','top','top+']
 for(const fn of [individualTierSuggestionAllowed,ui]){
  for(const [holo,diff] of [[true,'ex'],[false,'ms'],[false,'ap'],[false,'ex']]){
   for(const [i,current] of tiers.entries())for(const [j,proposed] of tiers.entries()){
    assert.equal(fn(true,holo,diff,current,proposed),Math.abs(i-j)!==1,current+' to '+proposed)
    assert.equal(fn(false,holo,diff,current,proposed),true)
   }
  }
 }
 assert.equal(hasIndividualTierMarker('Top*',''),true)
 assert.equal(hasIndividualTierMarker('Top***',''),true)
 assert.equal(hasIndividualTierMarker('Top**',''),false)
 assert.equal(hasIndividualTierMarker('Top**','Trill, Individual Differences'),true)
})

test('long press filters specific difficulty or All, repeated press clears, empty toggle cannot activate',async()=>{
 const covers=[],buttons=new Map(),suggestions=[{kind:'official',id:'1',d:'ms'},{kind:'custom',id:'3',d:'ex'}]
 function make(){return {style:{setProperty(){}},attrs:{},events:{},value:'',options:[],selectedOptions:[],setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){(this.events[k]??=[]).push(f)},append(){},replaceChildren(){}}}
 function btn(label,click,style){const node=make();node.click=click;if(['ALL','MASTER','EXPERT','HARD','APPEND'].includes(label))buttons.set(label,node);return node}
 const songs={official:[{id:'1',displayTitle:'One',msPlayLevel:32,exPlayLevel:26},{id:'2',displayTitle:'Two',msPlayLevel:31,hrPlayLevel:22}],custom:[{id:'3',displayTitle:'Three',exPlayLevel:27}]}
 const context={editorAdmin:async()=>false,location:{hash:'#community/all/rankings'},document:{getElementById:make},make,btn,window:{xxSongCover:{set(img,s,source){covers.push(source+':'+s.id)}}},get:async url=>songs[url.split('kind=')[1]],diffs:s=>['ms','ex','hr'].filter(d=>s[d+'PlayLevel']),yes:()=>false,select(){},judgementOptions:()=>[],chip:make,judgementKey:()=>'',judgementFootnotes(){},judgementResultRank:()=>0,names:{ms:'MASTER',ex:'EXPERT',hr:'HARD',ap:'APPEND'},level(){},tintJudgement(){},judgementPalette:{},unknown:'',bindTierHold(){},watchTierDot(){},refreshTierSuggestions:async()=>{},judgementMeta:()=>({label:'',fallback:false}),tierSuggestions:suggestions}
 const code=songScript.slice(songScript.indexOf('let dataVersion=0'),songScript.indexOf(previewScript,songScript.indexOf('async function renderData()')))
 await runInNewContext(code+';renderData()',context)
 const long=(name)=>{covers.length=0;const b=buttons.get(name);const event=timeStamp=>({button:0,pointerId:1,clientX:0,clientY:0,timeStamp,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){}});b.events.pointerdown[0](event(0));b.events.pointerup[0](event(600));b.events.click[0](event(601))}
 assert.deepEqual(covers.sort(),['official:1','official:2'])
 long('MASTER');assert.deepEqual(covers,['official:1']);assert.equal(buttons.get('MASTER').attrs['data-suggestions-only'],'true')
 long('MASTER');assert.deepEqual(covers.sort(),['official:1','official:2']);assert.equal(buttons.get('MASTER').attrs['data-suggestions-only'],'false')
 long('ALL');assert.deepEqual(covers.sort(),['custom:3','official:1']);assert.equal(buttons.get('ALL').attrs['data-suggestions-only'],'true')
 long('HARD');assert.deepEqual(covers,[]);assert.equal(buttons.get('ALL').attrs['data-suggestions-only'],'true')
 long('ALL');assert.equal(covers.length,5);assert.equal(buttons.get('ALL').attrs['data-suggestions-only'],'false')
 long('EXPERT');assert.deepEqual(covers,['custom:3']);assert.equal(buttons.get('EXPERT').attrs['data-suggestions-only'],'true')
})

test('official ratings expose constants on swipe without enabling suggestions or admin edits',async()=>{
 const code=songScript.slice(songScript.indexOf('const judgementPalette='),songScript.indexOf('function judgementDisplay'))+
  songScript.slice(songScript.indexOf('function bindTierHold('),songScript.indexOf('function facts('))
 for(const admin of [false,true])for(const tier of ['Top','Top*','High**','High***']){
  const locked=tier.startsWith('Top')
  const make=(tag,cls,text)=>({tag,cls,text,style:{setProperty(k,v){this[k]=v}},children:[],events:{},attrs:{},isConnected:true,
   append(...items){this.children.push(...items)},addEventListener(k,f){this.events[k]=f},
   setAttribute(k,v){this.attrs[k]=v},hasAttribute(){return false},getBoundingClientRect(){return {width:80,height:99,left:16,bottom:400}}})
  const node=make(),body=make()
  let roleChecks=0
  const bind=runInNewContext(code+';bindTierHold',{make,window:{getSelection(){}},document:{body,addEventListener(){},removeEventListener(){}},
   innerWidth:360,innerHeight:740,clearTimeout(){},setTimeout(){return 1},yes:()=>false,tierSuggestions:[],
   editorAdmin:async()=>{roleChecks++;return admin}})
  bind(node,{msPlayLevel:30,msJudgment_en:tier,msConstant:'30,9',msRanked:30.8},'ms',tier,true,'official',true)
  node.events.pointerdown({button:0,clientX:10,clientY:100})
  node.events.pointerup({clientX:55,clientY:102,preventDefault(){}})
  await new Promise(resolve=>setImmediate(resolve))
  const menu=body.children[0]
  assert.equal(menu.children.length,7)
  if(locked){
   assert.equal(roleChecks,0)
   assert.deepEqual(menu.children[1].children[1].children.map(n=>n.text),['39S · 30.9','XX! · 30.8'])
   for(const line of menu.children){
    const item=line.children[0]
    assert.equal(item.attrs['aria-disabled'],'true')
    assert.equal(item.onclick,undefined)
    assert.equal(item.events.pointerdown,undefined)
   }
  }else{
   assert.equal(roleChecks,1)
   assert.equal(typeof menu.children[0].children[0].onclick,'function')
   assert.equal(!!menu.children[0].children[0].events.pointerdown,admin)
  }
 }
})
