import {eligibleOption} from './qualification-options.ts'
import type {ChampionshipEdition,ChampionshipPlay} from './championship.ts'
import {createScpMatcher,isDefaultScpSpeed} from './scp-import.ts'
import {chartRating,importDifficulties} from './chart-ratings.ts'
import {personalScoreJudgements} from './personal-score.ts'

type Fields=Record<string,unknown>
export type QualificationAttempt={
    handle:string; displayName?:string; kind?:'leaderboard'; hash:string; submittedAt:number; playedAt:number; startedAt:number
    url:string; difficulty:string; level:number; rating:number; grade:string
    noteCount:number; perfect:number; great:number; good:number; miss:number; combo:number
}
function timestamp(value:unknown){
    const n=Number(value)
    return n<1e12?n*1000:n
}
function identity(raw:string){
    try{
        const u=new URL(raw.replace(/^sonolus:\/\//i,'https://'))
        if(u.protocol!=='https:'||u.port||u.username||u.password)return ''
        const name=/^\/(?:sonolus\/)?levels\/([\w.-]+)\/?$/.exec(u.pathname)?.[1]
        if(!name)return ''
        if(u.hostname==='untitledcharts.com')return 'custom:'+name
        if(!['sonolus.sbuga.com','sonolus.sekai.best'].includes(u.hostname))return ''
        const id=/^(?:sss|music|sekai-best)-(\d+)(?:-\d+){0,2}-(?:easy|normal|hard|expert|master|append)$/i.exec(name)?.[1]
        return id?'official:'+Number(id):''
    }catch{return ''}
}

export function qualificationAttempt(handle:string,hash:string,submittedAt:number,level:Fields,data:Fields,config:Fields,official:Fields[],custom:Fields[],matcher?:ReturnType<typeof createScpMatcher>):QualificationAttempt|null{
    const source=String(level.source),name=String(level.name),url=source+'/levels/'+name
    const names=config.optionNames,values=config.options
    if(!identity(url)||!Array.isArray(names)||!Array.isArray(values)||!isDefaultScpSpeed(names,values,level))return null
    if(!names.length||data.disqualified||data.autoPlay||data.isAutoPlay||data.practice)return null
    for(const [i,name] of names.entries()){
        if(!eligibleOption(name,values[i]))return null
        const key=String(name).toUpperCase().replace(/[^A-Z]/g,'')
        if(/^(?:RANDOM|RANDOMLANES?|LANERANDOM|RANDOMIZATION|RANDOMIZE|SHUFFLE|AUTOPLAY|AUTO|PRACTICE|PRACTICEMODE|DISABLETIMESCALE|IGNORETIMESCALE|ASSIST)$/.test(key)&&values[i]!==0)return null
    }
    const r=data.result as Fields
    if(!r||r.disqualified||!['allPerfect','fullCombo','pass','fail'].includes(String(r.grade)))return null
    for(const source of [config,data,r]){
        for(const key of ['speed','levelSpeed','additionalSpeed','speedMultiplier','skillMode','accuracyUp','lifeUp']){
            if(key in source&&!eligibleOption(key,source[key]))return null
        }
    }
    const playedAt=timestamp(data.saveTime??data.startTime),startedAt=timestamp(data.startTime??data.saveTime)
    if(!Number.isSafeInteger(playedAt)||!Number.isSafeInteger(startedAt)||startedAt>playedAt||playedAt>submittedAt)return null
    const noteCount=Number(r.totalCount)
    if(![r.totalCount,r.perfect,r.great,r.good,r.miss,r.combo].every(n=>Number.isSafeInteger(n)&&Number(n)>=0)||noteCount<1||noteCount>100000)return null
    const match=(matcher??createScpMatcher(official,custom))(source,name,noteCount)
    if(!match&&!url.startsWith('https://untitledcharts.com/levels/'))return null
    return {handle,hash,submittedAt,playedAt,startedAt,url,grade:String(r.grade),noteCount,
        difficulty:match?importDifficulties[match.d]!:'',level:match?Number(match.song[match.d+'PlayLevel']):0,
        rating:match?chartRating(match.song,match.d):0,perfect:Number(r.perfect),great:Number(r.great),good:Number(r.good),miss:Number(r.miss),combo:Number(r.combo)}
}

export function qualificationPlay(ed:ChampionshipEdition,a:QualificationAttempt):ChampionshipPlay|null{
    const period=ed.periods.qualification,start=Date.parse(period.startsAt),end=Date.parse(period.endsAt)
    const player=ed.participants.find(p=>p.handle===a.handle)
    if(!ed.active||!/^\d{1,24}$/.test(a.handle)||![a.startedAt,a.playedAt,a.submittedAt].every(t=>start<=t&&t<=end))return null
    const key=identity(a.url)
    if(!key)return null
    const q=ed.qualification
    for(const chart of [...q.A,...(q.enabled?q.B:[])]){
        if(!chart.url||!chart.id)continue
        const urls=[chart.url,...(chart.alternateUrls||[]),...(chart.alternateCharts||[]).map(c=>c.url)]
        if(!urls.some(url=>identity(url)===key))continue
        const variant=identity(chart.url)===key?chart:chart.alternateCharts?.find(c=>identity(c.url)===key)
        if(key.startsWith('custom:')&&variant?.noteCount&&variant.noteCount!==a.noteCount)return null
        const difficulty=a.difficulty||String(variant?.difficulty||'').toUpperCase()
        const rating=a.rating||Number(variant?.rating)
        if(!a.difficulty&&variant?.noteCount!==a.noteCount)return null
        const score=personalScoreJudgements({difficulty,rating,noteCount:a.noteCount},{...a})
        if(!score||!Number.isFinite(score.pp)||score.pp<0)return null
        return {id:'replay-'+a.handle+'-'+a.hash,group:'Q',endedAtUTC:new Date(a.playedAt).toISOString(),
            label:'Qualification',kind:a.kind||'replay',mode:'pp',chartId:chart.id,song:chart.title,jacketUrl:chart.jacketUrl,
            levelUrl:a.url,difficulty,rating:a.level||Number(variant?.rating)||rating,constant:rating,noteCount:a.noteCount,handle:a.handle,
            player:player?.displayName||a.displayName||a.handle,grade:a.grade,perfect:a.perfect,great:a.great,good:a.good,miss:a.miss,
            combo:a.combo,points:score.pp,rewindOf:'',rewindApplied:''}
    }
    return null
}
