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
    const res = await fetch('https://docs.google.com/spreadsheets/d/'+CUSTOM_SHEET_ID+'/gviz/tq?'+params, {
        signal: AbortSignal.timeout(25000), cf:{cacheEverything:true,cacheTtl:300},
    })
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

async function metadata(custom:boolean, row:number) {
    const sheet = custom ? 'CUSTOM_METADATA_RAW' : 'METADATA_RAW'
    const [names] = await csv(sheet,{range:'A1:ZZ2'})
    if (!names.includes('displayTitle')) throw Error('Missing header')
    if (!row) {
        const columns = names.map((k,i)=>summary.has(k.trim()) ? column(i) : '').filter(Boolean)
        const [header,...rows] = await csv(sheet,{tq:'select '+columns.join(',')})
        if (!header.includes('displayTitle')) throw Error('Missing index')
        const list = rows.map((r,i)=>{
            const item = record(header,r,custom,false)
            return item && {...item,row:i+2}
        }).filter(Boolean)
        if (!list.length) throw Error('Empty index')
        return list
    }
    const [values] = await csv(sheet,{range:'A'+row+':ZZ'+row,headers:'0'})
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
            const response = await fetch(src,{redirect:'error',signal:AbortSignal.timeout(15000)})
            if (!response.ok || !response.body) return new Response(null,{status:502})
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
