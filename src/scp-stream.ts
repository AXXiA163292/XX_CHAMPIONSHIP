import {openScpRanges} from './scp-import.ts'

export const scpLimit=200*1024*1024
const block=8*1024*1024

// Sonolus sends one multipart file. Keep the closing delimiter out of both R2 and the digest.
export async function receiveScp(req:Request,bucket:R2Bucket,key:string,hash:string){
    const boundary=/boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(req.headers.get('Content-Type')||'')
    const token=boundary?.[1]||boundary?.[2]
    if(!token||token.length>100||!req.body)throw Error('Missing SCP upload.')
    const end='\r\n--'+token+'--'
    const buffer=new Uint8Array(block+end.length+2)
    const digest=new crypto.DigestStream('SHA-1')
    const writer=digest.getWriter()
    const upload=await bucket.createMultipartUpload(key)
    const parts:R2UploadedPart[]=[]
    let used=0,total=0,header=true
    async function flush(n:number){
        if(!n)return
        total+=n
        if(total>scpLimit)throw Error('SCP exceeds 200 MiB.')
        const part=buffer.subarray(0,n)
        await writer.write(part)
        parts.push(await upload.uploadPart(parts.length+1,part))
        buffer.copyWithin(0,n,used)
        used-=n
    }
    const reader=req.body.getReader()
    try{
        while(true){
            const {done,value}=await reader.read()
            if(done)break
            let i=0
            while(header&&i<value.length){
                buffer[used++]=value[i++]
                if(used>16384)throw Error('Invalid multipart headers.')
                if(used>=4&&buffer[used-4]===13&&buffer[used-3]===10&&buffer[used-2]===13&&buffer[used-1]===10){
                    const text=new TextDecoder().decode(buffer.subarray(0,used))
                    if(!text.startsWith('--'+token+'\r\n')||!/\bname="files"/i.test(text))throw Error('Expected SCP file.')
                    used=0;header=false
                }
            }
            while(i<value.length){
                const n=Math.min(value.length-i,buffer.length-used)
                buffer.set(value.subarray(i,i+n),used)
                i+=n;used+=n
                if(used===buffer.length)await flush(block)
            }
        }
        const tail=new TextDecoder().decode(buffer.subarray(Math.max(0,used-end.length-2),used))
        const size=tail.endsWith(end+'\r\n')?end.length+2:tail.endsWith(end)?end.length:0
        if(header||!size||used<size)throw Error('Truncated SCP upload.')
        await flush(used-size)
        await writer.close()
        const actual=Array.from(new Uint8Array(await digest.digest),x=>x.toString(16).padStart(2,'0')).join('')
        if(actual!==hash||total<22)throw Error('Invalid SCP digest.')
        await upload.complete(parts)
    }catch(e){
        await writer.abort().catch(()=>{})
        await reader.cancel().catch(()=>{})
        await upload.abort().catch(()=>{})
        throw e
    }
    // Cache adjacent resources so a run of replay reads shares an R2 request.
    let start=-1,pending:Promise<Uint8Array>|undefined
    const read=async(offset:number,length:number)=>{
        const object=await bucket.get(key,{range:{offset,length}})
        if(!object)throw Error('SCP storage unavailable.')
        return new Uint8Array(await object.arrayBuffer())
    }
    const archive=await openScpRanges(total,async(a,z)=>{
        if(z-a>1024*1024)return read(a,z-a)
        if(!pending||a<start||z>start+1024*1024){
            start=a
            pending=read(a,Math.min(total-a,1024*1024))
        }
        const offset=a-start
        return (await pending).subarray(offset,offset+z-a)
    }).catch(async error=>{
        await bucket.delete(key)
        throw error
    })
    if(!archive.items.length)await bucket.delete(key)
    return {archive,total}
}
