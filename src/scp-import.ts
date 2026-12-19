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
export function isDefaultScpSpeed(names:unknown,options:unknown,level?:Row){
    if(!Array.isArray(options))return false
    if(Array.isArray(names)&&names.length)return names.length===options.length&&names.filter(n=>n==='#SPEED').length===1&&options[names.indexOf('#SPEED')]===1
    const engine=level?.engine as Row|undefined
    return level?.source==='https://untitledcharts.com'&&engine?.name==='NextRUSH_P'&&engine.version===13&&[25,43].includes(options.length)&&options[0]===1
}

async function inflateBounded(bytes:Uint8Array,format:'gzip'|'deflate-raw',limit:number){
    const reader=new Response(bytes).body!.pipeThrough(new DecompressionStream(format)).getReader()
    const chunks:Uint8Array[]=[];let size=0
    try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit)throw Error('SCP resource too large');chunks.push(value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
    const out=new Uint8Array(size);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length}return out
}
export async function* readScp(bytes:Uint8Array,unlimited=false){
    if((!unlimited&&bytes.length>32*1024*1024)||bytes.length<22)throw Error('Invalid SCP size')
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=(p:number)=>view.getUint16(p,true),u32=(p:number)=>view.getUint32(p,true)
    let end=bytes.length-22
    while(end>=Math.max(0,bytes.length-65557)&&u32(end)!==0x06054b50)end--
    if(end<0||u32(end)!==0x06054b50||u16(end+4)||u16(end+6))throw Error('Invalid SCP archive')
    const count=u16(end+10),entries=new Map<string,{offset:number;size:number;method:number;raw:number}>()
    let p=u32(end+16)
    for(let i=0;i<count;i++){
        if(p+46>end||u32(p)!==0x02014b50)throw Error('Invalid SCP directory')
        const n=u16(p+28),extra=u16(p+30),comment=u16(p+32),name=new TextDecoder().decode(bytes.subarray(p+46,p+46+n)),offset=u32(p+42)
        if(entries.has(name)||u16(p+8)&1)throw Error('Unsupported SCP entry')
        entries.set(name,{offset,size:u32(p+20),raw:u32(p+24),method:u16(p+10)})
        p+=46+n+extra+comment
    }
    async function read(name:string){
        const e=entries.get(name);if(!e||e.raw>16*1024*1024||e.offset+30>bytes.length||u32(e.offset)!==0x04034b50)throw Error('Missing or invalid SCP resource')
        const start=e.offset+30+u16(e.offset+26)+u16(e.offset+28)
        if(start+e.size>bytes.length)throw Error('Truncated SCP resource')
        let data=bytes.slice(start,start+e.size)
        if(e.method===8)data=await inflateBounded(data,'deflate-raw',16*1024*1024)
        else if(e.method!==0)throw Error('Unsupported SCP compression')
        if(data.length!==e.raw)throw Error('Invalid SCP resource length')
        if(data[0]===31&&data[1]===139)data=await inflateBounded(data,'gzip',16*1024*1024)
        return JSON.parse(new TextDecoder().decode(data))
    }
    const list=await read('sonolus/replays/list')
    if(!Array.isArray(list.items))throw Error('Invalid SCP replay list')
    for(const replay of list.items){
        const resource=(r:any)=>{if(!/^[a-f0-9]{40}$/i.test(String(r?.hash))||r.url!=='/sonolus/repository/'+r.hash)throw Error('Invalid SCP resource reference');return 'sonolus/repository/'+r.hash}
        const data=await read(resource(replay.data)),configuration=await read(resource(replay.configuration))
        yield {replay,data,configuration}
    }
}
