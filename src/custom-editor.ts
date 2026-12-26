import { DurableObject } from 'cloudflare:workers'
import type { Env } from './types.ts'
import {googleSheetsRequest} from './google-sheets.ts'
import {CUSTOM_EDITOR_SHEET,SHEET_FIELDS,DESCRIPTION_FIELDS,descriptionValues,updateDescription,unchChartId,sheetColumn,type DescriptionField} from './custom-editor-fields.ts'

const API='https://api.untitledcharts.com'
const CALLBACK='https://xx.axxia163292.workers.dev/api/admin/custom-editor/callback'
const SCOPES='chart:read chart:metadata chart:edit chart:upload chart:visibility user:read'
const DAY=86400000
type Tokens={access:string;refresh:string;expires:number}
type OAuthState={state:string;verifier:string;expires:number}
type SheetValue=string|number|boolean
type Row=Record<string,string>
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
async function sheetRanges(env:Env,ranges:string[],formula=false){
 const query=new URLSearchParams({valueRenderOption:formula?'FORMULA':'FORMATTED_VALUE'})
 for(const range of ranges)query.append('ranges','custom!'+range)
 return (await googleSheetsRequest<Batch>(env,'/values:batchGet?'+query,{},CUSTOM_EDITOR_SHEET)).valueRanges?.map(v=>v.values??[])??[]
}
async function sheetRow(env:Env,row:number){
 const [header,cells]=await sheetRanges(env,['A1:DS1','A'+row+':DS'+row])
 const headers=header?.[0]??[],values=cells?.[0]??[]
 if(!headers.includes('input')||!headers.includes('Ranked'))fail(502,'Custom sheet headers changed.')
 const fields=rowRecord(headers,values)
 if(!fields.input)fail(404,'Chart row not found.')
 return {headers,fields,values}
}
async function version(values:SheetValue[]){return challenge(JSON.stringify(values))}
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
  await this.ctx.storage.setAlarm(Date.now()+7*DAY)
  return t
 }
 private async token(force=false){
  const t=await this.ctx.storage.get<Tokens>('tokens')
  if(!t)fail(409,'Connect Untitled Charts first.')
  if(!force&&t!.expires>Date.now()+120000)return t!.access
  return (await this.exchange(new URLSearchParams({grant_type:'refresh_token',refresh_token:t!.refresh}))).access
 }
 async alarm(){
  await this.serialize(async()=>{if(!await this.ctx.storage.get('tokens'))return;try{await this.token(true)}catch{await this.ctx.storage.setAlarm(Date.now()+DAY)}})
 }
 private async unch(path:string,init:RequestInit={}){
  const t=await this.token()
  const response=await fetch(API+path,{...init,headers:{Authorization:'Bearer '+t},redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!response.ok)fail(response.status===403?403:response.status===429?429:502,'UnCh returned HTTP '+response.status+'. Check chart permissions and try again.')
  return response
 }
 private async chart(input:string){const id=unchChartId(input);return id?await (await this.unch('/v1/charts/'+id)).json<Chart>():null}
 async fetch(req:Request):Promise<Response>{
  return this.serialize(async()=>{
   try{
    const url=new URL(req.url),path=url.pathname.split('/').pop()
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
     const [basic,ranked]=await sheetRanges(this.env,['A1:M','DH1:DH'])
     const headers=basic?.[0]??[]
     if(clean(ranked?.[0]?.[0]).toLowerCase()!=='ranked')fail(502,'Ranked sheet column changed.')
     const charts=(basic??[]).slice(1).flatMap((cells,i)=>{const f=rowRecord(headers,cells);return f.input?[{row:i+2,id:f.id,input:f.input,title:f.title,artist:f.artist,charter:f.charter,difficulty:f.difficulty,level:f.playLevel,privacy:f.privacy,ranked:/^true$/i.test(clean(ranked?.[i+1]?.[0]))}]:[]})
     return respond({charts})
    }
    if(path==='row'&&req.method==='GET'){
     const row=Number(url.searchParams.get('row'));if(!Number.isSafeInteger(row)||row<2||row>50000)fail(400,'Invalid row.')
     const data=await sheetRow(this.env,row)
     let chart:Chart|null=null,warning=''
     if(unchChartId(data.fields.input)&&await this.ctx.storage.get('tokens'))try{chart=await this.chart(data.fields.input)}catch(e){warning=e instanceof EditorError?e.message:'UnCh unavailable.'}
     return respond({row,version:await version(data.values),fields:data.fields,chart,warning,description:descriptionValues(chart?.description??data.fields.description??'')})
    }
    if(path==='save'&&req.method==='POST'){
     const b=await req.json<{row:number;input:string;version:string;sheet?:Record<string,unknown>;metadata?:Record<string,unknown>;description?:Partial<Record<DescriptionField,string>>;convert?:boolean;remoteVersion?:string}>()
     if(!Number.isSafeInteger(b.row)||b.row<2||b.row>50000)fail(400,'Invalid row.')
     const current=await sheetRow(this.env,b.row)
     if(current.fields.input!==b.input||await version(current.values)!==b.version)fail(409,'Sheet changed. Reopen this chart before saving.')
     const changes:Record<string,unknown>={...b.sheet},meta:Record<string,unknown>={}
     for(const [key,value] of Object.entries(b.metadata??{})){
      if(!['title','artists','author','rating','difficulty'].includes(key))fail(400,'Invalid UnCh field.')
      if(key==='rating'){if(!Number.isInteger(Number(value))||Number(value)<1||Number(value)>999)fail(400,'Invalid rating.');meta[key]=Number(value)}
      else {if(typeof value!=='string'||!value.trim()||value.length>50)fail(400,'Invalid '+key);meta[key]=String(value).trim()}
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
     const formulas=Object.keys(changes).length?(await sheetRanges(this.env,['A'+b.row+':DS'+b.row],true))[0]?.[0]??[]:[]
     const updates=[]
     for(const [key,value] of Object.entries(changes)){
      if(!(SHEET_FIELDS as readonly string[]).includes(key))fail(400,'Field not editable: '+key)
      const i=current.headers.findIndex(v=>clean(v)===key)
      if(i<0)fail(409,'Missing column '+key)
      if(String(formulas[i]??'').startsWith('='))fail(409,key+' is a formula. Use description conversion or the sheet manual override.')
      if(typeof value!=='string'&&typeof value!=='boolean')fail(400,'Invalid '+key)
      if(typeof value==='string'&&value.length>20000)fail(400,'Field too long.')
      const v=key==='Ranked'||key==='IsPlus'?/^(true|1)$/i.test(String(value)):value
      if(clean(v)===clean(current.fields[key]))continue
      updates.push({range:'custom!'+sheetColumn(i)+b.row,values:[[v]]})
     }
     if(Object.keys(meta).length){
      const form=new FormData();form.set('data',JSON.stringify(meta))
      await this.unch('/v1/charts/'+unch,{method:'PATCH',body:form})
     }
     if(updates.length)try{await googleSheetsRequest(this.env,'/values:batchUpdate',{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:updates})},CUSTOM_EDITOR_SHEET)}catch{fail(502,Object.keys(meta).length?'UnCh saved; Sheets failed. Reopen to retry sheet changes.':'Sheets update failed. No changes were confirmed.')}
     return respond({ok:true,unchSaved:!!Object.keys(meta).length,sheetCells:updates.length,catalogRefreshRequired:true})
    }
    return respond({message:'Not found.'},404)
   }catch(e){return respond({message:e instanceof EditorError?e.message:'Custom editor request failed. Check Worker configuration and permissions.'},e instanceof EditorError?e.status:502)}
  })
 }
}
