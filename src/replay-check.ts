type Fields=Record<string,unknown>
export function replaySettings(score:Fields){
    const config=(score.uploadedReplay as {configuration?:{optionNames?:unknown;options?:unknown}})?.configuration
    const names=config?.optionNames,values=config?.options
    if(!Array.isArray(names)||!Array.isArray(values)||names.length!==values.length)return {}
    const read=(pattern:RegExp)=>values[names.findIndex(name=>pattern.test(String(name)))]
    const mirror=read(/^#?mirror(?:[ _]mode)?$/i),speed=Number(read(/^#?note[ _]speed$/i))
    return {...(mirror!==undefined?{mirror:Number(mirror)===1}:{}),...(Number.isFinite(speed)&&speed>0?{noteSpeed:speed}:{})}
}

// Count the actual entities in the resources used by Watch. Scores, client
// error messages and judged note counts alone cannot prove a mismatch.
export async function entityCount(response:Response){
    if(!response.ok||!response.body)return null
    const reader=response.body.pipeThrough(new DecompressionStream('gzip')).getReader()
    const decoder=new TextDecoder()
    let bytes=0,text=''
    try{
        for(;;){
            const {value,done}=await reader.read()
            if(done)break
            bytes+=value.length
            if(bytes>12*1024*1024)return null
            text+=decoder.decode(value,{stream:true})
        }
        const data=JSON.parse(text+decoder.decode())
        return Array.isArray(data?.entities)&&data.entities.length>0?data.entities.length:null
    }finally{await reader.cancel().catch(()=>{})}
}
export async function confirmedMismatch(score:Fields,resource:(field:string)=>Promise<Response>){
    try{
        const saved=(score.uploadedReplay as {data?:{entities?:unknown}})?.data?.entities
        const n=score.uploadedReplay?(Array.isArray(saved)?saved.length:0):await entityCount(await resource('replayData'))
        if(!n)return false
        const level=await entityCount(await resource('level'))
        return level!==null&&level!==n
    }catch{return false}
}
