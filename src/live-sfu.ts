export type RealtimeCredentials={REALTIME_APP_ID?:string;REALTIME_APP_SECRET?:string}
export type SessionDescription={type:'offer'|'answer';sdp:string}
export type LocalTrack={location:'local';mid:string;trackName:string}
export type RemoteTrack={location:'remote';sessionId:string;trackName:string}
export type RealtimeResponse={sessionId?:string;sessionDescription?:SessionDescription;requiresImmediateRenegotiation?:boolean;tracks?:Array<{mid?:string;trackName?:string;sessionId?:string;errorCode?:string}>;errorCode?:string;errorDescription?:string}
export function realtimeConfigured(env:RealtimeCredentials){return Boolean(env.REALTIME_APP_ID&&env.REALTIME_APP_SECRET)}
export class LiveSFU {
 constructor(private env:RealtimeCredentials,private transport:typeof fetch=fetch){}
 private async call(path:string,method:'POST'|'PUT',body:unknown):Promise<RealtimeResponse>{
  if(!realtimeConfigured(this.env))throw Error('Live media relay not configured')
  const response=await this.transport('https://rtc.live.cloudflare.com/v1/apps/'+encodeURIComponent(this.env.REALTIME_APP_ID!)+path,{method,headers:{Authorization:'Bearer '+this.env.REALTIME_APP_SECRET,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)})
  if(!response.ok)throw Error('Live media relay request failed: '+response.status)
  const result=await response.json() as RealtimeResponse
  if(result.errorCode||result.tracks?.some(t=>t.errorCode))throw Error('Live media relay rejected request')
  return result
 }
 private session(id:string){if(!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw Error('Invalid media session');return '/sessions/'+encodeURIComponent(id)}
 createSession(){return this.call('/sessions/new','POST',undefined)}
 publish(id:string,description:SessionDescription,tracks:LocalTrack[]){if(description.type!=='offer'||!tracks.length||tracks.length>2||tracks.some(t=>t.location!=='local'))throw Error('Invalid publish request');return this.call(this.session(id)+'/tracks/new','POST',{sessionDescription:description,tracks})}
 subscribe(id:string,tracks:RemoteTrack[]){if(!tracks.length||tracks.length>12||tracks.some(t=>t.location!=='remote'))throw Error('Invalid subscription');return this.call(this.session(id)+'/tracks/new','POST',{tracks})}
 renegotiate(id:string,description:SessionDescription){if(description.type!=='answer')throw Error('Invalid answer');return this.call(this.session(id)+'/renegotiate','PUT',{sessionDescription:description})}
}
