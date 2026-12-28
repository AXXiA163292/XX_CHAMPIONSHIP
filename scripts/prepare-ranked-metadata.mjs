import {buildRankedMetadataRows} from '../src/sheets.ts'
import assert from 'node:assert/strict'
assert(process.env.RANKING_ADMIN_KEY,'Missing ranking admin key')
const rows=await buildRankedMetadataRows()
const body=JSON.stringify(rows)
let error
for(let attempt=0;attempt<6;attempt++){
 try{
  const response=await fetch(process.env.WORKER_URL+'/refresh?part=prepare',{method:'POST',headers:{Authorization:'Bearer '+process.env.RANKING_ADMIN_KEY,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(120000)})
  if(!response.ok)throw Error('Metadata upload HTTP '+response.status)
  const result=await response.json()
  if(result.ok===true&&result.part==='prepare'&&result.rows===rows.length-1){
   console.log('Prepared ranked metadata:',result.rows,'songs')
  }else if(result.ok===true&&result.part==='prepare'&&!('rows' in result)&&Array.isArray(result.errors)&&!result.errors.length){
   // During rollout an older Worker may complete its own preparation instead of accepting the upload.
   console.warn('::warning::Legacy Worker confirmed successful metadata preparation; CI upload pending Worker deployment')
  }else throw Error('Worker did not confirm successful metadata preparation')
  error=null;break
 }catch(e){error=e;console.error(String(e));if(attempt<5)await new Promise(r=>setTimeout(r,15000))}
}
if(error)throw error
