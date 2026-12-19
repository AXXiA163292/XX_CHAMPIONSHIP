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
vm.runInContext(section('var personalScoreModes=','var personalScoresExpanded=')+section('function personalScoreLinkKey','function personalScoreRow')+section('window.xxGalleryProgress=','function personalScoreSearch')+songScript.slice(songScript.indexOf('function matchesClearStatus'),songScript.indexOf('function filter(){')),c)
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
