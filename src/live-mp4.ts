// Convert browser fMP4 to a non-fragmented movie. Only read metadata into JS.
// Byte offsets refer to the unchanged media samples copied into the output Blob.
export const liveMp4Script=String.raw`
async function editableMp4(blob,partial=false){
 const fail=()=>{throw Error('Unsupported or incomplete MP4 timeline')}
 const read=async(a,b)=>new DataView(await blob.slice(a,b).arrayBuffer())
 const u=(v,i)=>v.getUint32(i),wide=(v,i)=>Number(v.getBigUint64(i))
 const type=(v,i)=>String.fromCharCode(...new Uint8Array(v.buffer,v.byteOffset+i+4,4))
 const part=(v,a,b=v.byteLength)=>new DataView(v.buffer,v.byteOffset+a,b-a)
 function boxes(v,start=8){
  const out=[]
  for(let i=start;i<v.byteLength;){
   const n=u(v,i)
   if(n<8||i+n>v.byteLength)fail()
   out.push(part(v,i,i+n));i+=n
  }
  return out
 }
 const find=(v,k)=>boxes(v).find(b=>type(b,0)===k)
 const data=[],frags=[]
 let movie,ftyp
 for(let pos=0;pos<blob.size;){
  const header=await read(pos,pos+16)
  if(partial&&(header.byteLength<8||u(header,0)===1&&header.byteLength<16))break
  const kind=type(header,0),len=u(header,0)
  const n=len===1?wide(header,8):len||blob.size-pos
  if(partial&&pos+n>blob.size&&kind!=='mdat')break
  if(n<(len===1?16:8)||!partial&&pos+n>blob.size)fail()
  if(kind==='ftyp')ftyp=blob.slice(pos,pos+n)
  if(kind==='moov')movie=await read(pos,pos+n)
  if(kind==='moof')frags.push({pos,n})
  if(kind==='mdat')data.push({pos,end:Math.min(pos+n,blob.size),header:len===1?16:8})
  pos+=n
 }
 if(!frags.length)return blob
 if(!movie||!ftyp||!data.length)fail()
 const tracks=new Map(),mvhd=find(movie,'mvhd')
 const scale=h=>u(h,h.getUint8(8)?28:20)
 const clock=scale(mvhd)
 if(!clock)fail()
 for(const trak of boxes(movie).filter(v=>type(v,0)==='trak')){
  const tk=find(trak,'tkhd'),mdia=find(trak,'mdia'),md=find(mdia,'mdhd')
  const id=scale(tk),rate=scale(md)
  if(!rate||tracks.has(id))fail()
  tracks.set(id,{trak,tk,md,mdia,rate,sizes:[],dur:[],sync:[],cts:[],chunks:[],video:type(find(mdia,'hdlr'),12)==='vide'})
 }
 for(const v of boxes(find(movie,'mvex'))){
  if(type(v,0)==='trex')tracks.get(u(v,12)).defaults=[u(v,16),u(v,20),u(v,24),u(v,28)]
 }
 const payload=data.map(d=>blob.slice(d.pos+d.header,d.end))
 const bytes=payload.reduce((n,b)=>n+b.size,0)
 const header=new DataView(new ArrayBuffer(bytes+8>0xffffffff?16:8))
 header.setUint32(0,header.byteLength===16?1:bytes+8)
 header.setUint32(4,0x6d646174)
 if(header.byteLength===16)header.setBigUint64(8,BigInt(bytes+16))
 let offset=ftyp.size+header.byteLength
 for(const d of data){d.shift=offset-d.pos-d.header;offset+=d.end-d.pos-d.header}
 let di=0
 for(const {pos,n} of frags){
  const moof=await read(pos,pos+n)
  let cursor=pos+n
  for(const traf of boxes(moof).filter(v=>type(v,0)==='traf')){
   const h=find(traf,'tfhd'),flags=u(h,8),t=tracks.get(u(h,12))
   if(!t)fail()
   let p=16
   const base=flags&1?wide(h,p):flags&0x20000?pos:cursor===pos+n?pos:cursor
   if(flags&1)p+=8
   const [desc,duration,size,mask]=[2,8,16,32].map((bit,i)=>flags&bit?u(h,(p+=4)-4):t.defaults?.[i]||0)
   const tfdt=find(traf,'tfdt')
   if(tfdt){
    const time=tfdt.getUint8(8)?wide(tfdt,12):u(tfdt,12)
    if(t.origin==null)t.origin=time
    const prev=t.dur.length-1
    if(prev>=0&&time>t.last)t.dur[prev]=time-t.last
    t.last=time
   }
   for(const run of boxes(traf).filter(v=>type(v,0)==='trun')){
    const f=u(run,8),count=u(run,12)
    let i=16
    const next=()=>{const x=u(run,i);i+=4;return x}
    if(f&1){cursor=base+run.getInt32(i);i+=4}
    else if(flags&1&&i===16&&cursor===pos+n)cursor=base
    const first=f&4?next():mask
    if(!count)continue
    while(di>=0&&di<data.length&&cursor>=data[di].end)di++
    if(!data[di]||cursor<data[di].pos)di=data.findIndex(d=>cursor>=d.pos&&cursor<d.end)
    const d=data[di]
    if(!d&&partial&&cursor>=data.at(-1).end)continue
    if(!d)fail()
    if(cursor===d.pos)cursor+=d.header
    if(cursor<d.pos+d.header||!partial&&count>d.end-cursor)fail()
    const chunk=[cursor+d.shift,0,desc||1]
    for(let j=0;j<count;j++){
     const dt=f&256?next():duration,bytes=f&512?next():size,mode=f&1024?next():j?mask:first
     // A checkpoint can end inside a sample. Index only complete packets.
     if(partial&&d===data.at(-1)&&cursor+bytes>d.end){cursor=d.end;break}
     if(!bytes||cursor+bytes>d.end)fail()
     if(chunk[1]===0)t.chunks.push(chunk)
     chunk[1]++
     t.dur.push(dt);t.sizes.push(bytes);cursor+=bytes
     t.cts.push(f&2048?(run.getUint8(8)?next()|0:next()):0)
     if(t.video&&!(mode&65536))t.sync.push(t.sizes.length)
     if(j<count-1)t.last+=dt
    }
   }
  }
 }
 function box(k,...parts){
  const n=8+parts.reduce((s,v)=>s+v.byteLength,0),b=new Uint8Array(n)
  new DataView(b.buffer).setUint32(0,n)
  b.set([...k].map(c=>c.charCodeAt(0)),4)
  let i=8
  for(const v of parts){b.set(new Uint8Array(v.buffer,v.byteOffset,v.byteLength),i);i+=v.byteLength}
  return new DataView(b.buffer)
 }
 function words(a){
  const v=new DataView(new ArrayBuffer(a.length*4))
  a.forEach((x,i)=>v.setUint32(i*4,x))
  return v
 }
 function runs(k,a){
  const r=[]
  for(const x of a){if(r.at(-1)===x)r[r.length-2]++;else r.push(1,x)}
  return box(k,words([k==='ctts'&&a.some(x=>x<0)?0x1000000:0,r.length/2]),words(r))
 }
 function duration(h,dt){
  const wideTime=h.getUint8(8),i=(wideTime?32:24)+(type(h,0)==='tkhd'?4:0)
  if(wideTime)h.setBigUint64(i,BigInt(dt))
  else if(dt<=0xffffffff)h.setUint32(i,dt)
  else fail()
 }
 const replace=(v,k,value)=>box(type(v,0),...boxes(v).map(b=>type(b,0)===k?value:b))
 const out=[]
 let total=0
 const start=Math.min(...[...tracks.values()].filter(t=>t.sizes.length).map(t=>(t.origin||0)/t.rate))
 for(const t of tracks.values()){
  if(!t.sizes.length)continue
  const {trak,tk,md,mdia,rate,sizes,dur,cts,chunks,sync}=t
  const minf=find(mdia,'minf'),stsd=find(find(minf,'stbl'),'stsd')
  for(let i=0;i<dur.length;i++)if(!dur[i])dur[i]=dur[i-1]||dur[i+1]||Math.round(rate/30)
  const ticks=dur.reduce((a,b)=>a+b,0),length=Math.ceil(ticks*clock/rate)
  const delay=Math.round(((t.origin||0)/rate-start)*clock)
  duration(md,ticks);duration(tk,length+delay);total=Math.max(total,length+delay)
  const sc=[],co=new DataView(new ArrayBuffer(chunks.length*8))
  chunks.forEach(([off,count,id],i)=>{
   co.setBigUint64(i*8,BigInt(off))
   if(!i||count!==chunks[i-1][1]||id!==chunks[i-1][2])sc.push(i+1,count,id)
  })
  const tables=[stsd,runs('stts',dur)]
  if(cts.some(Boolean))tables.push(runs('ctts',cts))
  if(sync.length&&sync.length<sizes.length)tables.push(box('stss',words([0,sync.length]),words(sync)))
  tables.push(box('stsc',words([0,sc.length/3]),words(sc)),box('stsz',words([0,0,sizes.length]),words(sizes)),box('co64',words([0,chunks.length]),co))
  const media=replace(mdia,'minf',replace(minf,'stbl',box('stbl',...tables)))
  const edits=delay?[box('edts',box('elst',words([0,2,delay,0xffffffff,65536,length,0,65536])))]:[]
  out.push(box('trak',tk,...edits,media))
 }
 if(!total)fail()
 duration(mvhd,total)
 return new Blob([ftyp,header,...payload,box('moov',mvhd,...out)],{type:'video/mp4'})
}
`
