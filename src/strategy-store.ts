type User={handle:string,displayName?:string}
type Song=Record<string,unknown>
const integer=(value:unknown,max:number)=>Number.isSafeInteger(value)&&Number(value)>=0&&Number(value)<=max
const clean=(value:unknown,max:number)=>typeof value==='string'?value.trim().slice(0,max):''
export function validateStrategy(body:any,nc:number){
 const description=clean(body?.description,3000)
 if(!integer(body?.fingers,10)||!body.fingers)throw Error('Choose 1 to 10 fingers.')
 const section=clean(body.section,64)
 const range=(key:string,max:number)=>{
  const pair=body[key]
  if(!section||pair==null)return null
  if(!Array.isArray(pair)||pair.length!==2||!pair.every(n=>integer(n,max))||pair[1]<pair[0])throw Error('Check the '+key+' range.')
  return pair
 }
 const measures=range('measures',9999),combo=range('combo',nc>0?nc:100000)
 if(section&&!measures&&!combo)throw Error('Enter a measure or combo range.')
 const image=body.image||'',drawing=body.drawing||null
 if(image&&(typeof image!=='string'||image.length>5500000||!/^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)[a-zA-Z0-9+/]*={0,2}$/.test(image)))throw Error('Use a PNG, JPEG or WebP under 4 MB.')
 if(drawing){
  if(image||!Array.isArray(drawing.marks)||!drawing.marks.length||drawing.marks.length>20000||!/^([a-f0-9]{64})$/.test(drawing.revision)||JSON.stringify(drawing).length>1200000)throw Error('Invalid drawing.')
  const notation=['numbers','letters','dots','colors']
  if(drawing.mode!==undefined&&!notation.includes(drawing.mode))throw Error('Invalid notation.')
  if(drawing.styles!==undefined&&(!drawing.mode||!Array.isArray(drawing.styles)||drawing.styles.length!==drawing.marks.length||drawing.styles.some((style:unknown)=>typeof style!=='string'||!notation.includes(style))))throw Error('Invalid marker notation.')
  for(const a of drawing.marks){
   if(!Array.isArray(a)||!integer(a[1],drawing.mode?9:5))throw Error('Invalid color.')
   if(a[0]==='hold'&&integer(a[2],100000)&&(a.length===3||a.length===7&&a.slice(3).every(Number.isFinite)&&a[3]>=0&&a[3]<a[4]&&a[4]<=100000&&Math.abs(a[5])<=1&&Math.abs(a[6])<=1))continue
   if((a[0]==='dot'&&a.length===4||a[0]==='line'&&a.length===6)&&a.slice(2).every((v:number,i:number)=>Number.isFinite(v)&&v>=0&&v<=(i%2?100000:12)))continue
   throw Error('Invalid annotation.')
  }
 }
 if(!description&&!image&&!drawing)throw Error('Add instructions, a drawing or an image.')
 return {description,pattern:clean(body.pattern,2048),section,measures,combo,fingers:body.fingers,image,drawing}
}

export async function strategies(req:Request,bucket:R2Bucket|undefined,user:User|null,lookup:(url:URL)=>Promise<Response>){
 const url=new URL(req.url),q=url.searchParams,kind=q.get('kind'),id=q.get('id')||'',d=q.get('d')||'',key=q.get('key')
 const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
 const error=(message:string,status=400)=>reply({error:message},status)
 if(!bucket)return error('Storage unavailable.',503)
 if(req.method==='GET'&&kind&&['official','custom'].includes(kind)&&q.get('index')==='1'){
  // Keep the index as private as the public song list, including linked X charts.
  const response=await lookup(new URL('/api/songs?v=5&kind='+kind,url.origin))
  if(!response.ok)return error('Catalog unavailable.',503)
  const catalog=new Map((await response.json<Song[]>()).filter(s=>!s.hololive).map(s=>[String(s.id),s] as const))
  const prefix='strategies/v1/'+kind+'/',available=new Set<string>()
  const batch=await bucket.list({prefix,limit:1000,cursor:q.get('cursor')||undefined})
  for(const item of batch.objects){
   const [id,d]=item.key.slice(prefix.length).split('/'),song=catalog.get(id)
   if(song&&Number(song[d+'PlayLevel'])>0&&String(song[d+'Privacy']).toLowerCase()!=='private')available.add(id+'/'+d)
  }
  return reply({available:[...available],cursor:batch.truncated?batch.cursor:null})
 }
 if(!['official','custom'].includes(kind||'')||!/^[-\w.]{1,80}$/.test(id)||!['ez','nm','hr','ex','ms','ap'].includes(d)||key!==null&&!/^[a-f0-9-]{36}$/.test(key))return error('Invalid chart.')
 const write=req.method!=='GET'
 if(write&&(!user||req.headers.get('Origin')!==url.origin))return error('Sign in to contribute.',403)
 const query=new URL('/api/songs',url.origin)
 query.search=new URLSearchParams({kind:kind!,id,row:/^[0-9]{1,5}$/.test(q.get('row')||'')&&Number(q.get('row'))>=2?q.get('row')!:'2',v:'5'}).toString()
 const res=await lookup(query)
 if(!res.ok)return error('Chart unavailable.',res.status)
 const song=await res.json<Song>()
 if(String(song.id)!==id||song.hololive||!(Number(song[d+'PlayLevel'])>0)||String(song[d+'Privacy']).toLowerCase()==='private')return error('Chart unavailable.',404)
 const prefix='strategies/v1/'+kind+'/'+id+'/'+d+'/'
 if(key){
  const obj=await bucket.get(prefix+key)
  if(!obj)return error('Strategy not found.',404)
  const data=await obj.json<{owner:string}>()
  if(req.method==='GET')return reply(data)
  if(req.method!=='DELETE'||user?.handle!==data.owner)return error('Only the author can remove this strategy.',403)
  await bucket.delete(prefix+key)
  return reply({ok:true})
 }
 if(req.method==='GET'){
  const page=await bucket.list({prefix,limit:100,include:['customMetadata'],cursor:q.get('cursor')||undefined})
  return reply({viewer:user?.handle||'',items:page.objects.map(o=>({...JSON.parse(decodeURIComponent(o.customMetadata?.card||'%7B%7D')),key:o.key.slice(prefix.length)})),cursor:page.truncated?page.cursor:null})
 }
 if(req.method!=='POST'||!user)return error('Unsupported method.',405)
 const size=Number(req.headers.get('content-length'))
 if(size>5700000)return error('Submission too large.',413)
 let data
 try{
  if(!req.body)throw Error('Missing submission.')
  const reader=req.body.getReader(),decoder=new TextDecoder()
  let text='',total=0
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   total+=value.length
   if(total>5700000){await reader.cancel();return error('Submission too large.',413)}
   text+=decoder.decode(value,{stream:true})
  }
  data=validateStrategy(JSON.parse(text+decoder.decode()),Number(song[d+'TotalNoteCount']))}catch(e){return error(e instanceof Error?e.message:'Invalid submission.')}
 const {drawing,image,description,pattern,...summary}=data
 const card={...summary,owner:user.handle,author:clean(user.displayName,38)||user.handle,created:Date.now()}
 const cardText=encodeURIComponent(JSON.stringify(card))
 if(cardText.length>1950)return error('Shorten the section name.')
 const uuid=crypto.randomUUID()
 await bucket.put(prefix+uuid,JSON.stringify({...card,description,image,drawing,pattern}),{customMetadata:{card:cardText}})
 return reply({key:uuid},201)
}
