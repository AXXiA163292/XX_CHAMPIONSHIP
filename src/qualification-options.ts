import { limitedBytes } from './score-import.ts'
import { chartFetch, resourceUrl } from './songs.ts'

type Option = {name:string;def?:number}
type Lock = {index:number;value:number}
const keyOf=(name:string)=>name.toUpperCase().replace(/[^A-Z]/g,'')

// Next RUSH Skill Mode: 0 level default, 1 score, 2 life, 3 accuracy.
// Score Mode is a separate points formula. Note speed is visual only.
function fixedValue(key:string) {
    if (/^(SPEED|LEVELSPEED|ADDITIONALSPEED|SPEEDMULTIPLIER|TIMESCALE|TIMESCALEMULTIPLIER)$/.test(key)) return 1
    if (/^(DISABLETIMESCALE|IGNORETIMESCALE|ACCURACYUP|LIFEUP)$/.test(key)) return 0
    return undefined
}

export function eligibleOption(name:unknown,value:unknown) {
    if(typeof name!=='string'||!Number.isFinite(value))return false
    const key=keyOf(name)
    if(key==='SKILLMODE')return value===0||value===1
    const fixed=fixedValue(key)
    return fixed===undefined||value===fixed
}

export function qualificationLocks(options:Option[]):Lock[]|null {
    if(!Array.isArray(options)||options.filter(o=>o?.name==='#SPEED').length!==1)return null
    const locks:Lock[]=[]
    for(const [index,option] of options.entries()){
        if(typeof option?.name!=='string')return null
        const key=keyOf(option.name)
        const value=key==='SKILLMODE'?0:fixedValue(key)
        if(value!==undefined)locks.push({index,value})
    }
    return locks
}

// Sonolus uses option indices, which differ by engine and revision.
const cached=new Map<string,Lock[]>()
export async function levelLocks(configuration:unknown,base:URL){
    const link=resourceUrl(configuration,base)
    if(!link)return null
    const hit=cached.get(link)
    if(hit)return hit
    const response=await chartFetch(new URL(link))
    if(!response?.body)return null
    let bytes=await limitedBytes(response.body,1024*1024)
    if(bytes[0]===31&&bytes[1]===139)
        bytes=await limitedBytes(new Response(bytes).body!.pipeThrough(new DecompressionStream('gzip')),4*1024*1024)
    const locks=qualificationLocks(JSON.parse(new TextDecoder().decode(bytes)).options)
    if(locks&&/\b[a-f0-9]{40,64}\b/i.test(link)){
        if(cached.size>=64)cached.clear()
        cached.set(link,locks)
    }
    return locks
}
