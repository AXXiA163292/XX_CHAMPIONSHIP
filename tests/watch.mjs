import assert from 'node:assert/strict'
import { songRoute, previewJobs, storePreview, replayRoute, replayEndpoint } from '../src/songs.ts'

const savedFetch = globalThis.fetch
const cached = new Map()
globalThis.caches = {default:{
    match:async key=>cached.get(key.url)?.clone(),
    put:async (key,value)=>{cached.set(key.url,value.clone())}
}}
const file = path=>({url:'/sonolus/repository/'+path})
function level(host){
    return {item:{
        data:file('level'),bgm:file('bgm'),preview:file('preview'),
        engine:{name:host==='sonolus.sekai.best'?'next-sekai':'next-rush',watchData:file('watch'),configuration:file('config'),rom:file('rom'),
            skin:{data:file('skin'),texture:file('texture')},
            particle:{data:file('particle'),texture:file('particles')},
            effect:{data:file('effect'),audio:file('sfx')},
            background:{image:file('background'),data:file('bgData'),configuration:file('bgConfig')}},
        useSkin:{useDefault:false,item:{data:file('customSkin'),texture:file('customTexture')}},
        useBackground:{useDefault:true},useParticle:{useDefault:true},useEffect:{useDefault:true}
    }}
}
const fetched=[]
globalThis.fetch=async (input,init)=>{
    const u=new URL(input);fetched.push(u.href)
    if(u.pathname.startsWith('/sonolus/levels/'))return Response.json(level(u.hostname))
    if(u.pathname.startsWith('/sonolus/replays/'))return Response.json({item:{level:level(u.hostname).item,data:file('replayData'),configuration:file('replayConfiguration')}})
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
    assert.deepEqual(source.assetChoices,{skin:true,sfx:true})
    const override=new URL(url);override.searchParams.set('skin','2');override.searchParams.set('sfx','2')
    const variant=await (await songRoute(override,official)).json()
    assert.equal(new URL(variant.skin.texture,override).searchParams.get('skin'),'2')
    assert.equal((await songRoute(new URL(variant.skin.texture,override),official)).status,200)
    assert.equal(fetched.at(-1),'https://sonolus.sbuga.com/sonolus/repository/fbf62e00481e6f764f96eedc73d7a9b7d4402fd3')
    assert.equal((await songRoute(new URL(variant.effect.audio,override),official)).status,200)
    assert.equal(fetched.at(-1),'https://sonolus.sbuga.com/sonolus/repository/c0b9ca4db61d701166e878ccc8a7c67b9dcb2c4e')
    // Invalid client asset choices retain the chart resources, never arbitrary URLs.
    const rejected=new URL(source.skin.data,url);rejected.searchParams.set('skin','https://invalid.example')
    assert.equal((await songRoute(rejected,official)).status,200)
    assert.ok(fetched.at(-1).endsWith('/customSkin'))
    const vocalSong=bucket({id:'124',msLevelLinkSbuga:'https://sonolus.sbuga.com/levels/music-124-999-master'})
    const audio=new URL('https://xx.example/api/songs?kind=official&id=124&row=2&vocalId=123&audioPreview=1')
    assert.equal((await songRoute(audio,vocalSong)).status,200)
    assert.ok(fetched.some(x=>x.endsWith('/music-124-123-master')))
    assert.ok(fetched.at(-1).endsWith('/preview'))
    audio.searchParams.delete('audioPreview');audio.searchParams.set('audioFull','1')
    assert.equal((await songRoute(audio,vocalSong)).status,200)
    assert.ok(fetched.at(-1).endsWith('/bgm'))
    audio.searchParams.set('audioPreview','1')
    assert.equal((await songRoute(audio,vocalSong)).status,400)
    const privateSong=bucket({id:'W27001',msPlayLevel:'32',msRankedEligible:'true',msLevelLink:'https://untitledcharts.com/levels/example'})
    assert.equal((await songRoute(request('custom','W27001'),privateSong,()=>false)).status,404)
    assert.equal((await songRoute(request('custom','W27001'),privateSong)).status,404)
    assert.equal((await songRoute(request('custom','W27001'),privateSong,()=>true)).status,200)
    const publicSong=bucket({id:'60001',msPlayLevel:'32',msRankedEligible:'true',msLevelLink:'https://untitledcharts.com/levels/example'})
    assert.equal((await songRoute(request('custom','60001'),publicSong,()=>true)).status,200)
    const unverified=bucket({id:'60002',msPlayLevel:'32',msLevelLink:'https://untitledcharts.com/levels/example'})
    assert.equal((await songRoute(request('custom','60002'),unverified,()=>true)).status,404)
    const replayLink='https://untitledcharts.com/replays/UnCh-b0a815cc62cb4fce9a4d6c59f285a711-97842'
    assert.equal(replayEndpoint(replayLink).pathname,'/sonolus/replays/UnCh-b0a815cc62cb4fce9a4d6c59f285a711-97842')
    const replayRequest=new URL('https://xx.example/api/user/scores?id=score-id&replay=manifest')
    const recorded=await (await replayRoute(replayRequest,replayLink)).json()
    assert.ok(recorded.watch&&recorded.level&&recorded.replay.data&&recorded.replay.configuration)
    assert.equal(new URL(recorded.replay.data,replayRequest).searchParams.get('id'),'score-id')
    assert.equal((await replayRoute(new URL(recorded.replay.data,replayRequest),replayLink)).status,200)
    assert.ok(fetched.at(-1).endsWith('/replayData'))
    assert.equal((await replayRoute(new URL(recorded.replay.configuration,replayRequest),replayLink)).status,200)
    assert.ok(fetched.at(-1).endsWith('/replayConfiguration'))
    assert.equal((await replayRoute(replayRequest,'https://evil.example/replays/demo')).status,400)
    assert.equal((await replayRoute(replayRequest,'https://untitledcharts.com/levels/demo')).status,400)
    console.log('Recorded replay engine, data, configuration and host restriction passed')
    console.log('Watch manifests, resource proxy, provider fallback and championship visibility passed')
}finally{globalThis.fetch=savedFetch}

const custom={id:'W27001',displayTitle:'Original test chart',msPlayLevel:'32',msRankedEligible:'true',msLevelLink:'https://untitledcharts.com/levels/UnCh-test',msChartData:'https://cdn.untitledcharts.com/abc/def'}
const header=new Uint8Array(65536)
const index=new TextEncoder().encode(JSON.stringify([{id:custom.id,row:2}]))
const detail=new TextEncoder().encode(JSON.stringify(custom))
const view=new DataView(header.buffer)
view.setUint32(0,index.length,true)
view.setUint32(16,header.length+index.length,true)
view.setUint32(20,detail.length,true)
const catalog=new Uint8Array(header.length+index.length+detail.length)
catalog.set(header);catalog.set(index,header.length);catalog.set(detail,header.length+index.length)
const objects=new Map()
const r2={
    get:async (key,opts)=>{
        if(key==='songs/custom-v1.bin'){
            if(!opts)return {arrayBuffer:async()=>catalog.buffer}
            const {offset,length}=opts.range
            const range=catalog.slice(offset,offset+length)
            return {etag:'catalog',body:range,arrayBuffer:async()=>range.buffer,json:async()=>JSON.parse(new TextDecoder().decode(range))}
        }
        const bytes=objects.get(key)
        return bytes?{body:bytes}:null
    },
    list:async()=>({objects:[...objects.keys()].map(key=>({key})),truncated:false}),
    put:async (key,bytes)=>{objects.set(key,bytes)}
}
const endpoint=new URL('https://xx.example/api/songs?kind=custom&row=2&id=W27001&chart=ms&preview=1')
const previewFetch=globalThis.fetch;globalThis.fetch=async()=>Response.json({item:{data:{url:custom.msChartData,hash:'a'.repeat(64)}}});
const listing=await (await previewJobs(r2)).json()
assert.equal(listing.version,2)
assert.equal(listing.jobs.length,1)
assert.equal(listing.jobs[0].source,custom.msChartData)
assert.equal((await songRoute(endpoint,r2,()=>true)).status,404)
const key=listing.jobs[0].key
const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1])
const upload=new Request('https://xx.example/refresh?part=chart-preview&key='+key,{method:'POST',headers:{'Content-Length':String(png.length)},body:png})
assert.equal((await storePreview(upload,r2)).status,200)
assert.equal((await (await previewJobs(r2)).json()).jobs.length,0)
const image=await songRoute(endpoint,r2,()=>true)
assert.equal(image.status,200)
assert.equal(image.headers.get('Content-Type'),'image/png')
assert.deepEqual(new Uint8Array(await image.arrayBuffer()),png)
assert.equal((await songRoute(endpoint,r2,()=>false)).status,404)
globalThis.fetch=previewFetch;
console.log('XX! bot image job, upload, read and championship visibility passed')

const { previewScript } = await import('../src/songs-preview.ts')
const { songScript } = await import('../src/songs-ui.ts')
new Function(songScript)
const optionSource=previewScript.slice(0,previewScript.indexOf('function preview('))
const options=new Function('localStorage','window',optionSource+'\nreturn {watchOptions,watchPrefs,watchAssets}')({getItem:()=>null},{})
assert.deepEqual(options.watchAssets,{skin:'default',sfx:'default'})
assert.equal(options.watchOptions()['#NOTE_SPEED'],10.5)
assert.equal(options.watchOptions()['Auto Judgment Display'],0)
assert.equal(options.watchOptions()['Custom Tag'],0)
options.watchPrefs.judgment=1
assert.equal(options.watchOptions()['Auto Judgment Display'],1)
assert.equal(options.watchOptions()['Custom Tag'],1)
const singersSource=songScript.slice(songScript.indexOf('const singerCharacters='),songScript.indexOf('function sound('))
const singerTest=new Function(singersSource+'\nreturn {singerCharacters,singerIconBase,singerNames}')()
assert.equal(singerTest.singerCharacters.indexOf('Kusanagi Nene')+1,15)
assert.ok(singerTest.singerIconBase.endsWith('/chara_icons/chr_ts_'))
assert.deepEqual(singerTest.singerNames('Kusanagi Nene,flower,flower'),['Kusanagi Nene','flower'])
console.log('Preview options, synchronized Auto tag, script syntax and singer icon mapping passed')
assert.match(previewScript,/mountWatchPreview\(stage,files,\{[^}]*tapIndicators:\{size:1\.3,opacity:0\.9\},overrideReplayOptions:false/)
