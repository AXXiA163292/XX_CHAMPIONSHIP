import {replaySettings} from '../src/replay-check.ts'
import {broadcastCharacterIcon,broadcastCardImage,twoStarCards} from '../src/live-card-selection.ts'
import {catalogScore,ratingIndex,resolveCatalogScore} from '../src/chart-ratings.ts'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {handleSiteRoute,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
import {recoverFavoriteRanks} from '../src/favorite-ranking.ts'

const deps={base:'https://test',readConfig:async()=>DEFAULT_SITE_CONFIG,getImage:async()=>null}
assert.equal((await handleSiteRoute('/profile/163292','GET',deps)).status,200)
assert.equal(await handleSiteRoute('/profile/not-a-handle','GET',deps),null)
const source=readFileSync(new URL('../src/index.ts',import.meta.url),'utf8')
const methods=stripTypeScriptTypes(source.slice(source.indexOf('function profileAvatar'),source.indexOf('async function personalAccountRoute')))
const profile=new Function('replaySettings','catalogLookup','catalogScore','resolveCatalogScore','calculatePP','json','message','rankingStub','readUserDirectory','recoverFavoriteRanks','broadcastCharacterIcon','broadcastCardImage',methods+`;personalRatingLookup=async()=>({lookup:catalogLookup});return publicProfile`)(replaySettings,
 ratingIndex([{id:'2',displayTitle:'Song',msPlayLevel:31,msTotalNoteCount:100}],[]),catalogScore,resolveCatalogScore,()=>({pp:200}),value=>value,status=>status,()=>({bestPerformances:async()=>({rank:2,index:3900,secret:true})}),
 async()=>({users:[{handle:'123',displayName:'Song fan',discordId:'secret',rankedMatch:true}]}),recoverFavoriteRanks,broadcastCharacterIcon,broadcastCardImage)
const settings={shareSongRatings:true}
const items={'profile.json':{settings},'sorter.json':{ranked:['official:2:Title'],pending:['custom:1']},
 'scores/test.json':{chart:'2',difficulty:'MASTER',noteCount:100,pp:200,title:'Song',comment:'private',uploadedReplay:{private:true}}}
const env={SONOLUS_ASSETS_BUCKET:{head:async()=>null},COMMUNITY_BUCKET:{
 get:async key=>({json:async()=>structuredClone(items[key.replace('personal/123/','')])}),
 list:async({prefix})=>({objects:[{key:prefix+'test.json'}],truncated:false})
}}
const get=scores=>profile(env,new URL('https://test/api/profile/123'),'123',scores)
assert.deepEqual(await get(false),{handle:'123',displayName:'Song fan',ranked:{rank:2,index:3900},shareScores:true,favorites:['official:2'],songTiers:{},avatar:null})
assert.equal((await get(true)).scores.length,1)
assert.ok(!(await (await handleSiteRoute('/profile/123','GET',deps)).text()).includes('publicBestScores'))
settings.shareSongRatings=false
assert.equal((await get(false)).favorites,null)
settings.shareSongRatings=true
settings.publicFavorites=true
settings.publicBestScores=false
assert.deepEqual((await get(false)).favorites,['official:2'])
const publicScores=await get(true);assert.equal(publicScores.cursor,null);assert.equal(publicScores.scores.length,1);const score=publicScores.scores[0];assert.deepEqual({chart:score.chart,title:score.title,pp:score.pp,difficulty:score.difficulty,publicHandle:score.publicHandle},{chart:'2',title:'Song',pp:200,difficulty:'MASTER',publicHandle:'123'});assert.equal(score.comment,undefined);assert.equal(score.uploadedReplay,undefined)

assert.deepEqual(await (await profile(env,new URL('https://test/api/profile/123/live-card'),'123',false)).json(),{avatar:null,card:null,art:null})
items['profile.json'].customAvatar=true
items['profile.json'].resultArt=1234
assert.deepEqual(await (await profile(env,new URL('https://test/api/profile/123/live-card'),'123',false)).json(),{avatar:'/api/profile/123/avatar',card:null,art:'/api/profile/123/result-art?v=1234'})
const assigned={character:1,id:twoStarCards(1)[0][0]}
items['profile.json'].liveCard=assigned
// A live card selected by an administrator can have a different character from the display art.
items['profile.json'].resultArtCharacter=9
assert.equal((await get(false)).avatar,'/api/profile/123/avatar')
items['profile.json'].customAvatar=false
assert.equal((await get(false)).avatar,broadcastCharacterIcon(assigned))
const liveCard=await (await profile(env,new URL('https://test/api/profile/123/live-card'),'123',false)).json()
assert.equal(liveCard.card,broadcastCardImage(assigned))
assert.equal(liveCard.art,'/api/profile/123/result-art?v=1234')
items['profile.json'].resultArtCrop={x:.25,y:.1,size:.8}
assert.deepEqual((await (await profile(env,new URL('https://test/api/profile/123/live-card'),'123',false)).json()).artCrop,{x:.25,y:.1,size:.8})
items['scores/test.json'].chart='not-in-catalog'
assert.equal((await get(true)).scores.length,0)
