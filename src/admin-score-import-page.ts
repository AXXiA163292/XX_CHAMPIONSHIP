import {scpBatchScript} from './scp-batches.ts'
import {sheetPasteScript} from './sheets-paste.ts'
export const adminScoreImportPage=()=>String.raw`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>XX! Admin score import</title>
<style>body{font:16px system-ui;max-width:760px;margin:32px auto;padding:16px;background:#151923;color:#f5f7ff}button,input,textarea{font:inherit;margin:8px 0;padding:10px;box-sizing:border-box}textarea{width:100%;min-height:110px;border:1px solid #71829a;border-radius:8px;background:#1f2631;color:inherit}fieldset{border:1px solid #71829a;border-radius:10px;margin:12px 0;padding:12px}legend{font-weight:600}label{display:block}button{border:0;border-radius:8px;background:#b9d1ff;color:#152442;cursor:pointer}progress{width:100%;height:20px}pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:50vh;overflow:auto}p{line-height:1.5}</style>
<h1>XX! Admin score import</h1>
<p>Import SCP archives for your account and Sheets JSON exports for registered users. Large files are split automatically. Existing scores are checked for duplicates.</p>
<label for="files">SCP archives and Sheets JSON exports</label><input id="files" type="file" accept=".scp,.json" multiple>
<fieldset id="sheetPaste"><legend>Paste score rows from Sheets</legend>
<label for="sheetHandle">Sonolus handle</label><input id="sheetHandle" type="text" inputmode="numeric" placeholder="163292" maxlength="24">
<label for="sheetRows">Copy the header and score rows from a player tab, then paste them here.</label>
<textarea id="sheetRows" placeholder="Paste cells from Google Sheets" spellcheck="false"></textarea>
<button id="queueSheets" type="button">Add to import queue</button><span id="pasteStatus" role="status"></span></fieldset>
<div><button id="start" disabled>Start import</button> <button id="pause" disabled>Pause after this batch</button></div>
<p id="status" role="status">Select files to import.</p><progress id="progress" value="0" max="1"></progress><pre id="report"></pre>
<script>
const sheetPaste=document.querySelector('#sheetPaste'),sheetHandle=document.querySelector('#sheetHandle'),sheetRows=document.querySelector('#sheetRows'),queueSheets=document.querySelector('#queueSheets'),pasteStatus=document.querySelector('#pasteStatus');
const input=document.querySelector('#files'),start=document.querySelector('#start'),pause=document.querySelector('#pause'),status=document.querySelector('#status'),bar=document.querySelector('#progress'),report=document.querySelector('#report');
let running=false,paused=false,cursor=0,offset=0,files=[],totals={added:0,updated:0,unchanged:0,rejected:0};
${scpBatchScript}
${sheetPasteScript}
input.onchange=()=>{files=Array.from(input.files).sort((a,b)=>a.name.localeCompare(b.name));cursor=offset=0;totals={added:0,updated:0,unchanged:0,rejected:0};report.textContent='';bar.max=Math.max(1,files.length);bar.value=0;start.disabled=!files.length;start.textContent='Start import';status.textContent=files.length+' files selected.'};
queueSheets.onclick=()=>{
 if(running)return;
 const handle=sheetHandle.value.trim();
 if(!/^\d{1,24}$/.test(handle)){pasteStatus.textContent='Enter a valid Sonolus handle.';return}
 try{
  const rows=parseSheetsPaste(sheetRows.value);
  const file=new File([JSON.stringify({handle,rows})],'Sheets-'+handle+'-'+(files.length+1)+'.json',{type:'application/json'});
  files.push(file);bar.max=Math.max(1,files.length);start.disabled=false;start.textContent=cursor||offset?'Resume import':'Start import';sheetRows.value='';
  pasteStatus.textContent=' '+rows.length+' rows queued.';status.textContent=files.length+' files queued.';
 }catch(error){pasteStatus.textContent=' '+error.message}
};
pause.onclick=()=>{paused=true;pause.disabled=true;status.textContent='Pausing after the current batch…'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function importFile(file,position,total,scp,body){
 if(scp&&body.size>32*1024*1024||!scp&&body.size>256*1024)throw Error('Batch exceeds size limit.');
 const endpoint=scp?'/api/user/scores?import=scp&progress=1':'/api/admin/score-import/sheets';
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':scp?'application/octet-stream':'application/json'},body});
 if(!response.ok)throw Error('HTTP '+response.status);
 const reader=response.body.getReader(),decoder=new TextDecoder();let pending='',result=null;
 try{
  for(;;){const {value,done}=await reader.read();pending+=decoder.decode(value,{stream:!done});let lines=pending.split('\n');pending=lines.pop();
   if(done&&pending.trim())lines.push(pending);
   for(const line of lines){if(!line.trim())continue;const event=JSON.parse(line);
    if(event.type==='error')throw Error(event.message||'Import failed');
    if(event.type==='complete')result=event;
    status.textContent='File '+position+'/'+total+' · '+file.name+' · '+(event.processed??event.total??0)+'/'+(event.total??'?');
   }if(done)break;
  }
 }finally{reader.releaseLock()}
 if(!result)throw Error('No completion acknowledgement');
 return result;
}
async function* batches(file,from,scp){
 if(scp){
  const archive=await openScpBatches(file);
  for await(const batch of archive.batches(40,from))yield {body:batch.body,count:batch.count,total:archive.total};
 }else{
  const data=JSON.parse(await file.text());
  if(!Array.isArray(data?.rows)||!/^\d{1,24}$/.test(String(data.handle||'')))throw Error('Expected Sheets JSON containing handle and rows.');
  for(let i=from;i<data.rows.length;){
   let count=Math.min(40,data.rows.length-i),body;
   while(count>0){body=new Blob([JSON.stringify({handle:String(data.handle),rows:data.rows.slice(i,i+count)})],{type:'application/json'});if(body.size<=256*1024)break;count=Math.floor(count/2)}
   if(!count)throw Error('A Sheets row exceeds the import limit.');
   yield {body,count,total:data.rows.length};i+=count;
  }
 }
}
start.onclick=async()=>{
 if(running)return;running=true;paused=false;start.disabled=input.disabled=sheetPaste.disabled=true;pause.disabled=false;
 try{
  while(cursor<files.length&&!paused){
   const file=files[cursor],scp=file.name.toLowerCase().endsWith('.scp');
   for await(const batch of batches(file,offset,scp)){
    if(paused)break;
    let result;
    for(let attempt=0;attempt<3;attempt++){try{result=await importFile(file,cursor+1,files.length,scp,batch.body);break}catch(e){status.textContent='Retrying '+file.name+' · '+e.message;if(attempt===2)throw e;await sleep(1000*(attempt+1));}}
    for(const key of Object.keys(totals))totals[key]+=Number(result[key]||0);
    offset+=batch.count;
    report.textContent+=file.name+' · '+offset+'/'+batch.total+': '+['added','updated','unchanged','rejected'].map(k=>result[k]+' '+k).join(' · ')+'\n';
    if(result.reasons?.length)report.textContent+=result.reasons.join('\n')+'\n';
    bar.value=cursor+offset/Math.max(1,batch.total);
   }
   if(!paused){cursor++;offset=0;bar.value=cursor}
  }
  status.textContent=(paused?'Paused':'Complete')+' · '+cursor+'/'+files.length+' files · '+Object.keys(totals).map(k=>totals[k]+' '+k).join(' · ');
 }catch(e){status.textContent='Stopped at '+files[cursor]?.name+' · '+e.message+'. Resume to retry this batch.'}
 finally{running=false;input.disabled=sheetPaste.disabled=false;start.disabled=cursor>=files.length;start.textContent=cursor||offset?'Resume import':'Start import';pause.disabled=true}
};
</script></html>`
