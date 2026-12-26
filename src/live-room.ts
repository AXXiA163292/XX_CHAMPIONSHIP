// The control socket can briefly disappear while WebRTC is still carrying media.
// Keep each peer's routing ID through the same grace period as its viewer count.
const leaseMs = 90000
type Member = {
    socket:WebSocket|null
    identity:string
    token:string
    seen:number
    playing:boolean
    retryAt:number
}
export class LiveRoom {
    members = new Map<string,Member>()
    publisher = ''
    timer?:ReturnType<typeof setInterval>
    count(now=Date.now()){
        const viewers=new Set<string>()
        for(const m of this.members.values())if(m.socket && m.playing && now-m.seen<leaseMs)viewers.add(m.identity)
        return viewers.size
    }
    send(id:string, message:unknown){
        const m=this.members.get(id)
        if(!m?.socket)return
        try { m.socket.send(JSON.stringify(message)) } catch { this.detach(m) }
    }
    private detach(member:Member){
        const socket=member.socket
        member.socket=null
        try { socket?.close(1000,'Disconnected') } catch {}
    }
    notifyRevision(revision:number,state?:unknown){
        for(const id of this.members.keys())this.send(id,{stateRevision:revision,serverTime:Date.now()})
    }
    report(){ this.send(this.publisher,{count:this.count()}) }
    drop(id:string){
        const member=this.members.get(id)
        if(!member)return
        this.members.delete(id)
        this.detach(member)
        if(id===this.publisher){
            this.publisher=''
            for(const [key,m] of this.members){m.playing=false;this.send(key,{waiting:true})}
        }else{
            this.send(this.publisher,{leave:id})
            if(member.playing)this.report()
        }
        if(!this.members.size&&this.timer!==undefined){clearInterval(this.timer);this.timer=undefined}
    }
    close(){
        for(const id of this.members.keys())this.drop(id)
        if(this.timer!==undefined){clearInterval(this.timer);this.timer=undefined}
    }
    connect(socket:WebSocket, identity:string, studio:boolean, iceServers:unknown, resume=''){
        const now=Date.now()
        // The resume token is never shared with the other end of the media link.
        const match=resume?[...this.members].find(([key,m])=>
            m.token===resume && m.identity===identity && (key===this.publisher)===studio && now-m.seen<leaseMs
        ):undefined
        if(studio && this.publisher && !match){
            // An old, disconnected tab must not take over a newer Studio.
            if(resume && now-(this.members.get(this.publisher)?.seen??0)<leaseMs){
                socket.send(JSON.stringify({replaced:true}))
                socket.close(1000,'Studio replaced')
                return
            }
            this.send(this.publisher,{replaced:true})
            this.drop(this.publisher)
        }
        const id=match?.[0]??crypto.randomUUID()
        const member:Member=match?.[1]??{socket:null,identity,token:crypto.randomUUID(),seen:now,playing:false,retryAt:0}
        this.detach(member)
        member.socket=socket
        member.seen=now
        this.members.set(id,member)
        const detach=()=>{if(member.socket===socket){this.detach(member);this.report()}}
        socket.addEventListener('close',detach)
        socket.addEventListener('error',detach)
        socket.addEventListener('message',e=>{
            if(member.socket!==socket)return
            if(typeof e.data!=='string'||e.data.length>65536)return this.drop(id)
            let data
            try{data=JSON.parse(e.data)}catch{return this.drop(id)}
            if(data?.bye)return this.drop(id)
            if(data?.ping){
                member.seen=Date.now()
                this.send(id,{pong:true})
                const playing=!studio && !!this.publisher && data.playing===true
                if(member.playing!==playing){member.playing=playing;this.report()}
                return
            }
            if(!studio && data?.retry && this.publisher && Date.now()>=member.retryAt){
                member.retryAt=Date.now()+3000
                this.send(this.publisher,{join:id})
                return
            }
            const target=studio?data?.peer:this.publisher
            if(!target||target===id||!this.members.has(target))return
            if(data?.sdp ? data.sdp.type===(studio?'offer':'answer') : typeof data?.candidate?.candidate==='string'){
                this.send(target,{peer:studio?'studio':id,...(data.sdp?{sdp:data.sdp}:{candidate:data.candidate})})
            }
        })
        this.timer??=setInterval(()=>{
            const now=Date.now()
            for(const [key,m] of this.members)if(now-m.seen>=leaseMs)this.drop(key)
        },500)
        const roster=studio&&match?[...this.members.keys()].filter(key=>key!==id):undefined
        this.send(id,{iceServers,token:member.token,resumed:!!match,roster})
        if(studio){
            this.publisher=id
            this.report()
            if(!match)for(const key of this.members.keys())if(key!==id)this.send(id,{join:key})
        }else if(!this.publisher)this.send(id,{waiting:true})
        else if(!match)this.send(this.publisher,{join:id})
    }
}
