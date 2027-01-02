import vm from 'node:vm'
import assert from 'node:assert/strict'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false})
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);for(const script of scripts)new vm.Script(script)
const script=scripts.find(s=>s.includes('function personalScoreIdentity'))
const ctx=vm.createContext({})
vm.runInContext(script.slice(script.indexOf('var personalScoreModes='),script.indexOf('function personalScoreRow')),ctx)
const rows=[{kind:'official',song:{id:'17',displayTitle:'Example',msPlayLevel:'31',msLevelLinkSbuga:'https://sonolus.sbuga.com/levels/music-17-1-master'}},{kind:'custom',song:{id:'60017',displayTitle:'Example',msPlayLevel:'33',msLevelLink:'https://untitledcharts.com/levels/UnCh-abc'}}]
const index=ctx.personalScoreCatalogIndex(rows)
const manual={chart:'17',difficulty:'MASTER',pp:200,playedAt:1}
const ranked={chart:'https://sonolus.sbuga.com::music-17-2-master',difficulty:'MASTER',pp:300,playedAt:2}
const custom={chart:'https://untitledcharts.com/sonolus::unch-abc',difficulty:'MASTER',pp:400,playedAt:3}
assert.equal(ctx.personalScoreIdentity(ranked,index).key,'official:17:MASTER')
assert.equal(ctx.personalScoreIdentity(custom,index).key,'custom:60017:MASTER')
assert.equal(ctx.personalScoreIdentity({chart:'custom:60017',difficulty:'MASTER'},index).key,'custom:60017:MASTER')
const order=ctx.personalScoreOrder([manual,ranked,custom],index)
assert.deepEqual(Array.from(order.best,x=>x.pp),[400,300]);assert.deepEqual(Array.from(order.other,x=>x.pp),[200])
assert.equal(ctx.personalScoreIdentity({chart:'https://unrelated.test::abc',title:'Example',difficulty:'MASTER'},index).id,'')
assert.ok(!html.includes('id="personalScoreView"'));assert.ok(!html.includes('id="personalHomeRanked"'));assert.ok(!html.includes('id="personalHomeChamp"'))
assert.ok(html.includes('id="personalScoreExpand"'));assert.ok(html.includes('personal-score-input-grid'));assert.ok(html.includes('song-personal-best'))
console.log('B39 canonical chart matching, additional attempts, song links and compact input: PASS')

assert.ok(script.includes("meta.append(metaText)"))
assert.ok(script.includes("actions.append(edit,remove);meta.append(actions);details.append(form,status)"))
assert.match(html,/\.personal-result-body \.personal-result-meta\{[^}]*flex-wrap:nowrap/)
assert.match(html,/\.personal-result-card \.personal-result-actions\{[^}]*flex-shrink:0/)
console.log('Manual score actions share the date, source and note-count row: PASS')

const inputs=Object.fromEntries(['perfect','great','good','bad','miss','combo'].map(k=>[k,{value:['perfect','combo'].includes(k)?'1200':'0',attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}}]))
inputs.good.value='2';inputs.miss.value='4'
assert.equal(ctx.personalScoreSyncInputs(1200,inputs,'miss',true).valid,true)
assert.equal(inputs.perfect.value,'1194');assert.equal(inputs.combo.value,'1194')
inputs.combo.value='200'
assert.equal(ctx.personalScoreSyncInputs(1200,inputs,'combo',false).valid,true)
inputs.good.value='3'
assert.equal(ctx.personalScoreSyncInputs(1200,inputs,'good',false).valid,true)
assert.equal(inputs.combo.value,'200')
inputs.combo.value='1201'
assert.equal(ctx.personalScoreSyncInputs(1200,inputs,'combo',false).valid,false)
assert.equal(inputs.combo.attrs['aria-invalid'],'true')
inputs.combo.value='200';inputs.perfect.value='9999'
assert.equal(ctx.personalScoreSyncInputs(1200,inputs,'perfect',false).valid,false)
assert.equal(inputs.perfect.attrs['aria-invalid'],'true')
inputs.perfect.value='1193'
assert.equal(ctx.personalScoreSyncInputs(1200,inputs,'perfect',false).valid,true)
assert.equal(inputs.perfect.attrs['aria-invalid'],undefined)
assert.ok(html.includes('id="personalScorePerfect"'))
console.log('Automatic combo, manual shorter combos, and per-field validation: PASS')

assert.ok(script.includes("details.append(replay)"))
assert.ok(script.includes("window.xxMountPersonalReplay(host,s.id,s.publicHandle||state.handle,false,{"))
assert.ok(html.includes('.xx-preview-cover[data-playing="preview"]::before'))
assert.ok(script.includes("button.addEventListener('click',fadeChampionshipPreviews)"))
assert.ok(html.includes("overrideReplayOptions:false"))
assert.ok(html.includes("cover.dataset.playing='preview'"))
console.log('Replay below score details, overlay highlights and championship launch fade: PASS')
