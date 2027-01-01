import {hololiveConstant} from './hololive.ts'
import { judgmentConstant } from './sheets.ts'
import { calculatePP } from './pp.ts'

type Row=Record<string,unknown>
export const importDifficulties:Record<string,string>={ez:'EASY',nm:'NORMAL',hr:'HARD',ex:'EXPERT',ms:'MASTER',ap:'APPEND'}
export function normalizedLink(value:unknown){
    return String(value||'').trim().toLowerCase().replace(/\/+$|[?#].*$/g,'').replace(/\/sonolus\/levels\//,'/levels/').replace(/^(https?:\/\/sonolus\.sbuga\.com\/levels\/[^/]+-\d+)-\d+(-(easy|normal|hard|expert|master|append))$/,'$1$2')
}

export function chartRating(song:Row,d:string){
    const level=Number(song[d+'PlayLevel'])
    if(!(level>0&&level<=60))return NaN
    if(song.hololive==='true'){
        const stored=Number(song[d+'Ranked'])
        return stored>0&&Number.isFinite(stored)?stored:hololiveConstant(level)
    }
    if(d!=='ms'&&d!=='ap'&&d!=='hr'&&d!=='ex')return level
    const plus=/^(true|1)$/i.test(String(song[d+'IsPlus']))
    const tier=String(song[d+'Judgment_en']||song[d+'Judgement_en']||song[d+'Judgment']||'')
    return judgmentConstant(level,tier,d,plus)??level+(plus?0.5:0)
}

export function ratingIndex(official:Row[],custom:Row[]){
    type Entry={song:Row,kind:string,d:string,chart:string,rating:number,link:string}
    const links=new Map<string,Entry>(),ids=new Map<string,Entry>()
    for(const [kind,catalog] of [['official',official],['custom',custom]] as const){
        for(const song of catalog)for(const [d,diff] of Object.entries(importDifficulties)){
            const rating=chartRating(song,d)
            if(!Number.isFinite(rating))continue
            const chart=(kind==='custom'?'custom:':'')+String(song.id)
            const item={song,kind,d,chart,rating,link:normalizedLink(song[d+'LevelLink'])}
            ids.set(diff+'|'+chart,item)
            if(kind==='custom'&&song[d+'SourceId'])ids.set(diff+'|custom:'+String(song[d+'SourceId']),item)
            for(const field of ['LevelLink','LevelLinkSbuga']){
                const link=normalizedLink(song[d+field])
                if(link)links.set(diff+'|'+link,item)
            }
        }
    }
    const lookup=(key:unknown,difficulty:unknown)=>{
        const raw=String(key),diff=String(difficulty).toUpperCase(),prefix=diff+'|'
        const [host,...parts]=raw.split('::'),name=parts.join('::')
        const link=normalizedLink(name?host.replace(/\/+$/,'')+'/levels/'+name:raw)
        const found=ids.get(prefix+raw)||links.get(prefix+link)
        if(found)return found
        const m=link.match(/^https:\/\/(?:sonolus\.(?:sbuga\.com|sekai\.best)|sekairush\.com)\/levels\/(?:music|sss|sekai-rush)-(\d+)(?:-\d+){0,2}-([a-z]+)$/)
        if(m&&m[2].toUpperCase()===diff)return ids.get(prefix+Number(m[1]))
    }
    const normalizedTitle=(value:unknown)=>String(value??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')
    let titles:Map<string,Entry|null>|undefined
    // Build the title index lazily. Ambiguous songs with the same note count
    // are not guessed, and normal ID-based lookups incur no additional cost.
    function byTitle(title:unknown,difficulty:unknown,noteCount:unknown){
        if(!titles){
            titles=new Map()
            for(const item of ids.values()){
                const notes=Number(item.song[item.d+'TotalNoteCount']),diff=importDifficulties[item.d]
                if(!Number.isSafeInteger(notes)||notes<1)continue
                for(const name of new Set([item.song.displayTitle,item.song.title,item.song.title_jp,item.song.title_en,item.song.romanizedTitle,item.song.translatedTitle,item.song.titleEn,item.song.titleJa].map(normalizedTitle).filter(Boolean))){
                    const key=JSON.stringify([name,diff,notes]),prior=titles.get(key)
                    if(!titles.has(key))titles.set(key,item)
                    else if(prior&&(item.chart!==prior.chart||item.d!==prior.d))titles.set(key,null)
                }
            }
        }
        return titles.get(JSON.stringify([normalizedTitle(title),String(difficulty??'').toUpperCase().trim(),Number(noteCount)]))??undefined
    }
    return Object.assign(lookup,{byTitle})
}

export function revalue(row:Row,lookup:ReturnType<typeof ratingIndex>){
    const item=lookup(row.chart_key,row.difficulty)
    if(!item||['perfect','great','good','miss','combo','total_count'].some(k=>row[k]==null))return
    const {song,d,rating}=item,noteCount=Number(row.total_count)
    const [perfect,great,good,miss,combo]=['perfect','great','good','miss','combo'].map(k=>Number(row[k]))
    if(![perfect,great,good,miss,combo,noteCount].every(v=>Number.isSafeInteger(v)&&v>=0)||!noteCount||perfect+great+good+miss!==noteCount||combo>noteCount)return
    const result=calculatePP({rating,noteCount,perfect,great,good,bad:0,miss,combo,difficulty:String(row.difficulty)})
    return {base_constant:rating,rating:result.chartRating,pp:result.pp,chart_weight:result.chartWeight,arc:result.arc,aim:result.aim,skill:result.skill,play_level:Number(song[d+'PlayLevel']),judgment:String(song[d+'Judgment_en']||song[d+'Judgment']||'')||null,source:'judgment'}
}

// Personal scores must resolve to the canonical chart, even when a ranked
// match originally referenced a provider-specific URL.
export function catalogScore(item:ReturnType<ReturnType<typeof ratingIndex>>,score:Row){
    if(!item||score.chart!==item.chart||score.kind&&score.kind!==item.kind)return false
    const {song,d,kind,link}=item
    const notes=Number(song[d+'TotalNoteCount'])
    if(!Number.isSafeInteger(notes)||notes<1||Number(score.noteCount)!==notes||Number(score.speed??1)!==1)return false
    const source=normalizedLink(score.chartUrl)
    if(kind==='custom')return ['true','false'].includes(String(song[d+'RankedEligible']))&&/^https:\/\/untitledcharts\.com\/levels\/[\w.-]+$/.test(link)&&(!source||source===link)
    if(song.hololive==='true')return link==='https://sonolus.holodori.best/levels/holodori-'+item.chart+'-'+importDifficulties[d].toLowerCase()&&(!source||source===link)
    if(!/^\d+$/.test(item.chart))return false
    if(!source)return true
    const match=source.match(/^https:\/\/(?:sonolus\.(?:sbuga\.com|sekai\.best)|sekairush\.com)\/levels\/(?:music|sss|sekai-best|sekai-rush)-(\d+)(?:-\d+){0,2}-([a-z]+)$/)
    return !!match&&Number(match[1])===Number(item.chart)&&match[2].toUpperCase()===importDifficulties[d]
}

// XX! song IDs can change when a custom difficulty is regrouped. UnCh's
// level URL is the stable identity. Never remap by title or note count alone.
export function resolveCatalogScore(lookup:ReturnType<typeof ratingIndex>,score:Row){
    const direct=lookup(score.chart,score.difficulty)
    if(catalogScore(direct,score))return direct
    if(!String(score.chart??'').startsWith('custom:')||score.kind&&score.kind!=='custom')return undefined
    const source=normalizedLink(score.chartUrl)
    if(!/^https:\/\/untitledcharts\.com\/levels\/unch-[a-f0-9]{32}$/.test(source))return undefined
    const candidate=lookup(source,score.difficulty)
    if(!candidate||candidate.kind!=='custom'||candidate.link!==source)return undefined
    return catalogScore(candidate,{...score,chart:candidate.chart})?candidate:undefined
}
