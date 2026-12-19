import assert from 'node:assert/strict'
import {readRatingComparison,listRatingComparisonUsers,ratingComparisonPageSize} from '../src/rating-comparison.ts'
import {TOURNAMENT_HOST_HANDLE} from '../src/config.ts'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
import vm from 'node:vm'
const admin={handle:TOURNAMENT_HOST_HANDLE,displayName:'Admin'},viewer={handle:'10',displayName:'Viewer'},shared={handle:'20',displayName:'Shared'},privateUser={handle:'30',displayName:'Private'},empty={handle:'40',displayName:'Unrated'}
const storage=new Map([
 ['personal/20/profile.json',{displayName:'Shared profile',settings:{shareSongRatings:true,secret:'not returned'}}],
 ['personal/20/sorter.json',{tierAssignments:{'official:1':'SS','custom:3':'A','bad':'SS','official:2':'invalid'},sessions:{secret:true}}],
 ['personal/30/profile.json',{settings:{shareSongRatings:false}}],
 ['personal/30/sorter.json',{tierAssignments:{'official:1':'S'}}],
 ['personal/40/profile.json',{settings:{shareSongRatings:true}}],
 ['personal/40/sorter.json',{tierAssignments:{}}],
])
let calls=0;const bucket={async get(key){calls++;return storage.has(key)?{json:async()=>storage.get(key)}:null}}
assert.equal(await readRatingComparison(bucket,viewer,privateUser),null)
assert.equal(await readRatingComparison(bucket,viewer,empty),null)
assert.equal(await readRatingComparison(bucket,admin,admin),null)
assert.deepEqual(await readRatingComparison(bucket,admin,privateUser),{handle:'30',displayName:'Private',shared:false,songTiers:{'official:1':'S'}})
assert.deepEqual(await readRatingComparison(bucket,viewer,shared),{handle:'20',displayName:'Shared profile',shared:true,songTiers:{'official:1':'SS','custom:3':'A'}})
const users=[viewer,admin,shared,privateUser,empty]
assert.deepEqual((await listRatingComparisonUsers(bucket,viewer,users,0)).users.map(u=>u.handle),['20'])
assert.deepEqual((await listRatingComparisonUsers(bucket,admin,users,0)).users.map(u=>u.handle),['20','30'])
calls=0;const long=[...Array.from({length:ratingComparisonPageSize},(_,i)=>({handle:String(1000+i),displayName:''})),shared];const first=await listRatingComparisonUsers(bucket,admin,long,0);assert.equal(first.nextOffset,ratingComparisonPageSize);assert.equal(first.users.length,0);assert.ok(calls<=ratingComparisonPageSize*2);assert.equal((await listRatingComparisonUsers(bucket,admin,long,first.nextOffset)).users[0].handle,'20')
const html=renderSitePage({base:'https://test.invalid',config:DEFAULT_SITE_CONFIG,hasSocialCard:false,hasIcon:false})
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);for(const script of scripts)new vm.Script(script)
assert.match(html,/<select id="favoriteCompareHandle" class="favorite-compare-select"/);assert.doesNotMatch(html,/<input id="favoriteCompareHandle"/);assert.ok(!html.includes('Administrators can view ratings even when sharing is off.'))
const script=scripts.find(s=>s.includes('function favoriteComparisonRows'));const c=vm.createContext({sorterCatalog:new Map(),sorterTiers:['SSS','SS','S','A','B','C','D','E'],sorterNormalizeAssignments:x=>x,sorterCanonicalKey:x=>x,sorterUnique:x=>[...new Set(x)],sorterIdentity:x=>x});vm.runInContext(script.slice(script.indexOf('function favoriteComparisonRows'),script.indexOf('async function loadFavoriteComparisonUsers')),c);const rows=c.favoriteComparisonRows(['official:1','official:2','official:3'],{'official:1':'S','official:3':'B'},{'official:1':'A','official:2':'SS'},true);assert.equal(rows.length,2);assert.equal(rows[0].diff,1);assert.equal(rows[1].mine,null);assert.equal(rows[1].theirs,'SS');assert.equal(rows[1].diff,null)
console.log('Admin-only private ratings, shared-only regular users, rated-only pagination, dropdown and unmatched tiers: PASS')
const group=c.groupRatingRows(['official:1','official:2'],{'official:1':'S'},[
 {songTiers:{'official:1':'S'}},{songTiers:{'official:1':'E'}},{songTiers:{'official:1':'A','official:2':'SS'}}
])
assert.deepEqual(Array.from(group[0].values),['S','S','E','A'])
assert.equal(group[0].complete,true)
assert.equal(group[0].spread,5)
assert.equal(group[1].complete,false)
assert.deepEqual(Array.from(group[1].values),[null,null,null,'SS'])
