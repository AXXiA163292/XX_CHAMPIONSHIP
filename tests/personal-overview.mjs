import assert from 'node:assert/strict';
import vm from 'node:vm';
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts';
import {songSearchScript} from '../src/song-search.ts';
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false});const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);for(const script of scripts)new vm.Script(script);const script=scripts.find(s=>s.includes('function favoriteOverviewRows'));const context=vm.createContext({window:{},sorterCatalog:new Map()});vm.runInContext(songSearchScript,context);vm.runInContext(script.slice(script.indexOf('function sorterIdentity'),script.indexOf('var sorterTiers='))+script.slice(script.indexOf('function favoriteHasChart'),script.indexOf('function favoriteVersionText'))+script.slice(script.indexOf('function scoreLevel'),script.indexOf('function personalScoreSearch')),context);assert.equal(context.favoriteHasChart({msPlayLevel:'31'}),true);assert.equal(context.favoriteHasChart({MASTERPlayLevel:'31'}),false);let keys=['official:1:Z','official:2:A','custom:3:C'];for(const key of keys)context.sorterCatalog.set(key,{song:{displayTitle:key.split(':')[2]}});let overview=context.favoriteOverviewRows(keys,['custom:3:old-title','official:1:Z','custom:removed:Not eligible'],'all');assert.deepEqual(JSON.parse(JSON.stringify(overview)),[{key:keys[2],position:1},{key:keys[0],position:2},{key:keys[1],position:null}]);assert.equal(context.favoriteOverviewRows(keys,['custom:3:C'],'official')[0].position,null);let scores=[{displayTitle:'Low',msPlayLevel:'28'},{displayTitle:'Highest append',msPlayLevel:'30',apPlayLevel:'35'},{displayTitle:'Master plus',msPlayLevel:'30',msIsPlus:'true'}];assert.deepEqual(Array.from(context.scorePickerRows(scores,'','').map(r=>r.song.displayTitle)),['Highest append','Master plus','Low']);assert.deepEqual(Array.from(context.scorePickerRows(scores,'','ms').map(r=>r.song.displayTitle)),['Master plus','Highest append','Low']);assert.ok(!script.includes('sorter-version-buttons'));assert.ok(html.includes('id="ppResultGrade"'));assert.ok(html.includes('class="personal-score-tools"'));console.log('Ranking overview includes unranked rows, actual ranked numbers, difficulty ordering and rendered UI: PASS');

// A single tap previews, a double tap queues without preview, a hold plays full audio, and scrolling plays neither.
let time=0,calls=[],jacket={dataset:{}},timers=new Map(),seq=0
const gesture=vm.createContext({Date:{now:()=>time},favoritePlay:(key,full)=>calls.push([key,full]),musicQueueAdd:key=>{calls.push([key,'queue']);return true},setTimeout:fn=>{timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id)})
const flush=()=>{for(const [id,fn] of [...timers]){timers.delete(id);fn()}}
vm.runInContext(script.slice(script.indexOf('function favoriteBindJacket'),script.indexOf('function favoriteCard')),gesture)
gesture.favoriteBindJacket(jacket,'official:1')
const pointer={button:0,pointerId:1,clientX:0,clientY:0}
jacket.onpointerdown(pointer);time=100;jacket.onpointerup(pointer);jacket.onclick();assert.equal(calls.length,0);flush();assert.deepEqual(calls,[['official:1',false]])
jacket.onpointerdown(pointer);time=700;jacket.onpointerup(pointer);jacket.onclick();assert.deepEqual(calls,[['official:1',false],['official:1',true]])
jacket.onpointerdown(pointer);jacket.onpointermove({...pointer,clientY:40});jacket.onpointercancel();jacket.onclick();flush();assert.equal(calls.length,2)
jacket.onpointerdown(pointer);time=750;jacket.onpointerup(pointer);jacket.onclick();jacket.onpointerdown(pointer);time=800;jacket.onpointerup(pointer);jacket.onclick();assert.deepEqual(calls.at(-1),['official:1','queue']);assert.equal(jacket.dataset.queueFeedback,'Queued');flush();assert.equal(calls.length,3);assert.equal(jacket.dataset.queueFeedback,undefined)
assert.ok(html.includes('#personalFavorites{grid-template-columns:repeat(3,minmax(0,1fr))'))
assert.ok(script.includes("link.href=favoriteSongLink(key)"))
const audio=vm.createContext({URL})
vm.runInContext(script.slice(script.indexOf('function sorterVersionType'),script.indexOf('function sorterDefault'))+script.slice(script.indexOf('function favoriteAudioUrl'),script.indexOf('async function favoritePlay')),audio)
const voice={id:'vocal:123',type:'sekai',label:'SEKAI · Test',src:'/api/songs?audioPreview=1&vocalId=123'}
const item={kind:'official',song:{id:1,row:2},audioDetail:{v01url:'https://example.test/full.mp3',v01version:'SEKAI full',v01label:'Test',v02url:'https://example.test/menu.mp3',v02version:'SEKAI full menu',v02label:'Test'}}
assert.deepEqual(Array.from(audio.favoriteFullSources(item,voice)),['https://example.test/full.mp3','/api/songs?audioFull=1&vocalId=123'])
assert.deepEqual(Array.from(audio.favoriteFullSources({...item,audioDetail:{}},voice)),['/api/songs?audioFull=1&vocalId=123'])
console.log('Three-column cards, tap/hold gestures and selected-vocal audio sources: PASS')

assert.ok(html.indexOf('id="personalFavoritesPanel"')>html.indexOf('id="personalScoreExpand"'))
assert.ok(html.includes('.favorite-song-card[data-tier="SSS"]'))
assert.ok(script.includes('card.dataset.tier=tier'))
assert.ok(!script.includes('favorite-rank-input'))
assert.ok(script.includes('favoriteCard(entry,item,tier,favoriteEditing,ranked,assignments)'))
const edit=vm.createContext({localStorage:{getItem:()=> 'voice'},sorterPreferenceKey:k=>k,sorterTiers:['SSS','SS','S','A','B','C','D','E']})
vm.runInContext(script.slice(script.indexOf('function sorterIdentity'),script.indexOf('var sorterTiers='))+script.slice(script.indexOf('function favoriteCanMove'),script.indexOf('function favoriteCard'))+script.slice(script.indexOf('function favoriteVersionLabel'),script.indexOf('function favoriteVersionText')),edit)
assert.equal(edit.favoriteCanMove(['official:1','official:2'],{'official:1':'S','official:2':'S'},'official:2',-1),true)
assert.equal(edit.favoriteCanMove(['official:1','official:2'],{'official:1':'S','official:2':'A'},'official:2',-1),false)
assert.equal(edit.favoriteCanMove(['official:1','official:2'],{'official:1':'S','official:2':'S'},'official:3',-1),false)
assert.equal(edit.favoriteVersionLabel('official:1',[{id:'voice',label:'SEKAI'}]),'')
assert.equal(edit.favoriteVersionLabel('official:1',[{id:'voice',label:'SEKAI'},{id:'other',label:'Virtual Singer'}]),'SEKAI')
console.log('Card-based Manage, theme color, ordering and single-version label suppression: PASS')
const appearance=html.slice(html.indexOf('<h2>Appearance</h2>'),html.indexOf('id="playerLoginPanel"'))
assert.match(appearance,/<h2>Song preferences<\/h2>/)
assert.match(appearance,/<label for="sbSonolusSource">Sonolus source<\/label><select id="sbSonolusSource" class="theme-select"/)
assert.match(appearance,/<label for="sorterDefaultVersion">Preferred version<\/label><select id="sorterDefaultVersion" class="theme-select"/)
assert.ok(!html.includes('id="personalVersionSettings"'));assert.ok(html.includes('window.xxOpenImageLightbox=openImageLightbox'))
console.log('Song preferences use the same label, heading and selector styles as Appearance: PASS')
const previews=[],moves=vm.createContext({favoriteEditing:true,musicPlayer:{key:null,paused:true},sorterIdentity:k=>k,favoritePlayingKey:null,favoritePlayingMode:null,sorterCanonicalKey:k=>k==='alias'?'official:1':k,favoritePlay:(key,full)=>{previews.push([key,full]);moves.favoritePlayingKey=key;moves.favoritePlayingMode='preview'}})
vm.runInContext(script.slice(script.indexOf('function favoritePreviewMoved('),script.indexOf('function favoriteSetTier(')),moves)
moves.favoritePreviewMoved('alias');moves.favoritePreviewMoved('official:1');moves.favoritePreviewMoved('official:2');moves.musicPlayer={key:'official:3',paused:false};moves.favoritePreviewMoved('official:3');moves.favoriteEditing=false;moves.favoritePreviewMoved('official:3')
assert.deepEqual(previews,[['official:1',false],['official:2',false]])
assert.ok(script.includes('favoriteRankMoves.push(move);if(direction!==0)favoritePreviewMoved(key)'))
assert.ok(script.includes('favoritePending.set(id,change);favoritePreviewMoved(key)'))
console.log('Manage reordering and retiering preview the moved song without toggling off or restarting the same preview: PASS')
