import {unchChartId} from './custom-editor-fields.ts'
import {customSongGroupId,linkedCustomSong,mergeCustomSongIndex,mergeLinkedCustomSong} from './custom-song-id.ts'
import {hololiveConstant,hololiveRows,attachHololiveMetrics} from './hololive.ts'
import {chartMeasurements,attachMeasurements,type Measurements} from './chart-metadata.ts'
import { patternData, keywordText, translateSongPatterns } from './song-patterns.ts'
import { isSongTitleField } from './song-search.ts'
import { championshipReleased, CUSTOM_SHEET_ID, parseCSV, judgmentConstant, rankedJudgmentConstant, JUDGMENT_SCALE_VERSION, fillMissingJudgments, fillCommunityJudgments, XX_JUDGMENT_TAB } from './sheets.ts'

type Fields = Record<string, string>
type CatalogEntry = {id:string,row:number,[key:string]:string|number}
const modes = ['ez','nm','hr','ex','ms','ap']
const summary = new Set([
    'id','displayTitle','title_en','title_jp','romanizedTitle','translatedTitle','jacketUrl',
    'displayCreatorArtist','displayArranger','fandomUrl','musicVocalIds','characterIds','characterNames','characterGroupIds','characterGroupNames','singerDisplayName','unit','type','bpm','gameLength','publishedAt','releasedAt',
    ...['jp','en','tc','kr','cn'].flatMap(region => ['publishedAt_','apRelease_'].map(k => k + region)),
    ...modes.flatMap(d => ['PlayLevel','TotalNoteCount','IsPlus','Privacy','StaffPick','Charters','PublishedAt','Judgment_en','Judgment','Elements_en','Elements','Constant','Ranked','RankedEligible','LevelLink','LevelLinkSbuga'].map(k => d+k)),
])

const summaryField = (name:string) => summary.has(name) || name==='mv' || name==='audioPreLink' || isSongTitleField(name) || /^(?:v\d+(?:singers|musicVocalType|version|label|url)|vocalists|singers)$/i.test(name)

function column(n: number) {
    let name = ''
    for (++n; n; n = Math.floor((n-1)/26)) name = String.fromCharCode(65+(n-1)%26) + name
    return name
}

// Select a small index in Sheets. Load notes, translations and audio for one song at a time.
async function csv(sheet: string, options: Fields) {
    const params = new URLSearchParams({sheet, tqx:'out:csv', headers:'1', ...options})
    const large = sheet === 'CHART_METADATA'
    for(let attempt=0;;attempt++){
        try{
            const res = await fetch('https://docs.google.com/spreadsheets/d/'+CUSTOM_SHEET_ID+'/gviz/tq?'+params, {
                signal: AbortSignal.timeout(large ? 90000 : 25000), cf:{cacheEverything:true,cacheTtl:300},
            })
            if (!res.ok) throw Error('Sheet '+res.status)
            const source = (await res.text()).replace(/^\uFEFF/,'')
            if (!source || /^\s*(<|google\.visualization)/.test(source)) throw Error('Unexpected sheet format for '+sheet+' (HTTP '+res.status+', '+(res.headers.get('content-type')||'unknown')+')')
            return parseCSV(source)
        }catch(error){
            if(attempt >= (large ? 2 : 1)) throw error
            if(large) await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)))
        }
    }
}

function record(header:string[], row:string[], custom:boolean, detail:boolean, includeEmpty=false) {
    const item:Fields = Object.create(null)
    for (let i=0;i<header.length;i++) {
        const name = header[i]?.trim(), value = row[i]?.trim()
        if (!name || !value || /^(?:-|N\/A|#(?:N\/A|REF!|VALUE!|ERROR!|DIV\/0!))$/i.test(value)) continue
        if (!summaryField(name) && !(detail && /^(?:(?:ez|nm|hr|ex|ms|ap)(?:LvlId|TotalNoteCount|Constant|LevelLinkSbuga|LevelLink|ChartSvg|ChartPng|ChartSus|ChartData|Description|Likes|Comments|History|Judgment|Elements|Comments_en|History_en|Elements_en|Patterns|Patterns_en|PatternNotes|PatternNotes_en)|(?:[a-zA-Z][a-zA-Z_-]*Lyrics|Lyrics(?:_[a-zA-Z_-]+)?)|display(?:Composer|Lyricist|Arranger)|(?:musicVocalIds|v\d+(?:url|label|version|singers|unit|musicVocalType))|audioLink|audioPreLink|intro|trivia|fullLength|exclusivity|title_(?:kr|cn|tc)|fandomUrl|sekaiViewerUrl|musicCollaboration(?:_jp)?|has(?:Og|3d|2d)Mv|hasOgmv|releasedAt_\w+)$/.test(name))) continue
        item[name] = value
    }
    if (!item.displayTitle && !(custom && includeEmpty && item.id)) return
    let visible = false
    for (const d of modes) {
        if (custom && item[d+'RankedEligible'] !== 'true' && !includeEmpty) {
            for (const k of Object.keys(item)) if (k.startsWith(d) && /[A-Z]/.test(k[2]||'')) delete item[k]
            continue
        }
        const level = Number(item[d+'PlayLevel'])
        if (!(level>0)) continue
        visible = true
        if (!detail && custom) continue
        if (!/^\d+$/.test(item[d+'TotalNoteCount']||'')) delete item[d+'TotalNoteCount']
        if (!custom && (d==='hr'||d==='ex'||d==='ms'||d==='ap')) {
            const plus = /^(true|1)$/i.test(item[d+'IsPlus'])
            item[d+'Ranked'] = String(rankedJudgmentConstant(level,item[d+'Judgment_en']||item[d+'Judgment']||'',d,plus) ?? level+(plus?0.5:0))
        }
    }
    return visible || includeEmpty || !custom ? item : undefined
}

const schema = new Map<string,{expires:number, names:string[]}>()
async function headerFor(sheet:string) {
    const cached=schema.get(sheet)
    if (cached && cached.expires>Date.now()) return cached.names
    const [names]=await csv(sheet,{range:'A1:RH2'})
    if (names?.includes('displayTitle')) schema.set(sheet,{names,expires:Date.now()+300000})
    return names
}

async function communityJudgments(){return csv('community',{range:'A1:J2521'}).catch(()=>[])}
async function xxJudgments(){
    // Avoid retrieving the 30 element columns between successive judgments.
    const rows=await csv(XX_JUDGMENT_TAB,{tq:'select B,C,AI,BO,CU'})
    if(!['id','hrJudgment_XX!','exJudgment_XX!','msJudgment_XX!','apJudgment_XX!'].every(k=>rows[0]?.includes(k)))
        throw Error('XX! judgment columns changed')
    return rows
}

async function metadata(custom:boolean, row:number) {
    const sheet = custom ? 'CUSTOM_METADATA_RAW' : 'METADATA_RAW'
    const [names, values] = await Promise.all([
        headerFor(sheet),
        row ? csv(sheet,{range:'A'+row+':RH'+row,headers:'0'}).then(data=>data[0]) : undefined,
    ])
    if (!names.includes('displayTitle')) throw Error('Missing header')
    if (!row) {
        const columns = names.map((k,i)=>summaryField(k.trim()) ? '`'+column(i)+'`' : '').filter(Boolean)
        const [header,...rows] = await csv(sheet,{tq:'select '+columns.join(',')})
        if (!header.includes('displayTitle')) throw Error('Missing index: '+header[0]?.slice(0,100))
        if(!custom){fillCommunityJudgments(header,rows,await communityJudgments());fillMissingJudgments(header,rows,await xxJudgments())}
        const list:CatalogEntry[] = rows.flatMap((r,i)=>{
            const item = record(header,r,custom,false)
            return item ? [{...item,id:item.id,row:i+2}] : []
        })
        if (!list.length) throw Error('Empty index')
        return list
    }
    if(!custom&&values)fillMissingJudgments(names,[values],await xxJudgments())
    const song = values && record(names, values, custom,true)
    if (!song) return null
    // Older fields in METADATA_RAW may contain a boolean in place of the note count.
    if (!custom && /^\d+$/.test(song.id) && modes.some(d=>song[d+'PlayLevel']&&!song[d+'TotalNoteCount'])) {
        try {
            const notes = await csv('jp_musicDifficulties',{tq:'select C,F where B = '+song.id})
            for (const [mode,count] of notes) {
                const d = modes[['easy','normal','hard','expert','master','append'].indexOf(mode)]
                if (d && /^\d+$/.test(count)) song[d+'TotalNoteCount'] = count
            }
        } catch { /* Missing counts should not block the rest of the chart. */ }
    }
    return song
}

// Some score hosts redirect to their CDN. Never follow a redirect outside these asset hosts.
const chartHosts = new Set(['sonolus.holodori.best','cdn.holodori.dev','storage.sekai.best','sonolus.sekai.best','sonolus.sbuga.com',
    'sbugaisthemostsbuga.sbuga.com','sbugasbugasbuga.sbuga.com','cdn.sbuga.com','untitledcharts.com','cdn.untitledcharts.com','cdn.sonolus.com','sekairush.com','asset3.pjsekai.moe','asset.pjsekai.moe'])
export async function chartFetch(url:URL, remaining=2, range?:string):Promise<Response|null> {
    if (url.protocol!=='https:' || !chartHosts.has(url.hostname) || url.port || url.username || url.password) return null
    try {
        const response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(9000),headers:range?{Range:range}:undefined})
        const target=response.headers.get('Location')
        if (target && remaining && response.status>=300 && response.status<400)
            return chartFetch(new URL(target,url),remaining-1,range)
        if (!response.ok || response.headers.get('Content-Type')?.includes('text/html')) return null
        return response
    } catch { return null }
}
export function replayLevelProbe(link:string){
    return sonolusData(link,'data')
}
async function sonolusData(link:string,field:'cover'|'data'|'preview'|'bgm'='data') {
    if (!/^https:\/\/(?:sonolus\.(?:sekai\.best|sbuga\.com|holodori\.best)|untitledcharts\.com)\/levels\/[\w-]+\/?$/.test(link)) return null
    try {
        const endpoint=new URL(link.replace('/levels/','/sonolus/levels/'))
        const res=await chartFetch(endpoint)
        const level=await res?.json() as {item?:Partial<Record<'cover'|'data'|'preview'|'bgm',{url?:string}>>}
        const url=level?.item?.[field]?.url
        if(field==='cover' && url && !chartHosts.has(new URL(url,endpoint).hostname))console.warn('Unsupported cover source',new URL(url,endpoint).hostname)
        return url ? chartFetch(new URL(url,endpoint)) : null
    } catch { return null }
}


// Resolve the selected level as a complete Sonolus resource set. Never mix a
// chart from one server with an engine from a different server.
type WatchResource = {url?:string}
type WatchItem = Record<string,unknown> & {
    engine?: WatchItem
    useDefault?:boolean
    item?:WatchItem
}
export const watchFields=['watch','configuration','rom','level','bgm','skinData','skinTexture','particleData','particleTexture','effectData','effectAudio','backgroundImage','backgroundData','backgroundConfiguration'] as const
type WatchField=typeof watchFields[number]
type WatchFiles=Partial<Record<WatchField,string>>&{assetProfile?:string,silentEffect?:boolean}
// Fixed provider-listed asset pairs. Never accept arbitrary resource URLs from clients.
const watchAssetPresets:Record<string,{skin:string[][],sfx:string[][]}>={
    'unch-v1':{skin:[["https://cdn.untitledcharts.com/resources/official/skin/NR-V1-S1-EN/bb946ff85258008c65ad89c218167caa583c03ee","https://cdn.untitledcharts.com/resources/official/skin/NR-V1-S1-EN/6f1d81a8821233a0216407cd508274ff6d62bcb2"],["https://cdn.untitledcharts.com/resources/official/skin/NR-V1-S2-EN/bb946ff85258008c65ad89c218167caa583c03ee","https://cdn.untitledcharts.com/resources/official/skin/NR-V1-S2-EN/5a97e51d8a111ebfffbd661acf2bf964e0e3107e"]],sfx:[["https://cdn.untitledcharts.com/resources/official/effect/coconut-next-sekai-1/0928bcd93ea477dd21d88de8208b35fc24d75222","https://cdn.untitledcharts.com/resources/official/effect/coconut-next-sekai-1/ac1af2f312c0ab3c82ca999c6333a3d515452700"],["https://cdn.untitledcharts.com/resources/official/effect/coconut-next-sekai-2/0928bcd93ea477dd21d88de8208b35fc24d75222","https://cdn.untitledcharts.com/resources/official/effect/coconut-next-sekai-2/c9264fe29ad0ddedfab61dcde8f8cba6888bf30c"]]},
    'unch-v3':{skin:[["https://cdn.untitledcharts.com/resources/official/skin/NR-V3-S1-EN/792265bf0ac9862d9134ed7fa15e4867ed9d54ce","https://cdn.untitledcharts.com/resources/official/skin/NR-V3-S1-EN/47070c37c0850f3473ac34f5638870e62742ec7e"],["https://cdn.untitledcharts.com/resources/official/skin/NR-V3-S2-EN/f2a2e883815af273b55147744208a10956f99447","https://cdn.untitledcharts.com/resources/official/skin/NR-V3-S2-EN/863c56a05875b89795289e93d83e54cb1a4fd34b"]],sfx:[["https://cdn.untitledcharts.com/resources/official/effect/coconut-next-sekai-1/0928bcd93ea477dd21d88de8208b35fc24d75222","https://cdn.untitledcharts.com/resources/official/effect/coconut-next-sekai-1/ac1af2f312c0ab3c82ca999c6333a3d515452700"],["https://cdn.untitledcharts.com/resources/official/effect/coconut-next-sekai-2/0928bcd93ea477dd21d88de8208b35fc24d75222","https://cdn.untitledcharts.com/resources/official/effect/coconut-next-sekai-2/c9264fe29ad0ddedfab61dcde8f8cba6888bf30c"]]},
    'sbuga-v1':{skin:[["https://sonolus.sbuga.com/sonolus/repository/1b225e81d5c18a24e76476ae4df3f29ba92443ec","https://sonolus.sbuga.com/sonolus/repository/d43a434b371a9a2591a90820afb5a1faf06e26f8"],["https://sonolus.sbuga.com/sonolus/repository/1b225e81d5c18a24e76476ae4df3f29ba92443ec","https://sonolus.sbuga.com/sonolus/repository/239cb0d2858a3ae0102522f1682ede3c4be10bae"]],sfx:[["https://sonolus.sbuga.com/sonolus/repository/4220973de2606b4eded40b68c001ec25a57a8b04","https://sonolus.sbuga.com/sonolus/repository/a63097714d07d662be1c6ee0b061984e8ad3f8e2"],["https://sonolus.sbuga.com/sonolus/repository/4220973de2606b4eded40b68c001ec25a57a8b04","https://sonolus.sbuga.com/sonolus/repository/c0b9ca4db61d701166e878ccc8a7c67b9dcb2c4e"]]},
    'sbuga-v3':{skin:[["https://sonolus.sbuga.com/sonolus/repository/0b4aec47e0efb34c745b45f752a52efd406de5ac","https://sonolus.sbuga.com/sonolus/repository/60c73d46ffe3568c2b524bd8b89f0c870819a078"],["https://sonolus.sbuga.com/sonolus/repository/0b4aec47e0efb34c745b45f752a52efd406de5ac","https://sonolus.sbuga.com/sonolus/repository/fbf62e00481e6f764f96eedc73d7a9b7d4402fd3"]],sfx:[["https://sonolus.sbuga.com/sonolus/repository/4220973de2606b4eded40b68c001ec25a57a8b04","https://sonolus.sbuga.com/sonolus/repository/a63097714d07d662be1c6ee0b061984e8ad3f8e2"],["https://sonolus.sbuga.com/sonolus/repository/4220973de2606b4eded40b68c001ec25a57a8b04","https://sonolus.sbuga.com/sonolus/repository/c0b9ca4db61d701166e878ccc8a7c67b9dcb2c4e"]]},
    'sekai':{skin:[["https://sonolus.sekai.best/sonolus/repository/92c3d8fba3d6afa66d618c04bc7ec22c1023ad56","https://sonolus.sekai.best/sonolus/repository/3da0ef26a675b18732618c2debaa36a578ceb55d"],["https://sonolus.sekai.best/sonolus/repository/1433abad12e18d9aba53dbd64dd834c94f2ca597","https://sonolus.sekai.best/sonolus/repository/6a0eaeaebcad3c6765ac9d34b831023e32689cee"]],sfx:[["https://sonolus.sekai.best/sonolus/repository/c7fb106c6912e9cee19e5caea43956df1eb2c766","https://sonolus.sekai.best/sonolus/repository/ad8bbc5a89efb86527b4a7a89dd051a6d3852018"],["https://sonolus.sekai.best/sonolus/repository/c7fb106c6912e9cee19e5caea43956df1eb2c766","https://sonolus.sekai.best/sonolus/repository/069216decf21074ade64122824f16f8cecaee315"]]},
}
function watchAssetProfile(engine:WatchItem,base:URL){
    const name=String(engine.name||'').toLowerCase()
    const skin=String((engine.skin as WatchItem|undefined)?.name||'').toUpperCase()
    const style=skin.startsWith('NR-V1-')?'v1':'v3'
    if(name.includes('rush')){
        if(base.hostname==='untitledcharts.com')return 'unch-'+style
        if(base.hostname==='sonolus.sbuga.com')return 'sbuga-'+style
    }
    if(name.includes('sekai')&&base.hostname==='sonolus.sekai.best')return 'sekai'
    return undefined
}
function selectedWatchFiles(files:WatchFiles,url:URL):WatchFiles{
    const presets=watchAssetPresets[files.assetProfile||'']
    if(!presets)return files
    const selected={...files}
    const choice=(key:'skin'|'sfx')=>{const value=url.searchParams.get(key);return value==='1'?presets[key][0]:value==='2'?presets[key][1]:undefined}
    const skin=choice('skin'),sfx=choice('sfx')
    if(skin){selected.skinData=skin[0];selected.skinTexture=skin[1]}
    if(sfx){selected.effectData=sfx[0];selected.effectAudio=sfx[1]}
    return selected
}
// A level can explicitly select a silent pack. Leave chart previews intact,
// but give the replay mixer a usable pair from the same engine and provider.
function replaySoundFiles<T extends WatchFiles>(files:T):T{
    if(!files.silentEffect&&files.effectData&&files.effectAudio)return files
    const pair=watchAssetPresets[files.assetProfile||'']?.sfx[0]
    return {...files,effectData:pair?.[0],effectAudio:pair?.[1]}
}
export function resourceUrl(raw:unknown,base:URL){
    try{
        const value=(raw as WatchResource|undefined)?.url
        if(!value)return undefined
        const url=new URL(value,base)
        if(url.protocol==='https:'&&chartHosts.has(url.hostname)&&!url.username&&!url.password&&!url.port)return url.href
    }catch{}
    return undefined
}
function watchFiles(item:WatchItem,base:URL):WatchFiles|null{
    const engine=item.engine
    if(!engine)return null
    const pick=(key:string)=>{
        const use=item['use'+key] as WatchItem|undefined
        return use?.useDefault===false?use.item:engine[key.toLowerCase()] as WatchItem|undefined
    }
    const skin=pick('Skin'),particle=pick('Particle'),effect=pick('Effect'),background=pick('Background')
    const get=(v:unknown)=>resourceUrl(v,base)
    const files:WatchFiles={
        assetProfile:watchAssetProfile(engine,base),
        watch:get(engine.watchData),configuration:get(engine.configuration),rom:get(engine.rom),
        level:get(item.data),bgm:get(item.bgm),skinData:get(skin?.data),skinTexture:get(skin?.texture),
        particleData:get(particle?.data),particleTexture:get(particle?.texture),
        effectData:get(effect?.data),effectAudio:get(effect?.audio),
        silentEffect:[effect?.name,effect?.title].some(v=>/^(?:none|silent|no (?:sound )?effects?|no sfx)$/i.test(String(v||'').trim())),
        backgroundImage:get(background?.image),backgroundData:get(background?.data),backgroundConfiguration:get(background?.configuration)
    }
    return files.level&&files.watch&&files.configuration&&files.skinData&&files.skinTexture?files:null
}
async function resolveWatch(song:Fields,d:string,custom:boolean,server:string,origin:string,replayLink?:string):Promise<WatchFiles|null>{
    const links=custom?[song[d+'LevelLink']]:server==='sekai'?[song[d+'LevelLink'],song[d+'LevelLinkSbuga']]:[song[d+'LevelLinkSbuga'],song[d+'LevelLink']]
    let silent:WatchFiles|null=null
    for(const link of new Set([replayLink,...links])){
        if(!link)continue
        try{
            const endpoint=new URL(link.replace(/^sonolus:\/\//,'https://'))
            if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.port||
                !['sonolus.holodori.best','untitledcharts.com','sonolus.sekai.best','sonolus.sbuga.com','sekairush.com'].includes(endpoint.hostname)||
                !/^\/(?:sonolus\/)?levels\/[\w-]+\/?$/.test(endpoint.pathname))continue
            endpoint.pathname=endpoint.pathname.replace(/^\/levels\//,'/sonolus/levels/').replace(/\/$/,'')
            endpoint.search='';endpoint.hash=''
            const key=new Request(origin+'/api/internal/watch-manifest?v=2&level='+encodeURIComponent(endpoint.href))
            const cached=await caches.default.match(key)
            if(cached){const files=await cached.json<WatchFiles>();if(files.bgm)return files;silent??=files;continue}
            const response=await chartFetch(endpoint)
            if(!response)continue
            const payload=await response.json<{item?:WatchItem}>()
            if(!payload.item)continue
            const files=watchFiles(payload.item,endpoint)
            if(!files)continue
            // Validate song audio before choosing a provider; a broken BGM must
            // not prevent the entire preview from opening.
            if(files.bgm){
                const audio=await chartFetch(new URL(files.bgm),2,'bytes=0-0')
                if(audio)await audio.body?.cancel().catch(()=>{})
                else delete files.bgm
            }
            await caches.default.put(key,Response.json(files,{headers:{'Cache-Control':'public,max-age=600'}})).catch(()=>{})
            if(files.bgm)return files
            silent??=files
        }catch{}
    }
    return silent
}
export function watchSource(files:WatchFiles,request:URL,parameter='watch'){
    const src=(field:WatchField)=>{if(!files[field])return undefined;const url=new URL(request);url.searchParams.set(parameter,field);return url.pathname+url.search}
    const atlas=(data:WatchField,texture:WatchField)=>src(data)&&src(texture)?{data:src(data),texture:src(texture)}:undefined
    return {
        assetChoices:files.assetProfile&&watchAssetPresets[files.assetProfile]?{skin:true,sfx:true}:undefined,
        watch:src('watch'),configuration:src('configuration'),rom:src('rom'),level:src('level'),bgm:src('bgm'),
        skin:atlas('skinData','skinTexture'),particle:atlas('particleData','particleTexture'),
        effect:src('effectData')&&src('effectAudio')?{data:src('effectData'),audio:src('effectAudio')}:undefined,
        background:src('backgroundImage')?{image:src('backgroundImage'),data:src('backgroundData'),configuration:src('backgroundConfiguration')}:undefined
    }
}
async function serveWatch(song:Fields,d:string,custom:boolean,url:URL,field:string){
    const resolved=await resolveWatch(song,d,custom,url.searchParams.get('server')||'',url.origin)
    if(!resolved)return Response.json({error:'No compatible Sonolus Watch resources for this chart.'},{status:404})
    const files=selectedWatchFiles(resolved,url)
    if(field==='manifest')return Response.json(watchSource(files,url),{headers:{'Cache-Control':'no-store'}})
    const target=files[field as WatchField]
    if(!target)return new Response(null,{status:404})
    const response=await chartFetch(new URL(target))
    if(!response?.body)return new Response(null,{status:502})
    return new Response(response.body,{headers:{'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':custom?'no-store':'public,max-age=600'}})
}

export type ReplayFiles=WatchFiles&{replayData:string,replayConfiguration?:string}
export function replayEndpoint(value:unknown){
    try{
        const u=new URL(String(value))
        if(u.href.length>2048||u.protocol!=='https:'||u.hostname!=='untitledcharts.com'||u.port||u.username||u.password||!/^\/(?:sonolus\/)?replays\/[\w.-]{1,200}\/?$/.test(u.pathname))return null
        u.pathname=u.pathname.replace(/^\/replays\//,'/sonolus/replays/').replace(/\/$/,'')
        u.search='';u.hash='';return u
    }catch{return null}
}
// The leaderboard record includes the actual replay resources, even on unlisted
// levels. Use that record directly rather than requiring a separately listed replay.
export function replayFilesFromItem(raw:unknown,base:URL):ReplayFiles|null{
    const item=raw as WatchItem|undefined
    if(!item||!item.level||typeof item.level!=='object')return null
    const files=watchFiles(item.level as WatchItem,base),replayData=resourceUrl(item.data,base),replayConfiguration=resourceUrl(item.configuration,base)
    return files&&replayData&&replayConfiguration?{...files,replayData,replayConfiguration}:null
}
export async function resolveReplay(endpoint:URL,origin:string,fresh=false):Promise<ReplayFiles|null>{
    const key=new Request(origin+'/api/internal/replay-manifest?url='+encodeURIComponent(endpoint.href))
    try{
        const cached=fresh?undefined:await caches.default.match(key)
        if(cached)return await cached.json<ReplayFiles>()
        const response=await chartFetch(endpoint)
        if(!response)return null
        const {item}=await response.json<{item?:WatchItem}>()
        const replay=replayFilesFromItem(item,endpoint)
        if(!replay)return null
        await caches.default.put(key,Response.json(replay,{headers:{'Cache-Control':'public,max-age=600'}})).catch(()=>{})
        return replay
    }catch{return null}
}
export async function replayRoute(url:URL,raw:unknown){
    const endpoint=replayEndpoint(raw),field=url.searchParams.get('replay')||''
    if(!endpoint||!['manifest',...watchFields,'replayData','replayConfiguration'].includes(field))return new Response(null,{status:400})
    const resolved=await resolveReplay(endpoint,url.origin)
    if(!resolved)return Response.json({error:'Replay data unavailable.'},{status:404})
    const files=replaySoundFiles(resolved)
    if(field==='manifest'){
        const src=(field:string)=>{const u=new URL(url);u.searchParams.set('replay',field);return u.pathname+u.search}
        return Response.json({...watchSource(files,url,'replay'),replay:{data:src('replayData'),configuration:src('replayConfiguration')}},{headers:{'Cache-Control':'private, no-store'}})
    }
    const target=files[field as WatchField|'replayData'|'replayConfiguration']
    if(!target)return new Response(null,{status:404})
    const response=await chartFetch(new URL(target))
    if(!response?.body)return new Response(null,{status:502})
    return new Response(response.body,{headers:{'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}})
}

// One atomic R2 object. First 64 KiB holds little-endian byte offsets and lengths.
// Node builds the snapshot off the Worker, which reads just the requested range.
const catalogKey=(custom:boolean)=>custom?'songs/custom-v1.bin':'songs/official-v1.bin'
const directorySize=65536
// Separate read-only views keep the Worker from decoding the combined ranking index.
const holoIndexSlot=directorySize/8-1,holoMetricsSlot=holoIndexSlot-1
const regions=['jp','en','tc','kr','cn']

async function patternCatalog(){
    const [header,...rows]=await csv('patterns_raw',{range:'A1:ZZ1000'})
    const map=new Map<string,Fields>()
    const key=(s:string)=>String(s||'').normalize('NFKC').trim().toLowerCase()
    for(const row of rows){
        if(!row[0])continue
        const fields:Fields={}
        if(row[1])fields.patternNotes=row[1];const notesEn=header.findIndex(h=>/^(?:pattern)?notes_en$/i.test(h));if(notesEn>=0&&row[notesEn])fields.patternNotes_en=row[notesEn]
        let groups:Record<string,number[]>={}
        try{groups=JSON.parse(row[header.indexOf('PatternGroups')]||'{}')}catch{}
        for(const d of modes){
            const entries:{image:string,images:string[],explanation:string}[]=[]
            let slot=0,previous=-1
            for(let i=2;i<header.length;i++){
                if(header[i]!==d+'PatternUrl')continue
                const image=row[i]?.trim(),translation=/pattern(?:desc|explanation)_en$/i.test(header[i+2]||'')?row[i+2]?.trim():'';const explanation=translation||row[i+1]?.trim()||''
                const group=groups[d]?.[slot++],last=entries.at(-1)
                if(!image&&!explanation)continue
                const same=group!=null?group===previous:!!explanation&&last?.explanation===explanation
                if(same&&last){
                    if(image&&!last.images.includes(image))last.images.push(image)
                }else entries.push({image:image||'',images:image?[image]:[],explanation})
                previous=group??-1
            }
            if(entries.length)fields[d+'Patterns']=JSON.stringify(entries)
        }
        map.set(key(row[0]),fields)
    }
    return (song:Fields)=>[song.displayTitle,song.title_jp,song.title_en,song.romanizedTitle,song.translatedTitle].map(x=>map.get(key(x))).find(Boolean)||{}
}

async function measurements(kind:string){
    // Split by source to avoid making the regular song index larger.
    try{return chartMeasurements(await csv('CHART_METADATA',{range:'A1:BE',tq:"select * where A = '"+kind+"'"}))}
    catch(error){console.warn('Optional measurements unavailable',error);return new Map<string,Measurements>()}
}
export async function buildCatalog(){
    const lookup=await measurements('official'),table:Record<string,Measurements>={}
    const patterns=await patternCatalog().catch(error=>{console.warn('Optional patterns unavailable',error);return (_song:Fields)=>({})})
    const dates=new Map<string,Fields>()
    for(const region of regions){
        const [header,...rows]=await csv(region+'_musics',{tq:'select A,N'})
        if(header[1]!=='publishedAt') {
            const [names]=await csv(region+'_musics',{range:'A1:AZ2'})
            const idx=names.indexOf('publishedAt')
            if(idx<0)continue
            const [, ...correct]=await csv(region+'_musics',{tq:'select A,'+column(idx)})
            rows.splice(0,rows.length,...correct)
        }
        for(const [id,raw] of rows){
            const ms=Number(raw.replace(/[^0-9]/g,''))
            if(!id||!Number.isFinite(ms)||ms<1e11||ms>5e12)continue
            const entry=dates.get(id)||{}
            entry['game_'+region]=new Date(ms+({jp:9,tc:8,en:0,kr:9,cn:8}[region]||0)*3600000).toISOString().slice(0,10)
            entry['stamp_'+region]=String(ms)
            dates.set(id,entry)
        }
    }
    const [, ...counts]=await csv('jp_musicDifficulties',{range:'A1:F12000',tq:'select B,C,F'}).catch(error=>{console.warn('Optional difficulty counts unavailable',error);return [] as string[][]})
    const notes=new Map<string,Fields>()
    for(const [id,mode,count] of counts){
        const d=modes[['easy','normal','hard','expert','master','append'].indexOf(mode)]
        if(!d||!/^\d+$/.test(count))continue
        const current=notes.get(id)||{}
        current[d+'TotalNoteCount']=count
        notes.set(id,current)
    }
    // Explicitly include the difficulty columns at the far right of METADATA_RAW.
    const [[names,...rows],fallback,community]=await Promise.all([csv('METADATA_RAW',{range:'A1:RH1000'}),xxJudgments(),communityJudgments()])
    fillCommunityJudgments(names,rows,community)
    fillMissingJudgments(names,rows,fallback)
    const index:CatalogEntry[]=[],chunks:Uint8Array[]=[]
    const encoder=new TextEncoder()
    for(const [i,row] of rows.entries()){
        const item=record(names,row,false,false)
        if(!item)continue
        if(i+2>=directorySize/8)throw Error('Catalog directory full')
        const detail=record(names,row,false,true)
        if(detail)attachMeasurements(Object.assign(detail,notes.get(item.id)||{}),false,lookup,table)
        index.push({...item,...dates.get(item.id),...notes.get(item.id),id:item.id,row:i+2})
        chunks[i+2]=encoder.encode(JSON.stringify({...detail,...dates.get(item.id),...notes.get(item.id),...patterns(detail||item)}))
    }
    // Fandom entries without an assigned game ID are upcoming songs.
    const [fandomHeader,...fandomRows]=await csv('fandom',{})
    const titleKey=(v:string)=>v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
    const seen=new Set<string>()
    for(const entry of index)for(const k of ['displayTitle','title_jp','title_en','romanizedTitle','translatedTitle'])if(entry[k])seen.add(titleKey(String(entry[k])))
    for(const source of fandomRows){
        const get=(k:string)=>{const v=source[fandomHeader.indexOf(k)]?.trim()||'';return v==='-'?'':v}
        if(!/^(TBA|TBD)$/i.test(get('id')))continue
        const title=get('fandomTitle')||get('romanizedTitle')
        const remix=/remix/i.test(get('url')+' '+title+' '+get('type'))
        if(!title||(!remix&&seen.has(titleKey(title))))continue
        const slug=get('url').split('/wiki/')[1]||title
        const item:Fields={id:'tba-'+slug.slice(0,120),displayTitle:title,fandomUrl:get('url'),romanizedTitle:get('romanizedTitle'),translatedTitle:get('translatedTitle'),unit:get('unit'),type:get('type'),bpm:get('bpm'),intro:get('intro'),trivia:get('trivia'),fullLength:get('fullLength'),gameLength:get('gameLength')}
        for(const name of fandomHeader)if(name!=='displayTitle'&&isSongTitleField(name)&&get(name))item[name]=get(name)
        const artist=item.intro.match(/(?:song|track) by (.+?)\s*\./i)?.[1]
        if(artist)item.displayCreatorArtist=artist.trim()
        for(const region of regions){
            const raw=get(region),ms=Date.parse(raw)
            if(raw&&Number.isFinite(ms)){item['game_'+region]=new Date(ms).toISOString().slice(0,10);item['stamp_'+region]=String(ms)}
            const ap=get('apRelease_'+region)
            if(ap)item['apRelease_'+region]=ap
        }
        if(index.some(entry=>entry.id===item.id))continue
        const row=Math.max(2,chunks.length)
        if(row>=directorySize/8)throw Error('Catalog directory full')
        index.push({...item,id:item.id,row})
        chunks[row]=encoder.encode(JSON.stringify(item))
        seen.add(titleKey(title))
    }
    const [holo,ratings]=await Promise.all([csv('hololive',{}),csv('judgment_hololive',{})])
    for(const s of hololiveRows(holo,ratings)){
        s.mv=s.mvUrl
        const row=chunks.length
        if(row>=directorySize/8)throw Error('Catalog directory full')
        const summary=Object.fromEntries(Object.entries(s).filter(([k,v])=>v&&(summaryField(k)||k==='hololive'||k==='audioLink'||k==='chorusStart'||k==='chorusEnd')))
        index.push({...summary,id:s.id,row})
        attachHololiveMetrics(s,table)
        chunks[row]=encoder.encode(JSON.stringify(s))
    }
    if(chunks.length>holoMetricsSlot)throw Error('Catalog directory full')
    chunks[holoIndexSlot]=encoder.encode(JSON.stringify(index.filter(s=>s.hololive)))
    chunks[holoMetricsSlot]=encoder.encode(JSON.stringify(Object.fromEntries(Object.entries(table).filter(([id])=>/^m[0-9]+\//.test(id)))))
    chunks[1]=encoder.encode(JSON.stringify(table))
    return pack(index,chunks)
}

// Merge source charts before indexing. A missing difficulty in the source is
// often specified by the charter in the description or custom tags.
export async function buildCustomCatalog(){
    const [names,...raw]=await csv('CUSTOM_METADATA_RAW',{})
    const [columns,...source]=await csv('custom',{})
    return buildCustomCatalogFromRows(names,raw,columns,source,await measurements('custom'))
}

export function buildCustomCatalogFromRows(names:string[],raw:string[][],columns:string[],source:string[][],lookup=new Map<string,Measurements>()){
    const table:Record<string,Measurements>={}
    if(!columns.some(name=>name.trim().toLowerCase()==='ranked'))throw Error('Missing custom ranked column')
    const groups=new Map<string,Fields>()
    for(const row of raw){
        const id=row[names.indexOf('id')]?.trim()
        if(!id||id==='-')continue
        const base=record(names,row,true,true,true)
        if(base)groups.set(id,{...groups.get(id),...base})
    }
    const codes:Record<string,string>={easy:'ez',ez:'ez',normal:'nm',nm:'nm',hard:'hr',hr:'hr',expert:'ex',ex:'ex',master:'ms',ms:'ms',append:'ap',ap:'ap'}
    const filled=new Set<string>()
    const eligible=new Set<string>()
    const describedSongFields=new Set<string>()
    for(const row of source){
        const get=(k:string)=>row[columns.findIndex(name=>name.trim().toLowerCase()===k.toLowerCase())]?.trim()||''
        const id=get('id'),privacy=get('privacy'),desc=get('description')
        if(linkedCustomSong(id)||/^X/i.test(id)&&(!championshipReleased(id,privacy,false)||get('ranked').toLowerCase()!=='true'))continue
        const validTitle=(value:string)=>value&&!/^(?:-|N\/A|#.*|null|undefined)$/i.test(value)
        const title=[get('romanizedTitle'),get('title_jp'),get('title_en'),get('title')].find(validTitle)
        let item=groups.get(id)
        if(id&&id!=='-'&&!item&&title){item={id,displayTitle:title};groups.set(id,item)}
        if(item&&!validTitle(item.displayTitle||'')&&title)item.displayTitle=title
        if(item){
        for(const field of columns.filter(isSongTitleField)){
            const value=get(field)
            if(validTitle(value)&&!validTitle(item[field]||''))item[field]=value
        }
        // Song metadata may be present only on another row for the same ID.
        const validMetadata=(value:string)=>value && !/^(?:-|N\/A|#.*|null|undefined|0+(?::0+)*(?:\.0+)?)$/i.test(value)
        const described=(label:string)=>desc.match(new RegExp('(?:^|\\n)\\s*'+label+'\\s*[•:]\\s*([^\\r\\n]+)','i'))?.[1]?.trim()||''
        for(const [key,candidates] of Object.entries({
            bpm:[described('BPM'),get('bpm')],
            gameLength:[described('Length'),get('gameLength'),get('Length')],
            releasedAt:[get('releasedAt')],
            publishedAt:[get('publishedAt'),get('publishedAt_unch')],
        })) {
            const descriptionValue=key==='bpm'?described('BPM'):key==='gameLength'?described('Length'):''
            const descriptionKey=id+':'+key
            if(validMetadata(descriptionValue)&&!describedSongFields.has(descriptionKey)){
                item[key]=descriptionValue
                describedSongFields.add(descriptionKey)
            }else if(!validMetadata(item[key]||'')){
                const value=candidates.find(validMetadata)
                if(value)item[key]=value
                else delete item[key]
            }
        }
        }
        const explicitlyRanked=get('ranked').toLowerCase()==='true'
        if(!item||!get('serverId')||get('serverId')==='-'||
            /^\s*\[?archived/i.test(desc)||/custom tags:.*\barchive(?:d)?\b/i.test(desc))continue
        const mode=[get('difficultyOverride'),get('difficulty'),desc.match(/(?:^|\n)\s*Difficulty\s*[•:]\s*(\w+)/i)?.[1],
            desc.match(/Custom Tags:\s*(\w+)/i)?.[1]].find(x=>x&&x!=='-')
        const d=codes[mode?.toLowerCase()||'']
        if(!d||!(Number(get('playLevel'))>0)||!get('input').startsWith('https://')||!get('levelData').startsWith('https://')||(!explicitlyRanked&&filled.has(id+':'+d)))continue
        if(explicitlyRanked&&item[d+'RankedEligible']==='true'&&filled.has(id+':'+d))continue
        if((item[d+'LevelLink']||'').replace(/\/+$/,'')!==get('input').replace(/\/+$/,''))clearCustomDifficulty(item,d)
        filled.add(id+':'+d)
        if(explicitlyRanked)eligible.add(id)
        const fields:Fields={LevelLink:'input',PlayLevel:'playLevel',ChartData:'levelData',Charters:'charter',
            Description:'description',StaffPick:'staffPick',Likes:'likes',Comments:'comments',PublishedAt:'publishedAt',
            TotalNoteCount:'TotalNoteCount',IsPlus:'isPlus',Elements_en:'Elements_en'}
        for(const [key,col] of Object.entries(fields)){
            const val=get(col)
            if(val&&val!=='-'&&!val.startsWith('#'))item[d+key]=val
        }
        delete item[d+'Constant']
        // The custom source calls this Judgement_en (with an extra e).
        // Keep matching metadata as a fallback, but never inherit a replaced chart's tier.
        const describedJudgment=(desc||item[d+'Description']||'').match(/(?:^|\r?\n)\s*Judg(?:e)?ment\s*[•:]\s*([^\r\n]+)/i)?.[1]?.trim()
        const judgment=[/^X/i.test(id)?get('Judgement_en'):undefined,describedJudgment,get('Judgement_en'),get('Judgment_en'),get('Tier'),item[d+'Judgment_en'],item[d+'Judgment']]
            .find(value=>value&&(value==='Unclear'||judgmentConstant(30,value,d as 'hr'|'ex'|'ms'|'ap',false)!==null))
        if(judgment)item[d+'Judgment_en']=customJudgmentMarker(judgment)
        else delete item[d+'Judgment_en']
        delete item[d+'Judgment']
        item[d+'IsPlus']=String(/^(true|1)$/i.test(get('isPlus')))
        if(d==='hr'||d==='ex'||d==='ms'||d==='ap'){
            const level=Number(item[d+'PlayLevel']),plus=item[d+'IsPlus']==='true'
            item[d+'Ranked']=String(judgmentConstant(level,(item[d+'Judgment_en']||'').replace(/\*+$/,'').trim(),d,plus)??level+(plus?0.5:0))
        }
        item[d+'Privacy']=privacy||'-'
        item[d+'RankedEligible']=String(explicitlyRanked)
        const elements=desc.match(/(?:^|\r?\n)\s*Elements\s*[•:]\s*([^\r\n]+)/i)?.[1]?.trim()
        if(elements&&elements!=='-')item[d+'Elements_en']=elements
        const combo=desc.match(/(?:^|\r?\n)\s*combo\s*[•:]\s*(\d+)/i)?.[1]
        const measured=lookup.get(['custom',id,d,get('levelData').split('/').pop()].join('/'))
        if(measured?.totalNoteCount)item[d+'TotalNoteCount']=String(measured.totalNoteCount)
        else if(combo)item[d+'TotalNoteCount']=combo
        if(measured?.bpmMin&&(!item.bpm||item.bpm==='-'))item.bpm=measured.bpmMin===measured.bpmMax?String(measured.bpmMin):measured.bpmMin+'–'+measured.bpmMax
        for(const key of ['jacketUrl','audioLink','audioPreLink'])if(get(key).startsWith('https://'))item[key] ||= get(key)
        item.displayCreatorArtist ||= get('artist')
    }
    const index=[],chunks:Uint8Array[]=[],encoder=new TextEncoder()
    for(const item of groups.values()){
        if(!eligible.has(item.id)||!item.displayTitle)continue
        for(const d of modes)if(!filled.has(item.id+':'+d))clearCustomDifficulty(item,d)
        const clean=rankedCustomOnly(item)
        if(!clean)continue
        const row:number=index.length+2
        if(row>=directorySize/8)throw Error('Custom catalog full')
        index.push({...Object.fromEntries(Object.entries(clean).filter(([k])=>summaryField(k))),row})
        attachMeasurements(clean,true,lookup,table)
        chunks[row]=encoder.encode(JSON.stringify(clean))
    }
    chunks[1]=encoder.encode(JSON.stringify(table))
    return pack(index,chunks)
}

function clearCustomDifficulty(item:Record<string,string|number>,d:string){
    for(const field of Object.keys(item))if(field.startsWith(d)&&/[A-Z]/.test(field[2]||''))delete item[field]
}

// The explicit marker is set only by a ranked=true source chart. Older catalogs
// have no verifiable eligibility and must not expose unranked difficulty data.
// Custom judgments belong to XX! even in snapshots predating the source marker.
export function customJudgmentMarker(value:string){
    const raw=value.trim(), marks=raw.match(/\*+$/)?.[0].length||0
    return raw.replace(/\s*\*+$/,'')+(marks===1||marks>=3?'***':'**')
}
export function rankedCustomOnly<T extends Record<string,string|number>>(item:T,reserved?:Set<string>):T|null {
    const clean={...item}
    for(const d of modes){
        // A chart moved to the restricted championship source must never leak
        // through a stale regular catalog snapshot, even before its refresh.
        const key=unchChartId(String(clean[d+'LevelLink']||''))
        if(key&&reserved?.has(key)){clearCustomDifficulty(clean,d);continue}
        delete clean[d+'Constant']
        if((/^X/i.test(String(clean.id??''))&&(clean[d+'RankedEligible']!=='true'||!championshipReleased(String(clean.id),String(clean[d+'Privacy']),false)))||!(Number(clean[d+'PlayLevel'])>0)||(clean[d+'RankedEligible']!=='true'&&!(clean[d+'RankedEligible']==='false'&&Number.isSafeInteger(Number(clean[d+'TotalNoteCount']))&&Number(clean[d+'TotalNoteCount'])>0))){clearCustomDifficulty(clean,d);continue}
        const judgment=String(clean[d+'Judgment_en']||clean[d+'Judgment']||'')
        if(judgmentConstant(30,judgment,d as 'hr'|'ex'|'ms'|'ap',false)!==null)Object.assign(clean,{[d+'Judgment_en']:customJudgmentMarker(judgment)})
        if(d==='hr'||d==='ex'||d==='ms'||d==='ap'){
            const level=Number(clean[d+'PlayLevel']),plus=/^(true|1)$/i.test(String(clean[d+'IsPlus']))
            const constant=judgmentConstant(level,String(clean[d+'Judgment_en']||clean[d+'Judgment']||''),d,plus)
            if(constant!==null||!clean[d+'Ranked'])Object.assign(clean,{[d+'Ranked']:String(constant??level+(plus?0.5:0))})
        }
    }
    return modes.some(d=>clean[d+'RankedEligible']==='true'&&Number(clean[d+'PlayLevel'])>0)?clean:null
}

export function pack(index:unknown[],chunks:Uint8Array[]){
    const header=new Uint8Array(directorySize),view=new DataView(header.buffer)
    const summaryBytes=new TextEncoder().encode(JSON.stringify(index))
    view.setUint32(0,summaryBytes.length,true)
    let size=directorySize+summaryBytes.length
    chunks.forEach((chunk,row)=>{
        view.setUint32(row*8,size,true)
        view.setUint32(row*8+4,chunk.length,true)
        size+=chunk.length
    })
    const body=new Uint8Array(size)
    body.set(header)
    body.set(summaryBytes,directorySize)
    chunks.forEach((chunk,row)=>body.set(chunk,view.getUint32(row*8,true)))
    return body
}

function genuineCatalogChange(from:{level:string,judgment:string,constant:string},to:{level:string,judgment:string,constant:string}){
    const judgment=(v:string)=>String(v||'').replace(/\*/g,'').trim().toLowerCase()
    const a=judgment(from.judgment),b=judgment(to.judgment)
    const valid=(v:string)=>!!v&&v!=='-'&&v!=='n/a'
    if(from.level===to.level&&valid(a)&&!valid(b))return false
    if(!valid(a)&&valid(b))return true
    const constant=(v:string)=>String(v||'').trim().replace(',','.')
    return from.level!==to.level||(valid(a)&&valid(b)&&a!==b)||(constant(from.constant)!==constant(to.constant)&&Number(constant(from.constant))!==Number(constant(to.constant)))
}
type UpdateValue={level:string,judgment:string,constant:string}
export function previousValue(from:UpdateValue,to:UpdateValue,d:string,holo:boolean){
    const number=(s:string)=>Number(String(s).replace(',','.'))
    const tier=(s:string)=>String(s||'').replace(/\*/g,'').trim().toLowerCase()
    const old=tier(from.judgment),level=parseFloat(from.level)
    if(!old||old===tier(to.judgment)||!(level>0)||number(from.constant)!==number(to.constant))return from
    if(!modes.includes(d)||judgmentConstant(level,old,'ms',false)===null)return from
    const value=holo?hololiveConstant(level,old):judgmentConstant(level,old,d as 'ms',String(from.level).endsWith('+'))
    return value===null?from:{...from,constant:value.toFixed(1)}
}
const titleFields=(song:Record<string,string|number>)=>Object.fromEntries(Object.entries(song).filter(([k])=>isSongTitleField(k)))

function catalogChanges(before:CatalogEntry[],after:CatalogEntry[]){
    const previous=new Map(before.map(song=>[String(song.id),song]))
    const changes=[]
    for(const song of after){
        const old=previous.get(String(song.id))
        if(!old)continue
        for(const d of modes){
            if(!(Number(old[d+'PlayLevel'])>0&&Number(song[d+'PlayLevel'])>0))continue
            const values=(s:CatalogEntry)=>({level:String(s[d+'PlayLevel'])+(/^(true|1)$/i.test(String(s[d+'IsPlus']))?'+':''),judgment:String(s[d+'Judgment_en']||s[d+'Judgment']||''),constant:String(s[d+'Constant']||s[d+'Ranked']||'')})
            const from=values(old),to=values(song)
            if(genuineCatalogChange(from,to))changes.push({id:song.id,title:song.displayTitle,jacketUrl:song.jacketUrl,row:song.row,d,from:previousValue(from,to,d,!!song.hololive),to,hololive:!!song.hololive})
        }
    }
    return changes
}
export async function storeCatalog(req:Request,bucket:R2Bucket){
    const size=Number(req.headers.get('Content-Length'))
    if(!req.body||size<directorySize||size>90000000)return new Response(null,{status:400})
    const custom=new URL(req.url).searchParams.get('kind')==='custom'
    const before=await snapshot(bucket,0,custom)
    const previous=before?await before.json<CatalogEntry[]>():null
    await bucket.put(catalogKey(custom),req.body)
    const after=await snapshot(bucket,0,custom)
    if(previous&&after){
        const changes=catalogChanges(previous,await after.json<CatalogEntry[]>())
        if(changes.length)await bucket.put(catalogKey(custom)+'.changes.json',JSON.stringify({at:Date.now(),fromVersion:before?.etag,toVersion:after.etag,changes}))
    }
    return Response.json({catalog:true,custom})
}


const previewPrefix='songs/preview/xx-bot-v2/'
const previewMaxBytes=20_000_000
const previewSource=/^https:\/\/cdn\.untitledcharts\.com\/[a-z0-9_./%+=-]+$/i
type PreviewJob={key:string,source:string,title:string,difficulty:string,level:string,id:string,jacket?:string}
async function previewJob(song:Fields,d:string):Promise<PreviewJob|null>{
    const source=song[d+'ChartData'],level=song[d+'PlayLevel']
    if(!source||!previewSource.test(source)||!(Number(level)>0))return null
    const difficulty=['easy','normal','hard','expert','master','append'][modes.indexOf(d)]
    if(!difficulty)return null
    const title=song.displayTitle||song.id
    const jacket=previewSource.test(song.jacketUrl||'')?song.jacketUrl:undefined
    // Resolve the current Sonolus resource hash rather than trusting a stable chart URL.
    const link=song[d+'LevelLink']
    if(!link||!/^https:\/\/untitledcharts\.com\/levels\/[\w-]+\/?$/.test(link))return null
    let contentHash='',currentSource=source
    try{
        const endpoint=new URL(link.replace('/levels/','/sonolus/levels/'))
        const response=await chartFetch(endpoint)
        const payload=await response?.json<{item?:{data?:{hash?:string,url?:string}}}>()
        const resource=payload?.item?.data
        if(!resource?.url)return null
        currentSource=new URL(resource.url,endpoint).href
        if(!previewSource.test(currentSource))return null
        if(resource.hash&&/^[a-f0-9]{40,64}$/i.test(resource.hash))contentHash=resource.hash.toLowerCase()
        else{
            const bytes=await chartFetch(new URL(currentSource))
            if(!bytes)return null
            contentHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await bytes.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('')
        }
    }catch{return null}
    const data=new TextEncoder().encode(JSON.stringify([currentSource,contentHash,song.id,d,title,level,jacket]))
    const hash=await crypto.subtle.digest('SHA-256',data)
    const key=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
    return {key,source:currentSource,title,difficulty,level,id:song.id,jacket}
}

// This endpoint is called only after the existing refresh administrator check.
// Pre-render catalog entries; ranked eligibility is independent of visibility.
export async function previewJobs(bucket:R2Bucket):Promise<Response>{
    const payload=await bucket.get(catalogKey(true))
    if(!payload)return Response.json({error:'Custom catalog unavailable'},{status:503})
    const data=await payload.arrayBuffer(),view=new DataView(data)
    if(data.byteLength<directorySize)return Response.json({error:'Invalid catalog'},{status:502})
    const indexLength=view.getUint32(0,true)
    if(indexLength>data.byteLength-directorySize)return Response.json({error:'Invalid catalog index'},{status:502})
    const decoder=new TextDecoder()
    const index=JSON.parse(decoder.decode(new Uint8Array(data,directorySize,indexLength))) as CatalogEntry[]
    const existing=new Set<string>()
    let cursor:string|undefined
    do{
        const page=await bucket.list({prefix:previewPrefix,cursor,limit:1000})
        for(const object of page.objects)existing.add(object.key.slice(previewPrefix.length))
        cursor=page.truncated?page.cursor:undefined
    }while(cursor)
    const jobs:PreviewJob[]=[]
    for(const entry of index){
        if(!Number.isInteger(entry.row)||entry.row<2||entry.row>=directorySize/8)continue
        const start=view.getUint32(entry.row*8,true),length=view.getUint32(entry.row*8+4,true)
        if(!length||start<directorySize+indexLength||start+length>data.byteLength)continue
        const song=rankedCustomOnly(JSON.parse(decoder.decode(new Uint8Array(data,start,length))) as Fields)
        if(!song)continue
        for(const d of modes){
            const job=await previewJob(song,d)
            if(job&&!existing.has(job.key)){jobs.push(job);existing.add(job.key)}
        }
    }
    return Response.json({version:2,jobs},{headers:{'Cache-Control':'no-store'}})
}
export async function storePreview(req:Request,bucket:R2Bucket):Promise<Response>{
    const key=new URL(req.url).searchParams.get('key')||''
    const length=Number(req.headers.get('Content-Length'))
    if(!/^[a-f0-9]{64}$/.test(key)||!Number.isInteger(length)||length<24||length>previewMaxBytes||!req.body)return new Response(null,{status:400})
    const bytes=await req.arrayBuffer()
    const sig=new Uint8Array(bytes,0,Math.min(16,bytes.byteLength))
    if(bytes.byteLength!==length||!([137,80,78,71,13,10,26,10].every((v,i)=>sig[i]===v))||String.fromCharCode(...sig.slice(12,16))!=='IHDR')return new Response(null,{status:400})
    await bucket.put(previewPrefix+key,bytes,{httpMetadata:{contentType:'image/png'}})
    return Response.json({ok:true})
}
async function customPreview(song:Fields,d:string,bucket?:R2Bucket):Promise<Response>{
    const job=await previewJob(song,d)
    const result=job&&bucket?await bucket.get(previewPrefix+job.key):null
    if(!result)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
    return new Response(result.body,{headers:{'Content-Type':'image/png','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}

export async function snapshot(bucket:R2Bucket,row:number,custom:boolean,etag?:string){
    if(row>=directorySize/8)return null
    const pointer=await bucket.get(catalogKey(custom),{range:{offset:row*8,length:8}})
    if(!pointer||etag&&pointer.etag!==etag)return null
    const view=new DataView(await pointer.arrayBuffer())
    const offset=row?view.getUint32(0,true):directorySize
    const length=view.getUint32(row?4:0,true)
    if(!length)return null
    const result=await bucket.get(catalogKey(custom),{range:{offset,length},onlyIf:{etagMatches:pointer.etag}})
    return result&&'body' in result?result:null
}

// Grouping and sorting change row positions. Only trust a row if its ID still matches.
async function songById(bucket:R2Bucket,custom:boolean,row:number,id:string) {
    const candidate=await snapshot(bucket,row,custom)
    if(candidate){
        const song=await candidate.json<Fields>()
        if(song.id===id)return song
    }
    const index=await snapshot(bucket,0,custom)
    if(!index)throw Error('Missing catalog')
    const entry=(await index.json<{id:string,row:number}[]>()).find(item=>item.id===id)
    if(!entry)return null
    const resolved=await snapshot(bucket,entry.row,custom,index.etag)
    if(!resolved)throw Error('Catalog changed during lookup')
    return resolved.json<Fields>()
}

async function coverFor(song:Fields) {
    const direct=song.jacketUrl
    const n=/^\d+$/.test(song.id)?String(song.id).padStart(3,'0'):''
    const file='jacket_s_'+n
    const candidates=[direct,...(n?['https://storage.sekai.best/sekai-jp-assets/music/jacket/'+file+'_rip/'+file+'.webp','https://storage.sekai.best/sekai-jp-assets/music/jacket/'+file+'_rip/'+file+'.png','https://asset3.pjsekai.moe/music/jacket/'+file+'/'+file+'.png','https://sbugaisthemostsbuga.sbuga.com/pjsk_data/jp/music/jacket/'+file+'/'+file+'.png']:[])].filter(x=>x&&/^https:\/\//i.test(x)&&!/unknownalbumart/i.test(x))
    const image=async(response:Response|null)=>{
        if(!response)return null
        const bytes=await response.arrayBuffer()
        const sig=new Uint8Array(bytes,0,Math.min(12,bytes.byteLength))
        const type=sig[0]===137&&sig[1]===80?'png':sig[0]===255&&sig[1]===216?'jpeg':sig[0]===82&&sig[8]===87?'webp':null
        return type?new Response(bytes,{headers:{'Content-Type':'image/'+type,'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=86400'}}):null
    }
    try{return await Promise.any(candidates.map(async target=>{const result=await image(await chartFetch(new URL(target)));if(!result)throw Error('Missing cover');return result}))}catch{/* Fall back to the game level. */}

    for(const suffix of ['LevelLinkSbuga','LevelLink']){
        const link=['ms','ex','hr','nm','ez','ap'].map(d=>song[d+suffix]).find(Boolean)
        if(!link)continue
        const response=await sonolusData(link,'cover')
        if(!response)continue
        const bytes=await response.arrayBuffer()
        const sig=new Uint8Array(bytes,0,Math.min(12,bytes.byteLength))
        const type=sig[0]===137&&sig[1]===80?'png':sig[0]===255&&sig[1]===216?'jpeg':
            sig[0]===82&&sig[8]===87?'webp':null
        if(type)return new Response(bytes,{headers:{'Content-Type':'image/'+type,'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=86400'}})
    }
    return new Response(null,{status:404})
}

// Search detail records in the existing snapshot. Never return lyrics in search results.
export async function searchPatterns(data:ArrayBuffer,custom:boolean,visible:(id:string)=>boolean,query:string,lyrics:boolean,difficulty:string,offset:number,reserved?:Set<string>,patterns?:Map<string,Fields>){
    const view=new DataView(data), decoder=new TextDecoder()
    if(data.byteLength<directorySize)throw Error('Invalid catalog')
    const indexLength=view.getUint32(0,true)
    if(indexLength>data.byteLength-directorySize)throw Error('Invalid catalog index')
    const index=JSON.parse(decoder.decode(new Uint8Array(data,directorySize,indexLength))) as CatalogEntry[]
    const matches=[]
    const q=keywordText(query)
    for(const item of index){
        if(!Number.isInteger(item.row)||item.row<2||item.row>=directorySize/8)continue
        const start=view.getUint32(item.row*8,true),length=view.getUint32(item.row*8+4,true)
        if(!length||start<directorySize+indexLength||start+length>data.byteLength)continue
        const raw=JSON.parse(decoder.decode(new Uint8Array(data,start,length))) as Fields
        const s=custom?rankedCustomOnly(raw,reserved):raw
        if(!s||!visible(s.id))continue
        // A lyric match identifies the language and line number. The query came from the user;
        // the search response does not return the source lyric text.
        const lyricLocations:{language:string;line:number;occurrences:number}[]=[]
        if(q&&lyrics)for(const [k,v] of Object.entries(s)){
            if(!/lyrics/i.test(k)||/lyricist|url|link/i.test(k))continue
            const language=k.replace(/lyrics/ig,'').replace(/[_-]+/g,' ').trim()||'Original'
            const lines=String(v).split(/\r?\n/)
            for(const [i,line] of lines.entries()){
                const normalized=keywordText(line)
                if(!normalized.includes(q)||lyricLocations.length>=40)continue
                let occurrences=0,position=0
                while(occurrences<20&&(position=normalized.indexOf(q,position))>=0){occurrences++;position+=q.length}
                lyricLocations.push({language,line:i+1,occurrences})
            }
        }
        const available=modes.filter(d=>Number(s[d+'PlayLevel'])>0&&(!difficulty||d===difficulty))
        const local=custom?patterns?.get(String(s.id)):undefined
        const cards=available.map(d=>({d,...(local?patternData(local,d,t=>String(t||'')):patternData(s,d))}))
        const titles=titleFields(s)
        const titleMatch=q&&Object.values(titles).some(value=>keywordText(String(value)).includes(q))
        const common=(d:string)=>({...titles,id:s.id,row:item.row,displayTitle:s.displayTitle,jacketUrl:s.jacketUrl,d,level:s[d+'PlayLevel'],previewImage:s[d+'ChartPng']||''})
        for(const p of cards){
            const notes=!q||titleMatch||keywordText(p.notes).includes(q)?p.notes:''
            const entries=!q||titleMatch?p.entries:p.entries.filter(e=>keywordText([e.title,e.explanation].join(' ')).includes(q))
            if(notes||entries.length)matches.push({...common(p.d),notes,entries,lyricsMatch:false})
        }
        if(lyricLocations.length&&cards.length){
            const chart=cards.find(x=>x.d==='ms')||cards.find(x=>x.d==='ex')||cards[0]
            matches.push({...common(chart.d),notes:'',entries:[],lyricsMatch:true,lyricLocations})
        }
    }
    return {total:matches.length,results:matches.slice(offset,offset+24)}
}
const exportNames=['easy','normal','hard','expert','master','append']
function exportZip(files:{name:string,bytes:Uint8Array}[]){
 const chunks:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0,size=0
 for(const file of files){
  const name=new TextEncoder().encode(file.name),n=file.bytes.length;let crc=0xffffffff
  for(const b of file.bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(crc^0xffffffff)>>>0
  const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,crc,true);v.setUint32(18,n,true);v.setUint32(22,n,true);v.setUint16(26,name.length,true);h.set(name,30)
  const c=new Uint8Array(46+name.length),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint32(16,crc,true);w.setUint32(20,n,true);w.setUint32(24,n,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);c.set(name,46)
  chunks.push(h,file.bytes);central.push(c);offset+=h.length+n;size+=c.length
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true)
 return new Blob([...chunks,...central,end],{type:'application/zip'})
}
async function exportAssets(song:Fields,custom:boolean,d:string,all:boolean,server:string,externalName='',unknownDifficulty=false){
 const files:{name:string,bytes:Uint8Array}[]=[]
 const links=(mode:string)=>custom?[song[mode+'LevelLink']]:server==='sekai'?[song[mode+'LevelLink'],song[mode+'LevelLinkSbuga']]:[song[mode+'LevelLinkSbuga'],song[mode+'LevelLink']]
 const get=async(mode:string,field:'cover'|'data'|'preview'|'bgm')=>{for(const link of links(mode)){if(!link||custom&&!link.startsWith('https://untitledcharts.com/levels/'))continue;const r=await sonolusData(link,field);if(r)return new Uint8Array(await r.arrayBuffer())}return null}
 for(const [field,name] of [['cover','cover.png'],['bgm','track.mp3'],['preview','track_pre.mp3']] as const){const bytes=await get(d,field);if(!bytes)return new Response('Missing '+name,{status:502});files.push({name,bytes})}
 for(const mode of all?modes:[d]){
  let bytes=await get(mode,'data');if(!bytes)continue
  if(bytes[0]!==31||bytes[1]!==139){try{JSON.parse(new TextDecoder().decode(bytes));bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())}catch{continue}}
  files.push({name:(unknownDifficulty?'chart':exportNames[modes.indexOf(mode)])+'.json.gz',bytes})
 }
 if(files.length===3)return new Response('No chart data',{status:502})
 const name=String(externalName||song.id).replace(/[^a-zA-Z0-9_-]/g,'')+(all||externalName?'':d)+'.zip'
 return new Response(exportZip(files),{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="'+name+'"','Cache-Control':'no-store'}})
}
async function externalChart(url:URL,bucket?:R2Bucket){
 const raw=url.searchParams.get('external')||''
 if(!/^https:\/\/untitledcharts\.com\/(?:sonolus\/)?levels\/UnCh-[\w-]+\/?$/.test(raw))return new Response(null,{status:400})
 const link=raw.replace('/sonolus/levels/','/levels/').replace(/\/$/,'')
 const endpoint=new URL(link.replace('/levels/','/sonolus/levels/'))
 const response=await chartFetch(endpoint)
 const payload=await response?.json<{item?:any,description?:string}>()
 const item=payload?.item;if(!item)return new Response(null,{status:404})
 const tag=(item.tags||[]).map((t:any)=>String(t.title||'')).join(' ')
 const difficulty=exportNames.findIndex(n=>new RegExp('\\b'+n+'\\b','i').test(String(item.difficulty||'')+' '+tag+' '+String(item.description||'')))
 const d=modes[difficulty]||'ms'
 let song:Fields={id:link.split('UnCh-').pop()||'',displayTitle:String(item.title||''),[d+'LevelLink']:link}
 let matched=false
 try{
  const catalog=await snapshot(bucket!,0,true)
  const rows=await catalog?.json<CatalogEntry[]>()
  const found=rows?.find(x=>modes.some(m=>String(x[m+'LevelLink']||'').replace(/\/$/,'')===link))
  if(found){const detail=await songById(bucket!,true,found.row,found.id);if(detail&&!Array.isArray(detail)){song=detail;matched=true}}
 }catch{}
 const selected=modes.find(m=>String(song[m+'LevelLink']||'').replace(/\/$/,'')===link)||d
 if(url.searchParams.get('preview')==='1')return customPreview(song,selected,bucket)
 const watch=url.searchParams.get('watch')||''
 if(watch&&(watch==='manifest'||watchFields.includes(watch as WatchField)))return serveWatch(song,selected,true,url,watch)
 if(url.searchParams.get('downloadChart')==='1'){const resource=await sonolusData(link,'data');if(!resource)return new Response(null,{status:502});const bytes=new Uint8Array(await resource.arrayBuffer());const body=bytes[0]===31&&bytes[1]===139?bytes:new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));return new Response(body,{headers:{'Content-Type':'application/gzip','Content-Disposition':'attachment; filename="'+(difficulty<0&&!matched?'chart':exportNames[modes.indexOf(selected)])+'.json.gz"'}})}
 if(url.searchParams.get('audioPreview')==='1'){const resource=await sonolusData(link,'preview');return resource?new Response(resource.body,{headers:{'Content-Type':'audio/mpeg'}}):new Response(null,{status:404})}
 if(url.searchParams.get('exportAssets'))return exportAssets(song,true,selected,url.searchParams.get('exportAssets')==='all','',matched?'':song.id,difficulty<0&&!matched)
 return Response.json({title:item.title,artist:item.artists,author:item.author,cover:resourceUrl(item.cover,endpoint),audio:resourceUrl(item.bgm,endpoint),preview:resourceUrl(item.preview,endpoint),description:payload?.description||item.description||'',rating:item.rating,difficulty:difficulty<0&&!matched?'':exportNames[modes.indexOf(selected)],id:song.id,matched,all:matched&&modes.filter(m=>song[m+'LevelLink']).length>1})
}

export function officialTierLocked(value:unknown){
    const raw=String(value??'').trim()
    return !/^(?:-|none|n\/a|#n\/a)?$/i.test(raw)&&!/\*{2,}$/.test(raw)
}

export async function currentSongRoute(url:URL,bucket?:R2Bucket,release?:(id:string)=>boolean,songs?:Map<string,Fields>&{reservedLinks?:Set<string>},patterns?:Map<string,Fields>):Promise<Response>{
    const response=await songRoute(url,bucket,release,songs,patterns)
    const kind=url.searchParams.get('kind')||''
    if(!bucket||!response.ok||!['official','custom','hololive'].includes(kind)||['external','measurements','changes','patterns','cover','chart','watch','preview','audioPreview','audioFull','sorterVocals','downloadChart','exportAssets'].some(k=>url.searchParams.has(k)))return response
    const prefix='songs/judgment-overrides/'
    const overrides=new Map<string,string>()
    let cursor:string|undefined
    do{
        const page=await bucket.list({prefix,cursor,limit:1000,include:['customMetadata']})
        for(const object of page.objects){
            const tier=object.customMetadata?.tier
            if(tier)overrides.set(object.key.slice(prefix.length),tier)
        }
        cursor=page.truncated?page.cursor:undefined
    }while(cursor)
    if(!overrides.size)return new Response(response.body,{status:response.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})
    const data=await response.json<Fields|Fields[]>()
    for(const song of Array.isArray(data)?data:[data]){
        const source=song.hololive?'hololive':kind
        for(const d of modes){
            const tier=overrides.get(source+'/'+encodeURIComponent(String(song.id))+'/'+d)
            if(source==='official'&&officialTierLocked(song[d+'Judgment_en']||song[d+'Judgment']))continue
            if(tier&&Number(song[d+'PlayLevel'])>0){song[d+'Judgment_en']=tier==='None'?tier:tier+'**';song[d+'JudgmentOverride']='1'}
        }
    }
    return Response.json(data,{headers:{'Cache-Control':'no-store'}})
}

export async function songRoute(url:URL,bucket?:R2Bucket, championshipVisible?:(id:string)=>boolean,songs?:Map<string,Fields>&{reservedLinks?:Set<string>},patterns?:Map<string,Fields>):Promise<Response> {
    if(url.searchParams.has('external'))return externalChart(url,bucket)
    const holo=url.searchParams.get('kind')==='hololive'
    const kind = holo?'official':url.searchParams.get('kind')
    const row = Number(url.searchParams.get('row') || 0)
    const id=url.searchParams.get('id')||''
    const cover=url.searchParams.get('cover')==='1'
    if(id.length>128||id&&!row||cover&&(!['official','custom'].includes(kind||'')||!row))return new Response(null,{status:400})
    const chart = url.searchParams.get('chart') || ''
    const audioPreview=url.searchParams.get('audioPreview')==='1'
    const audioFull=url.searchParams.get('audioFull')==='1'
    if(audioPreview&&audioFull)return new Response(null,{status:400})
    const sorterVocals=url.searchParams.get('sorterVocals')==='1'
    const vocalId=url.searchParams.get('vocalId')||''
    if(vocalId&&(!audioPreview&&!audioFull||!/^\d{1,9}$/.test(vocalId)))return new Response(null,{status:400})
    if((audioPreview||audioFull||sorterVocals)&&(!['official','custom'].includes(kind||'')||sorterVocals&&kind!=='official'||vocalId&&(kind!=='official'||holo)||!id||!row||cover||chart))return new Response(null,{status:400})
    const downloadChart=url.searchParams.get('downloadChart')==='1'
    const exportMode=url.searchParams.get('exportAssets')||''
    if(exportMode&&(!['one','all'].includes(exportMode)||!chart||!id))return new Response(null,{status:400})
    const watch = url.searchParams.get('watch') || ''
    const preview = url.searchParams.get('preview') || ''
    if(downloadChart&&(!chart||!id||watch||preview||cover||audioPreview||audioFull||sorterVocals))return new Response(null,{status:400})
    if(preview&&(preview!=='1'||kind!=='custom'||!chart||!id||watch||cover))return new Response(null,{status:400})
    if(watch&&(!chart||!id||cover||watch!=='manifest'&&!watchFields.includes(watch as WatchField)))return new Response(null,{status:400})
    if ((kind!=='official' && kind!=='custom') || !Number.isInteger(row) || row<0 || row===1 || row>=holoMetricsSlot ||
        (chart && (!row || !modes.includes(chart)))) return new Response(null,{status:400})
    if(holo){
        if(row&&!/^m[0-9]{4,}$/.test(id))return new Response(null,{status:400})
        if(!row){
            const slot=url.searchParams.get('measurements')==='1'?holoMetricsSlot:holoIndexSlot
            const view=bucket?await snapshot(bucket,slot,false):null
            if(!view)return new Response(null,{status:503})
            return new Response(view.body,{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=300'}})
        }
    }
    const visible=(id:string)=>kind!=='custom'||!/^[WPSFU][0-9]{2}/i.test(id)||championshipVisible?.(id)===true
    const reserved=songs?.reservedLinks
    const publicIndex=async()=>{
        const index=bucket?await snapshot(bucket,0,true):null
        const rows=index?await index.json<CatalogEntry[]>():[]
        return new Map(rows.filter(r=>visible(r.id)).map(r=>[String(r.id),rankedCustomOnly(r,reserved)] as const))
    }
    if(url.searchParams.get('measurements')==='1'){
        const data=bucket?await snapshot(bucket,1,kind==='custom'):null
        if(kind==='custom'&&data){
            const index=await publicIndex(),values=await data.json<Record<string,unknown>>()
            return Response.json(Object.fromEntries(Object.entries(values).filter(([key])=>{
                const [id,d]=key.split('/')
                return !!id&&!!d&&modes.includes(d)&&Number(index.get(id)?.[d+'PlayLevel'])>0
            })),{headers:{'Cache-Control':'no-store'}})
        }
        return new Response(data?.body||'{}',{headers:{'Content-Type':'application/json','Cache-Control':data?'public, max-age=300':'no-store'}})
    }
    const key = new Request(url.origin+'/api/songs?v=15'+(audioPreview&&kind==='custom'?'&clip=2':'')+(!chart&&!cover&&!audioPreview&&!audioFull&&!sorterVocals?'&judgmentScale='+JUDGMENT_SCALE_VERSION:'')+(audioFull?'&audioFull=1':'')+'&sorterVocals='+Number(sorterVocals)+'&vocalId='+encodeURIComponent(vocalId)+'&audioPreview='+Number(audioPreview)+'&id='+encodeURIComponent(id)+'&cover='+Number(cover)+'&kind='+kind+'&row='+row+'&chart='+chart)
    const cache = caches.default
    try {
        if(url.searchParams.get('changes')==='1'){
            const data=await bucket?.get(catalogKey(kind==='custom')+'.changes.json')
            const payload=data?await data.json<{at?:number,changes?:Array<{id:string,d:string,from:{level:string,judgment:string,constant:string},to:{level:string,judgment:string,constant:string}}>}>():{changes:[]}
            const index=bucket?await snapshot(bucket,0,kind==='custom'):null
            const entries=index?await index.json<CatalogEntry[]>():[]
            const byId=new Map(entries.filter(s=>visible(s.id)).map(s=>[String(s.id),kind==='custom'?rankedCustomOnly(s,reserved):s] as const))
            return Response.json({...payload,changes:(payload.changes||[]).filter(x=>genuineCatalogChange(x.from,x.to)&&(kind!=='custom'||Number(byId.get(String(x.id))?.[x.d+'PlayLevel'])>0)).map(x=>{const entry=x as typeof x & {id?:string,jacketUrl?:string,row?:number};const song=byId.get(String(entry.id));return {...entry,...titleFields(song||{}),from:previousValue(x.from,x.to,x.d,!!song?.hololive),jacketUrl:entry.jacketUrl||song?.jacketUrl,row:entry.row||song?.row}})},{headers:{'Cache-Control':'no-store'}})
        }
        if(url.searchParams.get('patterns')==='1'){
            const q=url.searchParams.get('query')||'',d=url.searchParams.get('difficulty')||'',offset=Number(url.searchParams.get('offset')||0)
            if(!bucket||row||id||cover||chart||watch||preview||audioPreview||audioFull||sorterVocals||q.length>160||d&&!modes.includes(d)||!Number.isInteger(offset)||offset<0)return new Response(null,{status:400})
            const payload=await bucket.get(catalogKey(kind==='custom'))
            if(!payload)return new Response(null,{status:503})
            return Response.json(await searchPatterns(await payload.arrayBuffer(),kind==='custom',visible,q,url.searchParams.get('lyrics')==='1',d,offset,reserved,patterns),{headers:{'Cache-Control':'no-store'}})
        }
        // Check the current release and eligibility before serving any custom media.
        const hit = kind==='custom'||watch||preview||downloadChart||exportMode?null:await cache.match(key)
        if(hit)return hit
        const stored=bucket&&!id?await snapshot(bucket,row,kind==='custom'):null
        if(stored&&!row&&!chart&&!cover&&!audioPreview&&!audioFull&&kind!=='custom'){
            const response=new Response(stored.body,{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=300'}})
            await cache.put(key,response.clone()).catch(()=>{})
            return response
        }
        if(bucket&&row&&!stored&&!id)return new Response(null,{status:404})
        const released=songs?.get(id)
        const linked=kind==='custom'&&id&&!linkedCustomSong(id)?[...(songs?.values()||[])].filter(s=>linkedCustomSong(s.id)&&customSongGroupId(s.id)===id):[]
        // An explicitly requested source ID remains valid for existing championship links.
        // Never expose a stale linked mirror that is missing from the released XX rows.
        if(kind==='custom'&&linkedCustomSong(id)&&!released)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
        let data = released ? {...released} : bucket&&id ? await songById(bucket,kind==='custom',row,id) : stored ? await stored.json<Fields>() : await metadata(kind==='custom',row)
        if (!data&&!linked.length) return new Response(null,{status:404})
        if(!data)data={id,row:String(row)}
        // A catalog built before vocal metadata was exposed can still serve the picker.
        if(sorterVocals&&!Array.isArray(data)&&!data.musicVocalIds&&/^\d+$/.test(id)){
            try{const fresh=await metadata(false,row);if(fresh&&!Array.isArray(fresh)&&fresh.id===id)data={...data,...fresh}}catch{/* Keep the existing game preview available. */}
        }
        if(kind==='custom'){
            if(Array.isArray(data)){
                const rows=data.flatMap(item=>{const ranked=rankedCustomOnly(item,reserved);return ranked&&visible(ranked.id)&&!songs?.has(ranked.id)?[ranked]:[]})
                const result=Response.json(mergeCustomSongIndex(rows,songs?.values()||[]),{headers:{'Cache-Control':'no-store'}})
                return result
            }
            let ranked=released?data:rankedCustomOnly(data,reserved)
            if(linked.length){
                ranked=linked.reduce((base,extra)=>mergeLinkedCustomSong(base,extra),ranked||{id,row:String(row)})
            }
            if(!ranked||(!released&&linked.length&&!ranked.displayTitle)||!visible(ranked.id)||chart&&!Number(ranked[chart+'PlayLevel']))return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
            data=ranked
        }
        // Persist small public media objects across edge locations. Source changes
        // invalidate the stored object without tying it to every catalog refresh.
        let mediaKey=''
        if(bucket&&id&&!Array.isArray(data)&&(cover||audioPreview||audioFull)){
            const source=JSON.stringify([data.jacketUrl,data.audioPreLink,data.audioLink,...modes.flatMap(d=>[data[d+'LevelLink'],data[d+'LevelLinkSbuga']])])
            const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source))
            const version=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,24)
            mediaKey='song-media/v1/'+(holo?'hololive':kind)+'/'+encodeURIComponent(id)+'/'+(cover?'cover':audioFull?'full':kind==='custom'?'preview-clip':'preview')+(vocalId?'-'+vocalId:'')+'/'+version
            const object=await bucket.get(mediaKey).catch(()=>null)
            if(object&&Date.now()-object.uploaded.getTime()<30*86400000){
                const headers=new Headers({'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'})
                object.writeHttpMetadata(headers)
                return new Response(object.body,{headers})
            }
        }
        const persistMedia=async(result:Response)=>{
            if(!bucket||!mediaKey||!result.ok)return result
            const limit=cover?2*1024*1024:16*1024*1024
            const size=Number(result.headers.get('Content-Length')||0)
            if(size>limit)return result
            try{
                const reader=result.clone().body?.getReader()
                if(!reader)return result
                const chunks:Uint8Array[]=[];let total=0
                while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){void reader.cancel();return result}chunks.push(value)}
                const bytes=new Uint8Array(total);let offset=0
                for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
                if(total)await bucket.put(mediaKey,bytes,{httpMetadata:{contentType:result.headers.get('Content-Type')||'application/octet-stream'}})
            }catch{/* Media remains available even when R2 is unavailable. */}
            return result
        }
        if((audioPreview||audioFull)&&!Array.isArray(data)){
            if(!vocalId&&(holo||kind==='custom')){
                const sources=audioFull?[data.audioLink]:[data.audioPreLink]
                for(const src of sources){
                    if(!src)continue
                    try{const audio=await chartFetch(new URL(src));if(audio?.body&&audio.headers.get('Content-Type')?.startsWith('audio/')){const result=new Response(audio.body,{headers:{'Content-Type':audio.headers.get('Content-Type')||'audio/mpeg','Cache-Control':'public, max-age=86400'}});await cache.put(key,result.clone()).catch(()=>{});return persistMedia(result)}}catch{}
                }
                for(const mode of modes){const link=data[mode+'LevelLink'];if(!link)continue;const audio=await sonolusData(link,audioFull?'bgm':'preview');if(audio?.body){const result=new Response(audio.body,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=86400'}});await cache.put(key,result.clone()).catch(()=>{});return persistMedia(result)}}
            }
            for(const mode of ['ms','ex','ap','hr','nm','ez']){
                let link=data[mode+'LevelLinkSbuga'];if(!link)continue
                if(vocalId){const match=link.match(/^(https:\/\/sonolus\.sbuga\.com\/levels\/[\w-]+-\d+)-\d+(-(easy|normal|hard|expert|master|append)\/?$)/i);if(!match)continue;link=match[1]+'-'+vocalId+match[2]}
                const audio=await sonolusData(link,audioFull?'bgm':'preview')
                if(audio?.body){const result=new Response(audio.body,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=86400'}});await cache.put(key,result.clone()).catch(()=>{});return persistMedia(result)}
            }
            return new Response(null,{status:404})
        }
        if(exportMode&&!Array.isArray(data))return exportAssets(data,kind==='custom',chart,exportMode==='all',url.searchParams.get('server')||'')
        if(downloadChart&&!Array.isArray(data)){
            const links=kind==='custom'?[data[chart+'LevelLink']]:url.searchParams.get('server')==='sekai'?[data[chart+'LevelLink'],data[chart+'LevelLinkSbuga']]:[data[chart+'LevelLinkSbuga'],data[chart+'LevelLink']]
            for(const link of new Set(links)){
                if(!link)continue
                const response=await sonolusData(link)
                if(!response?.ok)continue
                const bytes=new Uint8Array(await response.arrayBuffer())
                if(!bytes.length)continue
                const gzip=bytes[0]===31&&bytes[1]===139
                if(!gzip){try{JSON.parse(new TextDecoder().decode(bytes))}catch{continue}}
                const body=gzip?bytes:new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))
                const filename=['easy','normal','hard','expert','master','append'][modes.indexOf(chart)]+'.json.gz'
                return new Response(body,{headers:{'Content-Type':'application/gzip','Content-Disposition':'attachment; filename="'+filename+'"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
            }
            return new Response(null,{status:502})
        }
        if(preview&&!Array.isArray(data))return customPreview(data,chart,bucket)
        if(watch&&!Array.isArray(data))return serveWatch(data,chart,kind==='custom',url,watch)
        let result:Response
        if (cover && !Array.isArray(data))result=await persistMedia(await coverFor(data))
        else if (chart && !Array.isArray(data)) {
            const src = data[chart+(kind==='custom'?'ChartData':'ChartSus')]
            const allowed = kind==='custom' ? /^https:\/\/cdn\.untitledcharts\.com\/[a-f0-9/]+$/i
                : /^https:\/\/asset3\.pjsekai\.moe\/music\/music_score\/[0-9_]+\/(easy|normal|hard|expert|master|append)$/i
            const candidates = src&&allowed.test(src)?[src]:[]
            if (kind==='official'&&candidates.length) {
                const [,folder,mode] = new URL(src).pathname.split('/').slice(-3)
                candidates.unshift('https://storage.sekai.best/sekai-jp-assets/music/music_score/'+folder+'_rip/'+mode+'.txt')
            }
            let response:Response|null=kind==='official'?await sonolusData(data[chart+'LevelLink'])||await sonolusData(data[chart+'LevelLinkSbuga']):null
            for (const candidate of candidates) {
                if (response) break
                response = await chartFetch(new URL(candidate))
                if (response) break
            }
            if (!response?.ok || !response.body) return new Response(null,{status:502})
            result = new Response(response.body,{headers:{'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff'}})
        } else result = Response.json(Array.isArray(data)?data:translateSongPatterns(data))
        if(!result.ok)return result
        if(kind==='custom'){
            result.headers.set('Cache-Control','no-store');return result
        }
        if(!cover)result.headers.set('Cache-Control','public, max-age=300')
        await cache.put(key,result.clone()).catch(()=>{})
        return result
    } catch (error) {
        console.warn('[songs]',error)
        return Response.json({error:'Song data unavailable'},{status:503})
    }
}

export async function uploadedReplayRoute(url:URL,score:Record<string,unknown>,song:Fields,d:string){
    const payload=score.uploadedReplay as {data?:unknown,configuration?:unknown}|undefined
    const field=url.searchParams.get('replay')||''
    const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
    if(!payload?.data||!payload.configuration)return Response.json({error:'Uploaded replay unavailable.'},{status:404})
    if(field==='replayData'||field==='replayConfiguration'){
        const data=field==='replayData'?payload.data:payload.configuration
        const stream=new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream('gzip'))
        return new Response(stream,{headers:{...headers,'Content-Type':'application/octet-stream'}})
    }
    const resolved=await resolveWatch(song,d,score.kind==='custom','',url.origin,score.kind==='custom'?undefined:String(score.chartUrl||''))
    if(!resolved)return Response.json({error:'Chart playback resources unavailable.'},{status:404})
    const files=replaySoundFiles(resolved)
    if(field==='manifest'){
        const src=(name:string)=>{const u=new URL(url);u.searchParams.set('replay',name);return u.pathname+u.search}
        return Response.json({...watchSource(files,url,'replay'),replay:{data:src('replayData'),configuration:src('replayConfiguration')}},{headers})
    }
    if(!watchFields.includes(field as WatchField))return new Response(null,{status:400})
    const target=files[field as WatchField]
    if(!target)return new Response(null,{status:404})
    const response=await chartFetch(new URL(target))
    return response?.body?new Response(response.body,{headers:{...headers,'Content-Type':'application/octet-stream'}}):new Response(null,{status:502})
}
