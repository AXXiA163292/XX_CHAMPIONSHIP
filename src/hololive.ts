import {metricFields,type Measurements} from './chart-metadata.ts'

const judgmentOffsets:Record<string,number>={'top+':1.4,top:0.8,high:0.4,unclear:0.2,appropriate:0,lower:-0.4,'lastplace':-0.8,'lowest-':-1.5}
const modes={ez:'easy',nm:'normal',hr:'hard',ex:'expert'}
export function hololiveConstant(level:number,override?:unknown){
    const base=Math.round(level*(1.04+((level-23)/22)**2)*10)/10
    const judgment=String(override??'').toLowerCase().replace(/\s+/g,'').replace(/−/g,'-')
    return Math.round((base+(judgmentOffsets[judgment]??0))*10)/10
}
export function hololiveRows(rows:string[][],judgments:string[][]=[]){
    const [header,...body]=rows
    if(!header?.includes('displayTitle')||!header.includes('exLevelLink'))return []
    const objects=(keys:string[],data:string[][])=>data.map(row=>Object.fromEntries(keys.map((k,i)=>[k,row[i]?.trim()||''])))
    const overrides=new Map<string,string>()
    const [keys,...values]=judgments
    if(keys?.includes('id'))for(const row of objects(keys,values)){
        for(const [d,mode] of Object.entries(modes)){
            const value=Object.entries(row).find(([key])=>key.toLowerCase()===d+'judgment')?.[1]||([d,mode].includes(row.difficulty?.toLowerCase())?row.judgment:'')
            if(value&&Object.hasOwn(judgmentOffsets,value.toLowerCase().replace(/\s+/g,'').replace(/−/g,'-')))overrides.set(row.id+'/'+d,value)
        }
    }
    const seen=new Set<string>()
    return objects(header,body).map(s=>{
        if(!/^m\d{4,}$/.test(s.id)||!s.displayTitle||s.id===s.displayTitle||seen.has(s.id))throw Error('Invalid Hololive song '+s.id)
        seen.add(s.id)
        s.hololive='true'
        for(const key of ['chorusStart','chorusEnd'])s[key]=(s[key]||'').replace(',','.')
        s.releasedAt=s.releaseDate
        s.bpm=s.exBpmMin===s.exBpmMax?s.exBpmMin:s.exBpmMin+'–'+s.exBpmMax
        for(const [d,mode] of Object.entries(modes)){
            const level=Number(s[d+'PlayLevel']),count=Number((s[d+'TotalNoteCount']||'').replace(/[\s,]/g,''))
            if(!(level>0&&level<=60&&Number.isSafeInteger(count)&&count>=0)||s[d+'LevelLink']!=='https://sonolus.holodori.best/levels/holodori-'+s.id+'-'+mode)throw Error('Invalid Hololive chart '+s.id+'/'+mode)
            if(!count){s[d+'RankedEligible']='false';continue}
            s[d+'TotalNoteCount']=String(count)
            const rating=overrides.get(s.id+'/'+d)
            if(rating)s[d+'Judgment_en']=rating+'**'
            s[d+'Ranked']=String(hololiveConstant(level,rating))
            s[d+'RankedEligible']='true'
        }
        return s
    })
}
export function attachHololiveMetrics(song:Record<string,string>,table:Record<string,Measurements>){
    for(const d of Object.keys(modes)){
        if(!song[d+'TotalNoteCount'])continue
        const stats:Measurements={}
        for(const k of metricFields){
            const raw=song[k==='songSeconds'?k:d+k[0].toUpperCase()+k.slice(1)]
            if(!raw)continue
            const value=Number(raw.replace(',','.'))
            if(Number.isFinite(value))stats[k]=value
        }
        table[song.id+'/'+d]=stats
        song[d+'Measurements']=JSON.stringify(stats)
    }
}
