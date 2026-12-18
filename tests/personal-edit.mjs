import assert from 'node:assert/strict'
import {personalScoreJudgements} from '../src/personal-score.ts'
import {calculatePP} from '../src/pp.ts'
import {translatePatternText,translateSongPatterns} from '../src/song-patterns.ts'
import {patternTranslations} from '../src/pattern-translations.ts'
const base={rating:31,noteCount:1000,difficulty:'MASTER',combo:1000,great:0,good:0,bad:0,miss:0}
const ap=personalScoreJudgements(base,{})
assert.equal(ap.perfect,1000)
const edit=personalScoreJudgements(base,{great:5,good:1,miss:1,combo:800,perfect:993})
assert.equal(edit.perfect,993);assert.equal(edit.pp,calculatePP({rating:31,noteCount:1000,difficulty:'MASTER',great:5,good:1,miss:1,bad:0,combo:800}).pp)
assert.equal(personalScoreJudgements(base,{great:1001}),null)
assert.equal(personalScoreJudgements(base,{miss:1,combo:1000}),null)
assert.equal(personalScoreJudgements(base,{miss:1,combo:100}).combo,100)
assert.equal(personalScoreJudgements(base,{perfect:999}),null)
assert.equal(personalScoreJudgements(base,{combo:900}).combo,900)
assert.equal(personalScoreJudgements(base,{combo:1001}),null)
assert.equal(personalScoreJudgements(base,{good:1,combo:1000}),null)
assert.equal(personalScoreJudgements(base,{good:1,combo:999}).combo,999)
assert.equal(personalScoreJudgements(base,{perfect:9999}),null)
const t=translatePatternText('詞「 たくさんの点 は 線になって 」→点を模したノーツがロングノーツになる ノーツ幅が拡大してもう一度流れる')
assert.match(t,/dots turn into hold notes/);assert.match(t,/widen/)
const song=translateSongPatterns({patternNotes:'歌詞「 1を2に 」→1つから2つへ増えるロングノーツ',msPatterns:'[{"explanation":"詞「 たくさんの点 は 線になって 」→点を模したノーツがロングノーツになる ノーツ幅が拡大してもう一度流れる"}]'})
assert.match(song.patternNotes,/one to two/i);assert.match(song.msPatterns,/dots turn into hold notes/);assert.ok(Object.keys(patternTranslations).length>1900)
console.log('Score edit validation, recomputed PP and English pattern translation dictionary: PASS')
