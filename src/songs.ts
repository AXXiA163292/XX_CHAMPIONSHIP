import { CUSTOM_SHEET_ID, parseCSV, judgmentConstant } from './sheets.ts'

type Fields = Record<string, string>
const modes = ['ez','nm','hr','ex','ms','ap','gm']
const summary = new Set([
    'id','displayTitle','title_en','title_jp','romanizedTitle','translatedTitle','jacketUrl',
    'displayCreatorArtist','unit','type','bpm','gameLength','publishedAt','releasedAt',
    ...['jp','en','tc','kr','cn'].flatMap(region => ['publishedAt_','apRelease_'].map(k => k + region)),
    ...modes.flatMap(d => ['PlayLevel','IsPlus','Privacy','StaffPick','Charters','PublishedAt','Judgment_en'].map(k => d+k)),
])

function column(n: number) {
    let name = ''
    for (++n; n; n = Math.floor((n-1)/26)) name = String.fromCharCode(65+(n-1)%26) + name
    return name
}

// Select a small index in Sheets. Load notes, translations and audio for one song at a time.
async function csv(sheet: string, options: Fields) {
    const params = new URLSearchParams({sheet, tqx:'out:csv', headers:'1', ...options})
    const request = () => fetch('https://docs.google.com/spreadsheets/d/'+CUSTOM_SHEET_ID+'/gviz/tq?'+params, {
        signal: AbortSignal.timeout(25000), cf:{cacheEverything:true,cacheTtl:300},
    })
    const res = await request().catch(request)
    if (!res.ok) throw Error('Sheet '+res.status)
    const source = (await res.text()).replace(/^\uFEFF/,'')
    if (!source || /^\s*(<|google\.visualization)/.test(source)) throw Error('Unexpected sheet format')
    return parseCSV(source)
}

function record(header:string[], row:string[], custom:boolean, detail:boolean) {
    const item:Fields = Object.create(null)
    for (let i=0;i<header.length;i++) {
        const name = header[i]?.trim(), value = row[i]?.trim()
        if (!name || !value || /^(?:-|N\/A|#(?:N\/A|REF!|VALUE!|ERROR!|DIV\/0!))$/i.test(value)) continue
        if (!summary.has(name) && !(detail && /^(?:(?:ez|nm|hr|ex|ms|ap|gm)(?:LvlId|TotalNoteCount|Constant|LevelLinkSbuga|LevelLink|ChartSvg|ChartPng|ChartSus|ChartData|Description|Likes|Comments|History|Judgment|Elements|Comments_en|History_en|Elements_en)|(?:romaji|japanese|english|korean|romanja|pinyin|chinese)Lyrics|display(?:Composer|Lyricist|Arranger)|v\d+(?:url|label|version|singers|unit)|audioLink|audioPreLink|intro|trivia|fullLength|exclusivity|title_(?:kr|cn|tc)|fandomUrl|sekaiViewerUrl|musicCollaboration(?:_jp)?|has(?:Og|3d|2d)Mv|hasOgmv|releasedAt_\w+)$/.test(name))) continue
        item[name] = value
    }
    if (!item.displayTitle) return
    let visible = false
    for (const d of modes) {
        if (custom && item[d+'Privacy']?.toLowerCase() !== 'public') {
            for (const k of Object.keys(item)) if (k.startsWith(d) && /[A-Z]/.test(k[2]||'')) delete item[k]
            continue
        }
        const level = Number(item[d+'PlayLevel'])
        if (!(level>0)) continue
        visible = true
        if (!detail) continue
        if (!/^\d+$/.test(item[d+'TotalNoteCount']||'')) delete item[d+'TotalNoteCount']
        if (!custom && (d==='hr'||d==='ex'||d==='ms'||d==='ap')) {
            const plus = /^(true|1)$/i.test(item[d+'IsPlus'])
            item[d+'Ranked'] = String(judgmentConstant(level,item[d+'Judgment_en']||item[d+'Judgment']||'',d,plus) ?? level+(plus?0.5:0))
        }
    }
    return visible ? item : undefined
}

const schema = new Map<string,{expires:number, names:string[]}>()
async function headerFor(sheet:string) {
    const cached=schema.get(sheet)
    if (cached && cached.expires>Date.now()) return cached.names
    const [names]=await csv(sheet,{range:'A1:ZZ2'})
    if (names?.includes('displayTitle')) schema.set(sheet,{names,expires:Date.now()+300000})
    return names
}

async function metadata(custom:boolean, row:number) {
    const sheet = custom ? 'CUSTOM_METADATA_RAW' : 'METADATA_RAW'
    const [names, values] = await Promise.all([
        headerFor(sheet),
        row ? csv(sheet,{range:'A'+row+':ZZ'+row,headers:'0'}).then(data=>data[0]) : undefined,
    ])
    if (!names.includes('displayTitle')) throw Error('Missing header')
    if (!row) {
        const columns = names.map((k,i)=>summary.has(k.trim()) ? '`'+column(i)+'`' : '').filter(Boolean)
        const [header,...rows] = await csv(sheet,{tq:'select '+columns.join(',')})
        if (!header.includes('displayTitle')) throw Error('Missing index: '+header[0]?.slice(0,100))
        const list = rows.map((r,i)=>{
            const item = record(header,r,custom,false)
            return item && {...item,row:i+2}
        }).filter(Boolean)
        if (!list.length) throw Error('Empty index')
        return list
    }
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
const chartHosts = new Set(['storage.sekai.best','sonolus.sekai.best','sonolus.sbuga.com',
    'cdn.sbuga.com','cdn.untitledcharts.com','asset3.pjsekai.moe','asset.pjsekai.moe'])
async function chartFetch(url:URL, remaining=2):Promise<Response|null> {
    if (url.protocol!=='https:' || !chartHosts.has(url.hostname) || url.port || url.username || url.password) return null
    try {
        const response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(9000)})
        const target=response.headers.get('Location')
        if (target && remaining && response.status>=300 && response.status<400)
            return chartFetch(new URL(target,url),remaining-1)
        if (!response.ok || response.headers.get('Content-Type')?.includes('text/html')) return null
        return response
    } catch { return null }
}
async function sonolusData(link:string) {
    if (!/^https:\/\/sonolus\.(?:sekai\.best|sbuga\.com)\/levels\/[\w-]+\/?$/.test(link)) return null
    try {
        const endpoint=new URL(link.replace('/levels/','/sonolus/levels/'))
        const res=await chartFetch(endpoint)
        const level=await res?.json() as {item?:{data?:{url?:string}}}
        const url=level?.item?.data?.url
        return url ? chartFetch(new URL(url,endpoint)) : null
    } catch { return null }
}

export async function songRoute(url:URL):Promise<Response> {
    const kind = url.searchParams.get('kind')
    const row = Number(url.searchParams.get('row') || 0)
    const chart = url.searchParams.get('chart') || ''
    if ((kind!=='official' && kind!=='custom') || !Number.isInteger(row) || row<0 || row===1 || row>10000 ||
        (chart && (!row || !modes.includes(chart)))) return new Response(null,{status:400})
    const key = new Request(url.origin+'/api/songs?kind='+kind+'&row='+row+'&chart='+chart)
    const cache = caches.default
    try {
        const hit = await cache.match(key)
        if (hit) return hit
        const data = await metadata(kind==='custom',row)
        if (!data) return new Response(null,{status:404})
        let result:Response
        if (chart && !Array.isArray(data)) {
            const src = data[chart+(kind==='custom'?'ChartData':'ChartSus')]
            const allowed = kind==='custom' ? /^https:\/\/cdn\.untitledcharts\.com\/[a-f0-9/]+$/i
                : /^https:\/\/asset3\.pjsekai\.moe\/music\/music_score\/[0-9_]+\/(easy|normal|hard|expert|master|append)$/i
            if (!src || !allowed.test(src)) return new Response(null,{status:404})
            const candidates = [src]
            if (kind==='official') {
                const [,folder,mode] = new URL(src).pathname.split('/').slice(-3)
                candidates.unshift('https://storage.sekai.best/sekai-jp-assets/music/music_score/'+folder+'_rip/'+mode+'.txt')
            }
            let response:Response|null=kind==='official'?await sonolusData(data[chart+'LevelLink']):null
            for (const candidate of candidates) {
                if (response) break
                response = await chartFetch(new URL(candidate))
                if (response) break
            }
            if (!response && kind==='official') {
                response = await sonolusData(data[chart+'LevelLinkSbuga'])
            }
            if (!response?.ok || !response.body) return new Response(null,{status:502})
            result = new Response(response.body,{headers:{'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff'}})
        } else result = Response.json(data)
        result.headers.set('Cache-Control','public, max-age=300')
        await cache.put(key,result.clone()).catch(()=>{})
        return result
    } catch (error) {
        console.warn('[songs]',error)
        return Response.json({error:'Song data unavailable'},{status:503})
    }
}
