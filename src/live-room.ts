// One room per broadcast Durable Object. Only signaling passes through the Worker.
type Member = {socket:WebSocket, identity:string, seen:number, playing:boolean}
export class LiveRoom {
    members = new Map<string,Member>()
    publisher = ''
    timer?:ReturnType<typeof setInterval>
    count(now=Date.now()){
        return new Set([...this.members.values()].filter(m=>m.playing && now-m.seen<15000).map(m=>m.identity)).size
    }
    send(id:string, message:unknown){
        try { this.members.get(id)?.socket.send(JSON.stringify(message)) } catch { this.drop(id) }
    }
    report(){ this.send(this.publisher,{count:this.count()}) }
    drop(id:string){
        const member=this.members.get(id)
        if(!member)return
        this.members.delete(id)
        try { member.socket.close(1000,'Left broadcast') } catch {}
        if(id===this.publisher){
            this.publisher=''
            for(const [key,m] of this.members){m.playing=false;this.send(key,{waiting:true})}
        }else{
            this.send(this.publisher,{leave:id})
            this.report()
        }
        if(!this.members.size&&this.timer!==undefined){clearInterval(this.timer);this.timer=undefined}
    }
    connect(socket:WebSocket, identity:string, studio:boolean, iceServers:unknown){
        const id=crypto.randomUUID()
        if(studio && this.publisher){
            this.send(this.publisher,{replaced:true})
            this.drop(this.publisher)
        }
        this.members.set(id,{socket,identity,seen:Date.now(),playing:false})
        socket.addEventListener('close',()=>this.drop(id))
        socket.addEventListener('error',()=>this.drop(id))
        socket.addEventListener('message',e=>{
            const m=this.members.get(id)
            if(!m)return
            if(typeof e.data!=='string'||e.data.length>65536)return this.drop(id)
            let data
            try{data=JSON.parse(e.data)}catch{return this.drop(id)}
            if(data?.ping){
                m.seen=Date.now()
                this.send(id,{pong:true})
                const playing=!studio && !!this.publisher && data.playing===true
                if(m.playing!==playing){m.playing=playing;this.report()}
                return
            }
            const target=studio?data?.peer:this.publisher
            if(!target||target===id||!this.members.has(target))return
            if(data?.sdp ? data.sdp.type===(studio?'offer':'answer') : typeof data?.candidate?.candidate==='string'){
                this.send(target,{peer:studio?'studio':id,...(data.sdp?{sdp:data.sdp}:{candidate:data.candidate})})
            }
        })
        this.timer??=setInterval(()=>{
            for(const [key,m] of this.members)if(Date.now()-m.seen>=15000)this.drop(key)
        },500)
        this.send(id,{iceServers})
        if(studio){
            this.publisher=id
            this.report()
            for(const key of this.members.keys())if(key!==id)this.send(id,{join:key})
        }else if(this.publisher)this.send(this.publisher,{join:id})
        else this.send(id,{waiting:true})
    }
}
