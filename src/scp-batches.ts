// Read only the ZIP directory and replay list. Compressed gameplay stays in File slices.
export const scpBatchScript=String.raw`
async function* scpBatches(file,maxItems=100,resumeAt=0){
 const MiB=1024*1024;
 if(maxItems===100&&file.size<=4*MiB&&!resumeAt){yield {body:file,start:0,total:0,count:0};return;}
 const tail=new DataView(await file.slice(-65557).arrayBuffer());
 let end=tail.byteLength-22;
 while(end>=0&&tail.getUint32(end,true)!==0x06054b50)end--;
 if(end<0||tail.getUint16(end+4,true)||tail.getUint16(end+6,true))throw Error('Invalid SCP archive.');
 const start=tail.getUint32(end+16,true),length=tail.getUint32(end+12,true);
 if(start+length>file.size-22||length>32*MiB)throw Error('Invalid SCP directory.');
 const dir=new DataView(await file.slice(start,start+length).arrayBuffer()),entries=new Map(),decode=new TextDecoder();
 for(let i=0,p=0;i<tail.getUint16(end+10,true);i++){
  if(p+46>length||dir.getUint32(p,true)!==0x02014b50||dir.getUint16(p+8,true)&1)throw Error('Invalid SCP entry.');
  const n=dir.getUint16(p+28,true),next=p+46+n+dir.getUint16(p+30,true)+dir.getUint16(p+32,true);
  if(next>length)throw Error('Truncated SCP directory.');
  const name=decode.decode(new Uint8Array(dir.buffer,p+46,n));
  if(entries.has(name))throw Error('Duplicate SCP entry.');
  entries.set(name,{pos:dir.getUint32(p+42,true),size:dir.getUint32(p+20,true),raw:dir.getUint32(p+24,true),method:dir.getUint16(p+10,true),header:dir.buffer.slice(p,next)});
  p=next;
 }
 const listName='sonolus/replays/list',list=entries.get(listName);
 if(!list||list.raw>16*MiB)throw Error('Missing or oversized SCP replay list.');
 async function local(entry){
  const h=new DataView(await file.slice(entry.pos,entry.pos+30).arrayBuffer());
  if(h.byteLength!==30||h.getUint32(0,true)!==0x04034b50)throw Error('Invalid SCP resource.');
  const offset=entry.pos+30+h.getUint16(26,true)+h.getUint16(28,true);
  if(offset+entry.size>start)throw Error('Truncated SCP resource.');
  return offset;
 }
 async function inflate(blob,format){
  const reader=blob.stream().pipeThrough(new DecompressionStream(format)).getReader(),chunks=[];
  let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16*MiB)throw Error('Oversized SCP list.');chunks.push(value);}}
  finally{await reader.cancel().catch(()=>{});}
  return new Blob(chunks);
 }
 const offset=await local(list);
 let blob=file.slice(offset,offset+list.size);
 if(list.method===8)blob=await inflate(blob,'deflate-raw');
 else if(list.method!==0)throw Error('Unsupported SCP compression.');
 if(blob.size!==list.raw)throw Error('Invalid SCP list length.');
 if(new DataView(await blob.slice(0,2).arrayBuffer()).getUint16(0)===0x1f8b)blob=await inflate(blob,'gzip');
 const {items}=JSON.parse(await blob.text());
 if(!Array.isArray(items))throw Error('Invalid SCP list.');
 const encoder=new TextEncoder(),name=encoder.encode(listName);
 const table=Uint32Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);return c;});
 for(let first=Math.min(items.length,Math.max(0,resumeAt));first<items.length;){
  const chosen=new Set(),batch=[];
  let size=0;
  while(first+batch.length<items.length&&batch.length<maxItems){
   const item=items[first+batch.length],refs=new Set();
   for(const ref of [item?.configuration,item?.data]){
    if(!/^[a-f0-9]{40}$/i.test(ref?.hash)||ref.url!=='/sonolus/repository/'+ref.hash)continue;
    const entry=entries.get(ref.url.slice(1));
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
  const offsets=await Promise.all(resources.map(local));
  for(const [i,entry] of resources.entries()){
   const h=new DataView(entry.header.slice(0)),stop=offsets[i]+entry.size;
   h.setUint32(42,pos,true);directory.push(h);
   // Preserve optional ZIP data descriptors.
   const descriptor=h.getUint16(8,true)&8?((new DataView(await file.slice(stop,stop+4).arrayBuffer())).getUint32(0,true)===0x08074b50?16:12):0;
   parts.push(file.slice(entry.pos,stop+descriptor));pos+=stop+descriptor-entry.pos;
  }
  const footer=new DataView(new ArrayBuffer(22)),index=new Blob(directory);
  footer.setUint32(0,0x06054b50,true);footer.setUint16(8,chosen.size+1,true);footer.setUint16(10,chosen.size+1,true);
  footer.setUint32(12,index.size,true);footer.setUint32(16,pos,true);
  yield {body:new Blob([...parts,index,footer]),start:first,count:batch.length,total:items.length};
  first+=batch.length;
 }
}
`
