// Championship chart IDs can refer to an existing custom song, without changing
// the underlying sheet row or release eligibility of that individual chart.
export function customSongGroupId(id:string):string {
    return /^X[A-Z0-9]+_(\d+)$/i.exec(id)?.[1]||id
}
export function linkedCustomSong(id:string):boolean {
    return customSongGroupId(id)!==id
}
const difficultyModes=['ez','nm','hr','ex','ms','ap']
type SongFields=Record<string,string|number>
export function mergeLinkedCustomSong<T extends SongFields>(base:T,extra:SongFields):T {
    const source=String(extra.id),result={...base} as T
    const fields:SongFields=result
    for(const d of difficultyModes){
        if(!Number(extra[d+'PlayLevel'])||Number(fields[d+'PlayLevel']))continue
        for(const [k,v] of Object.entries(extra))if(k.startsWith(d)&&/[A-Z]/.test(k[2]||''))fields[k]=v
        fields[d+'SourceId']=source
    }
    for(const [k,v] of Object.entries(extra)){
        if(k==='id'||k==='row'||difficultyModes.some(d=>k.startsWith(d)&&/[A-Z]/.test(k[2]||'')))continue
        if(!fields[k]&&v)fields[k]=v
    }
    return result
}
export function mergeCustomSongIndex<T extends SongFields>(regular:T[],overlays:Iterable<SongFields>):SongFields[]{
    const entries=new Map<string,SongFields>(regular.filter(s=>!linkedCustomSong(String(s.id))).map(s=>[String(s.id),s]))
    const linked:SongFields[]=[]
    for(const extra of overlays){
        const id=String(extra.id)
        if(linkedCustomSong(id))linked.push(extra)
        else entries.set(id,extra)
    }
    for(const extra of linked){
        const id=customSongGroupId(String(extra.id))
        const base:SongFields=entries.get(id)||{id,row:extra.row||'2'}
        const merged=mergeLinkedCustomSong(base,extra)
        if(merged.displayTitle)entries.set(id,merged)
    }
    return [...entries.values()]
}
