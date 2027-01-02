const formats={sus:'sus',usc:'usc',mmws:'mmws',ccmmws:'ccmmws',unchmmws:'unchmmws',nsld:'next_sekai',json:'next_sekai','json.gz':'next_sekai'};
export const extensions=Object.keys(formats);
let pending;
function engine(){return pending??=(import('./rg.mjs?v=metadata1').then(m=>m.default({locateFile:(name)=>new URL(name+'?v=metadata1',import.meta.url).href})).catch(e=>{pending=null;throw e}));}
export function convert(bytes,target,options={}){return readScore(bytes,target,options)}
export function inspectChart(bytes,options={}){return readScore(bytes,null,options)}
export function scoreMetadata(combo,score){
 let lo=null,hi=null;
 const bpms=new Set();
 for(const n of score?.notes||[]){const bpm=Number(n.bpm);if(n.kind!=='Bpm'||!Number.isFinite(bpm)||bpm<=0)continue;bpms.add(bpm);lo=lo===null?bpm:Math.min(lo,bpm);hi=hi===null?bpm:Math.max(hi,bpm);}
 // Only the metadata display changes. Check every tempo, not just the extremes.
 const octaveOnly=lo!==null&&lo!==hi&&Array.from(bpms).every(bpm=>{
  const exponent=Math.round(Math.log2(bpm/lo));
  return Number.isFinite(exponent)&&lo*2**exponent===bpm;
 });
 return {combo:Number.isSafeInteger(combo)&&combo>0?combo:null,bpm:lo===null?'':lo===hi?String(lo):octaveOnly?lo+'*':lo+'–'+hi};
}
async function readScore(bytes,target,{source='auto',musicId=0,strategyPreview=false,events}={}){
 const m=await engine(),alloc=[],owned=[];let score=0;
 const mem=n=>{const p=m._malloc(Math.max(n,1));if(!p)throw Error('Out of memory');alloc.push(p);return p};
 const str=s=>{const p=mem(m.lengthBytesUTF8(s)+1);m.stringToUTF8(s,p,m.lengthBytesUTF8(s)+1);return p};
 const check=n=>{if(n)throw Error(m.UTF8ToString(m._rg_last_error())||'Conversion failed')};
 const ptr=p=>m.getValue(p,'i32')>>>0;
 try{
  bytes=new Uint8Array(bytes);const data=mem(bytes.length);if(!m.HEAPU8)throw Error('Converter memory export missing; updated WebAssembly required');m.HEAPU8.set(bytes,data);
  const out=mem(4),size=mem(4);
  let format=formats[source];
  if(source==='auto'){check(m._rg_detect(data,bytes.length,0,out));const p=ptr(out);owned.push(p);format=JSON.parse(m.UTF8ToString(p)).find(f=>Object.values(formats).includes(f));}
  if(!format||(target!==null&&!formats[target]))throw Error('Unsupported chart format');
  check(m._rg_load(str(format),data,bytes.length,strategyPreview&&format==="next_sekai"?str('{"error_on_unsupported_feature":false}'):0,out,0));score=ptr(out);
  if(strategyPreview&&Array.isArray(events)){check(m._rg_score_query(score,str('combo_events'),0,out));const p=ptr(out);owned.push(p);for(const row of JSON.parse(m.UTF8ToString(p)))events.push(row[2]);}
  if(target===null){
   if(!m._rg_score_query||!m._rg_score_to_json)throw Error('Chart analyzer requires the updated converter.');
   check(m._rg_score_query(score,str('combo_count'),0,out));let p=ptr(out);owned.push(p);const combo=JSON.parse(m.UTF8ToString(p));
   check(m._rg_score_to_json(score,0,out));p=ptr(out);owned.push(p);
   return scoreMetadata(combo,JSON.parse(m.UTF8ToString(p)));
  }
  const options=formats[target]==='next_sekai'?{compressed:target!=='json'}:{};
  check(m._rg_export(str(formats[target]),score,str(JSON.stringify(options)),out,size,0));
  const p=ptr(out);owned.push(p);return m.HEAPU8.slice(p,p+ptr(size));
 }finally{if(score)m._rg_score_free(score);for(const p of owned)m._rg_free(p);for(const p of alloc)m._free(p);}
}
export async function downloadConverted(url,name,target,options){
 const response=await fetch(url);if(!response.ok)throw Error('Chart download failed');
 const data=await convert(await response.arrayBuffer(),target,options);
 const href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
 const a=document.createElement('a');a.href=href;a.download=name.replace(/\.json\.gz$/i,'')+'.'+target;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
}
