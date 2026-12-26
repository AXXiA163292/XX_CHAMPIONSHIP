import {catalogScore, type ratingIndex} from './chart-ratings.ts'
import {personalScoreJudgements} from './personal-score.ts'
import {createScpScoreSaver} from './score-import.ts'

type Row=Record<string,unknown>
export async function importSheetsScores(bucket:R2Bucket,handle:string,rows:unknown[],lookup:ReturnType<typeof ratingIndex>,progress:(result:Row)=>Promise<void>=async()=>{}){
    const saver=createScpScoreSaver(bucket,handle,true)
    const result={total:rows.length,processed:0,added:0,updated:0,unchanged:0,rejected:0,reasons:[] as string[]}
    await progress(result)
    for(const raw of rows){
        const r=raw as Row
        let reason='Invalid row format'
        const score=()=> {
            if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.difficulty!=='string')return null
            if(r.speed!==1){reason='Playback speed must be 1.00x';return null}
            const keys=['noteCount','perfect','great','good','bad','miss','combo']
            if(!keys.every(k=>typeof r[k]==='number'&&Number.isSafeInteger(r[k])&&Number(r[k])>=0)){reason='Missing or invalid judgement counts';return null}
            const hasId=typeof r.chart==='string'&&Boolean(r.chart.trim()),item=hasId?lookup(r.chart,r.difficulty):lookup.byTitle(r.title,r.difficulty,r.noteCount)
            if(!item){reason=hasId?'Chart or difficulty not found':'No unique song match for '+String(r.title??'').slice(0,200)+' · '+r.difficulty+' · '+r.noteCount+' notes';return null}
            if(!catalogScore(item,hasId?r:{...r,chart:item.chart})){reason=Number(r.noteCount)!==Number(item.song[item.d+'TotalNoteCount'])?'Chart note count mismatch (expected '+item.song[item.d+'TotalNoteCount']+')':'Chart identity or ranked eligibility mismatch';return null}
            const {song,d,kind,chart,rating,link}=item
            const playedAt=Number(r.playedAt)
            if(!Number.isSafeInteger(playedAt)||playedAt<0||playedAt>Date.now()+60000){reason='Invalid replay timestamp';return null}
            const noteCount=Number(r.noteCount),difficulty=String(r.difficulty)
            const values=personalScoreJudgements({rating,noteCount,difficulty},r)
            if(!values){reason='Judgements or combo do not match note count';return null}
            return {chart,kind,chartUrl:kind==='custom'?link:undefined,difficulty,title:String(song.displayTitle||chart),jacketUrl:String(song.jacketUrl||''),level:Number(song[d+'PlayLevel']),rating,noteCount,...values,playedAt,speed:1,source:'sheets',comment:String(r.comment||'').slice(0,1000)}
        }
        const parsed=score()
        if(!parsed){result.rejected++;result.reasons.push('Row '+String(r?.row??result.processed+1)+': '+reason)}
        else result[await saver.save(parsed)]++
        result.processed++
        if(result.processed%5===0)await progress(result)
    }
    await saver.finalize()
    await progress(result)
    return result
}
