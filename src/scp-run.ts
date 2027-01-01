import {chartRating} from './chart-ratings.ts'
import { openScp, createScpMatcher, isDefaultScpSpeed } from './scp-import.ts'
import { createScpScoreSaver, importDifficulties } from './score-import.ts'
import { personalScoreJudgements } from './personal-score.ts'

type Row=Record<string,unknown>
type Counts={added:number;updated:number;unchanged:number;rejected:number;reasons:string[]}
type Progress={processed:number;total:number;added:number;updated:number;unchanged:number;rejected:number;confirmed?:boolean;reasons?:string[]}
export async function importScpScores(bytes:Uint8Array,unlimited:boolean,official:Row[],custom:Row[],bucket:R2Bucket,handle:string,progress:(value:Progress)=>Promise<void>=async()=>{}){
    const archive=await openScp(bytes,unlimited)
    return importReplayEntries(archive,official,custom,bucket,handle,progress,bytes.length)
}
type ReplayEntries={items:any[],configuration:(item:any)=>Promise<any>,data:(item:any)=>Promise<any>}
export async function importReplayEntries(archive:ReplayEntries,official:Row[],custom:Row[],bucket:R2Bucket,handle:string,progress:(value:Progress)=>Promise<void>=async()=>{},size=0){
    const session=createReplayImportSession(official,custom,bucket,handle)
    const result=await session.importEntries(archive,progress,size)
    await session.finalize()
    return result
}

export function createReplayImportSession(official:Row[],custom:Row[],bucket:R2Bucket,handle:string){
    const matchReplay=createScpMatcher(official,custom),saver=createScpScoreSaver(bucket,handle)
    return {
        importEntries:(archive:ReplayEntries,progress:(value:Progress)=>Promise<void>=async()=>{},size=0)=>
            processEntries(archive,handle,matchReplay,saver,progress,size),
        finalize:saver.finalize
    }
}

async function processEntries(archive:ReplayEntries,handle:string,matchReplay:ReturnType<typeof createScpMatcher>,saver:ReturnType<typeof createScpScoreSaver>,progress:(value:Progress)=>Promise<void>,size:number){
    const allowedHandles=new Set(['283420','507650'].includes(String(handle))?['283420','507650']:[String(handle)])
    const counts:Counts={added:0,updated:0,unchanged:0,rejected:0,reasons:[]}
    let processed=0
    type Score=Parameters<typeof saver.save>[0]
    const pending:{score:Score;index:number;label:string}[]=[]
    const reasons:{index:number;message:string}[]=[]
    const orderedReasons=()=>[...reasons].sort((a,b)=>a.index-b.index).map(entry=>entry.message)
    const report=()=>progress({processed,total:archive.items.length,added:counts.added,updated:counts.updated,unchanged:counts.unchanged,rejected:counts.rejected,confirmed:pending.length===0,...(pending.length===0?{reasons:orderedReasons()}: {})})
    await report()
    const reject=(index:number,label:string,reason:string)=>{counts.rejected++;reasons.push({index,message:label+': '+reason});processed++}
    const flush=async()=>{
        if(!pending.length)return
        // Different charts can write in parallel, but attempts of the same chart must
        // retain archive order to preserve exact added/updated/unchanged semantics.
        const groups=new Map<string,typeof pending>()
        for(const entry of pending){
            const key=JSON.stringify([entry.score.chart,entry.score.difficulty])
            let group=groups.get(key);if(!group)groups.set(key,group=[])
            group.push(entry)
        }
        const settled=await Promise.allSettled([...groups.values()].map(async group=>{
            for(const {score,index,label} of group){
                const saved=await saver.save(score);counts[saved]++;processed++
            }
        }))
        if(settled.some(result=>result.status==='rejected'))throw Object.assign(Error('Score storage unavailable. Retry the unconfirmed replays.'),{retryable:true})
        pending.length=0
        await report()
    }
    const batchSize=size>=64*1024*1024?2:4
    const parseReplay=async(replay:any,index:number):Promise<{score:Score;index:number;label:string}|undefined>=>{
        const label=String(replay?.title||replay?.name||'Replay '+(index+1))
        try{
            const structured=replay?.authorUser?.handle
            const legacy=typeof replay?.author==='string'?/#(\d+)$/.exec(replay.author)?.[1]:undefined
            const owner=structured==null||structured===''?legacy:String(structured)
            if((owner!==undefined&&!allowedHandles.has(owner))||(legacy!==undefined&&!allowedHandles.has(legacy))){reject(index,label,'Replay author handle does not match signed-in account');return}
            const source=String(replay?.level?.source||''),name=String(replay?.level?.name||'')
            if(!['https://sonolus.holodori.best','https://untitledcharts.com','https://sekairush.com','https://sonolus.sbuga.com','https://sonolus.sekai.best'].some(host=>source.replace(/\/(?:sonolus\/?)?$/,'')===host)){
                reject(index,label,'Unsupported replay server: '+(source||'missing source'));return
            }
            if(!matchReplay(source,name)){reject(index,label,'Chart unavailable, unsupported or not ranked eligible: '+name);return}
            const configuration=await archive.configuration(replay)
            if(!isDefaultScpSpeed(configuration?.optionNames,configuration?.options,replay.level)){reject(index,label,'Playback speed must be 1.00x');return}
            const data=await archive.data(replay),r=data?.result,nc=Number(r?.totalCount)
            if(!r||!Number.isSafeInteger(nc)||nc<1||nc>100000||![r.perfect,r.great,r.good,r.miss,r.combo].every(n=>Number.isSafeInteger(n)&&n>=0)||r.perfect+r.great+r.good+r.miss!==nc||r.combo>nc){
                const judged=Number(r?.perfect)+Number(r?.great)+Number(r?.good)+Number(r?.miss)
                reject(index,label,r&&judged<nc?'Incomplete attempt ('+judged+'/'+nc+' judged notes)':'Invalid judgement counts');return
            }
            const match=matchReplay(source,name,nc)
            if(!match){reject(index,label,matchReplay(source,name)?'Chart note count mismatch ('+nc+' replay notes)':'Chart unavailable, unsupported or not ranked eligible: '+name);return}
            const {song,d,kind,link}=match,difficulty=importDifficulties[d],rating=chartRating(song,d),timestamp=Number(data.saveTime??data.startTime),playedAt=timestamp<1e12?timestamp*1000:timestamp
            if(!Number.isFinite(rating)||rating<=0||rating>60){reject(index,label,'Invalid chart rating: '+rating);return}
            if(!Number.isFinite(playedAt)||playedAt<Date.UTC(2000,0,1)||playedAt>Date.now()+60000){reject(index,label,'Invalid replay timestamp');return}
            const result=personalScoreJudgements({rating,noteCount:nc,difficulty},{perfect:r.perfect,great:r.great,good:r.good,bad:0,miss:r.miss,combo:r.combo})
            if(!result){reject(index,label,'Invalid score judgements or combo');return}
            const score={chart:(kind==='custom'?'custom:':'')+String(song.id),kind,chartUrl:link,difficulty,title:String(song.displayTitle||''),jacketUrl:String(song.jacketUrl||''),level:Number(song[d+'PlayLevel']),rating,noteCount:nc,perfect:r.perfect,great:r.great,good:r.good,bad:0,miss:r.miss,combo:r.combo,pp:result.pp,playedAt,speed:1,source:'scp',comment:'',uploadedReplay:{data,configuration}}
            return {score,index,label}
        }catch(error){reject(index,label,'Invalid replay resource: '+(error instanceof Error?error.message:'Unknown error'))}
    }
    for(let offset=0;offset<archive.items.length;offset+=batchSize){
        const parsed=await Promise.all(archive.items.slice(offset,offset+batchSize).map((replay,i)=>parseReplay(replay,offset+i)))
        for(const entry of parsed)if(entry)pending.push(entry)
        if(pending.length)await flush()
        else await report()
    }
    await flush()
    await report()
    counts.reasons=orderedReasons()
    return counts
}
