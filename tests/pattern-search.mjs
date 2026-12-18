import assert from 'node:assert/strict'
import vm from 'node:vm'
import {searchPatterns} from '../src/songs.ts'
import {patternData,triviaTree,songPatternBrowserScript} from '../src/song-patterns.ts'
import {songScript} from '../src/songs-ui.ts'
import {songCoverScript} from '../src/song-cover.ts'
function snapshot(rows){
 const index=Buffer.from(JSON.stringify(rows.map((s,i)=>({id:s.id,row:i+2})))),header=Buffer.alloc(65536)
 header.writeUInt32LE(index.length,0);let offset=header.length+index.length
 const chunks=rows.map((s,i)=>{const bytes=Buffer.from(JSON.stringify(s));header.writeUInt32LE(offset,(i+2)*8);header.writeUInt32LE(bytes.length,(i+2)*8+4);offset+=bytes.length;return bytes})
 const b=Buffer.concat([header,index,...chunks]);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const rows=[{id:'1',displayTitle:'Weather',msPlayLevel:'31',msPatterns:JSON.stringify([{explanation:'Rain notes',image:'https://example.test/1.png'}])},{id:'2',displayTitle:'Cloud',exPlayLevel:'28',japaneseLyrics:'光 雨',englishLyrics:'Rain'},{id:'3',displayTitle:'Hidden',msPlayLevel:'33',msPatterns:'[{"explanation":"rain"}]'}]
let result=await searchPatterns(snapshot(rows),false,id=>id!=='3','rain',false,'',0)
assert.equal(result.total,1);assert.equal(result.results[0].id,'1')
result=await searchPatterns(snapshot(rows),false,id=>id!=='3','雨',true,'',0)
assert.equal(result.total,1);assert.equal(result.results[0].d,'ex');assert.equal(result.results[0].lyricsMatch,true);assert.ok(!JSON.stringify(result).includes('光'))
const translatedOnly=[{id:'4',displayTitle:'Example',msPlayLevel:'31',msPatterns:JSON.stringify([{explanation:'原文 oldkeyword',image:'https://example.test/hiddenkeyword.png'}]),msPatterns_en:JSON.stringify([{explanation:'Translated thunder'}])}]
assert.equal((await searchPatterns(snapshot(translatedOnly),false,()=>true,'thunder',false,'',0)).total,1)
assert.equal((await searchPatterns(snapshot(translatedOnly),false,()=>true,'oldkeyword',false,'',0)).total,0)
assert.equal((await searchPatterns(snapshot(translatedOnly),false,()=>true,'原文',false,'',0)).total,0)
assert.equal((await searchPatterns(snapshot(translatedOnly),false,()=>true,'hiddenkeyword',false,'',0)).total,0)
const multi=[{id:'5',displayTitle:'Example',msPlayLevel:'31',msPatternNotes:'Unrelated note',msPatterns:JSON.stringify([{explanation:'Rain effect'},{explanation:'Cloud shape'}]),englishLyrics:'First line\nRain falls\nThird line'}]
const onlyPattern=await searchPatterns(snapshot(multi),false,()=>true,'rain',false,'',0)
assert.equal(onlyPattern.results[0].entries.length,1);assert.equal(onlyPattern.results[0].notes,'');assert.equal(onlyPattern.results[0].entries[0].explanation,'Rain effect')
const onlyLyrics=await searchPatterns(snapshot(multi),false,()=>true,'third',true,'',0)
assert.equal(onlyLyrics.results[0].entries.length,0);assert.equal(onlyLyrics.results[0].notes,'');assert.deepEqual(onlyLyrics.results[0].lyricLocations,[{language:'english',line:3,occurrences:1}]);assert.ok(!JSON.stringify(onlyLyrics).includes('Third line'))
const repeats=[{id:'6',displayTitle:'Repeated',msPlayLevel:'31',englishLyrics:'Rain near rain'}]
const repeated=await searchPatterns(snapshot(repeats),false,()=>true,'rain',true,'',0)
assert.deepEqual(repeated.results[0].lyricLocations,[{language:'english',line:1,occurrences:2}])
assert.ok(!JSON.stringify(repeated).includes('Rain near rain'))
assert.equal((await searchPatterns(snapshot(rows),true,()=>true,'',false,'',0)).total,0)
assert.deepEqual(triviaTree('First note. Second note.|Second note.|Third note.'),[{text:'First note.',children:[{text:'Second note.'}]},{text:'Third note.',children:[]}])
const context=vm.createContext({window:{}});vm.runInContext(songPatternBrowserScript,context);vm.runInContext(songCoverScript,context)
assert.equal(context.window.xxPatterns.patternData(rows[0],'ms').entries[0].explanation,'Rain notes')
const img={};context.window.xxSongCover.set(img,{id:'123',row:4,jacketUrl:'https://example.test/cover.png'},'official','unknown');assert.equal(img.src,'https://example.test/cover.png');img.onerror();assert.match(img.src,/id=123&cover=1/);img.onerror();assert.equal(img.src,'unknown')
assert.equal(patternData({msPatterns:'[{"explanation":"「そして最終的に お宝 になって」→お宝を表すキラキラロングノーツ"}]'},'ms').entries[0].explanation,'Sparkling hold notes symbolize the treasure mentioned in this line.')
assert.ok(!songScript.includes("btn('Load more'"));assert.ok(songScript.includes('jacketLink.href'));assert.ok(songScript.includes('previewSlot.append(patternPreviewPanel'))
console.log('Pattern search, multilingual lyric matching without lyrics disclosure, nested trivia and cover fallback: PASS')
