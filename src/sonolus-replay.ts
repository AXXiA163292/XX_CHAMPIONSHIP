import {signToken,verifyToken} from './crypto.ts'
import {decodeReplayPayload,limitedBytes} from './score-import.ts'
import {importReplayEntries} from './scp-run.ts'

import {openScp} from './scp-import.ts'

type ScpTicket={kind:'xx-scp-v1';handle:string;route:string;exp:number;hash:string}
type Fields=Record<string,unknown>
type Ticket={kind:'xx-replay-v1';handle:string;route:string;exp:number;data:string;config:string;level:{name:string;source:string;engine:{name:string;version:number}};title:string}
type Catalogs=()=>Promise<[Fields[],Fields[]]>
const prefix=(handle:string)=>'personal/'+handle+'/sonolus-inbox/'
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const error=(status:number,message:string)=>reply({message},status)
const limit=16*1024*1024

async function hashOf(bytes:Uint8Array){
    const digest=await crypto.subtle.digest('SHA-1',bytes)
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}

export async function directReplay(req:Request,bucket:R2Bucket,secret:string,handle:string,catalogs:Catalogs){
    const url=new URL(req.url),path=url.pathname.replace(/\/+$/,'')
    const result=path.startsWith('/sonolus/levels/result/')
    const route=result?'result':'collection'
    const enabled=/^\d{1,24}$/.test(handle)
    if(req.method==='GET'&&path==='/sonolus/replays/list')return reply({pageCount:1,items:[]})
    if(req.method==='GET'&&path.endsWith('/info')){
        const action={type:'xx-replay',title:'Save replay to XX!',description:'Back up this replay and add eligible scores to your B39.',requireConfirmation:false}
        if(result)return reply({submits:enabled?[{...action,options:[]}]:[]})
        return reply({title:'Replays',sections:[],creates:enabled?[
            {...action,options:[{type:'collectionItem',query:'replay',itemType:'replay',name:'Replay',required:true}]},
            {type:'xx-scp',title:'Upload SCP',description:'Save a private copy of the entire .scp file (up to 16 MiB) and import eligible scores into B39.',requireConfirmation:true,
             options:[{type:'file',query:'scp',name:'Sonolus collection (.scp)',required:true,def:'',validation:{type:'file',maxSize:limit}}]},
        ]:[]})
    }
    if(!enabled)return error(401,'Sign in to XX! in Sonolus.')
    if(req.method!=='POST')return error(405,'Method not allowed.')
    if(path.endsWith(result?'/submit':'/create')){
        let ticket:Ticket
        try{
            if(!req.body)throw Error()
            const body=JSON.parse(new TextDecoder().decode(await limitedBytes(req.body,256*1024)))
            const values=new URLSearchParams(String(body.values||''))
            if(!result&&values.get('type')==='xx-scp'){
                const hash=(values.get('scp')||'').trim().toLowerCase()
                if(!/^[a-f0-9]{40}$/.test(hash))throw Error()
                const scp:ScpTicket={kind:'xx-scp-v1',route,handle,hash,exp:Date.now()+600000}
                return reply({key:await signToken(secret,scp),hashes:[hash]})
            }
            if(values.get('type')!=='xx-replay')return error(400,'Invalid submission type.')
            const item=result?body.replay:JSON.parse(values.get('replay')||'null')
            const legacy=/#(\d+)$/.exec(String(item.author||''))?.[1]
            if((legacy&&legacy!==handle)||(item.authorUser?.handle&&String(item.authorUser.handle)!==handle))return error(403,'This replay belongs to another player.')
            const data=String(item.data.hash).toLowerCase(),config=String(item.configuration.hash).toLowerCase()
            const name=String(item.level.name||''),source=String(item.level.source||'').replace(/\/(?:sonolus\/?)?$/,'')
            const engine={name:String(item.level.engine?.name||'').slice(0,100),version:Number(item.level.engine?.version)||0}
            if(![data,config].every(v=>/^[a-f0-9]{40}$/.test(v))||data===config||!name||name.length>220||source.length>240)throw Error()
            ticket={kind:'xx-replay-v1',route,handle,exp:Date.now()+600000,data,config,level:{name,source,engine},title:String(item.level.title||name).slice(0,150)}
        }catch{return error(400,'Invalid replay metadata.')}
        return reply({key:await signToken(secret,ticket),hashes:[ticket.data,ticket.config]})
    }
    const key=req.headers.get('Sonolus-Upload-Key')||''
    const ticket=key.length<=6000?await verifyToken<Ticket|ScpTicket>(secret,key):null
    if(!ticket||!['xx-scp-v1','xx-replay-v1'].includes(ticket.kind)||ticket.route!==route||ticket.handle!==handle)return error(403,'Invalid or expired replay upload.')
    const payloads=new Map<string,Uint8Array>()
    try{
        if(!req.body||Number(req.headers.get('Content-Length'))>limit+65536)throw Error()
        const raw=await limitedBytes(req.body,limit+65536)
        const form=await new Response(raw,{headers:{'Content-Type':req.headers.get('Content-Type')||''}}).formData()
        const files=form.getAll('files')
        if(files.length!==(ticket.kind==='xx-scp-v1'?1:2))throw Error()
        for(const file of files){
            if(typeof file==='string'||!file.size||file.size>limit)throw Error()
            const bytes=new Uint8Array(await file.arrayBuffer())
            payloads.set(await hashOf(bytes),bytes)
        }
    }catch{return error(400,'Replay files are missing, too large or invalid.')}
    if(ticket.kind==='xx-scp-v1'){
        const bytes=payloads.get(ticket.hash)
        if(!bytes)return error(400,'SCP file mismatch.')
        const archive=await openScp(bytes).catch(()=>null)
        if(!archive?.items.length)return error(400,'Choose an SCP with saved replays.')
        const [official,custom]=await catalogs()
        await bucket.put(prefix(handle)+'collections/'+ticket.hash+'.scp',bytes,{onlyIf:{etagDoesNotMatch:'*'}})
        await importReplayEntries(archive,official,custom,bucket,handle,undefined,bytes.length)
        return reply({})
    }
    let data:Fields,configuration:Fields
    try{
        const game=payloads.get(ticket.data),settings=payloads.get(ticket.config)
        if(!game||!settings)throw Error()
        configuration=await decodeReplayPayload(settings)
        data=await decodeReplayPayload(game)
        if(!data?.result||!Array.isArray(configuration?.options))throw Error()
    }catch{return error(400,'Replay files are missing, too large or invalid.')}
    const base=prefix(handle),archive=base+'replays/'+ticket.data+'-'+ticket.config+'.json'
    const replay={level:ticket.level,title:ticket.title,authorUser:{handle}}
    // Keep each distinct replay even when it is not the personal best.
    await bucket.put(archive,JSON.stringify({replay,data,configuration}),{onlyIf:{etagDoesNotMatch:'*'}})
    const [official,custom]=await catalogs()
    await importReplayEntries({items:[replay],data:async()=>data,configuration:async()=>configuration},official,custom,bucket,handle)
    return reply({})
}
