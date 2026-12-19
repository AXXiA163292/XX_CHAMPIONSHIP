import { normalizedLink, importDifficulties } from './score-import.ts'
type Row=Record<string,unknown>
export function matchScpReplay(source:string,name:string,official:Row[],custom:Row[],noteCount:number){
    let u:URL
    try{u=new URL(source)}catch{return null}
    if(u.protocol!=='https:'||u.port||u.username||u.password||!['','/','/sonolus','/sonolus/'].includes(u.pathname)||u.search||u.hash||! /^[\w.-]{1,200}$/.test(name))return null
    const link=normalizedLink(u.origin+'/levels/'+name)
    if(u.hostname==='untitledcharts.com'){
        for(const song of custom)for(const d of Object.keys(importDifficulties)){
            if(normalizedLink(song[d+'LevelLink'])===link&&Number(song[d+'TotalNoteCount'])===noteCount&&String(song[d+'RankedEligible'])==='true')return {song,d,kind:'custom',link}
        }
        return null
    }
    const hosts:Record<string,RegExp>={'sekairush.com':/^sekai-rush-(\d+)(?:-\d+){0,2}-(easy|normal|hard|expert|master|append)$/i,'sonolus.sbuga.com':/^(?:sss|music)-(\d+)(?:-\d+){0,2}-(easy|normal|hard|expert|master|append)$/i,'sonolus.sekai.best':/^music-(\d+)(?:-\d+){0,2}-(easy|normal|hard|expert|master|append)$/i}
    const match=hosts[u.hostname]?.exec(name)
    if(!match)return null
    const d=Object.keys(importDifficulties).find(k=>importDifficulties[k]===match[2].toUpperCase())
    if(!d)return null
    const song=official.find(s=>Number(s.id)===Number(match[1])&&Number(s[d+'TotalNoteCount'])===noteCount&&Number(s[d+'PlayLevel'])>0)
    return song?{song,d,kind:'official',link}:null
}
export function isDefaultScpSpeed(names:unknown,options:unknown){
    return Array.isArray(names)&&Array.isArray(options)&&names.length===options.length&&names.filter(n=>n==='#SPEED').length===1&&options[names.indexOf('#SPEED')]===1
}
