import { TOURNAMENT_HOST_HANDLE } from './config.ts'
import type { DirectoryUser } from './users.ts'

type RatingUser = Pick<DirectoryUser,'handle'|'displayName'>
type RatingProfile = {displayName?:string;settings?:Record<string,unknown>}
const tiers=new Set(['SSS','SS','S','A','B','C','D','E'])
export const ratingComparisonPageSize=15

// The caller authenticates the viewer using the Discord website session.
// A request cannot grant itself admin rights via a query parameter or client flag.
export async function readRatingComparison(bucket:Pick<R2Bucket,'get'>,viewer:RatingUser,target:RatingUser){
    if(target.handle===viewer.handle)return null
    const profileObject=await bucket.get('personal/'+target.handle+'/profile.json')
    const profile=profileObject?await profileObject.json<RatingProfile>():{}
    const shared=profile.settings?.shareSongRatings===true
    if(!shared&&viewer.handle!==TOURNAMENT_HOST_HANDLE)return null
    const stored=await bucket.get('personal/'+target.handle+'/sorter.json')
    const ratings=stored?await stored.json<{tierAssignments?:Record<string,string>}>():null
    const songTiers=Object.fromEntries(Object.entries(ratings?.tierAssignments||{}).filter(([key,tier])=>/^(official|custom):[^:]+$/.test(key)&&tiers.has(tier)))
    if(!Object.keys(songTiers).length)return null
    return {handle:target.handle,displayName:profile.displayName||target.displayName||target.handle,shared,songTiers}
}

// Keep each request below Worker storage subrequest limits even for large directories.
export async function listRatingComparisonUsers(bucket:Pick<R2Bucket,'get'>,viewer:RatingUser,users:RatingUser[],offset:number){
    const page=users.slice(offset,offset+ratingComparisonPageSize)
    const entries=await Promise.all(page.map(target=>readRatingComparison(bucket,viewer,target)))
    return {users:entries.flatMap(entry=>entry?[{handle:entry.handle,displayName:entry.displayName,shared:entry.shared,ratedCount:Object.keys(entry.songTiers).length}]:[]),nextOffset:offset+page.length<users.length?offset+page.length:null}
}

export async function communityRatingPage(bucket:Pick<R2Bucket,'get'>,users:RatingUser[],offset:number){
 const entries=await Promise.all(users.map(async target=>{const stored=await bucket.get('personal/'+target.handle+'/sorter.json');return stored?await stored.json<{tierAssignments?:Record<string,string>}>():null}))
 const points:Record<string,number>={SSS:39,SS:33,S:27,A:21,B:16,C:11,D:6,E:1}
 const totals:Record<string,{sum:number,count:number}>=Object.create(null)
 for(const entry of entries)if(entry)for(const [id,tier] of Object.entries(entry.tierAssignments||{})){if(!/^(official|custom):[^:]+$/.test(id)||!tiers.has(tier))continue;const t=totals[id]||(totals[id]={sum:0,count:0});t.sum+=points[tier];t.count++}
 return {totals:Object.fromEntries(Object.entries(totals).filter(([,t])=>t.count>=3)),nextOffset:null}
}
