import { DurableObject } from 'cloudflare:workers'
import type { Env } from './types.ts'
import {googleSheetsRequest,CHAMPIONSHIP_SPREADSHEET_ID,championshipChartStorageRestricted} from './google-sheets.ts'
import type {ChampionshipChart} from './championship.ts'
import {missingAlternates,missingChartFields,CUSTOM_EDITOR_SHEET,SHEET_FIELDS,CREATION_SHEET_FIELDS,validSongId,DESCRIPTION_FIELDS,descriptionValues,updateDescription,unchChartId,sheetColumn,type DescriptionField} from './custom-editor-fields.ts'

import {customSongGroupId} from './custom-song-id.ts'
import {SHARED_SONG_FIELDS,isSharedSongField,sharedSongState,sharedSongUpdates,splitSongChanges,formulaCell,type SharedRow} from './custom-editor-shared.ts'
import {adminColumnPlan,adminColumnRows,buildAdminCatalog} from './custom-editor-catalog.ts'
import {ASSETS,assetName,isAssetKind,nextCustomSongId,normalizedCreate,editableAssets,requiredAssets,multipartParts,type AssetKind,type StagedAsset} from './custom-editor-upload.ts'

const API='https://api.untitledcharts.com'
const CALLBACK='https://xx.axxia163292.workers.dev/api/admin/custom-editor/callback'
const SCOPES='chart:read chart:metadata chart:edit chart:upload chart:visibility user:read'
const DAY=86400000
type Tokens={access:string;refresh:string;expires:number}
type OAuthState={state:string;verifier:string;expires:number}
type SheetValue=string|number|boolean
type Row=Record<string,string>
const XX_ROW_OFFSET=1000000
const isXX=(id:unknown)=>/^X/i.test(String(id??''))
const sourceFor=(xx:boolean)=>xx?{id:CHAMPIONSHIP_SPREADSHEET_ID,tab:"'custom_XX!'!"}:{id:CUSTOM_EDITOR_SHEET,tab:'custom!'}
const rowFor=(row:number)=>({xx:row>XX_ROW_OFFSET,row:row>XX_ROW_OFFSET?row-XX_ROW_OFFSET:row})
const validRow=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&rowFor(value).row>=2&&rowFor(value).row<=50000

type UploadJob={
 id:string;mode:'create'|'edit';status:'draft'|'queued'|'sending'|'registered'|'needs-sheet'|'complete'|'failed'|'uncertain';created:number;updated:number;next:number;
 songId?:string;input?:string;row?:number;remoteVersion?:string;metadata:Record<string,unknown>;sheet?:Record<string,SheetValue>;descriptionFields?:DescriptionField[];assets:StagedAsset[];chartId?:string;error?:string
}
const jobKey=(id:string)=>'upload-job/'+id
const stagedKey=(id:string,kind:AssetKind)=>'private/custom-editor-staging/'+id+'/'+kind
const activeJob=(j:UploadJob)=>['draft','queued','sending','registered','needs-sheet'].includes(j.status)
const jobId=(value:unknown)=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
const fileCooldown=60000

const fallback:Record<DescriptionField,string>={combo:'TotalNoteCount',bpm:'bpm',length:'Length',judgment:'Judgement_en',elements:'Elements_en'}
const clean=(v:unknown)=>String(v??'').trim()
const present=(v:unknown)=>{const s=clean(v);return s==='-'||/^#(?:N\/A|REF!|VALUE!|ERROR!)/.test(s)?'':s}
const respond=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
const challenge=async(v:string)=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')
type Values={values?:SheetValue[][]}
type Batch={valueRanges?:Values[]}
type Chart={id:string;title:string;artists:string|null;charter:string;rating:number;difficulty:string|null;description:string|null;status:string;updated_at:string;viewer?:unknown}
class EditorError extends Error{constructor(public status:number,message:string){super(message)}}
const fail=(status:number,message:string):never=>{throw new EditorError(status,message)}
const rowRecord=(headers:SheetValue[],cells:SheetValue[]):Row=>Object.fromEntries(headers.map((h,i)=>[clean(h),clean(cells[i])]).filter(([h])=>h))
async function sheetRanges(env:Env,ranges:string[],formula=false,xx=false){
 const source=sourceFor(xx)
 const query=new URLSearchParams({valueRenderOption:formula?'FORMULA':'FORMATTED_VALUE'})
 for(const range of ranges)query.append('ranges',source.tab+range)
 try{
  return (await googleSheetsRequest<Batch>(env,'/values:batchGet?'+query,{},source.id)).valueRanges?.map(v=>v.values??[])??[]
 }catch(error){
  const reason=error instanceof Error?error.message:''
  if(reason.includes('Sheets is busy'))throw new EditorError(429,'Sheets is busy. Retry in a minute.')
  const tab=xx?'custom_XX!':'custom'
  throw new EditorError(502,reason.includes('API 403')?'Worker needs read access to '+tab+'.':reason.includes('API 400')?'Check the tab name and column range for '+tab+'.':'Could not read '+tab+'. Retry or check the Sheets connection.')
 }
}
async function sheetRow(env:Env,encoded:number){
 const {xx,row}=rowFor(encoded)
 const [header,cells]=await sheetRanges(env,['A1:DS1','A'+row+':DS'+row],false,xx)
 const headers=header?.[0]??[],values=cells?.[0]??[]
 if(!headers.includes('input')||!headers.includes('Ranked'))fail(502,'Custom sheet headers changed.')
 const fields=rowRecord(headers,values)
 if(!fields.input||isXX(fields.id)!==xx)fail(404,'Chart row not found.')
 return {headers,fields,values}
}
async function version(values:SheetValue[]){return challenge(JSON.stringify(values))}
type SheetUpdate={range:string;values:SheetValue[][]}
async function songRows(env:Env,id:string):Promise<SharedRow[]>{
 const group=customSongGroupId(id)
 if(!group)return []
 const lists=await Promise.all([false,true].map(async xx=>{
  const [index,header]=await sheetRanges(env,['A1:C','A1:DS1'],false,xx)
  const headers=header?.[0]??[]
  const matches=(index??[]).flatMap((cells,i)=>i>0&&clean(cells[2])&&isXX(cells[0])===xx&&customSongGroupId(clean(cells[0]))===group?[i+1]:[])
  if(!matches.length)return []
  if(matches.length>64)fail(409,'Too many rows share this song ID.')
  const ranges=matches.map(row=>'A'+row+':DS'+row)
  const [values,formulas]=await Promise.all([sheetRanges(env,ranges,false,xx),sheetRanges(env,ranges,true,xx)])
  return matches.map((row,i)=>({row,xx,headers,fields:rowRecord(headers,values[i]?.[0]??[]),formulas:formulas[i]?.[0]??[]}))
   .filter(r=>r.fields.input&&customSongGroupId(r.fields.id)===group&&isXX(r.fields.id)===xx)
 }))
 return lists.flat()
}
async function songState(rows:SharedRow[]){
 const state=sharedSongState(rows)
 return {...state,version:await challenge(JSON.stringify(rows.map(r=>[r.xx,r.row,r.fields.id,r.fields.input,...SHARED_SONG_FIELDS.map(k=>[r.fields[k],formulaCell(r.formulas[r.headers.findIndex(h=>clean(h)===k)])])]))),
  charts:rows.map(r=>({url:r.fields.input,title:r.fields.title,difficulty:r.fields.difficultyOverride||r.fields.difficulty,rating:Number(r.fields.playLevel)||0,isPlus:/^(true|1)$/i.test(r.fields.IsPlus),jacketUrl:r.fields.jacketUrl}))}
}
function sharedUpdates(rows:SharedRow[],changes:Record<string,unknown>){
 try{return sharedSongUpdates(rows,changes)}catch(e){fail(409,e instanceof Error?e.message:'Shared metadata update failed.')}
}
async function writeUpdates(env:Env,xx:boolean,updates:SheetUpdate[]){
 if(updates.length)await googleSheetsRequest(env,'/values:batchUpdate',{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:updates})},sourceFor(xx).id)
}
function appendShared(updates:Map<boolean,SheetUpdate[]>,rows:SharedRow[],changes:Record<string,unknown>){
 for(const update of sharedUpdates(rows,changes)??[]){
  const group=updates.get(update.xx)||[]
  group.push({range:sourceFor(update.xx).tab+update.column+update.row,values:[[update.value]]})
  updates.set(update.xx,group)
 }
}
async function writeAllUpdates(env:Env,updates:Map<boolean,SheetUpdate[]>){
 if(updates.get(true)?.length&&!await championshipChartStorageRestricted(env))fail(409,'Set XX! Google Sheets General access to Restricted before editing X charts.')
 let written=0
 try{for(const [xx,values] of updates){await writeUpdates(env,xx,values);written+=values.length}}
 catch{fail(502,written?'Some Sheets metadata was saved. Reopen the song and retry remaining changes.':'Sheets update failed. No changes were confirmed.')}
 return written
}
export class CustomEditor extends DurableObject<Env>{
 private tail:Promise<unknown>=Promise.resolve()
 private serialize<T>(task:()=>Promise<T>){const result=this.tail.then(task,task);this.tail=result.catch(()=>{});return result}
 private async exchange(data:URLSearchParams){
  const id=this.env.UNCH_OAUTH_CLIENT_ID
  if(!id)fail(503,'UnCh OAuth client ID is not configured.')
  data.set('client_id',id!)
  if(this.env.UNCH_OAUTH_CLIENT_SECRET)data.set('client_secret',this.env.UNCH_OAUTH_CLIENT_SECRET)
  const r=await fetch(API+'/v1/oauth/token',{method:'POST',body:data,redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!r.ok)fail(r.status===400?409:502,'UnCh token exchange failed. Reconnect if authorization expired.')
  const x=await r.json<{access_token?:string;refresh_token?:string;expires_in?:number}>()
  if(!x.access_token||!x.refresh_token)fail(502,'UnCh did not return valid tokens.')
  const t:Tokens={access:x.access_token!,refresh:x.refresh_token!,expires:Date.now()+1000*(Number(x.expires_in)||3600)}
  await this.ctx.storage.put('tokens',t)
  await this.ctx.storage.put('token-refresh-at',Date.now()+7*DAY)
  await this.schedule()
  return t
 }
 private async token(force=false){
  if(!this.env.UNCH_OAUTH_CLIENT_ID)fail(503,'UnCh OAuth client ID is not configured.')
  const t=await this.ctx.storage.get<Tokens>('tokens')
  if(!t)fail(409,'Connect Untitled Charts first.')
  if(!force&&t!.expires>Date.now()+120000)return t!.access
  return (await this.exchange(new URLSearchParams({grant_type:'refresh_token',refresh_token:t!.refresh}))).access
 }
 async alarm(){
  await this.serialize(async()=>{
   try{
    const now=Date.now(),refresh=await this.ctx.storage.get<number>('token-refresh-at')
    if(refresh&&refresh<=now){try{await this.token(true)}catch{await this.ctx.storage.put('token-refresh-at',now+DAY)}}
    const jobs=await this.jobs()
    for(const job of jobs){
     if(job.status==='sending'){job.status='uncertain';job.error='Worker restarted during upload. Check UnCh before retrying.';await this.saveJob(job);await this.cleanup(job).catch(()=>{})}
     else if(job.status==='draft'&&job.created+DAY<=now){job.status='failed';job.error='Draft expired.';await this.saveJob(job);await this.cleanup(job).catch(()=>{})}
     else if(!activeJob(job)&&job.updated+7*DAY<=now)await this.ctx.storage.delete(jobKey(job.id))
    }
    const after=await this.ctx.storage.get<number>('file-write-after')||0
    const next=jobs.find(j=>j.status==='registered'&&j.next<=now)||jobs.find(j=>j.status==='queued'&&j.next<=now&&after<=now)
    if(next)await this.runUpload(next)
   }finally{await this.schedule()}
  })
 }
 private async unch(path:string,init:RequestInit={}){
  const t=await this.token()
  const response=await fetch(API+path,{...init,headers:{Authorization:'Bearer '+t},redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!response.ok)fail(response.status===403?403:response.status===429?429:502,'UnCh returned HTTP '+response.status+'. Check chart permissions and try again.')
  return response
 }
 private async chart(input:string){const id=unchChartId(input);return id?await (await this.unch('/v1/charts/'+id)).json<Chart>():null}

 private async getJob(id:unknown){if(!jobId(id))fail(400,'Unknown upload job.');const job=await this.ctx.storage.get<UploadJob>(jobKey(String(id)));if(!job)fail(404,'Upload job not found.');return job!}
 private async jobs(){return [...(await this.ctx.storage.list<UploadJob>({prefix:'upload-job/'})).values()].sort((a,b)=>a.created-b.created)}
 private async saveJob(job:UploadJob){job.updated=Date.now();await this.ctx.storage.put(jobKey(job.id),job)}
 private async cleanup(job:UploadJob){await Promise.all(job.assets.map(a=>this.env.SONOLUS_ASSETS_BUCKET.delete(stagedKey(job.id,a.kind))))}
 private async schedule(){
  const jobs=await this.jobs(),now=Date.now(),after=await this.ctx.storage.get<number>('file-write-after')||0
  const dates=jobs.flatMap(j=>j.status==='queued'||j.status==='registered'?[Math.max(now+100,j.next,j.status==='queued'?after:0)]:j.status==='draft'?[j.created+DAY]:j.status==='sending'?[now+1000]:activeJob(j)?[]:[j.updated+7*DAY])
  const refresh=await this.ctx.storage.get<number>('token-refresh-at')
  if(refresh)dates.push(refresh)
  if(dates.length)await this.ctx.storage.setAlarm(Math.max(now+100,Math.min(...dates)))
  else await this.ctx.storage.deleteAlarm()
 }
 syncAlternates(songs:ChampionshipChart[]){
  return this.serialize(async()=>{
   const [xx]=await sheetRanges(this.env,['A1:C'],false,true)
   if(!missingAlternates(songs,xx??[],[]).size)return
   const [regular]=await sheetRanges(this.env,['A1:C'])
   if(!regular?.length)throw Error('Missing custom chart index')
   for(const [chartId,{songId,chart}] of missingAlternates(songs,xx??[],regular)){
    const now=Date.now()
    await this.register({id:random(),mode:'create',status:'registered',created:now,updated:now,next:now,
     songId,chartId,metadata:{...chart},sheet:{Ranked:false,IsPlus:!!chart.isPlus},assets:[]})
   }
  })
 }
 private async registrationPlan(job:UploadJob,skipLocked=false){
  if(!job.songId)throw Error('Missing song ID.')
  const xx=isXX(job.songId),source=sourceFor(xx)
  if(xx&&!await championshipChartStorageRestricted(this.env))fail(409,'Set XX! Google Sheets General access to Restricted before creating X charts.')
  const [values]=await sheetRanges(this.env,['A1:C'],false,xx)
  if(!values?.length||clean(values[0][0])!=='id'||clean(values[0][2])!=='input')throw Error('Custom sheet column identity changed.')
  // A retry never calls UnCh again. Locate a matching existing row first.
  if(job.chartId&&values.slice(1).some(r=>unchChartId(clean(r[2]))===job.chartId||clean(r[2])===job.chartId))return []
  let row=2;for(let i=1;i<values.length;i++)if(clean(values[i][0])||clean(values[i][2]))row=i+2
  const [headers,formulas]=await sheetRanges(this.env,['A1:DS1','A'+row+':DS'+row],true,xx)
  if(clean(formulas?.[0]?.[0])||clean(formulas?.[0]?.[2]))throw Error('No safe empty source row.')
  const updates:{range:string;values:SheetValue[][]}[]=[{range:source.tab+'A'+row,values:[[job.songId]]}]
  if(job.chartId){
   updates.push({range:source.tab+'C'+row,values:[['https://untitledcharts.com/levels/UnCh-'+job.chartId]]})
   if(xx)updates.push({range:source.tab+'D'+row+':M'+row,values:[[job.chartId,String(job.metadata.title??''),String(job.metadata.artists??''),String(job.metadata.author??''),Number(job.metadata.rating)||0,String(job.metadata.difficulty??''),String(job.metadata.description??''),'-','False','Unlisted']]})
  }
  for(const [key,value] of Object.entries(job.sheet??{})){
   const index=(headers?.[0]??[]).findIndex(h=>clean(h)===key)
   if(index<0||!(CREATION_SHEET_FIELDS as readonly string[]).includes(key)||String(formulas?.[0]?.[index]??'').startsWith('=')){if(skipLocked&&index>=0&&String(formulas?.[0]?.[index]??'').startsWith('='))continue;throw Error('Cannot write creation field '+key+'.')}
   updates.push({range:source.tab+sheetColumn(index)+row,values:[[value]]})
  }
  // The XX tab extracts BPM, combo and length from the description via adjacent array formulas.
  if(xx)for(const {index,value} of missingChartFields(job.metadata,headers?.[0]??[],formulas?.[0]??[],job.sheet).filter(({index})=>{
   const field=headers?.[0]?.[index],desc=String(job.metadata.description||'')
   return !(String(formulas?.[0]?.[index-1]??'').startsWith('=')&&
    (field==='TotalNoteCount'&&/^Combo •.+/m.test(desc)||field==='bpm'&&/^BPM •.+/m.test(desc)||field==='gameLength'&&/^Length •.+/m.test(desc)))
  }))
   updates.push({range:source.tab+sheetColumn(index)+row,values:[[value]]})
  return updates
 }
 private async register(job:UploadJob,skipLocked=false){
  if(!job.chartId)throw Error('Missing returned UnCh ID.')
  const data=await this.registrationPlan(job,skipLocked)
  if(data.length)await googleSheetsRequest(this.env,'/values:batchUpdate',{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data})},sourceFor(isXX(job.songId)).id)
 }
 private async sendFiles(job:UploadJob){
  const metadata={...job.metadata}
  if(job.mode==='edit')for(const a of job.assets)metadata[ASSETS[a.kind].flag]=true
  const boundary='xx-upload-'+random(),parts=multipartParts(boundary,metadata,job.assets)
  // Verify staging before starting an irreversible remote operation.
  for(const a of job.assets){const obj=await this.env.SONOLUS_ASSETS_BUCKET.head(stagedKey(job.id,a.kind));if(!obj||obj.size!==a.size)throw new EditorError(409,'Staged file missing or changed.')}
  const token=await this.token()
  const stream=new FixedLengthStream(parts.length),writer=stream.writable.getWriter()
  const produce=(async()=>{
   try{
    await writer.write(parts.start)
    for(const {asset,header} of parts.files){
     await writer.write(header)
     const obj=await this.env.SONOLUS_ASSETS_BUCKET.get(stagedKey(job.id,asset.kind))
     if(!obj)throw Error('Staged file missing.')
     const reader=obj.body.getReader()
     try{for(;;){const x=await reader.read();if(x.done)break;await writer.write(x.value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
     await writer.write(parts.newline)
    }
    await writer.write(parts.end)
    await writer.close()
   }catch(e){await writer.abort(e).catch(()=>{});throw e}
  })()
  try{
   const response=await fetch(API+'/v1/charts'+(job.mode==='edit'?'/'+unchChartId(job.input!):''),{
    method:job.mode==='create'?'POST':'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/form-data; boundary='+boundary},body:stream.readable,redirect:'error',signal:AbortSignal.timeout(180000)
   })
   if(!response.ok){await writer.abort().catch(()=>{});await produce.catch(()=>{});return response}
   await produce
   return response
  }catch(e){await writer.abort().catch(()=>{});await produce.catch(()=>{});throw e}
 }
 private async runUpload(job:UploadJob){
  if(job.status==='registered'){
   try{await this.register(job);job.status='complete';job.error=undefined}catch{job.status='needs-sheet';job.error='UnCh uploaded successfully. Retry sheet registration; do not create another chart.'}
   await this.saveJob(job);return
  }
  if(job.status!=='queued')return
  if(job.mode==='create'){
   try{await this.registrationPlan(job)}catch{job.status='failed';job.error='Sheet row is no longer writable. Reopen chart creation.';await this.saveJob(job);await this.cleanup(job).catch(()=>{});return}
  }
  if(job.mode==='edit'){
   try{
    const row=await sheetRow(this.env,job.row!)
    if(row.fields.input!==job.input)throw Error()
    const chart=await this.chart(job.input!)
    if(!chart||chart.updated_at!==job.remoteVersion)throw Error()
   }catch{job.status='failed';job.error='Chart changed or could not be verified. Reopen it before trying again.';await this.saveJob(job);await this.cleanup(job).catch(()=>{});return}
  }
  job.status='sending';await this.saveJob(job)
  await this.ctx.storage.put('file-write-after',Date.now()+fileCooldown)
  try{
   const response=await this.sendFiles(job)
   if(response.status===429){
    const delay=Number(response.headers.get('Retry-After'))
    job.status='queued';job.next=Date.now()+Math.max(fileCooldown,Number.isFinite(delay)?delay*1000:0);await this.ctx.storage.put('file-write-after',job.next);await this.saveJob(job);return
   }
   await this.ctx.storage.put('file-write-after',Date.now()+fileCooldown)
   if(!response.ok){
    job.status=response.status>=500?'uncertain':'failed'
    job.error='UnCh returned HTTP '+response.status+(job.status==='uncertain'?'. Check your account before retrying.':'. Check permissions and file requirements.')
   }else if(job.mode==='create'){
    const chart=await response.json<{id?:string}>()
    if(!chart.id||!/^[a-f0-9]{32}$/i.test(chart.id))throw Error('Missing new chart ID.')
    // Persist the provider ID before touching Sheets, so a failed Sheet write is recoverable.
    job.chartId=chart.id.toLowerCase();job.status='registered';job.next=Date.now();await this.saveJob(job)
    await this.cleanup(job).catch(()=>{});await this.runUpload(job);return
   }else {job.status='complete';job.error=undefined}
  }catch(e){job.status=e instanceof EditorError?'failed':'uncertain';job.error=e instanceof EditorError?e.message:'Upload outcome unknown. Check UnCh before retrying.'}
  await this.saveJob(job);await this.cleanup(job).catch(()=>{})
 }
 private async uploadRoutes(req:Request,url:URL,path:string){
  if(path==='jobs'&&req.method==='GET'){
   const jobs=await this.jobs();return respond({jobs:jobs.slice(-30).reverse()})
  }
  if(path==='new-id'&&req.method==='GET'){
   const [rows]=await sheetRanges(this.env,['A1:A'])
   const ids=[...(rows??[]).slice(1).map(r=>r[0]),...(await this.jobs()).filter(activeJob).map(j=>j.songId)]
   return respond({id:nextCustomSongId(ids)})
  }
  if(path==='draft'&&req.method==='POST'){
   if(!this.env.UNCH_OAUTH_CLIENT_ID||!await this.ctx.storage.get('tokens'))fail(409,'Connect UnCh before uploading.')
   if((await this.jobs()).filter(activeJob).length>=8)fail(409,'Finish or cancel existing upload jobs first.')
   const b=await req.json<{mode:'create'|'edit';songId?:string;metadata?:Record<string,unknown>;row?:number;input?:string;remoteVersion?:string;description?:Partial<Record<DescriptionField,string>>;sheet?:Record<string,unknown>}>()
   const id=random(),now=Date.now()
   if(Object.keys(b.description??{}).some(k=>!(k in DESCRIPTION_FIELDS)))fail(400,'Unknown description field.')
   const job:UploadJob={id,mode:b.mode,status:'draft',created:now,updated:now,next:now,metadata:{},descriptionFields:Object.keys(b.description??{}) as DescriptionField[],assets:[]}
   if(b.mode==='create'){
    if(!validSongId(b.songId))fail(400,'Enter a valid song ID.')
    try{job.metadata=normalizedCreate({...b.metadata,description:updateDescription(String(b.metadata?.description??''),b.description??{},true).text})}catch(e){fail(400,e instanceof Error?e.message:'Invalid metadata.')}
    // Preflight access to the destination before a remote creation.
    const [rows]=await sheetRanges(this.env,['A1:DS1'],false,isXX(b.songId));if(clean(rows?.[0]?.[0])!=='id'||clean(rows?.[0]?.[2])!=='input')fail(502,'Custom sheet headers changed.')
    job.sheet={}
    for(const [key,value] of Object.entries(b.sheet??{})){
     if(!(CREATION_SHEET_FIELDS as readonly string[]).includes(key)||!rows?.[0]?.some(h=>clean(h)===key))fail(400,'Unknown creation field: '+key)
     if(typeof value!=='string'&&typeof value!=='boolean'||typeof value==='string'&&value.length>20000)fail(400,'Invalid '+key)
     job.sheet[key]=key==='Ranked'||key==='IsPlus'?/^(true|1)$/i.test(String(value)):String(value)
    }
    job.songId=b.songId
    try{await this.registrationPlan(job)}catch(e){if(e instanceof EditorError)throw e;fail(409,e instanceof Error&&/^(Cannot write creation field |No safe empty source row|Custom sheet column identity changed)/.test(e.message)?e.message:'Could not prepare the custom sheet row.')}
   }else if(b.mode==='edit'){
    if(!validRow(b.row))fail(400,'Invalid chart row.')
    const row=await sheetRow(this.env,b.row!)
    if(row.fields.input!==b.input||!unchChartId(row.fields.input))fail(409,'Invalid UnCh chart.')
    const chart=await this.chart(row.fields.input)
    if(!chart||chart.updated_at!==b.remoteVersion)fail(409,'Chart changed. Reopen it first.')
    job.row=b.row;job.input=b.input;job.remoteVersion=b.remoteVersion
    for(const [key,value] of Object.entries(b.metadata??{})){
     if(!['title','artists','author','rating','difficulty'].includes(key))fail(400,'Invalid UnCh field.')
     if(key==='rating'){if(!Number.isInteger(Number(value))||Number(value)<1||Number(value)>999)fail(400,'Invalid rating.');job.metadata[key]=Number(value)}
     else{if(typeof value!=='string'||!value.trim()||value.length>50)fail(400,'Invalid '+key);job.metadata[key]=key==='difficulty'?String(value).trim().toLowerCase():String(value).trim();if(key==='difficulty'&&!['easy','normal','hard','expert','master','append','other'].includes(String(job.metadata[key])))fail(400,'Invalid difficulty.')}
    }
    if(Object.keys(b.description??{}).length){try{job.metadata.description=updateDescription(chart!.description??'',b.description??{},true).text}catch(e){fail(400,e instanceof Error?e.message:'Invalid description.')}}
   }else fail(400,'Invalid upload mode.')
   await this.saveJob(job);await this.schedule();return respond({id:job.id})
  }
  if(path==='stage'&&req.method==='PUT'){
   const job=await this.getJob(url.searchParams.get('job')),kind=url.searchParams.get('kind')
   if(job.status!=='draft')fail(409,'Upload job is no longer editable.')
   if(!isAssetKind(kind)||!editableAssets(job.mode,kind!))fail(400,'Unsupported asset type.')
   const k=kind as AssetKind;let name=''
   try{name=assetName(k,url.searchParams.get('name')||'')}catch(e){fail(400,e instanceof Error?e.message:'Invalid file.')}
   const size=Number(url.searchParams.get('size'))
   if(!Number.isSafeInteger(size)||size<=0||size>ASSETS[k].max||!req.body)fail(413,'File missing or exceeds the UnCh size limit.')
   const body=new FixedLengthStream(size)
   try{await Promise.all([req.body!.pipeTo(body.writable),this.env.SONOLUS_ASSETS_BUCKET.put(stagedKey(job.id,k),body.readable)])}catch{await this.env.SONOLUS_ASSETS_BUCKET.delete(stagedKey(job.id,k)).catch(()=>{});job.assets=job.assets.filter(a=>a.kind!==k);await this.saveJob(job);fail(400,'File upload incomplete. Please retry.')}
   job.assets=job.assets.filter(a=>a.kind!==k);job.assets.push({kind:k,name,size,type:'application/octet-stream'});await this.saveJob(job);return respond({ok:true})
  }
  if(['submit-job','cancel-job','retry-sheet'].includes(path)&&req.method==='POST'){
   const {id,acceptReset}=await req.json<{id:string;acceptReset?:boolean}>(),job=await this.getJob(id)
   if(path==='submit-job'){
    if(job.status!=='draft'||!requiredAssets(job.mode,job.assets))fail(409,'Choose all required files first.')
    if(job.assets.some(a=>a.kind==='chart')&&(!job.descriptionFields?.includes('combo')||!descriptionValues(String(job.metadata.description??'')).combo))fail(400,'Enter the new chart note count.')
    if(job.assets.some(a=>a.kind==='audio')&&(!job.descriptionFields?.includes('length')||!descriptionValues(String(job.metadata.description??'')).length))fail(400,'Enter the full audio length.')
    if(job.mode==='edit'&&job.assets.some(a=>a.kind==='audio'||a.kind==='chart')&&acceptReset!==true)fail(400,'Confirm the UnCh leaderboard reset before replacing gameplay files.')
    job.status='queued';job.next=Math.max(Date.now(),await this.ctx.storage.get<number>('file-write-after')||0)
   }else if(path==='cancel-job'){
    if(!['draft','queued'].includes(job.status))fail(409,'Upload already started.')
    job.status='failed';job.error='Cancelled.';await this.cleanup(job).catch(()=>{})
   }else {
    if(job.status!=='needs-sheet'||!job.chartId)fail(409,'No failed sheet registration to retry.')
    job.status='registered';job.next=Date.now()
   }
   await this.saveJob(job);await this.schedule();return respond({job})
  }
  return null
 }

 async fetch(req:Request):Promise<Response>{
  return this.serialize(async()=>{
   try{
    const url=new URL(req.url),path=url.pathname.split('/').pop()||''
    const upload=await this.uploadRoutes(req,url,path);if(upload)return upload
    if(path==='status'&&req.method==='GET')return respond({configured:!!this.env.UNCH_OAUTH_CLIENT_ID,connected:!!await this.ctx.storage.get('tokens')})
    if(path==='connect'&&req.method==='POST'){
     if(!this.env.UNCH_OAUTH_CLIENT_ID)fail(503,'Set the UNCH_OAUTH_CLIENT_ID Worker secret first.')
     const state=random(),verifier=random()
     await this.ctx.storage.put<OAuthState>('state',{state,verifier,expires:Date.now()+10*60000})
     const q=new URLSearchParams({client_id:this.env.UNCH_OAUTH_CLIENT_ID!,redirect_uri:CALLBACK,response_type:'code',scope:SCOPES,state,code_challenge:await challenge(verifier),code_challenge_method:'S256'})
     return respond({url:'https://untitledcharts.com/oauth?'+q})
    }
    if(path==='callback'&&req.method==='GET'){
     const saved=await this.ctx.storage.get<OAuthState>('state')
     const code=url.searchParams.get('code'),state=url.searchParams.get('state')
     if(!saved||saved.expires<Date.now()||state!==saved.state||!code)fail(400,'Invalid or expired OAuth state. Start again from XX!.')
     await this.ctx.storage.delete('state')
     await this.exchange(new URLSearchParams({grant_type:'authorization_code',code:code!,code_verifier:saved!.verifier,redirect_uri:CALLBACK}))
     return new Response(null,{status:303,headers:{Location:CALLBACK.replace('/api/admin/custom-editor/callback','/#songs/custom'),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
    }
    if(path==='list'&&req.method==='GET'){
     const sources=await Promise.all([false,true].map(async xx=>{
      const [header]=await sheetRanges(this.env,['A1:DS1'],false,xx)
      const plan=adminColumnPlan(header?.[0]??[])
      if(!plan.some(p=>p.key==='Ranked')||!plan.some(p=>p.key==='input'))fail(502,'Custom sheet headers changed.')
      const values=await sheetRanges(this.env,plan.map(p=>p.range),false,xx)
      return adminColumnRows(plan,values).filter(r=>isXX(r.fields.id)===xx).map(r=>({...r,row:r.row+(xx?XX_ROW_OFFSET:0)}))
     }))
     return respond({songs:buildAdminCatalog(sources.flat())})
    }
    if(path==='group'&&req.method==='GET'){
     const id=url.searchParams.get('id')
     if(!validSongId(id))fail(400,'Enter a valid song ID.')
     const rows=await songRows(this.env,id!)
     return respond({groupId:customSongGroupId(id!),...(await songState(rows)),exists:!!rows.length})
    }
    if(path==='row'&&(req.method==='GET'||req.method==='POST')){
     const lookup=req.method==='POST'?await req.json<{input?:string;id?:string;row?:number;sheetOnly?:boolean}>():null
     let row=Number(lookup?.row??url.searchParams.get('row'))
     if(!row){
      const input=clean(lookup?.input??url.searchParams.get('input')),id=clean(lookup?.id??url.searchParams.get('id'))
      if(!input)fail(400,'Missing chart identity.')
      const matches:number[]=[]
      for(const xx of id?[isXX(id)]:[false,true]){
       const [rows]=await sheetRanges(this.env,['A1:C'],false,xx)
       const key=unchChartId(input)
       for(const [i,cells] of (rows??[]).entries())if(i>0&&(!id||clean(cells[0])===id)&&(clean(cells[2]).replace(/\/+$/,'')===input.replace(/\/+$/,'')||Boolean(key&&(clean(cells[2])===key||unchChartId(clean(cells[2]))===key))))matches.push(i+1+(xx?XX_ROW_OFFSET:0))
      }
      if(!matches.length&&!id&&unchChartId(input))return respond({missing:true,fields:{input,id:'',Ranked:false}});
      if(matches.length!==1)fail(409,'Chart row not uniquely identified. Show all custom charts and select it there.')
      row=matches[0]
     }
     if(!validRow(row))fail(400,'Invalid row.')
     const data=await sheetRow(this.env,row)
     let chart:Chart|null=null,warning=''
     if(!lookup?.sheetOnly&&url.searchParams.get('sheetOnly')!=='1'&&unchChartId(data.fields.input)&&await this.ctx.storage.get('tokens'))try{chart=await this.chart(data.fields.input)}catch(e){warning=e instanceof EditorError?e.message:'UnCh unavailable.'}
     const formulaValues=(lookup?.sheetOnly||url.searchParams.get('sheetOnly')==='1')?(await sheetRanges(this.env,['A'+rowFor(row).row+':DS'+rowFor(row).row],true,rowFor(row).xx))[0]?.[0]??[]:[]
     const lockedFields=(lookup?.sheetOnly||url.searchParams.get('sheetOnly')==='1')?data.headers.filter((h,i)=>String(formulaValues[i]??'').startsWith('=')).map(clean):[]
     const group=await songState(await songRows(this.env,data.fields.id))
     return respond({row,lockedFields,version:await version(data.values),fields:data.fields,sharedFields:group.fields,sharedLockedFields:group.lockedFields,sharedVersion:group.version,groupCharts:group.charts,chart,warning,description:descriptionValues(chart?.description??data.fields.description??'')})
    }
    if(path==='save'&&req.method==='POST'){
     const probe=await req.clone().json<{create?:boolean;input?:string;sheet?:Record<string,SheetValue>&{id?:string;Ranked?:boolean};chart?:Record<string,unknown>;sharedVersion?:string}>()
     if(probe.create===true){
      const songId=probe.sheet?.id,chartId=unchChartId(clean(probe.input))
      if(!validSongId(songId)||!isXX(songId)||songId.length<2||!chartId||typeof probe.sheet?.Ranked!=='boolean')fail(400,'Valid song ID, chart URL and ranked selection required.')
      for(const xx of [false,true]){
       const [rows]=await sheetRanges(this.env,['A1:C'],false,xx)
       if((rows??[]).slice(1).some(r=>unchChartId(clean(r[2]))===chartId||clean(r[2])===chartId))fail(409,'Chart already registered. Reopen the editor.')
      }
      const now=Date.now(),c=probe.chart??{}
      const job:UploadJob={id:random(),mode:'create',status:'registered',created:now,updated:now,next:now,songId,chartId:chartId!,metadata:{jacketUrl:c.jacketUrl,previewUrl:c.previewUrl,noteCount:c.noteCount,title:clean(c.title).slice(0,200),artists:clean(c.artists).slice(0,200),author:clean(c.author).slice(0,200),rating:Number(c.rating)||0,difficulty:clean(c.difficulty).toLowerCase(),description:clean(c.description).slice(0,10000)},sheet:Object.fromEntries(Object.entries(probe.sheet??{}).filter(([k,v])=>k!=='id'&&(CREATION_SHEET_FIELDS as readonly string[]).includes(k)&&(typeof v==='string'||typeof v==='boolean'))),assets:[]}
      const grouped=await songRows(this.env,songId!),state=await songState(grouped)
      if(probe.sharedVersion&&probe.sharedVersion!==state.version)fail(409,'Song metadata changed. Reopen before saving.')
      const {song:shared,chart:local}=splitSongChanges(job.sheet??{})
      const changes=new Map<boolean,SheetUpdate[]>()
      appendShared(changes,grouped,shared)
      const [headers]=await sheetRanges(this.env,['A1:DS1'],false,true)
      job.sheet=Object.fromEntries(Object.entries({...state.fields,...shared,...local}).filter(([k,v])=>headers?.[0]?.includes(k)&&(v!==''||k in shared))) as Record<string,SheetValue>
      await this.register(job,true)
      await writeAllUpdates(this.env,changes)
      return respond({ok:true,created:true,catalogRefreshRequired:true})
     }
     const b=await req.json<{row:number;input:string;version:string;sheet?:Record<string,unknown>;metadata?:Record<string,unknown>;description?:Partial<Record<DescriptionField,string>>;convert?:boolean;remoteVersion?:string;sharedVersion?:string}>()
     if(!validRow(b.row))fail(400,'Invalid row.')
     const {xx,row}=rowFor(b.row),source=sourceFor(xx)
     if(xx&&!await championshipChartStorageRestricted(this.env))fail(409,'Set XX! Google Sheets General access to Restricted before editing X charts.')
     const current=await sheetRow(this.env,b.row)
     if(current.fields.input!==b.input||await version(current.values)!==b.version)fail(409,'Sheet changed. Reopen this chart before saving.')
     const {song:sharedChanges,chart:changes}=splitSongChanges(b.sheet??{}),meta:Record<string,unknown>={}
     for(const [key,value] of Object.entries(b.metadata??{})){
      if(!['title','artists','author','rating','difficulty'].includes(key))fail(400,'Invalid UnCh field.')
      if(key==='rating'){if(!Number.isInteger(Number(value))||Number(value)<1||Number(value)>999)fail(400,'Invalid rating.');meta[key]=Number(value)}
      else {if(typeof value!=='string'||!value.trim()||value.length>50)fail(400,'Invalid '+key);meta[key]=key==='difficulty'?String(value).trim().toLowerCase():String(value).trim();if(key==='difficulty'&&!['easy','normal','hard','expert','master','append','other'].includes(String(meta[key])))fail(400,'Invalid difficulty.')}
     }
     const desc=b.description??{}
     if(Object.keys(desc).some(k=>!(k in DESCRIPTION_FIELDS)))fail(400,'Invalid description field.')
     const unch=unchChartId(current.fields.input)
     let remote:Chart|null=null
     if(Object.keys(meta).length||Object.keys(desc).length&&unch){
      if(!unch)fail(400,'Only Untitled Charts metadata can be written remotely.')
      remote=await this.chart(current.fields.input)
      if(!remote||remote.updated_at!==b.remoteVersion)fail(409,'UnCh metadata changed or was not loaded. Reopen this chart.')
     }
     if(Object.keys(desc).length){
      if(remote){const edited=updateDescription(remote.description??'',desc,b.convert===true);if(edited.text!==(remote.description??''))meta.description=edited.text;for(const k of edited.missing)changes[fallback[k]]=desc[k]}
      else for(const [k,v] of Object.entries(desc))changes[fallback[k as DescriptionField]]=v
     }
     // Never replace a spreadsheet formula (including non-XX metadata). Explicit manual fields only.
     const formulas=Object.keys(changes).length||(xx&&probe.chart)?(await sheetRanges(this.env,['A'+row+':DS'+row],true,xx))[0]?.[0]??[]:[]
     const targetId=changes.id===undefined?current.fields.id:changes.id
     if(!validSongId(targetId))fail(400,'Enter a valid song ID.')
     const destinationXX=isXX(targetId),moving=destinationXX!==xx
     if(moving&&!await championshipChartStorageRestricted(this.env))fail(409,'Set XX! Google Sheets General access to Restricted before moving a championship chart.')
     const originalGroup=customSongGroupId(current.fields.id),targetGroup=customSongGroupId(String(targetId))
     const groupChanged=originalGroup!==targetGroup
     const needsGroup=moving||groupChanged||Object.keys(sharedChanges).length>0
     const grouped=needsGroup?await songRows(this.env,String(targetId)):[]
     const groupState=needsGroup?await songState(grouped):null
     if(b.sharedVersion&&Object.keys(sharedChanges).length&&!groupChanged&&groupState?.version!==b.sharedVersion)fail(409,'Song metadata changed. Reopen before saving.')
     const selected:SharedRow={row,xx,headers:current.headers,fields:current.fields,formulas}
     const otherRows=grouped.filter(r=>r.xx!==xx||r.row!==row)
     const targets=moving?otherRows:[...otherRows,grouped.find(r=>r.xx===xx&&r.row===row)||selected]
     const allUpdates=new Map<boolean,SheetUpdate[]>()
     if(Object.keys(sharedChanges).length)appendShared(allUpdates,targets,sharedChanges)
     const updates:SheetUpdate[]=allUpdates.get(xx)||[]
     allUpdates.set(xx,updates)
     for(const [key,value] of Object.entries(changes)){
      if(!(SHEET_FIELDS as readonly string[]).includes(key))fail(400,'Field not editable: '+key)
      const i=current.headers.findIndex(v=>clean(v)===key)
      if(i<0&&!moving)fail(409,'Missing column '+key)
      if(i>=0&&String(formulas[i]??'').startsWith('='))fail(409,key+' is a formula. Use description conversion or the sheet manual override.')
      if(key==='id'&&!validSongId(value))fail(400,'Enter a valid song ID.')
      if(typeof value!=='string'&&typeof value!=='boolean')return fail(400,'Invalid '+key)
      if(typeof value==='string'&&value.length>20000)fail(400,'Field too long.')
      const v=key==='Ranked'||key==='IsPlus'?/^(true|1)$/i.test(String(value)):value
      if(moving||clean(v)===clean(current.fields[key]))continue
      updates.push({range:source.tab+sheetColumn(i)+row,values:[[v]]})
     }
     if(!moving&&xx&&probe.chart)for(const {index,value} of missingChartFields(probe.chart,current.headers,formulas,{...changes,...sharedChanges}))
      updates.push({range:source.tab+sheetColumn(index)+row,values:[[value]]})
     if(!moving&&groupChanged&&groupState){
      const inherited=Object.fromEntries(Object.entries(groupState.fields).filter(([k,v])=>v&&!(k in sharedChanges)))
      appendShared(allUpdates,[selected],Object.fromEntries(Object.entries(inherited).filter(([k])=>selected.headers.includes(k)&&!formulaCell(formulas[selected.headers.indexOf(k)]))))
     }
     let movedRow:number|undefined
     let destinationPlan:SheetUpdate[]=[]
     if(moving){
      if(!unch||formulaCell(formulas[0])||formulaCell(formulas[2]))fail(409,'This chart has no movable manual ID and input.')
      const [destinationHeader]=await sheetRanges(this.env,['A1:DS1'],false,destinationXX)
      const header=destinationHeader?.[0]??[]
      const inherited={...Object.fromEntries(SHARED_SONG_FIELDS.map(k=>[k,current.fields[k]||''])),...Object.fromEntries(Object.entries(groupState?.fields||{}).filter(([,v])=>v)),...sharedChanges}
      const planned:Record<string,unknown>={...inherited,...Object.fromEntries(CREATION_SHEET_FIELDS.filter(k=>!isSharedSongField(k)&&k!=='Ranked').map(k=>[k,current.fields[k]||''])),...changes,Ranked:changes.Ranked===undefined?(destinationXX?false:/^(true|1)$/i.test(current.fields.Ranked)):/^(true|1)$/i.test(String(changes.Ranked))}
      delete planned.id
      for(const key of Object.keys(changes))if(key!=='id'&&!header.includes(key))fail(409,'Destination is missing '+key+'.')
      const sheet=Object.fromEntries(Object.entries(planned).filter(([k,v])=>header.includes(k)&&(CREATION_SHEET_FIELDS as readonly string[]).includes(k)&&v!==''&&v!=='-'&&v!==undefined).map(([k,v])=>[k,k==='Ranked'||k==='IsPlus'?/^(true|1)$/i.test(String(v)):String(v)]))
      const c=probe.chart??{}
      const job:UploadJob={id:random(),mode:'create',status:'registered',created:Date.now(),updated:Date.now(),next:Date.now(),songId:String(targetId),chartId:unch!,metadata:{title:meta.title??remote?.title??current.fields.title,artists:meta.artists??remote?.artists??current.fields.artist,author:meta.author??remote?.charter??current.fields.charter,rating:meta.rating??remote?.rating??Number(current.fields.playLevel),difficulty:meta.difficulty??remote?.difficulty??current.fields.difficulty,description:meta.description??remote?.description??current.fields.description,jacketUrl:c.jacketUrl||current.fields.jacketUrl,previewUrl:c.previewUrl||current.fields.audioPreLink,noteCount:c.noteCount||Number(current.fields.TotalNoteCount)},sheet,assets:[]}
      destinationPlan=await this.registrationPlan(job,true)
      if(!destinationPlan.length)fail(409,'Chart already exists in the destination sheet. Reopen before moving.')
      const destinationRow=Number(destinationPlan[0]?.range.match(/A(\d+)$/)?.[1])
      if(!destinationRow)fail(409,'Could not prepare destination row.')
      movedRow=destinationRow+(destinationXX?XX_ROW_OFFSET:0)
     }
     if(Object.keys(meta).length){
      const form=new FormData();form.set('data',JSON.stringify(meta))
      await this.unch('/v1/charts/'+unch,{method:'PATCH',body:form})
     }
     if(moving){
      // Copy first, verify the registered identity, then clear the original
      // row's identity only. Existing formulas and unrelated diffs are untouched.
      try{await writeUpdates(this.env,destinationXX,destinationPlan)}catch{fail(502,'Destination Sheets update failed. Original chart was retained.')}
      try{
       const destination=await sheetRow(this.env,movedRow!)
       if(destination.fields.id!==targetId||unchChartId(destination.fields.input)!==unch)throw Error('Destination identity mismatch.')
       const latest=await sheetRow(this.env,b.row)
       if(latest.fields.id!==current.fields.id||latest.fields.input!==current.fields.input)throw Error('Original chart changed.')
       await writeUpdates(this.env,xx,[{range:source.tab+'A'+row,values:[['']]},{range:source.tab+'C'+row,values:[['']]}])
      }catch{
       // Do not remove the destination if the source clear might have succeeded.
       const original=await sheetRow(this.env,b.row).catch(()=>null)
       if(original?.fields.id===current.fields.id&&original.fields.input===current.fields.input){
        const {row:dest}=rowFor(movedRow!)
        await writeUpdates(this.env,destinationXX,[{range:sourceFor(destinationXX).tab+'A'+dest,values:[['']]},{range:sourceFor(destinationXX).tab+'C'+dest,values:[['']]}]).catch(()=>{})
       }
       fail(502,'Could not confirm the chart move. Reopen the chart before retrying.')
      }
     }
     const written=await writeAllUpdates(this.env,allUpdates)
     return respond({ok:true,row:movedRow||b.row,moved:moving,unchSaved:!!Object.keys(meta).length,sheetCells:written+destinationPlan.length,catalogRefreshRequired:true})
    }
    return respond({message:'Not found.'},404)
   }catch(e){return respond({message:e instanceof EditorError?e.message:'Custom editor request failed. Check Worker configuration and permissions.'},e instanceof EditorError?e.status:502)}
  })
 }
}
