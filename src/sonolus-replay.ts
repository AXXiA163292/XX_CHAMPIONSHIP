import {signToken,verifyToken} from './crypto.ts'
import {decodeReplayPayload,limitedBytes} from './score-import.ts'
import {createReplayImportSession} from './scp-run.ts'
import {createScpMatcher} from './scp-import.ts'

import {qualificationAttempt,type QualificationAttempt} from './qualification-replay.ts'

type Fields=Record<string,unknown>
type Ticket={owned:boolean;kind:'xx-replay-v1';handle:string;route:string;exp:number;data:string;config:string;level:{name:string;source:string;engine:{name:string;version:number}};title:string}
type Batch={kind:'xx-replays-v2';handle:string;route:string;exp:number;tickets:Ticket[]}
const slots=Array.from({length:6},(_,i)=>i?'replay'+(i+1):'replay')
const hashesFor=(tickets:Ticket[])=>[...new Set(tickets.flatMap(t=>[t.data,t.config]))]
type Catalogs=()=>Promise<[Fields[],Fields[],Fields[]?]>
const prefix=(handle:string)=>'personal/'+handle+'/sonolus-inbox/'
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const error=(status:number,message:string)=>reply({message},status)
const limit=16*1024*1024

async function hashOf(bytes:Uint8Array){
    const digest=await crypto.subtle.digest('SHA-1',bytes)
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}

export async function directReplay(req:Request,bucket:R2Bucket,secret:string,handle:string,catalogs:Catalogs,qualify?:(attempt:QualificationAttempt)=>Promise<boolean|void>){
    const url=new URL(req.url),path=url.pathname.replace(/\/+$/,'')
    const result=path.startsWith('/sonolus/levels/result/')
    const route=result?'result':'collection'
    const enabled=/^\d{1,24}$/.test(handle)
    if(req.method==='GET'&&path==='/sonolus/replays/list')return reply({pageCount:1,items:[]})
    if(req.method==='GET'&&path.endsWith('/info')){
        const action={type:'xx-replay',title:'Save replay to XX!',description:'Back up this replay and add eligible scores to B39 and active qualifications.',requireConfirmation:false}
        if(result)return reply({submits:enabled?[{...action,options:[]}]:[]})
        return reply({title:'Replays',sections:[],creates:enabled?[
            {...action,title:'Save replays to XX!',description:'Select up to 6 replays. Eligible scores count toward B39 and active qualifications.',
             options:slots.map((query,i)=>({type:'collectionItem',query,itemType:'replay',name:'Replay '+(i+1)+(i?' (optional)':''),required:i===0}))},
        ]:[]})
    }
    if(!enabled)return error(401,'Sign in to XX! in Sonolus.')
    if(req.method!=='POST')return error(405,'Method not allowed.')
    if(path.endsWith(result?'/submit':'/create')){
        const tickets:Ticket[]=[]
        try{
            if(!req.body)throw Error()
            const body=JSON.parse(new TextDecoder().decode(await limitedBytes(req.body,(result?1:slots.length)*256*1024)))
            const values=new URLSearchParams(String(body.values||''))
            if(values.get('type')!=='xx-replay')return error(400,'Invalid submission type.')
            if(!result)for(const key of values.keys()){
                if(/^replay/i.test(key)&&(!slots.includes(key)||values.getAll(key).length!==1))return error(400,'Select up to six replays.')
            }
            for(const slot of result?['replay']:slots){
                const raw=values.get(slot)?.trim()
                if(!result&&slot!=='replay'&&(!raw||raw==='null'))continue
                const item=result?body.replay:JSON.parse(raw||'null')
                const legacy=/#(\d+)$/.exec(String(item.author||''))?.[1]
                if((legacy&&legacy!==handle)||(item.authorUser?.handle&&String(item.authorUser.handle)!==handle))return error(403,'This replay belongs to another player.')
                const data=String(item.data.hash).toLowerCase(),config=String(item.configuration.hash).toLowerCase()
                const name=String(item.level.name||''),source=String(item.level.source||'').replace(/\/(?:sonolus\/?)?$/,'')
                const engine={name:String(item.level.engine?.name||'').slice(0,100),version:Number(item.level.engine?.version)||0}
                if(![data,config].every(v=>/^[a-f0-9]{40}$/.test(v))||data===config||!name||name.length>220||source.length>240)throw Error()
                tickets.push({owned:legacy===handle||String(item.authorUser?.handle)===handle,kind:'xx-replay-v1',route,handle,exp:Date.now()+600000,data,config,level:{name,source,engine},title:String(item.level.title||name).slice(0,150)})
            }
        }catch{return error(400,'Invalid replay metadata.')}
        const first=tickets[0]!
        const batch:Batch={kind:'xx-replays-v2',handle,route,exp:first.exp,tickets}
        const key=await signToken(secret,tickets.length===1?first:batch)
        if(key.length>16384)return error(400,'Replay metadata is too large.')
        return reply({key,hashes:hashesFor(tickets)})
    }
    const key=req.headers.get('Sonolus-Upload-Key')||''
    const ticket=key.length<=16384?await verifyToken<Ticket|Batch>(secret,key):null
    if(!ticket||ticket.route!==route||ticket.handle!==handle)return error(403,'Invalid or expired replay upload.')
    const tickets=ticket.kind==='xx-replay-v1'?[ticket]:ticket.kind==='xx-replays-v2'&&!result?ticket.tickets:[]
    if(!tickets.length||tickets.length>slots.length)return error(403,'Invalid replay upload.')
    const hashes=hashesFor(tickets)
    let submittedAt=0
    const payloads=new Map<string,Uint8Array>()
    try{
        if(!req.body||Number(req.headers.get('Content-Length'))>limit+65536)throw Error()
        const raw=await limitedBytes(req.body,limit+65536)
        submittedAt=Date.now()
        const form=await new Response(raw,{headers:{'Content-Type':req.headers.get('Content-Type')||''}}).formData()
        const files=form.getAll('files')
        if(files.length!==hashes.length)throw Error()
        for(const file of files){
            if(typeof file==='string'||!file.size||file.size>limit)throw Error()
            const bytes=new Uint8Array(await file.arrayBuffer())
            payloads.set(await hashOf(bytes),bytes)
        }
        if(hashes.some(hash=>!payloads.has(hash)))throw Error()
    }catch{return error(400,'Replay files are missing, too large or invalid.')}
    const unique=new Map(tickets.map(t=>[t.data+'-'+t.config,t]))
    const [official,custom,qualification=custom]=await catalogs()
    const importer=createReplayImportSession(official,custom,bucket,handle)
    const matcher=qualify?createScpMatcher(official,qualification):undefined
    let importError:unknown
    // Decode one pair at a time so six decompressed replays never accumulate in memory.
    for(const entry of unique.values()){
        let data:Fields,configuration:Fields
        try{
            configuration=await decodeReplayPayload(payloads.get(entry.config)!)
            data=await decodeReplayPayload(payloads.get(entry.data)!)
            if(!data?.result||!Array.isArray(configuration?.options))throw Error()
        }catch{return error(400,'Invalid replay: '+entry.title)}
        const base=prefix(handle),archive=base+'replays/'+entry.data+'-'+entry.config+'.json'
        const replay={level:entry.level,title:entry.title,authorUser:{handle}}
        // Keep each distinct replay even when it is not the personal best.
        // The account owning the backup is not necessarily the verified replay author.
        await bucket.put(archive,JSON.stringify({replay,data,configuration,submittedAt,owned:entry.owned}),{onlyIf:{etagDoesNotMatch:'*'}})
        // Register the play before touching the independent personal-best index.
        // A cold B39 import can fail halfway through indexing an account's history.
        let accepted=false
        if(qualify&&entry.owned){
            const attempt=qualificationAttempt(handle,entry.data,submittedAt,entry.level,data,configuration,official,qualification,matcher)
            if(attempt)accepted=await qualify(attempt)===true
        }
        try{
            await importer.importEntries({items:[replay],data:async()=>data,configuration:async()=>configuration})
        }catch(error){
            if(!accepted){importError=error;continue}
            console.warn('Replay and qualification saved, B39 import failed',error)
        }
    }
    await importer.finalize()
    if(importError)throw importError
    return reply({})
}
