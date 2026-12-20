import {LiveClient} from './live-client.ts'
import {bindLiveControls} from './live-controls.ts'
import {liveStudio,liveProgram,liveStudioStyle} from './live-studio.ts'
import type {BroadcastState} from './live-state.ts'
export function mountLive(root:HTMLElement,options:{id:string;token:string;studio:boolean}){
 let state:BroadcastState|null=null
 let rendered=-1
 const style=document.createElement('style')
 style.textContent=liveStudioStyle
 root.append(style)
 const content=document.createElement('div')
 const status=document.createElement('div')
 status.setAttribute('role','status')
 status.textContent='Connecting to Live…'
 root.append(status,content)
 const error=(e:unknown)=>{status.textContent=e instanceof Error?e.message:'Live unavailable'}
 const client=new LiveClient(options.id,options.token,next=>{
 state=next
 status.textContent=''
 if(rendered===next.revision)return
 if(content.contains(document.activeElement)&&document.activeElement instanceof HTMLInputElement)return
 content.innerHTML=options.studio?liveStudio(next.session):liveProgram(next.session)
 rendered=next.revision
 },error)
 const unbind=options.studio?bindLiveControls(content,client,()=>state,error):()=>{}
 client.start()
 return {client,getState:()=>state,dispose(){client.stop();unbind();style.remove();status.remove();content.remove()}}
}
