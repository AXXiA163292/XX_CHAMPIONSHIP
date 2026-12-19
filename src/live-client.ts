import type {BroadcastState,BroadcastCommand} from './live-state.ts'
import {clockOffset,positionAt} from './live-timeline.ts'
export class LiveClient {
 private state:BroadcastState|null=null
 private offset=0
 private queue:Promise<unknown>=Promise.resolve()
 private timer:ReturnType<typeof setTimeout>|null=null
 private generation=0
 constructor(private id:string,private token:string,private onState:(state:BroadcastState)=>void,private onError:(error:unknown)=>void){}
 private async request(method='GET',body?:unknown){
 const sent=Date.now()
 const response=await fetch('/api/live/state?id='+encodeURIComponent(this.id),{method,cache:'no-store',headers:{...(this.token?{'Sonolus-Session':this.token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})
 if(!response.ok)throw Error('Live request failed: '+response.status)
 const result=await response.json() as {state:BroadcastState;serverTime:number}
 const received=Date.now()
 if(!this.state||result.state.revision>=this.state.revision){
 this.offset=clockOffset(sent,received,result.serverTime)
 this.state=result.state
 this.onState(result.state)
 }
 return result.state
 }
 refresh(){return this.request()}
 command(command:BroadcastCommand){
 const task=this.queue.then(async()=>{
 if(!this.state)await this.refresh()
 try{return await this.request('PATCH',{revision:this.state!.revision,command})}
 catch(error){await this.refresh().catch(()=>{});throw error}
 })
 this.queue=task.catch(()=>{})
 return task
 }
 position(){return this.state?positionAt(this.state.timeline,Date.now()+this.offset):0}
 start(interval=2000){
 this.stop()
 const generation=this.generation
 const poll=async()=>{
 try{await this.refresh()}catch(error){if(generation===this.generation)this.onError(error)}
 if(generation===this.generation)this.timer=setTimeout(poll,Math.max(1000,interval))
 }
 void poll()
 }
 stop(){this.generation++;if(this.timer!==null)clearTimeout(this.timer);this.timer=null}
}
