import assert from 'node:assert/strict'
import vm from 'node:vm'
import {songPage,songScript} from '../src/songs-ui.ts'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'

assert.ok(!songPage.includes('sbFlag')&&!songScript.includes('Plus levels'))
assert.ok(songPage.includes('Clear Status<select id="sbClearStatus"'))
const html=renderSitePage({base:'https://test',config:DEFAULT_SITE_CONFIG})
const section=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)))
const c=vm.createContext({window:{},personalAccount:{handle:'1'},personalScoresHandle:'1',personalScoreRecords:[
 {chart:'1',difficulty:'MASTER',grade:'fullCombo'},
 {chart:'1',difficulty:'MASTER',grade:'fail'},
 {chart:'1',difficulty:'APPEND',grade:'allPerfect'},
 {chart:'custom:1',difficulty:'MASTER',grade:'fail'}
]})
vm.runInContext(section('var personalScoreModes=','var personalScoresExpanded=')+section('function personalScoreLinkKey','function personalScoreRow')+section('window.xxGalleryProgress=','function personalScoreSearch')+songScript.slice(songScript.indexOf('function matchesClearStatus'),songScript.indexOf('let externalEntry=')),c)
const songs=[{id:1,msPlayLevel:30,apPlayLevel:31}]
const grades=c.window.xxGalleryProgress(songs,'official').get('1')
assert.equal(grades.ms,'fc')
assert.equal(grades.ap,'ap')
assert.equal(c.window.xxGalleryProgress(songs,'custom').get('1').ms,'fail')
for(const [status,expected] of [['',6],['ap',5],['fc',4],['pass',2],['unplayed',1]]){
 const ordered=[undefined,'fail','clear','pass','fc','ap']
 assert.deepEqual(ordered.filter(g=>c.matchesClearStatus(status,g)),ordered.slice(0,expected))
}
c.personalScoresHandle='2'
assert.equal(c.window.xxGalleryProgress(songs,'official').size,0)

// Song-selection sound and loop are independent from Live result audio.
const {songStyle}=await import('../src/songs-ui.ts')
assert.match(songStyle,/\.game-playing \.sb-game-art \.sb-jacket\{opacity:0\}/)
assert.match(songScript,/visual\.append\(art,bars\)/)
assert.match(songScript,/audio\.loop=active&&game&&!openedId&&!gameClosed/)
assert.ok(!songScript.includes('GamePreviewToggle'))
assert.match(songSettingsSource(),/Preferred version/)
function songSettingsSource(){return html.slice(html.indexOf('id="sbSettings"'),html.indexOf('id="sbSettings"')+2000)}
const loopCode=songScript.slice(songScript.indexOf('async function playGameAudio('),songScript.indexOf('function selectGameSong('))
let plays=0;const audio=new EventTarget();Object.assign(audio,{paused:false,ended:false,volume:1,currentTime:0,duration:20,loop:false})
const loop=vm.runInNewContext(`let active=true,game=true,gameSong={id:'1'},kind='official',openedId='',gameClosed=false,gameAudioKey='',gameAudioPending=false,gamePlayingAudio=null,gamePreviewToken=0;const syncGamePlayback=()=>{},refreshGameVocal=()=>{},songKind=s=>s._catalogKind||kind; ${loopCode}; ({playGameAudio,open:()=>{openedId='1';audio.loop=false},close:()=>{openedId=''}})`,{audio,document:{hidden:false},clearInterval(){},window:{xxGamePreview:async()=>{plays++;return audio}}})
await loop.playGameAudio();assert.equal(audio.loop,true);assert.equal(plays,1)
loop.open();assert.equal(audio.loop,false);loop.close();await loop.playGameAudio();assert.equal(audio.loop,true);assert.equal(plays,1)
console.log('Native looping song previews, artwork replacement, vocal controls and selection sounds passed')
