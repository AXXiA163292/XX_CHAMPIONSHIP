import assert from 'node:assert/strict'
import {ratingIndex,resolveCatalogScore} from '../src/chart-ratings.ts'
const chartUrl='https://untitledcharts.com/levels/UnCh-'+'a'.repeat(32)
const otherUrl='https://untitledcharts.com/levels/UnCh-'+'b'.repeat(32)
const lookup=ratingIndex([],[
 {id:'60021',msPlayLevel:32,msRankedEligible:'true',msTotalNoteCount:1200,msLevelLink:chartUrl},
 {id:'60001',msPlayLevel:31,msRankedEligible:'true',msTotalNoteCount:1200,msLevelLink:otherUrl}
])
const score={chart:'custom:60001',kind:'custom',chartUrl,difficulty:'MASTER',noteCount:1200}
assert.equal(resolveCatalogScore(lookup,score)?.chart,'custom:60021')
assert.equal(resolveCatalogScore(lookup,{...score,chart:'custom:60021'})?.chart,'custom:60021')
assert.equal(resolveCatalogScore(lookup,{...score,noteCount:1199}),undefined)
assert.equal(resolveCatalogScore(lookup,{...score,difficulty:'EXPERT'}),undefined)
assert.equal(resolveCatalogScore(lookup,{...score,chartUrl:'https://example.com/levels/UnCh-'+'a'.repeat(32)}),undefined)
assert.equal(resolveCatalogScore(lookup,{...score,chart:'custom:60000',chartUrl:''}),undefined)
assert.equal(score.chart,'custom:60001')
console.log('Custom song ID regrouping preserves exact provider-linked score identity')
