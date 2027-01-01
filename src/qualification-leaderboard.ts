import type {ChampionshipEdition} from './championship.ts'
import {qualificationAttempt,qualificationPlay,type QualificationAttempt} from './qualification-replay.ts'
import {chartFetch,resourceUrl} from './songs.ts'
import {decodeReplayPayload,limitedBytes,liveLeaderboardSpeed} from './score-import.ts'
import {unchChartId} from './custom-editor-fields.ts'

type Fields=Record<string,unknown>
type LeaderRow={name:string;playerUser?:{handle:string;title?:string};value:string}
type Resource={hash:string;url:string}
type Replay={name:string;authorUser?:{handle:string};level:Fields;data:Resource;configuration:Resource}
export type ScanState={chart:number;page:number;offset:number;checked:Record<string,number>}
const hour=3600000
const empty=():ScanState=>({chart:0,page:0,offset:0,checked:{}})

async function payload(item:Resource,base:URL){
    const link=resourceUrl(item,base)
    if(!link||!['cdn.untitledcharts.com','untitledcharts.com'].includes(new URL(link).hostname))throw Error('Missing replay file')
    const response=await chartFetch(new URL(link))
    if(!response?.body)throw Error('Unavailable replay file')
    const bytes=await limitedBytes(response.body,16*1024*1024)
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
    if(hash!==item.hash)throw Error('Replay file changed')
    return {body:await decodeReplayPayload(bytes),modified:Date.parse(response.headers.get('Last-Modified')||'')}
}

async function verifiedPlay(edition:ChampionshipEdition,base:string,name:string,row:LeaderRow,catalog:()=>Promise<Fields[]>){
    const handle=String(row.playerUser?.handle||'')
    const url=new URL(base+row.name)
    const response=await chartFetch(url)
    if(!response)throw Error('Leaderboard record unavailable')
    const {replays}=await response.json<{replays?:Replay[]}>()
    const replay=replays?.find(r=>r.name===row.name&&String(r.authorUser?.handle)===handle&&r.level?.name===name&&r.level?.source==='https://untitledcharts.com')
    if(!replay)return null
    if(edition.rounds.some(r=>r.id==='replay-'+handle+'-'+replay.data.hash))return null
    const game=await payload(replay.data,url)
    // The CDN timestamp is independent of the player's clock. Never backdate a
    // post-deadline discovery using just the play time inside the replay.
    const now=Date.now(),end=Date.parse(edition.periods.qualification.endsAt)
    const submittedAt=Number.isFinite(game.modified)?Math.min(now,game.modified+999):now
    if(submittedAt>end||submittedAt<Date.parse(edition.periods.qualification.startsAt))return null
    const config=await payload(replay.configuration,url)
    const attempt=qualificationAttempt(handle,replay.data.hash,submittedAt,replay.level,game.body,config.body,[],await catalog())
    if(!attempt||!qualificationPlay(edition,attempt))return null
    attempt.displayName=String(row.playerUser?.title||handle).trim().slice(0,100)
    attempt.kind='leaderboard'
    return attempt
}

export function leaderboardLevels(edition:ChampionshipEdition){
    const q=edition.qualification
    const urls=[...q.A,...(q.enabled?q.B:[])].flatMap(c=>c.url?[c.url,...(c.alternateUrls||[]),...(c.alternateCharts||[]).map(a=>a.url)]:[])
    return [...new Set(urls.map(unchChartId).filter(Boolean).map(id=>'UnCh-'+id))]
}

// Advance through every page, including players who have never signed in to XX!.
// Save the cursor only after the championship write succeeds.
export async function scanLeaderboard(edition:ChampionshipEdition,loadCatalog:()=>Promise<Fields[]>,previous?:ScanState){
    const names=leaderboardLevels(edition),attempts:QualificationAttempt[]=[]
    let data:Promise<Fields[]>|undefined
    const catalog=()=>data??=loadCatalog()
    const state=previous?structuredClone(previous):empty()
    const now=Date.now()
    const cutoff=now-6*hour
    state.checked=Object.fromEntries(Object.entries(state.checked).filter(([,at])=>at>cutoff).slice(-2000))
    let pages=0,records=0,errors=0
    const advance=()=>{state.chart=(state.chart+1)%names.length;state.page=state.offset=0}
    const visited=new Set<string>()
    while(names.length&&pages<10&&records<6){
        const name=names[state.chart%names.length]!,key=name+':'+state.page
        if(visited.has(key))break
        visited.add(key)
        const base='https://untitledcharts.com/sonolus/levels/'+name+'/leaderboards/arcade_score_speed/records/'
        pages++
        try{
            const response=await chartFetch(new URL(base+'list?page='+state.page))
            if(!response)throw Error('Leaderboard unavailable')
            const page=await response.json<{pageCount:number;records:LeaderRow[]}>()
            if(!Number.isSafeInteger(page.pageCount)||!Array.isArray(page.records))throw Error('Invalid leaderboard')
            while(state.offset<page.records.length&&records<6){
                const row=page.records[state.offset++]!
                const handle=String(row.playerUser?.handle||'')
                if(!/^\d{1,24}$/.test(handle)||!/^[-\w.]{1,250}$/.test(row.name)||!row.name.startsWith(name+'-')||liveLeaderboardSpeed(row)!==1)continue
                const fingerprint=JSON.stringify([row.name,handle,row.value])
                if(state.checked[fingerprint])continue
                records++
                try{
                    const attempt=await verifiedPlay(edition,base,name,row,catalog)
                    if(attempt)attempts.push(attempt)
                    state.checked[fingerprint]=now
                }catch{errors++}
            }
            if(state.offset<page.records.length)break
            if(page.records.length&&state.page+1<page.pageCount){state.page++;state.offset=0}
            else advance()
        }catch{errors++;advance()}
    }
    return {attempts,state,pages,records,errors}
}
