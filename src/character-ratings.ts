const points: Record<string,number> = {SSS:39,SS:32,S:26,A:20,B:15,C:10,D:5,E:1}
const holoIds = new Set(["04004","00009","04005","04007","04009","04010","04011","04012","04013","04014","06005","04015","04016","04017","06001","06002","06003","06004","00001","00002","00004","00005","00006","00007","00010","00013","00018","00019","00021","00022","00023","00026","00027","00028","00030","00031","00032","00034","00035","00036","00037","00038","00039","03001","03002","00011","00012","00016","00017","00024","03003","03004","03005","03009","00014","00015","03006","03007","03008","04001","04002","04003"])
type Ratings = Record<string,Record<string,string>>

export async function characterRatings(req:Request,bucket:R2Bucket|undefined,handle?:string) {
    const fail=(status:number,message:string)=>Response.json({message},{status})
    if(!bucket)return fail(503,'Storage unavailable')
    const game=new URL(req.url).searchParams.get('game')
    if(game!=='pjsk'&&game!=='hololive')return fail(400,'Unknown game')
    const key='character-ratings/v1/'+game+'.json'
    let change:{id:string;tier:string}|undefined
    let order:string[]|undefined
    const validId=(id:string)=>game==='pjsk'?/^([1-9]|1[0-9]|2[0-6])$/.test(id):holoIds.has(id)
    if(req.method==='PUT'){
        if(!handle)return fail(401,'Sign in to rate')
        if(!req.headers.get('content-type')?.startsWith('application/json'))return fail(415,'Expected JSON')
        const body=await req.json<{id:string;tier:string;order?:string[]}>().catch(()=>null)
        if(body&&Array.isArray(body.order)){if(body.order.some(id=>typeof id!=='string'||!validId(id))||new Set(body.order).size!==body.order.length)return fail(400,'Invalid order');order=body.order}else{
        if(!body||typeof body.id!=='string'||typeof body.tier!=='string'||
            !(game==='pjsk'?/^([1-9]|1[0-9]|2[0-6])$/.test(body.id):holoIds.has(body.id))||
            (body.tier&&!Object.hasOwn(points,body.tier)))return fail(400,'Invalid rating')
        change=body
        }
    }else if(req.method!=='GET')return fail(405,'Unsupported method')
    for(let attempt=0;attempt<4;attempt++){
        const object=await bucket.get(key)
        const votes:Ratings=object?await object.json<Ratings>():{}
        const user='u:'+handle
        const mine=handle?votes[user]||{}:{}
        const orderKey='order:'+handle
        if(order){votes[orderKey]=Object.fromEntries(order.map((id,i)=>[id,String(i+1)]));const saved=await bucket.put(key,JSON.stringify(votes),{onlyIf:object?{etagMatches:object.etag}:{etagDoesNotMatch:'*'}});if(!saved)continue}
        if(change&&(mine[change.id]||'')!==change.tier){
            if(change.tier)mine[change.id]=change.tier
            else delete mine[change.id]
            if(Object.keys(mine).length)votes[user]=mine
            else delete votes[user]
            const saved=await bucket.put(key,JSON.stringify(votes),{onlyIf:object?{etagMatches:object.etag}:{etagDoesNotMatch:'*'}})
            if(!saved)continue
        }
        const totals:Record<string,{sum:number;count:number}>={}
        for(const [,row] of Object.entries(votes).filter(([key])=>key.startsWith('u:')))for(const [id,tier] of Object.entries(row)){
            const t=totals[id]??={sum:0,count:0}
            t.sum+=points[tier]
            t.count++
        }
        const popular=Object.entries(totals).filter(([,t])=>t.count>=2).map(([id,t])=>{
            const average=t.sum/t.count
            const tier=Object.keys(points).reduce((a,b)=>Math.abs(points[b]-average)<Math.abs(points[a]-average)?b:a)
            return {id,tier,average,count:t.count}
        }).sort((a,b)=>b.average-a.average||a.id.localeCompare(b.id))
        return Response.json({mine,popular,order:handle?Object.keys(votes[orderKey]||{}).sort((a,b)=>Number(votes[orderKey][a])-Number(votes[orderKey][b])):[],signedIn:!!handle},{headers:{'Cache-Control':'private, no-store'}})
    }
    return fail(409,'Ratings changed. Try again.')
}
