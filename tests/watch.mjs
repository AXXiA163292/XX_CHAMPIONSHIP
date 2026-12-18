import assert from 'node:assert/strict'
import { songRoute } from '../src/songs.ts'

const savedFetch = globalThis.fetch
const cached = new Map()
globalThis.caches = {default:{
    match:async key=>cached.get(key.url)?.clone(),
    put:async (key,value)=>{cached.set(key.url,value.clone())}
}}
const file = path=>({url:'/sonolus/repository/'+path})
function level(host){
    return {item:{
        data:file('level'),bgm:file('bgm'),
        engine:{watchData:file('watch'),configuration:file('config'),rom:file('rom'),
            skin:{data:file('skin'),texture:file('texture')},
            particle:{data:file('particle'),texture:file('particles')},
            effect:{data:file('effect'),audio:file('sfx')},
            background:{image:file('background'),data:file('bgData'),configuration:file('bgConfig')}},
        useSkin:{useDefault:false,item:{data:file('customSkin'),texture:file('customTexture')}},
        useBackground:{useDefault:true},useParticle:{useDefault:true},useEffect:{useDefault:true}
    }}
}
globalThis.fetch=async (input,init)=>{
    const u=new URL(input)
    if(u.pathname.startsWith('/sonolus/levels/'))return Response.json(level(u.hostname))
    if(u.pathname.endsWith('/bgm')&&u.hostname==='sonolus.sekai.best')return new Response('unavailable',{status:403})
    return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'application/octet-stream'}})
}
function bucket(song){
    const header=new ArrayBuffer(8),view=new DataView(header)
    view.setUint32(0,100,true);view.setUint32(4,100,true)
    return {get:async (_key,opts)=>opts.range.offset===16?
        {etag:'test',arrayBuffer:async()=>header}:{etag:'test',body:true,json:async()=>song}}
}
const request=(kind,id,server='sbuga')=>new URL('https://xx.example/api/songs?kind='+kind+'&id='+id+'&row=2&chart=ms&watch=manifest&server='+server)
try {
    const official=bucket({id:'123',msLevelLink:'https://sonolus.sekai.best/levels/example',msLevelLinkSbuga:'https://sonolus.sbuga.com/levels/example'})
    const url=request('official','123','sekai')
    const response=await songRoute(url,official)
    assert.equal(response.status,200)
    const source=await response.json()
    assert.ok(source.bgm && source.watch && source.skin.texture && source.background.image)
    assert.equal(new URL(source.watch,url).searchParams.get('watch'),'watch')
    const watch=await songRoute(new URL(source.watch,url),official)
    assert.equal(watch.status,200)
    const selected=[...cached.entries()].find(([key])=>key.includes('sbuga.com'))
    assert.ok(selected)
    const actual=await selected[1].clone().json()
    assert.ok(actual.watch.includes('sonolus.sbuga.com'))
    assert.ok(actual.skinData.endsWith('/customSkin'))
    assert.ok(actual.bgm)
    const privateSong=bucket({id:'W27001',msLevelLink:'https://untitledcharts.com/levels/example'})
    assert.equal((await songRoute(request('custom','W27001'),privateSong,()=>false)).status,404)
    const publicSong=bucket({id:'60001',msLevelLink:'https://untitledcharts.com/levels/example'})
    assert.equal((await songRoute(request('custom','60001'),publicSong,()=>true)).status,200)
    console.log('Watch manifests, resource proxy, provider fallback and championship visibility passed')
}finally{globalThis.fetch=savedFetch}
