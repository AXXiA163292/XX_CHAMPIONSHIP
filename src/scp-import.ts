import { normalizedLink, importDifficulties } from './score-import.ts'
type Row=Record<string,unknown>
export function createScpMatcher(official:Row[],custom:Row[]){
    const customIndex=new Map<string,Map<number,{song:Row,d:string}|null>>(),officialIndex=new Map<string,{song:Row,d:string}>()
    for(const song of custom)for(const d of Object.keys(importDifficulties)){
        const link=normalizedLink(song[d+'LevelLink']),nc=Number(song[d+'TotalNoteCount'])
        if(!(Number(song[d+'PlayLevel'])>0)||!Number.isSafeInteger(nc)||nc<=0||!link||!['true','false'].includes(String(song[d+'RankedEligible'])))continue
        let counts=customIndex.get(link);if(!counts)customIndex.set(link,counts=new Map())
        if(!counts.has(nc))counts.set(nc,{song,d})
        else {const prior=counts.get(nc);if(prior&&(String(prior.song.id)!==String(song.id)||prior.d!==d))counts.set(nc,null)}
    }
    const hololive=new Map<string,{song:Row,d:string}>()
    const officialCharts=new Map<string,{song:Row,d:string}>()
    for(const song of official)for(const d of Object.keys(importDifficulties)){
        if(song.hololive==='true'&&/^m\d{4,}$/.test(String(song.id))&&Number(song[d+'PlayLevel'])>0&&Number(song[d+'TotalNoteCount'])>0){
            const name='holodori-'+song.id+'-'+importDifficulties[d].toLowerCase()
            if(song[d+'LevelLink']==='https://sonolus.holodori.best/levels/'+name)hololive.set(name,{song,d})
        }
        if(!/^\d+$/.test(String(song.id))||!(Number(song[d+'PlayLevel'])>0)||!(Number(song[d+'TotalNoteCount'])>0))continue
        const base=Number(song.id)+':'+d,key=base+':'+Number(song[d+'TotalNoteCount'])
        if(!officialCharts.has(base))officialCharts.set(base,{song,d})
        if(!officialIndex.has(key))officialIndex.set(key,{song,d})
    }
    return function match(source:string,name:string,noteCount?:number){
    let u:URL
    try{u=new URL(source)}catch{return null}
    if(u.protocol!=='https:'||u.port||u.username||u.password||!['','/','/sonolus','/sonolus/'].includes(u.pathname)||u.search||u.hash||! /^[\w.-]{1,200}$/.test(name))return null
    const replayLink=u.origin+'/levels/'+name,link=normalizedLink(replayLink)
    if(u.hostname==='sonolus.holodori.best'){
        const entry=hololive.get(name)
        return entry&&(noteCount===undefined||Number(entry.song[entry.d+'TotalNoteCount'])===noteCount)?{...entry,kind:'official',link:replayLink}:null
    }
    if(u.hostname==='untitledcharts.com'){
        const counts=customIndex.get(link),entry=noteCount===undefined?(counts?[...counts.values()].find(Boolean):null):counts?.get(noteCount)
        return entry?{...entry,kind:'custom',link:replayLink}:null
    }
    const hosts:Record<string,RegExp>={'sekairush.com':/^sekai-rush-(\d+)(?:-\d+){0,2}-(easy|normal|hard|expert|master|append)$/i,'sonolus.sbuga.com':/^(?:sss|music)-(\d+)(?:-\d+){0,2}-(easy|normal|hard|expert|master|append)$/i,'sonolus.sekai.best':/^(?:music|sekai-best)-(\d+)(?:-\d+){0,2}-(easy|normal|hard|expert|master|append)$/i}
    const match=hosts[u.hostname]?.exec(name)
    if(!match)return null
    const d=Object.keys(importDifficulties).find(k=>importDifficulties[k]===match[2].toUpperCase())
    if(!d)return null
    const base=Number(match[1])+':'+d
    const entry=noteCount===undefined?officialCharts.get(base):officialIndex.get(base+':'+noteCount)
    return entry?{...entry,kind:'official',link:replayLink}:null
    }
}
export function matchScpReplay(source:string,name:string,official:Row[],custom:Row[],noteCount:number){
    return createScpMatcher(official,custom)(source,name,noteCount)
}
export function isDefaultScpSpeed(names:unknown,options:unknown,level?:Row){
    if(!Array.isArray(options))return false
    if(Array.isArray(names)&&names.length)return names.length===options.length&&names.filter(n=>n==='#SPEED').length===1&&options[names.indexOf('#SPEED')]===1
    const engine=level?.engine as Row|undefined
    const source=String(level?.source??'').replace(/\/(?:sonolus\/?)?$/,'')
    if(source==='https://sonolus.holodori.best'&&engine?.name==='holodori'&&engine.version===13&&options.length===28)return options[0]===1
    if(source==='https://sonolus.sekai.best'&&engine?.version===13){
        if(engine.name==='next-sekai'&&[23,25].includes(options.length))return options[0]===1
        if(engine.name==='pjsekai'&&options.length===23)return options[0]===1
    }
    return source==='https://untitledcharts.com'&&engine?.name==='NextRUSH_P'&&engine.version===13&&[25,43].includes(options.length)&&options[0]===1
}

async function inflateBounded(bytes:Uint8Array,format:'gzip'|'deflate-raw',limit:number){
    const reader=new Response(bytes).body!.pipeThrough(new DecompressionStream(format)).getReader()
    const chunks:Uint8Array[]=[];let size=0
    try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit)throw Error('SCP resource too large');chunks.push(value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
    const out=new Uint8Array(size);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length}return out
}
export async function openScp(bytes:Uint8Array,unlimited=false){
    if((!unlimited&&bytes.length>32*1024*1024)||bytes.length<22)throw Error('Invalid SCP size')
    return openScpRanges(bytes.length,async(start,end)=>bytes.subarray(start,end))
}

export async function openScpRanges(length:number,range:(start:number,end:number)=>Promise<Uint8Array>){
    if(length<22)throw Error('Invalid SCP size')
    let base=0,bytes:Uint8Array,view:DataView
    async function windowAt(start:number,end:number){
        if(start<0||end>length||end<start||end-start>16*1024*1024)throw Error('Invalid SCP range')
        if(bytes&&start>=base&&end<=base+bytes.length)return
        bytes=await range(start,end)
        if(bytes.length!==end-start)throw Error('Truncated SCP range')
        base=start
        view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    }
    await windowAt(Math.max(0,length-65640),length)
    const u16=(p:number)=>view.getUint16(p-base,true),u32=(p:number)=>view.getUint32(p-base,true)
    let end=length-22
    while(end>=Math.max(0,length-65557)&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==length))end--
    if(end<Math.max(0,length-65557)||u32(end)!==0x06054b50||u16(end+4)||u16(end+6))throw Error('Invalid SCP archive')
    const u64=(p:number)=>{const v=view.getBigUint64(p-base,true);if(v>BigInt(Number.MAX_SAFE_INTEGER))throw Error('SCP offset too large');return Number(v)}
    let count=u16(end+10),p=u32(end+16),directoryEnd=end
    if(count===65535||p===0xffffffff||u32(end+12)===0xffffffff){
        const locator=end-20
        if(locator<0||u32(locator)!==0x07064b50||u32(locator+4)!==0||u32(locator+16)!==1)throw Error('Invalid ZIP64 locator')
        const z=u64(locator+8)
        await windowAt(z,z+56)
        if(z+56>locator||u32(z)!==0x06064b50||u32(z+16)||u32(z+20))throw Error('Invalid ZIP64 directory')
        count=u64(z+32);p=u64(z+48);directoryEnd=z
        if(u64(z+24)!==count||p+u64(z+40)>z)throw Error('Invalid ZIP64 directory size')
    }
    if(p>directoryEnd||count>Math.floor((directoryEnd-p)/46))throw Error('Invalid SCP directory size')
    await windowAt(p,directoryEnd)
    const entries=new Map<string,{offset:number;size:number;method:number;raw:number}>()
    for(let i=0;i<count;i++){
        if(p+46>directoryEnd||u32(p)!==0x02014b50)throw Error('Invalid SCP directory')
        const n=u16(p+28),extra=u16(p+30),comment=u16(p+32),name=new TextDecoder().decode(bytes!.subarray(p-base+46,p-base+46+n))
        if(p+46+n+extra+comment>directoryEnd||entries.has(name)||u16(p+8)&1)throw Error('Unsupported SCP entry')
        let offset=u32(p+42),size=u32(p+20),raw=u32(p+24)
        if(offset===0xffffffff||size===0xffffffff||raw===0xffffffff){
            let q=p+46+n;const limit=q+extra
            while(q+4<=limit){
                const tag=u16(q),len=u16(q+2);q+=4
                if(q+len>limit)throw Error('Invalid ZIP64 extra field')
                if(tag===1){
                    let v=q;const next=()=>{if(v+8>q+len)throw Error('Truncated ZIP64 extra field');const x=u64(v);v+=8;return x}
                    if(raw===0xffffffff)raw=next()
                    if(size===0xffffffff)size=next()
                    if(offset===0xffffffff)offset=next()
                    break
                }
                q+=len
            }
            if(offset===0xffffffff||size===0xffffffff||raw===0xffffffff)throw Error('Missing ZIP64 entry sizes')
        }
        entries.set(name,{offset,size,raw,method:u16(p+10)})
        p+=46+n+extra+comment
    }
    async function read(name:string){
        const e=entries.get(name)
        if(!e||e.raw>16*1024*1024||e.size>17*1024*1024||e.offset+30>length)throw Error('Missing or invalid SCP resource')
        const header=await range(e.offset,e.offset+30)
        const local=new DataView(header.buffer,header.byteOffset,header.byteLength)
        if(local.getUint32(0,true)!==0x04034b50)throw Error('Invalid SCP header')
        const start=e.offset+30+local.getUint16(26,true)+local.getUint16(28,true)
        if(start+e.size>length)throw Error('Truncated SCP resource')
        let data=await range(start,start+e.size)
        if(e.method===8)data=await inflateBounded(data,'deflate-raw',16*1024*1024)
        else if(e.method!==0)throw Error('Unsupported SCP compression')
        if(data.length!==e.raw)throw Error('Invalid SCP resource length')
        if(data[0]===31&&data[1]===139)data=await inflateBounded(data,'gzip',16*1024*1024)
        return JSON.parse(new TextDecoder().decode(data))
    }
    // Older exports may contain individual local replay records without a list.
    let items:any[]
    if(entries.has('sonolus/replays/list')){
        const list=await read('sonolus/replays/list')
        if(!Array.isArray(list.items))throw Error('Invalid SCP replay list')
        items=list.items
    }else{
        items=[]
        for(const name of entries.keys()){
            if(!name.startsWith('sonolus/replays/local-')||name.endsWith('/'))continue
            try{
                const record=await read(name),replay=record.item||record
                if(replay?.level&&replay?.configuration&&replay?.data)items.push(replay)
            }catch{/* An unreadable local record must not block other replays. */}
        }
        if(!items.length)throw Error('Invalid SCP replay list')
    }
    const resource=(r:any)=>{
        const hash=String(r?.hash||''),url=String(r?.url||'')
        if(!/^[a-f0-9]{40}$/i.test(hash))throw Error('Invalid SCP resource hash')
        let path:string
        try{path=new URL(url,'https://archive.invalid/').pathname.replace(/^\//,'')}catch{throw Error('Invalid SCP resource URL')}
        const expected='sonolus/repository/'+hash
        if(path.toLowerCase()!==expected.toLowerCase())throw Error('Invalid SCP resource reference')
        return [expected,'/'+expected,expected.toLowerCase()].find(name=>entries.has(name))??expected
    }
    // Small bounded cache: many attempts share the exact same configuration.
    const configurations=new Map<string,any>()
    const configurationReads=new Map<string,Promise<any>>()
    return {
        items,
        async configuration(replay:any){
            const name=resource(replay.configuration)
            if(configurations.has(name))return configurations.get(name)
            const existing=configurationReads.get(name)
            if(existing)return existing
            const pending=(async()=>{
                const value=await read(name)
                // Bound cache memory as well as entry count; large configs are never cached.
                if(entries.get(name)!.raw<=65536&&JSON.stringify(value).length<=65536){
                    if(configurations.size>=32)configurations.delete(configurations.keys().next().value!)
                    configurations.set(name,value)
                }
                return value
            })()
            configurationReads.set(name,pending)
            try{return await pending}finally{configurationReads.delete(name)}
        },
        data:(replay:any)=>read(resource(replay.data)),
    }
}
// Keep the original eager iterator available to existing consumers.
export async function* readScp(bytes:Uint8Array,unlimited=false){
    const archive=await openScp(bytes,unlimited)
    for(const replay of archive.items)yield {replay,data:await archive.data(replay),configuration:await archive.configuration(replay)}
}
