import {LiveClient} from './live-client.ts'
import type {BroadcastState,BroadcastCommand} from './live-state.ts'
import type {LiveScene} from './live-session.ts'
export function bindLiveControls(root:HTMLElement,client:LiveClient,getState:()=>BroadcastState|null,onError:(error:unknown)=>void){
 const send=(command:BroadcastCommand)=>{void client.command(command).catch(onError)}
 const click=(event:Event)=>{
 const target=event.target
 if(!(target instanceof Element))return
 const button=target.closest<HTMLButtonElement>('button')
 const state=getState()
 if(!button||!state||!root.contains(button))return
 const scene=button.dataset.liveScene
 if(scene){send({type:'studio',action:{type:'scene',scene:scene as LiveScene}});return}
 const id=button.dataset.liveSelect
 if(id){
 const slots=state.session.slots
 if(!slots.includes(id)&&slots.length>=6){onError(Error('Six sources maximum'));return}
 send({type:'studio',action:{type:'slots',ids:slots.includes(id)?slots.filter(x=>x!==id):[...slots,id]}})
 return
 }
 const playback=button.dataset.livePlayback
 if(playback==='play'||playback==='pause')send({type:'playback',playing:playback==='play'})
 if(playback==='restart')send({type:'playback',positionMs:0,playing:false})
 }
 const change=(event:Event)=>{
 const input=event.target
 if(!(input instanceof HTMLInputElement))return
 if(input.hasAttribute('data-live-auto')){send({type:'studio',action:{type:'automatic',enabled:input.checked}});return}
 if(input.hasAttribute('data-live-music')){send({type:'studio',action:{type:'music',volume:input.valueAsNumber}});return}
 const id=input.closest<HTMLElement>('[data-live-source]')?.dataset.liveSource
 const source=getState()?.session.sources.find(x=>x.id===id)
 if(!source)return
 send({type:'studio',action:{type:'mix',id:source.id,volume:input.hasAttribute('data-live-volume')?input.valueAsNumber:source.volume,muted:input.hasAttribute('data-live-mute')?input.checked:source.muted,offsetMs:input.hasAttribute('data-live-offset')?input.valueAsNumber:source.offsetMs}})
 }
 root.addEventListener('click',click)
 root.addEventListener('change',change)
 return ()=>{root.removeEventListener('click',click);root.removeEventListener('change',change)}
}
