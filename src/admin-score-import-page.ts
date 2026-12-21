export const adminScoreImportPage=()=>String.raw`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>XX! Admin score import</title>
<style>body{font:16px system-ui;max-width:760px;margin:32px auto;padding:16px;background:#151923;color:#f5f7ff}button,input{font:inherit;margin:8px 0;padding:10px}label{display:block}button{border:0;border-radius:8px;background:#b9d1ff;color:#152442;cursor:pointer}progress{width:100%;height:20px}pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:50vh;overflow:auto}p{line-height:1.5}</style>
<h1>XX! Admin score import</h1>
<p>Import validated SCP batches for your account and score JSON files for registered users. Files stay private and are processed individually. Existing score data is checked for duplicates.</p>
<label for="files">Prepared SCP and Sheets files</label><input id="files" type="file" accept=".scp,.json" multiple>
<div><button id="start" disabled>Start import</button> <button id="pause" disabled>Pause after this batch</button></div>
<p id="status" role="status">Select prepared files.</p><progress id="progress" value="0" max="1"></progress><pre id="report"></pre>
<script>
const input=document.querySelector('#files'),start=document.querySelector('#start'),pause=document.querySelector('#pause'),status=document.querySelector('#status'),bar=document.querySelector('#progress'),report=document.querySelector('#report');
let running=false,paused=false;
input.onchange=()=>{start.disabled=!input.files.length;status.textContent=input.files.length+' batches selected.'};
pause.onclick=()=>{paused=true;pause.disabled=true;status.textContent='Pausing after the current batch…'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function importFile(file,position,total){
 const scp=file.name.toLowerCase().endsWith('.scp');
 if(scp&&file.size>8*1024*1024||!scp&&file.size>256*1024)throw Error('Batch exceeds size limit.');
 const endpoint=scp?'/api/user/scores?import=scp&progress=1':'/api/admin/score-import/sheets';
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':scp?'application/octet-stream':'application/json'},body:file});
 if(!response.ok)throw Error('HTTP '+response.status);
 const reader=response.body.getReader(),decoder=new TextDecoder();let pending='',result=null;
 try{
  for(;;){const {value,done}=await reader.read();pending+=decoder.decode(value,{stream:!done});let lines=pending.split('\n');pending=lines.pop();
   if(done&&pending.trim())lines.push(pending);
   for(const line of lines){if(!line.trim())continue;const event=JSON.parse(line);
    if(event.type==='error')throw Error(event.message||'Import failed');
    if(event.type==='complete')result=event;
    status.textContent='Batch '+position+'/'+total+' · '+file.name+' · '+(event.processed??event.total??0)+'/'+(event.total??'?');
   }if(done)break;
  }
 }finally{reader.releaseLock()}
 if(!result)throw Error('No completion acknowledgement');
 return result;
}
start.onclick=async()=>{
 if(running)return;running=true;paused=false;start.disabled=input.disabled=true;pause.disabled=false;
 const files=Array.from(input.files).sort((a,b)=>a.name.localeCompare(b.name));const totals={added:0,updated:0,unchanged:0,rejected:0};bar.max=files.length;bar.value=0;report.textContent='';
 let cursor=0;
 try{
  for(;cursor<files.length&&!paused;cursor++){
   const file=files[cursor];let result;
   for(let attempt=0;attempt<3;attempt++){try{result=await importFile(file,cursor+1,files.length);break}catch(e){status.textContent='Retrying '+file.name+' · '+e.message;if(attempt===2)throw e;await sleep(1000*(attempt+1));}}
   for(const key of Object.keys(totals))totals[key]+=Number(result[key]||0);
   report.textContent+=file.name+': '+['added','updated','unchanged','rejected'].map(k=>result[k]+' '+k).join(' · ')+'\n';
   if(result.reasons?.length)report.textContent+=result.reasons.join('\n')+'\n';
   bar.value=cursor+1;
  }
  status.textContent=(paused?'Paused':'Complete')+' · '+cursor+'/'+files.length+' batches · '+Object.keys(totals).map(k=>totals[k]+' '+k).join(' · ');
 }catch(e){status.textContent='Stopped at '+files[cursor]?.name+' · '+e.message+'. Select remaining batches to resume.'}
 finally{running=false;input.disabled=false;start.disabled=false;pause.disabled=true}
};
</script></html>`
