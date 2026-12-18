import assert from 'node:assert/strict'
import vm from 'node:vm'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false})
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);for(const script of scripts)new vm.Script(script)
const script=scripts.find(s=>s.includes('function favoriteSongVocalists'))
const choice={value:'all'},values=new Map();let saved=null,requests=0
const ctx=vm.createContext({sorterCatalog:new Map(),sorterIdentity:k=>k.split(':').slice(0,2).join(':'),personalAccount:{handle:'1'},localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},$:()=>choice,api:async()=>{requests++;return saved}})
vm.runInContext(script.slice(script.indexOf('var favoriteVocalistNames='),script.indexOf('function renderFavoriteVocalistFilters')),ctx)
assert.equal(ctx.favoriteVocalistNames.length,26)
assert.deepEqual(Array.from(ctx.favoriteSongVocalists({v01singers:'Hatsune Miku, An Shiraishi、青柳冬弥',v02singers:'Aoyagi Tōya'})).sort(),['10','12','21'])
assert.deepEqual(Array.from(ctx.favoriteSongVocalists({v00musicVocalType:'instrumental'})),['instrumental'])
assert.equal(ctx.favoriteSongVocalists({displayTitle:'Instrumental title only'}).size,0)
assert.equal(ctx.favoriteSongVocalists({}).size,0)
ctx.sorterCatalog.set('official:1:Song',{song:{v01singers:'Hatsune Miku'}});ctx.sorterCatalog.set('official:2:Song',{song:{v01singers:'Kagamine Rin'}});ctx.sorterCatalog.set('official:3:Instrumental',{song:{v01musicVocalType:'instrumental'}});ctx.sorterIdentity=k=>k.startsWith('official:2:')?'official:1':k.split(':').slice(0,2).join(':');ctx.favoriteIndexVocalists([...ctx.sorterCatalog.keys()]);ctx.favoriteVocalistSelection.add('22');assert.equal(ctx.favoriteMatchesVocalists('official:1:Song'),true);assert.equal(ctx.favoriteMatchesVocalists('official:3:Instrumental'),false);ctx.favoriteVocalistSelection.add('instrumental');assert.equal(ctx.favoriteMatchesVocalists('official:3:Instrumental'),true)
await ctx.restoreFavoriteCategory('1');assert.equal(choice.value,'official');saved={kind:'rated:all'};await ctx.restoreFavoriteCategory('1');assert.equal(choice.value,'all');choice.value='custom';ctx.saveFavoriteCategory();saved={kind:'official'};const before=requests;await ctx.restoreFavoriteCategory('1');assert.equal(choice.value,'custom');assert.equal(requests,before)
assert.match(html,/<select id="sorterKind"[^>]*><option value="official" selected>Official<\/option><option value="all">All<\/option>/);assert.match(html,/id="favoriteVocalistFilters"/);assert.doesNotMatch(html,/id="favoriteCollapse"|Hide list|Administrators can view ratings even when sharing is off/);assert.ok(script.includes('keys=keys.filter(favoriteMatchesVocalists)'));assert.ok(script.includes('allRows=allRows.filter(x=>favoriteMatchesVocalists(x.key))'))
console.log('Official initial default, remembered category, singer aliases, Instrumental, canonical song voices and removed controls: PASS')
const statusCtx=vm.createContext({});vm.runInContext(script.slice(script.indexOf('function personalScoreGrade'),script.indexOf('function personalScoreRow')),statusCtx)
for(const [score,expected] of [[{grade:'allPerfect'},'ap'],[{grade:'fullCombo'},'fc'],[{grade:'pass'},'pass'],[{grade:'clear'},'clear'],[{grade:'fail'},'fail'],[{noteCount:10,perfect:10,combo:10},'ap'],[{noteCount:10,perfect:9,combo:10},'fc'],[{noteCount:10,perfect:9,combo:5,miss:1},'clear']])assert.equal(statusCtx.personalScoreGrade(score)[1],expected)
assert.match(html,/\.personal-result-status\{position:absolute;left:4px;bottom:4px/);assert.ok(html.includes('data-grade="pass"'));assert.ok(!script.includes("meta.append(make('span','personal-result-grade"));console.log('B39 cover status marker and grade mapping: PASS')
