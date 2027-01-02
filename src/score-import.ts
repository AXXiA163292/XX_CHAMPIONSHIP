import {replaySettings} from './replay-check.ts'
import { calculatePP } from './pp.ts'
import { chartFetch, replayEndpoint, resourceUrl } from './songs.ts'

import {catalogScore,chartRating,importDifficulties,normalizedLink,ratingIndex} from './chart-ratings.ts'
export {importDifficulties,normalizedLink}
type Catalog=Record<string,unknown>
type ImportScore=Record<string,unknown>&{chart:string;difficulty:string;source:string;playedAt:number;pp:number}

export function bestRankedImports(rows:Record<string,unknown>[],official:Catalog[],custom:Catalog[]){
    const lookup=ratingIndex(official,custom)
    const best=new Map<string,ImportScore>()
    for(const r of rows){
        if(Number(r.speed??1)!==1)continue
        const difficulty=String(r.difficulty||'').toUpperCase(),d=Object.keys(importDifficulties).find(k=>importDifficulties[k]===difficulty)
        const nc=Number(r.total_count),perfect=Number(r.perfect),great=Number(r.great),good=Number(r.good),miss=Number(r.miss),combo=Number(r.combo),playedAt=Number(r.played_at)
        if(!d||[r.total_count,r.perfect,r.great,r.good,r.miss,r.combo,r.played_at].some(v=>v==null)||![nc,perfect,great,good,miss,combo].every(n=>Number.isSafeInteger(n)&&n>=0)||nc<1||perfect+great+good+miss!==nc||combo>nc||!Number.isFinite(playedAt)||playedAt<=0)continue
        const item=lookup(r.chart_key,difficulty)
        if(!item||!catalogScore(item,{chart:item.chart,noteCount:nc}))continue
        const {chart,kind,link,rating:currentRating}=item
        const currentPP=calculatePP({rating:currentRating,noteCount:nc,perfect,great,good,bad:0,miss,combo,difficulty}).pp
        const score:ImportScore={chart,kind,chartUrl:kind==='custom'?link:undefined,difficulty,title:String(item?.song.displayTitle||r.title||chart),jacketUrl:String(item?.song.jacketUrl||r.jacket_url||''),level:Number(item.song[d+'PlayLevel']),rating:currentRating,noteCount:nc,perfect,great,good,bad:0,miss,combo,pp:currentPP,grade:String(r.grade||''),playedAt,source:'ranked',comment:''}
        const key=chart+':'+difficulty,old=best.get(key)
        if(!old||score.pp>old.pp||score.pp===old.pp&&playedAt>old.playedAt)best.set(key,score)
    }
    return [...best.values()].sort((a,b)=>(b.pp-a.pp)||a.chart.localeCompare(b.chart)||a.difficulty.localeCompare(b.difficulty))
}

// Compare attempts at the same rating even if the older score predates a tier change.
function syncAttempt(old:Catalog,current:Catalog){
    const rating=Number(current.rating),noteCount=Number(old.noteCount)
    if(!Number.isFinite(rating)||rating<=0||Number(old.rating)===rating||noteCount!==Number(current.noteCount))return
    const [perfect,great,good,bad,miss,combo]=['perfect','great','good','bad','miss','combo'].map(k=>Number(old[k]??(k==='bad'?0:NaN)))
    if(![perfect,great,good,bad,miss,combo].every(n=>Number.isSafeInteger(n)&&n>=0)||perfect+great+good+bad+miss!==noteCount||combo>noteCount)return
    old.pp=calculatePP({rating,noteCount,perfect,great,good,bad,miss,combo,difficulty:String(old.difficulty),speed:Number(old.speed??1)}).pp
    old.rating=rating
}

export async function retainPersonalBest(bucket:R2Bucket,handle:string,score:Record<string,unknown>,key:string){
    if(['163292','283420'].includes(handle))return
    const prefix='personal/'+handle+'/scores/'
    let cursor:string|undefined
    const matches:{key:string;score:Record<string,unknown>}[]=[{key,score}]
    do{
        const page=await bucket.list({prefix,cursor,limit:100})
        for(const entry of page.objects){
            if(entry.key===key)continue
            const object=await bucket.get(entry.key)
            if(!object)continue
            const other=await object.json<Record<string,unknown>>()
            if(other.chart===score.chart&&other.difficulty===score.difficulty)matches.push({key:entry.key,score:other})
        }
        cursor=page.truncated?page.cursor:undefined
    }while(cursor)
    const eligible=matches.filter(x=>Number(x.score.speed??1)===1&&Number(x.score.noteCount)===Number(score.noteCount)&&(!score.chartUrl||!x.score.chartUrl||x.score.chartUrl===score.chartUrl))
    for(const entry of eligible)syncAttempt(entry.score,score)
    eligible.sort((a,b)=>Number(b.score.pp)-Number(a.score.pp)||Number(b.score.playedAt)-Number(a.score.playedAt)||a.key.localeCompare(b.key))
    const winner=eligible[0]
    if(!winner)return
    for(const entry of matches)if(entry.key!==winner.key)await bucket.delete(entry.key)
    return winner.score
}

async function importedScoreId(score:ImportScore,attempt?:string|null){
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode([score.source,score.chart,score.difficulty,...(attempt?[attempt]:[])].join('|'))))
    const hex=Array.from(digest.slice(0,16),b=>b.toString(16).padStart(2,'0')).join(''),id=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
    return id
}

export async function saveImportedScore(bucket:R2Bucket,handle:string,score:ImportScore){
    const id=await importedScoreId(score),key='personal/'+handle+'/scores/'+id+'.json',previous=await bucket.get(key),old=previous?await previous.json<ImportScore>():null
    if(old){
        syncAttempt(old,score)
        if(score.source==='sonolus'){
            // UntitledCharts replaces the replay at the same record URL when a player
            // improves its leaderboard entry. Keep the saved counts in sync with it.
            if(Number(old.playedAt)>score.playedAt||Number(old.playedAt)===score.playedAt&&Number(old.pp)===score.pp)return 'unchanged'
        }else if(Number(old.rating)===Number(score.rating)&&(Number(old.pp)>score.pp||Number(old.pp)===score.pp&&Number(old.playedAt)>=score.playedAt))return 'unchanged'
    }
    await bucket.put(key,JSON.stringify({...score,id}))
    const retained=await retainPersonalBest(bucket,handle,{...score,id},key)
    if(retained&&retained.id!==id)return 'unchanged'
    return old?'updated':'added'
}

// SCP imports may contain hundreds of attempts. Snapshot only score metadata once,
// then maintain the index as each chart is saved. Replay payloads remain on disk.
type ScoreMetadata=Record<string,unknown>
type ScoreEntry={key:string;score:ScoreMetadata}
const scoreGroup=(score:ScoreMetadata)=>JSON.stringify([score.chart,score.difficulty])
function attemptFingerprint(score:ScoreMetadata){
    const time=Number(score.playedAt),counts=['noteCount','perfect','great','good','bad','miss','combo'].map(k=>Number(score[k]??(k==='bad'?0:NaN)))
    if(!Number.isFinite(time)||time<=0||!counts.every(Number.isSafeInteger))return null
    return JSON.stringify([score.chart,score.difficulty,time<1e12?time*1000:time,Number(score.speed??1),...counts])
}
function scoreMetadata(score:ScoreMetadata){
    const {uploadedReplay,...metadata}=score
    return {...metadata,hasUploadedReplay:Boolean(uploadedReplay||metadata.hasUploadedReplay)}
}
export function createScpScoreSaver(bucket:R2Bucket,handle:string,dedupePerformance=false){
    const prefix='personal/'+handle+'/scores/',keepAttempts=['163292','283420'].includes(handle)
    const groups=new Map<string,Map<string,ScoreEntry>>(),known=new Map<string,ScoreMetadata|null>()
    let ready:Promise<void>|undefined
    const group=(score:ScoreMetadata)=>{
        const id=scoreGroup(score);let g=groups.get(id)
        if(!g)groups.set(id,g=new Map())
        return g
    }
    // Cache only small score metadata. R2 listings provide the current object's
    // etag; a changed/deleted score is never trusted from an older index.
    const cacheKey='personal/'+handle+'/scp-metadata-v1.json'
    const etags=new Map<string,string>()
    type Cached={etag:string;score:ScoreMetadata}
    let cached:Record<string,Cached>|undefined,initialized=false,coldReads=0,cacheDirty=false
    const compact=(score:ScoreMetadata)=>Object.fromEntries(['id','chart','difficulty','chartUrl','source','playedAt','speed','rating','noteCount','perfect','great','good','bad','miss','combo','pp','hasUploadedReplay','replayUrl'].map(field=>[field,score[field]]))
    async function persistCache(out:Record<string,Cached>){
        if(Object.keys(out).length>20000)return
        try{const value=JSON.stringify(out);if(new TextEncoder().encode(value).length<=8*1024*1024)await bucket.put(cacheKey,value)}catch{}
    }
    async function readCache(){
        if(cached!==undefined)return cached
        cached={}
        try{
            const object=await bucket.get(cacheKey)
            if(object&&object.size<=8*1024*1024){const value=await object.json<Record<string,Cached>>();if(value&&typeof value==='object'&&!Array.isArray(value))cached=value}
        }catch{}
        return cached
    }
    function initialize(){
        return ready??=(async()=>{
            let cursor:string|undefined
            do{
                const page=await bucket.list({prefix,cursor,limit:1000})
                if(page.objects.some(entry=>entry.etag))await readCache()
                for(let i=0;i<page.objects.length;i+=4){await Promise.all(page.objects.slice(i,i+4).map(async entry=>{
                    const hit=cached?.[entry.key]
                    let score:ScoreMetadata
                    let etag=entry.etag
                    if(etag&&hit?.etag===etag&&hit.score?.chart&&hit.score?.difficulty)score=hit.score
                    else{
                        const object=await bucket.get(entry.key)
                        if(!object)return
                        score=scoreMetadata(await object.json<ScoreMetadata>())
                        etag=object.etag||etag
                        if(etag&&cached){cached[entry.key]={etag,score:compact(score)};coldReads++;cacheDirty=true}
                    }
                    if(etag)etags.set(entry.key,etag)
                    known.set(entry.key,score);group(score).set(entry.key,{key:entry.key,score})
                }))
                // Save cold-index progress before another batch, even if a huge first scan is interrupted.
                if(coldReads>=40&&cached){await persistCache(cached);coldReads=0}
                }
                cursor=page.truncated?page.cursor:undefined
            }while(cursor)
            initialized=true
        })()
    }
    async function finalize(){
        if(!initialized||!cacheDirty||!etags.size||etags.size>20000)return
        try{
            const out:Record<string,Cached>={}
            for(const [key,etag] of etags){const score=known.get(key);if(!score)continue
                out[key]={etag,score:compact(score)}
            }
            await persistCache(out)
        }catch{}
    }
    async function write(key:string,score:ScoreMetadata,metadata:ScoreMetadata){
        const etag=etags.get(key)
        // If another request changed this record after listing, retry against fresh metadata.
        const object=await bucket.put(key,JSON.stringify(score),etag?{onlyIf:{etagMatches:etag}}:known.has(key)&&known.get(key)?undefined:{onlyIf:{etagDoesNotMatch:'*'}})
        if(object===null)throw Error('Score changed during import')
        if(object?.etag)etags.set(key,object.etag);else etags.delete(key)
        cacheDirty=true;known.set(key,metadata);group(metadata).set(key,{key,score:metadata})
    }
    async function save(score:ImportScore):Promise<'added'|'updated'|'unchanged'>{
        await initialize()
        const performance=(value:ScoreMetadata)=>JSON.stringify([value.chart,value.difficulty,Number(value.speed??1),...['noteCount','perfect','great','good','bad','miss','combo'].map(k=>Number(value[k]??(k==='bad'?0:NaN)))])
        const fingerprint=dedupePerformance?performance(score):attemptFingerprint(score)
        const id=await importedScoreId(score,keepAttempts?fingerprint:undefined),key=prefix+id+'.json'
        const duplicate=fingerprint?[...group(score).values()].find(entry=>(dedupePerformance?performance(entry.score):attemptFingerprint(entry.score))===fingerprint):undefined
        if(duplicate){
            if(score.uploadedReplay&&!duplicate.score.hasUploadedReplay){
                const object=await bucket.get(duplicate.key)
                if(!object)throw Error('Score changed during import')
                const existing=await object.json<ScoreMetadata>()
                if(!existing.uploadedReplay){
                    const repaired={...existing,uploadedReplay:score.uploadedReplay}
                    await write(duplicate.key,repaired,scoreMetadata(repaired))
                    return 'updated'
                }
            }
            return 'unchanged'
        }
        const original=known.get(key),old=original?{...original}:null
        if(old)syncAttempt(old,score)
        if(old&&Number(old.rating)===Number(score.rating)&&(Number(old.pp)>score.pp||Number(old.pp)===score.pp&&Number(old.playedAt)>=score.playedAt))return 'unchanged'
        const metadata=scoreMetadata({...score,id})
        if(keepAttempts){
            await write(key,{...score,id},metadata)
            return old?'updated':'added'
        }
        const entries=group(score),candidate={key,score:metadata}
        const matches=[...entries.values()].filter(entry=>entry.key!==key).concat(candidate)
        const eligible=matches.filter(x=>Number(x.score.speed??1)===1&&Number(x.score.noteCount)===Number(score.noteCount)&&(!score.chartUrl||!x.score.chartUrl||x.score.chartUrl===score.chartUrl))
        const compared=eligible.map(entry=>({...entry,score:{...entry.score}}))
        for(const entry of compared)syncAttempt(entry.score,score)
        compared.sort((a,b)=>Number(b.score.pp)-Number(a.score.pp)||Number(b.score.playedAt)-Number(a.score.playedAt)||a.key.localeCompare(b.key))
        const winner=compared[0]
        if(!winner||winner.key===key){
            await write(key,{...score,id},metadata)
        }
        if(winner){
            const removed=matches.filter(entry=>entry.key!==winner.key&&known.has(entry.key))
            // Delete only previously persisted entries, never write a losing candidate.
            for(let i=0;i<removed.length;i+=1000)await bucket.delete(removed.slice(i,i+1000).map(entry=>entry.key))
            if(removed.length)cacheDirty=true;for(const entry of removed){known.delete(entry.key);entries.delete(entry.key);etags.delete(entry.key)}
            if(winner.key!==key)return 'unchanged'
        }
        return old?'updated':'added'
    }
    return {save,initialize,finalize}
}

function unchLevelEndpoint(value:unknown){
    try{
        const u=new URL(String(value).replace(/^sonolus:\/\//i,'https://'))
        if(u.protocol!=='https:'||u.hostname!=='untitledcharts.com'||u.port||u.username||u.password||!/^\/(?:sonolus\/)?levels\/[\w.-]{1,200}\/?$/.test(u.pathname))return null
        u.pathname=u.pathname.replace(/^\/levels\//,'/sonolus/levels/').replace(/\/$/,'')
        u.search='';u.hash='';return u
    }catch{return null}
}

export async function limitedBytes(stream:ReadableStream<Uint8Array>,limit:number){
    const reader=stream.getReader(),chunks:Uint8Array[]=[];let size=0
    try{
        while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('Replay is too large.');chunks.push(value)}
        const bytes=new Uint8Array(size);let offset=0
        for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
        return bytes
    }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}

export type ReplayCapture={item:Record<string,unknown>;base:URL;bytes:Uint8Array}
async function replayPayload(url:URL){
    const response=await chartFetch(url)
    if(!response?.body)throw Error('Replay data unavailable.')
    const bytes=await limitedBytes(response.body,16*1024*1024)
    return {bytes,payload:await decodeReplayPayload(bytes)}
}
export async function decodeReplayPayload(bytes:Uint8Array){
    if(bytes[0]===31&&bytes[1]===139)bytes=await limitedBytes(new Response(bytes).body!.pipeThrough(new DecompressionStream('gzip')),32*1024*1024)
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string,unknown>
}

export function scoreFromReplay(song:Catalog,d:string,replay:Record<string,unknown>,payload:Record<string,unknown>,speed=1,assignedRating?:number):ImportScore|null{
    const difficulty=importDifficulties[d],result=payload.result as Record<string,unknown>|undefined
    if(!difficulty||!result||speed!==1)return null
    if(['perfect','great','good','miss','combo','totalCount'].some(k=>result[k]==null))return null
    const perfect=Number(result.perfect),great=Number(result.great),good=Number(result.good),miss=Number(result.miss),combo=Number(result.combo),noteCount=Number(result.totalCount)
    const rating=assignedRating??chartRating(song,d),level=Number(song[d+'PlayLevel'])
    let playedAt=Number(payload.saveTime??payload.startTime)
    if(playedAt>0&&playedAt<1e12)playedAt*=1000
    const grade=String(result.grade||'')
    if(!['allPerfect','fullCombo','pass','fail'].includes(grade)||![perfect,great,good,miss,combo,noteCount].every(n=>Number.isSafeInteger(n)&&n>=0)||noteCount<1||noteCount>100000||perfect+great+good+miss!==noteCount||combo>noteCount||!Number.isFinite(rating)||rating<=0||rating>60||!Number.isFinite(playedAt)||playedAt<Date.UTC(2000,0,1)||playedAt>Date.now()+60000||!Number.isFinite(speed)||speed<0.5||speed>2)return null
    const replayUrl='https://untitledcharts.com/replays/'+encodeURIComponent(String(replay.name||''))
    if(!replayEndpoint(replayUrl))return null
    const {pp}=calculatePP({rating,noteCount,combo,perfect,great,good,bad:0,miss,difficulty,speed})
    return {chart:'custom:'+String(song.id),kind:'custom',difficulty,title:String(song.displayTitle||''),jacketUrl:String(song.jacketUrl||''),level,chartUrl:normalizedLink(song[d+'LevelLink']),rating,noteCount,perfect,great,good,bad:0,miss,combo,pp,grade,playedAt,speed,source:'sonolus',replayUrl,comment:''}
}

// Test broadcasts use a fresh, distinct set of actual leaderboard players for each chart.
export function liveLeaderboardSpeed(row:Record<string,unknown>){
    return Number(String(row.value||'').match(/\|\s*(\d+(?:\.\d+)?)\s*[x×]\s*$/i)?.[1]||1)
}
export async function testLeaderboardPlayers(levelUrl:string,limit=60){
    const endpoint=unchLevelEndpoint(levelUrl)
    if(!endpoint)throw Error('Unsupported test chart')
    const players=new Map<string,string>()
    for(let page=0;page<60&&players.size<Math.min(60,limit);page++){
        const url=new URL(endpoint.href+'/leaderboards/arcade_score_speed/records/list');url.searchParams.set('page',String(page))
        const response=await chartFetch(url);if(!response)throw Error('Test leaderboard unavailable')
        const data=await response.json<{pageCount:number;records:Record<string,unknown>[]}>()
        if(!Array.isArray(data.records)||!Number.isSafeInteger(data.pageCount))throw Error('Invalid test leaderboard')
        for(const row of data.records){if(liveLeaderboardSpeed(row)!==1)continue;const user=row.playerUser as Record<string,unknown>|undefined,handle=String(user?.handle??'');if(/^\d{1,20}$/.test(handle)&&!players.has(handle))players.set(handle,String(user?.title||user?.name||handle));if(players.size>=limit)break}
        if(page+1>=data.pageCount||!data.records.length)break
    }
    if(!players.size)throw Error('No eligible leaderboard players for this test chart')
    return Object.fromEntries(players)
}
export async function registeredQualificationLeaderboard(levelUrl:string,registeredHandles:string[],limit=4){
    const endpoint=unchLevelEndpoint(levelUrl)
    if(!endpoint)throw Error('Unsupported test chart')
    const players=new Map<string,string>(),registered=new Set(registeredHandles)
    for(let page=0;page<60&&players.size<Math.min(60,limit);page++){
        const url=new URL(endpoint.href+'/leaderboards/arcade_score_speed/records/list');url.searchParams.set('page',String(page))
        const response=await chartFetch(url);if(!response)throw Error('Test leaderboard unavailable')
        const data=await response.json<{pageCount:number;records:Record<string,unknown>[]}>()
        if(!Array.isArray(data.records)||!Number.isSafeInteger(data.pageCount))throw Error('Invalid test leaderboard')
        for(const row of data.records){if(liveLeaderboardSpeed(row)!==1)continue;const user=row.playerUser as Record<string,unknown>|undefined,handle=String(user?.handle??'');if(/^\d{1,20}$/.test(handle)&&registered.has(handle)&&!players.has(handle))players.set(handle,String(user?.title||user?.name||handle));if(players.size>=limit)break}
        if(page+1>=data.pageCount||!data.records.length)break
    }
    
    return [...players.keys()]
}
// Public leaderboard pages contain one retained score per player. Use the actual handle,
// never display names, and request only the matching player's replay data.
export async function scanUnchScore(song:Catalog,d:string,handle:string,startPage=0,assignedRating?:number,capture?:(record:ReplayCapture)=>void){
    const endpoint=unchLevelEndpoint(song[d+'LevelLink'])
    if(!endpoint)return {done:true,unsupported:true,score:null,nextPage:null}
    const leaderboard=endpoint.href+'/leaderboards/arcade_score_speed/records/'
    for(let page=startPage;page<startPage+4;page++){
        const url=new URL(leaderboard+'list');url.searchParams.set('page',String(page))
        const response=await chartFetch(url)
        if(!response)throw Error('Leaderboard unavailable.')
        const data=await response.json<{pageCount:number;records:Record<string,unknown>[]}>()
        if(!Array.isArray(data.records)||!Number.isSafeInteger(data.pageCount)||data.pageCount<0)throw Error('Unexpected leaderboard format.')
        const match=data.records.find(r=>String((r.playerUser as Record<string,unknown>|undefined)?.handle??'')===handle)
        if(match){
            const name=String(match.name||'')
            if(!/^[\w.-]{1,250}$/.test(name))throw Error('Invalid leaderboard record.')
            const detail=await chartFetch(new URL(leaderboard+encodeURIComponent(name)))
            if(!detail)throw Error('Replay unavailable.')
            const records=await detail.json<{replays?:Record<string,unknown>[]}>()
            const replay=records.replays?.find(r=>String((r.authorUser as Record<string,unknown>|undefined)?.handle??'')===handle&&String(r.name)===name)
            if(!replay)throw Error('Replay owner could not be verified.')
            const level=replay.level as Record<string,unknown>|undefined
            if(level?.name&&String(level.name)!==decodeURIComponent(endpoint.pathname.split('/').at(-1)!))throw Error('Replay belongs to another chart.')
            const raw=resourceUrl(replay.data,endpoint)
            if(!raw)throw Error('Replay data unavailable.')
            const {bytes,payload}=await replayPayload(new URL(raw))
            const speed=Number(String(match.value||'').match(/\|\s*(\d+(?:\.\d+)?)x\s*$/i)?.[1]||1)
            if(speed!==1)return {done:true,unsupported:false,score:null,nextPage:null}
            const score=scoreFromReplay(song,d,replay,payload,speed,assignedRating)
            if(!score)throw Error('Replay result is incomplete or unsupported.')
            const configuration=resourceUrl(replay.configuration,endpoint)
            if(configuration)try{
                const config=(await replayPayload(new URL(configuration))).payload
                Object.assign(score,replaySettings({uploadedReplay:{configuration:config}}))
            }catch{/* A missing optional configuration must not reject a valid result. */}
            capture?.({item:replay,base:endpoint,bytes})
            return {done:true,unsupported:false,score,nextPage:null}
        }
        if(page+1>=data.pageCount||!data.records.length)return {done:true,unsupported:false,score:null,nextPage:null}
    }
    return {done:false,unsupported:false,score:null,nextPage:startPage+4}
}

// Live shows are not ranked imports. The leaderboard links the exact replay to
// its player; statistics are optional and must never prevent playback.
export async function scanLiveLeaderboard(chart:{id:string;url:string;title?:string;jacketUrl?:string;difficulty?:string;rating?:number|null},handle:string,startPage=0,preparedRow?:Record<string,unknown>){
    const endpoint=unchLevelEndpoint(chart.url)
    if(!endpoint)return {unsupported:true,nextPage:null,replay:null}
    const leaderboard=endpoint.href+'/leaderboards/arcade_score_speed/records/'
    for(let page=startPage;page<startPage+4;page++){
        const url=new URL(leaderboard+'list');url.searchParams.set('page',String(page))
        const response=preparedRow?null:await chartFetch(url)
        if(!preparedRow&&!response)throw Error('Leaderboard unavailable.')
        const data=preparedRow?{pageCount:1,records:[preparedRow]}:await response!.json<{pageCount:number;records:Record<string,unknown>[]}>()
        if(!Array.isArray(data.records)||!Number.isSafeInteger(data.pageCount))throw Error('Unexpected leaderboard format.')
        const row=data.records.find(r=>String((r.playerUser as Record<string,unknown>|undefined)?.handle??'')===handle)
        if(row){
            const name=String(row.name||'')
            if(!/^[\w.-]{1,250}$/.test(name))throw Error('Invalid leaderboard record.')
            if(liveLeaderboardSpeed(row)!==1)return {unsupported:true,nextPage:null,replay:null}
            const detailUrl=new URL(leaderboard+encodeURIComponent(name));detailUrl.searchParams.set('levelbg','v3')
            const detail=await chartFetch(detailUrl)
            if(!detail)throw Error('Replay unavailable.')
            const records=await detail.json<{replays?:Record<string,unknown>[]}>()
            const items=records.replays??[]
            const item=items.find(r=>String(r.name)===name)||items.find(r=>String((r.authorUser as Record<string,unknown>|undefined)?.handle??'')===handle)||(items.length===1?items[0]:undefined)
            if(!item)throw Error('Replay unavailable.')
            const level=item.level as Record<string,unknown>|undefined
            const tags=Array.isArray(level?.tags)?level.tags.map(t=>String(t?.title??'').replace(/^#/,'').toUpperCase()):[]
            const d=Object.keys(importDifficulties).find(k=>importDifficulties[k]===String(chart.difficulty??'').toUpperCase())??Object.keys(importDifficulties).find(k=>tags.includes(importDifficulties[k]))
            const rating=Number(chart.rating)||Number(level?.rating)
            const speed=liveLeaderboardSpeed(row)
            const replayUrl='https://untitledcharts.com/replays/'+encodeURIComponent(String(item.name||name))
            let score:ImportScore|null=null;let bytes:Uint8Array=new Uint8Array()
            const raw=resourceUrl(item.data,endpoint)
            if(raw)try{
                const loaded=await replayPayload(new URL(raw));bytes=loaded.bytes
                if(d)score=scoreFromReplay({id:chart.id,displayTitle:chart.title,jacketUrl:chart.jacketUrl,[d+'LevelLink']:chart.url,[d+'PlayLevel']:Math.floor(rating)},d,item,loaded.payload,speed,rating)
            }catch{/* Optional score metadata may be unavailable, but the replay remains playable. */}
            const fallback:ImportScore={chart:'custom:'+chart.id,difficulty:d?importDifficulties[d]:'',source:'sonolus',playedAt:0,pp:0,replayUrl}
            return {unsupported:false,nextPage:null,replay:{handle,score:score??fallback,scoreUnavailable:!score,capture:{item,base:endpoint,bytes} as ReplayCapture}}
        }
        if(page+1>=data.pageCount||!data.records.length)return {unsupported:false,nextPage:null,replay:null}
    }
    return {unsupported:false,nextPage:startPage+4,replay:null}
}

// Verify leaderboard membership without downloading replay payloads.
export async function spotlightLeaderboardMember(link:string,handle:string):Promise<boolean>{
 const endpoint=unchLevelEndpoint(link);if(!endpoint)return false;
 for(let page=0;page<100;page++){
  const url=new URL(endpoint.href+'/leaderboards/arcade_score_speed/records/list');url.searchParams.set('page',String(page));
  const response=await chartFetch(url);if(!response)throw Error('Leaderboard unavailable');
  const data=await response.json<{pageCount:number;records:Record<string,unknown>[]}>();
  if(!Array.isArray(data.records)||!Number.isSafeInteger(data.pageCount))throw Error('Invalid leaderboard');
  if(data.records.some(r=>String((r.playerUser as Record<string,unknown>|undefined)?.handle??'')===handle))return true;
  if(page+1>=data.pageCount||!data.records.length)return false;
 }
 throw Error('Leaderboard verification limit reached');
}


// Read each leaderboard page once for all qualification players. Bound each
// invocation to ten pages; the next page can be requested independently.
export async function qualificationLeaderboardPage(levelUrl:string,handles:string[],startPage=0,limit=4){
    const endpoint=unchLevelEndpoint(levelUrl)
    const result=new Map<string,Record<string,unknown>>(),eligible=new Set(handles)
    if(!endpoint||!eligible.size)return {rows:result,nextPage:null}
    const count=Math.min(4,limit,eligible.size),stop=Math.min(60,startPage+10)
    for(let page=startPage;page<stop;page++){
        const url=new URL(endpoint.href+'/leaderboards/arcade_score_speed/records/list');url.searchParams.set('page',String(page))
        const response=await chartFetch(url,1)
        if(!response)throw Error('Leaderboard unavailable.')
        const data=await response.json<{pageCount:number;records:Record<string,unknown>[]}>()
        if(!Array.isArray(data.records)||!Number.isSafeInteger(data.pageCount)||data.pageCount<0)throw Error('Unexpected leaderboard format.')
        for(const row of data.records){
            const handle=String((row.playerUser as Record<string,unknown>|undefined)?.handle??'')
            if(eligible.has(handle)&&liveLeaderboardSpeed(row)===1&&!result.has(handle))result.set(handle,row)
            if(result.size>=count)return {rows:result,nextPage:null}
        }
        if(page+1>=data.pageCount||!data.records.length)return {rows:result,nextPage:null}
    }
    return {rows:result,nextPage:stop<60?stop:null}
}
