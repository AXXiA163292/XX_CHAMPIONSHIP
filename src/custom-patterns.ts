import {googleSheetsRequest} from './google-sheets.ts'
import {CUSTOM_SHEET_ID} from './sheets.ts'
import {patternData} from './song-patterns.ts'
import type {Env} from './types.ts'

const range='/values/'+encodeURIComponent("'patterns_XX!'!A:FC")
const modes=['ez','nm','hr','ex','ms','ap']
type Fields=Record<string,string>
const cacheKey='patterns/internal/sheet-v1.json'
const usable=(rows:string[][])=>rows?.[0]?.includes('reference')&&rows[0].includes('id')
async function read(env:Env){
 const bucket=env.COMMUNITY_BUCKET
 const entry=await bucket?.get(cacheKey).catch(()=>null)
 const backup=entry?await entry.json<string[][]>().catch(()=>null):null
 if(backup&&usable(backup)&&entry&&Date.now()-entry.uploaded.getTime()<180000)return backup
 try{
  const {values}=await googleSheetsRequest<{values:string[][]}>(env,range,{},CUSTOM_SHEET_ID)
  if(!usable(values))throw Error('Missing pattern headers')
  if(bucket)await bucket.put(cacheKey,JSON.stringify(values),{onlyIf:entry?{etagMatches:entry.etag}:{etagDoesNotMatch:'*'}}).catch(()=>null)
  return values
 }catch(e){
  if(backup&&usable(backup))return backup
  throw e
 }
}
export function indexPatterns([head,...rows]:string[][]){
 const result=new Map<string,Fields>()
 const col=(s:string)=>head.indexOf(s)
 const order=(r:string[])=>r[col('order')]?.trim()?Number(r[col('order')]):Infinity
 for(const r of rows.sort((a,b)=>order(a)-order(b))){
  const id=r[col('id')]?.trim()
  if(!id)continue
  const fields:Fields=result.get(id)||{}
  for(const d of modes){
   const images:string[]=[],descriptions:string[]=[]
   for(let i=0;i<r.length;i++)if(head[i]===d+'PatternUrl'){
    images.push(...(r[i]||'').split(/\s+/).filter(x=>x.startsWith('https://')))
    if(r[i+1]?.trim())descriptions.push(r[i+1].trim())
   }
   if(!images.length&&!descriptions.length&&!r[col(d+'PatternUrl')-1])continue
   const entry={title:r[col('reference')]||'',explanation:descriptions.join('\n'),images,image:images[0]||''}
   const key=d+'Patterns'
   fields[key]=JSON.stringify([...JSON.parse(fields[key]||'[]'),entry])
  }
  result.set(id,fields)
 }
 return result
}
export async function customPatterns(env:Env){return indexPatterns(await read(env))}
export function patternRow(head:string[],s:Fields,d:string,title:string,text:string,order:string,urls:string[]){
 const row=head.map(()=>''),first=head.indexOf(d+'PatternUrl')
 if(first<2||head[first+1]!==d+'PatternDesc'||!head.includes('order'))throw Error('Invalid pattern headers')
 row[0]=s.displayTitle||s.id
 row[head.indexOf('id')]=s.id
 row[head.indexOf('reference')]=title
 row[head.indexOf('order')]=order
 row[first-1]=head[first-1]
 const slots=head.map((key,i)=>key===d+'PatternUrl'?i:-1).filter(i=>i>=0)
 for(let i=0;i<urls.length;i++){
  const slot=slots[Math.min(i,slots.length-1)]
  row[slot]+=(row[slot]?'\n':'')+urls[i]
 }
 row[first+1]=text
 return row
}
export async function patternRoute(req:Request,env:Env,admin:boolean,lookup:(query:URL)=>Promise<Response>){
 const url=new URL(req.url),q=url.searchParams,id=q.get('id')||'',d=q.get('d')||'',kind=q.get('kind')||''
 const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
 const error=(error:string,status=400)=>reply({error},status)
 const bucket=env.COMMUNITY_BUCKET
 if(url.pathname.startsWith('/api/pattern-images/')){
  const key=url.pathname.slice('/api/pattern-images/'.length)
  if(req.method!=='GET'||!bucket||!/^[-a-f0-9]{36}$/.test(key))return error('Missing image.',404)
  const obj=await bucket.get('patterns/v1/'+key)
  if(!obj)return error('Missing image.',404)
  return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata?.contentType||'image/png','X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=31536000,immutable'}})
 }
 if(req.method!=='GET'&&(req.method!=='POST'||kind!=='custom'||!admin||req.headers.get('Origin')!==url.origin))return error('Admin only.',403)
 if(!modes.includes(d)||!['official','custom'].includes(kind)||!/^[-\w.]{1,80}$/.test(id))return error('Invalid chart.')
 const query=new URL('/api/songs',url.origin)
 query.search=new URLSearchParams({kind,id,row:/^\d{1,5}$/.test(q.get('row')||'')?q.get('row')!:'2',v:'5'}).toString()
 const res=await lookup(query)
 if(!res.ok)return error('Chart unavailable.',404)
 const s=await res.json<Fields>()
 if(String(s.id)!==id||s.hololive||!(Number(s[d+'PlayLevel'])>0)||s[d+'Privacy']?.toLowerCase()==='private')return error('Chart unavailable.',404)
 if(kind==='official')return reply(patternData(s,d))
 try{
  const rows=await read(env)
  const result=(data:string[][])=>reply(patternData(indexPatterns(data).get(id)||{},d,t=>String(t||'')))
  if(req.method==='GET')return result(rows)
  if(Number(req.headers.get('Content-Length'))>18000000)return error('Images exceed 16 MB.')
  const form=await req.formData()
  const title=String(form.get('reference')||'').trim(),text=String(form.get('description')||'').trim(),order=String(form.get('order')||'').trim()
  const files=form.getAll('image')
  if(!title||title.length>160||text.length>5000||(!text&&!files.length)||files.length>8||order&&!/^\d{1,6}(\.\d{1,4})?$/.test(order))return error('Check the reference, description, images and order.')
  const media:{data:ArrayBuffer;type:string;key:string}[]=[]
  let total=0
  for(const file of files){
   if(typeof file==='string'||(total+=file.size)>16777216)return error('Use up to 16 MB of images.')
   const data=await file.arrayBuffer(),sig=String.fromCharCode(...new Uint8Array(data,0,Math.min(12,data.byteLength)))
   const type=sig.startsWith('\x89PNG\r\n\x1a\n')?'image/png':sig.startsWith('\xff\xd8\xff')?'image/jpeg':sig.startsWith('RIFF')&&sig.endsWith('WEBP')?'image/webp':''
   if(!type||!bucket)return error('Use PNG, JPEG or WebP images.')
   media.push({data,type,key:crypto.randomUUID()})
  }
  const row=patternRow(rows[0],s,d,title,text,order,media.map(m=>url.origin+'/api/pattern-images/'+m.key))
  for(const m of media)await bucket!.put('patterns/v1/'+m.key,m.data,{httpMetadata:{contentType:m.type}})
  await googleSheetsRequest(env,range+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',body:JSON.stringify({values:[row]})},CUSTOM_SHEET_ID)
  await bucket?.delete(cacheKey).catch(()=>null)
  return result([...rows,row])
 }catch(e){console.warn('Pattern sheet unavailable',e);return error('Could not access patterns_XX!. Check the sheet before retrying.',503)}
}
