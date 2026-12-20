export type RealtimeCredentials={REALTIME_APP_ID?:string;REALTIME_APP_SECRET?:string}
export type SessionDescription={type:'offer'|'answer';sdp:string}
export type LocalTrack={location:'local';mid:string;trackName:string}
export type RemoteTrack={location:'remote';sessionId:string;trackName:string}
export type RealtimeResponse={sessionId?:string;sessionDescription?:SessionDescription;requiresImmediateRenegotiation?:boolean;tracks?:Array<{mid?:string;trackName?:string;sessionId?:string;errorCode?:string}>;errorCode?:string;errorDescription?:string}
export function realtimeConfigured(env:RealtimeCredentials){return Boolean(env.REALTIME_APP_ID?.trim()&&env.REALTIME_APP_SECRET?.trim())}
export class LiveRelayError extends Error {
 status:number
 constructor(message:string,status=502){super(message);this.name='LiveRelayError';this.status=status}
}
const relayCode=(value:unknown)=>((typeof value==='string'||typeof value==='number')&&/^[a-zA-Z0-9_.-]{1,80}$/.test(String(value)))?' ('+value+')':''
export class LiveSFU {
 private env:RealtimeCredentials
 private transport:typeof fetch
 // Native Workers fetch must retain its global receiver, unlike Node's fetch.
 constructor(env:RealtimeCredentials,transport:typeof fetch=globalThis.fetch.bind(globalThis)){this.env=env;this.transport=transport}
 private async call(path:string,method:'POST'|'PUT',body:unknown):Promise<RealtimeResponse>{
  if(!realtimeConfigured(this.env))throw Error('Live media relay not configured')
  const operation=path.endsWith('/sessions/new')?'session creation':path.endsWith('/renegotiate')?'connection answer':'track negotiation'
  let response:Response
  const transport=this.transport
  try{response=await transport('https://rtc.live.cloudflare.com/v1/apps/'+encodeURIComponent(this.env.REALTIME_APP_ID!.trim())+path,{method,headers:{Authorization:'Bearer '+this.env.REALTIME_APP_SECRET!.trim(),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)})}catch{throw new LiveRelayError('Cloudflare SFU '+operation+' could not be reached',503)}
  const result=await response.json().catch(()=>({})) as RealtimeResponse
  if(!response.ok){
   const code=result.errorCode||result.tracks?.find(t=>t.errorCode)?.errorCode
   const detail=response.status===401||response.status===403?'Check REALTIME_APP_ID and REALTIME_APP_SECRET on the deployed Worker.':response.status===404?'Check the SFU application ID or expired session.':''
   throw new LiveRelayError('Cloudflare SFU '+operation+' failed: HTTP '+response.status+relayCode(code)+(detail?' · '+detail:''),response.status===429||response.status>=500?503:502)
  }
  if(result.errorCode||result.tracks?.some(t=>t.errorCode))throw new LiveRelayError('Cloudflare SFU '+operation+' rejected a request'+relayCode(result.errorCode||result.tracks?.find(t=>t.errorCode)?.errorCode),409)
  if(path.endsWith('/sessions/new')&&!result.sessionId)throw new LiveRelayError('Cloudflare SFU session creation returned no session ID')
  return result
 }
 private session(id:string){if(!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw Error('Invalid media session');return '/sessions/'+encodeURIComponent(id)}
 createSession(){return this.call('/sessions/new','POST',undefined)}
 publish(id:string,description:SessionDescription,tracks:LocalTrack[]){if(description.type!=='offer'||!tracks.length||tracks.length>2||tracks.some(t=>t.location!=='local'))throw Error('Invalid publish request');return this.call(this.session(id)+'/tracks/new','POST',{sessionDescription:description,tracks})}
 subscribe(id:string,tracks:RemoteTrack[]){if(!tracks.length||tracks.length>12||tracks.some(t=>t.location!=='remote'))throw Error('Invalid subscription');return this.call(this.session(id)+'/tracks/new','POST',{tracks})}
 renegotiate(id:string,description:SessionDescription){if(description.type!=='answer')throw Error('Invalid answer');return this.call(this.session(id)+'/renegotiate','PUT',{sessionDescription:description})}
}
