// Read only the ZIP directory and replay list. Compressed gameplay stays in File slices.
export const scpBatchScript=String.raw`
async function openScpBatches(file){
 const MiB=1024*1024;
 const tail=new DataView(await file.slice(-65557).arrayBuffer());
 let end=tail.byteLength-22;
 while(end>=0&&(tail.getUint32(end,true)!==0x06054b50||end+22+tail.getUint16(end+20,true)!==tail.byteLength))end--;
 if(end<0||tail.getUint16(end+4,true)||tail.getUint16(end+6,true))throw Error('Invalid SCP archive.');
 const u64=(v,p)=>{const n=v.getBigUint64(p,true);if(n>BigInt(Number.MAX_SAFE_INTEGER))throw Error('SCP offset too large.');return Number(n);};
 let start=tail.getUint32(end+16,true),length=tail.getUint32(end+12,true),count=tail.getUint16(end+10,true);
 if(start===0xffffffff||length===0xffffffff||count===65535){
  const pos=file.size-tail.byteLength+end-20;
  if(pos<0)throw Error('Missing ZIP64 locator.');
  const loc=new DataView(await file.slice(pos,pos+20).arrayBuffer());
  if(loc.getUint32(0,true)!==0x07064b50||loc.getUint32(4,true)||loc.getUint32(16,true)!==1)throw Error('Invalid ZIP64 locator.');
  const z=u64(loc,8);
  if(z+56>pos)throw Error('Invalid ZIP64 directory.');
  const h=new DataView(await file.slice(z,z+56).arrayBuffer());
  if(h.getUint32(0,true)!==0x06064b50||h.getUint32(16,true)||h.getUint32(20,true))throw Error('Invalid ZIP64 directory.');
  count=u64(h,32);length=u64(h,40);start=u64(h,48);
  if(u64(h,24)!==count||start+length>z)throw Error('Invalid ZIP64 directory size.');
 }
 if(start+length>file.size-22||length>32*MiB)throw Error('Invalid SCP directory.');
 const dir=new DataView(await file.slice(start,start+length).arrayBuffer()),entries=new Map(),decode=new TextDecoder();
 for(let i=0,p=0;i<count;i++){
  if(p+46>length||dir.getUint32(p,true)!==0x02014b50||dir.getUint16(p+8,true)&1)throw Error('Invalid SCP entry.');
  const n=dir.getUint16(p+28,true),next=p+46+n+dir.getUint16(p+30,true)+dir.getUint16(p+32,true);
  if(next>length)throw Error('Truncated SCP directory.');
  const name=decode.decode(new Uint8Array(dir.buffer,p+46,n));
  if(entries.has(name))throw Error('Duplicate SCP entry.');
  let pos=dir.getUint32(p+42,true),size=dir.getUint32(p+20,true),raw=dir.getUint32(p+24,true);
  if(pos===0xffffffff||size===0xffffffff||raw===0xffffffff){
   let q=p+46+n;const limit=q+dir.getUint16(p+30,true);
   while(q+4<=limit){
    const tag=dir.getUint16(q,true),len=dir.getUint16(q+2,true);q+=4;
    if(q+len>limit)throw Error('Invalid ZIP64 extra field.');
    if(tag===1){let v=q;const read=()=>{if(v+8>q+len)throw Error('Truncated ZIP64 entry.');const x=u64(dir,v);v+=8;return x;};
     if(raw===0xffffffff)raw=read();if(size===0xffffffff)size=read();if(pos===0xffffffff)pos=read();break;
    }q+=len;
   }
   if(pos===0xffffffff||size===0xffffffff||raw===0xffffffff)throw Error('Missing ZIP64 sizes.');
  }
  entries.set(name,{pos,size,raw,method:dir.getUint16(p+10,true),header:dir.buffer.slice(p,next)});
  p=next;
 }
 const listName='sonolus/replays/list',list=entries.get(listName);
 if(list&&list.raw>16*MiB)throw Error('Oversized SCP replay list.');
 const offsetsCache=new Map();
 async function local(entry){
  if(offsetsCache.has(entry))return offsetsCache.get(entry);
  const h=new DataView(await file.slice(entry.pos,entry.pos+30).arrayBuffer());
  if(h.byteLength!==30||h.getUint32(0,true)!==0x04034b50)throw Error('Invalid SCP resource.');
  const offset=entry.pos+30+h.getUint16(26,true)+h.getUint16(28,true);
  if(offset+entry.size>start)throw Error('Truncated SCP resource.');
  offsetsCache.set(entry,offset);return offset;
 }
 async function inflate(blob,format){
  const reader=blob.stream().pipeThrough(new DecompressionStream(format)).getReader(),chunks=[];
  let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16*MiB)throw Error('Oversized SCP list.');chunks.push(value);}}
  finally{await reader.cancel().catch(()=>{});}
  return new Blob(chunks);
 }
 async function read(entry){
  if(entry.raw>16*MiB)throw Error('Oversized SCP record.');
  const offset=await local(entry);let blob=file.slice(offset,offset+entry.size);
  if(entry.method===8)blob=await inflate(blob,'deflate-raw');
  else if(entry.method!==0)throw Error('Unsupported SCP compression.');
  if(blob.size!==entry.raw)throw Error('Invalid SCP record length.');
  if(blob.size>=2&&new DataView(await blob.slice(0,2).arrayBuffer()).getUint16(0)===0x1f8b)blob=await inflate(blob,'gzip');
  return JSON.parse(await blob.text());
 }
 let items;
 if(list){({items}=await read(list));}else{
  items=[];
  for(const [name,entry] of entries)if(name.startsWith('sonolus/replays/local-')&&!name.endsWith('/')){
   try{const item=await read(entry),replay=item.item||item;if(replay?.level&&replay?.configuration&&replay?.data)items.push(replay)}catch{}
  }
 }
 if(!Array.isArray(items)||!list&&!items.length)throw Error('Invalid SCP list.');
 function resourceEntry(ref){
  const hash=String(ref?.hash||'');if(!/^[a-f0-9]{40}$/i.test(hash))return;
  const expected='sonolus/repository/'+hash;
  let path;try{path=new URL(String(ref?.url||''),'https://archive.invalid/').pathname.replace(/^\//,'')}catch{return}
  if(path.toLowerCase()!==expected.toLowerCase())return;
  return entries.get(expected)||entries.get('/'+expected)||entries.get(expected.toLowerCase());
 }
 const encoder=new TextEncoder(),name=encoder.encode(listName);
 const table=Uint32Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);return c;});
 async function* batches(maxItems=100,resumeAt=0,stopAt=items.length){
 const limit=Math.min(items.length,stopAt);
 for(let first=Math.min(limit,Math.max(0,resumeAt));first<limit;){
  const chosen=new Set(),batch=[];
  let size=0;
  while(first+batch.length<limit&&batch.length<maxItems){
   const item=items[first+batch.length],refs=new Set();
   for(const ref of [item?.configuration,item?.data]){
    const entry=resourceEntry(ref);
    if(entry&&!chosen.has(entry)&&entry.raw<=16*MiB&&entry.size<=17*MiB)refs.add(entry);
   }
   const extra=Array.from(refs).reduce((sum,e)=>sum+e.size,0);
   if(batch.length&&size+extra>16*MiB)break;
   size+=extra;batch.push(item);for(const entry of refs)chosen.add(entry);
  }
  const bytes=encoder.encode(JSON.stringify({pageCount:1,items:batch}));
  let crc=-1;for(const byte of bytes)crc=(crc>>>8)^table[(crc^byte)&255];crc^=-1;
  const header=new DataView(new ArrayBuffer(30)),central=new DataView(new ArrayBuffer(46));
  header.setUint32(0,0x04034b50,true);header.setUint16(4,20,true);header.setUint32(14,crc,true);
  header.setUint32(18,bytes.length,true);header.setUint32(22,bytes.length,true);header.setUint16(26,name.length,true);
  central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);
  new Uint8Array(central.buffer,6,26).set(new Uint8Array(header.buffer,4,26));
  const parts=[header,name,bytes],directory=[central,name];
  let pos=30+name.length+bytes.length;
  const resources=Array.from(chosen);
  const offsets=await Promise.all(resources.map(e=>local(e).catch(()=>null)));
  let included=0;
  for(const [i,entry] of resources.entries()){
   if(offsets[i]===null)continue;
   const original=new DataView(entry.header),n=original.getUint16(28,true);
   const filename=new Uint8Array(entry.header,46,n);
   const h=new DataView(new ArrayBuffer(46)),localHeader=new DataView(new ArrayBuffer(30));
   new Uint8Array(h.buffer).set(new Uint8Array(entry.header,0,46));
   h.setUint16(8,h.getUint16(8,true)&~8,true);
   h.setUint32(20,entry.size,true);h.setUint32(24,entry.raw,true);
   h.setUint16(30,0,true);h.setUint16(32,0,true);h.setUint32(42,pos,true);
   localHeader.setUint32(0,0x04034b50,true);
   new Uint8Array(localHeader.buffer,4,26).set(new Uint8Array(h.buffer,6,26));
   directory.push(h,filename);included++;
   parts.push(localHeader,filename,file.slice(offsets[i],offsets[i]+entry.size));
   pos+=30+n+entry.size;
  }
  const footer=new DataView(new ArrayBuffer(22)),index=new Blob(directory);
  footer.setUint32(0,0x06054b50,true);footer.setUint16(8,included+1,true);footer.setUint16(10,included+1,true);
  footer.setUint32(12,index.size,true);footer.setUint32(16,pos,true);
  yield {body:new Blob([...parts,index,footer]),start:first,count:batch.length,total:items.length};
  first+=batch.length;
 }
 }
 return {total:items.length,batches};
}
async function* scpBatches(file,maxItems=100,resumeAt=0){yield* (await openScpBatches(file)).batches(maxItems,resumeAt);}
`
