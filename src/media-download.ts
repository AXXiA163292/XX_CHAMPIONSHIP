const mediaHosts=new Set(['storage.sekai.best','sonolus.sekai.best','sonolus.sbuga.com','sbugaisthemostsbuga.sbuga.com','sbugasbugasbuga.sbuga.com','cdn.sbuga.com','cdn.untitledcharts.com','cdn.sonolus.com','asset3.pjsekai.moe','asset.pjsekai.moe','static.wikia.nocookie.net','raw.githubusercontent.com','cdn.discordapp.com','media.discordapp.net'])
export function mediaAssetURL(value:string):URL|null{
 try{
  const url=new URL(value)
  if(url.protocol!=='https:'||url.port||url.username||url.password||!mediaHosts.has(url.hostname)||url.href.length>3000)return null
  return url
 }catch{return null}
}
export async function mediaDownload(url:URL,method:string):Promise<Response>{
 let target=mediaAssetURL(url.searchParams.get('url')||'')
 if(!target)return new Response('Unsupported media source',{status:400})
 try{
  for(let i=0;i<3;i++){
   const response=await fetch(target,{method,redirect:'manual',signal:AbortSignal.timeout(15000)})
   if(response.status>=300&&response.status<400&&response.headers.has('Location')){
    target=mediaAssetURL(new URL(response.headers.get('Location')!,target).href)
    if(!target)break
    continue
   }
   const type=(response.headers.get('Content-Type')||'').split(';')[0]!.toLowerCase(),length=Number(response.headers.get('Content-Length')||0)
   if(!response.ok||!(/^(image\/(png|jpeg|webp|gif|avif)|audio\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+)$/.test(type))||length>100*1024*1024){await response.body?.cancel();break}
   let name=(url.searchParams.get('name')||'XX-media').replace(/[^a-zA-Z0-9_.-]/g,'_').slice(0,160)||'XX-media'
   if(!/\.[a-z0-9]{2,6}$/i.test(name)){const ext=type.split('/')[1];name+='.'+(ext==='jpeg'?'jpg':ext==='mpeg'?'mp3':ext)}
   const headers=new Headers({'Content-Type':type,'Content-Disposition':'attachment; filename="'+name+'"','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'})
   if(length>0)headers.set('Content-Length',String(length))
   let received=0;const capped=response.body?.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({transform(chunk,controller){received+=chunk.byteLength;if(received>100*1024*1024)controller.error(Error('Media too large'));else controller.enqueue(chunk)}}));return new Response(method==='HEAD'?null:capped,{headers})
  }
 }catch{}
 return new Response('Media unavailable',{status:404})
}
