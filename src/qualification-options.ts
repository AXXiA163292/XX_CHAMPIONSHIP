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
// These exact, content-addressed Next RUSH configurations were checked against
// the qualification setlist. A new revision must resolve its own option indices.
const known=new Map<string,Lock[]>([
    ['https://untitledcharts.com/sonolus/repository/b3b2f31f29eb7039b5b9d9bccd239ea4e820135a',
        [{index:0,value:1},{index:47,value:0},{index:50,value:0}]],
    ['https://sonolus.sbuga.com/sonolus/repository/7f9012e72b7998b42b7f2c8169dad79d5d2079c2',
        [{index:0,value:1},{index:48,value:0},{index:51,value:0}]],
    ['https://sonolus.sbuga.com/sonolus/repository/c0f80ec8927b9711528f9ab6a104d1811d3dfce2',
        [{index:0,value:1},{index:48,value:0},{index:51,value:0}]],
])
const cached=new Map<string,Lock[]>()
export async function levelLocks(configuration:unknown,base:URL){
    const link=resourceUrl(configuration,base)
    if(!link)return null
    const hit=known.get(link)??cached.get(link)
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
