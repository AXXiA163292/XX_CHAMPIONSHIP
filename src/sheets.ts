import {readChampionshipSheetRanges} from './google-sheets.ts'
import {hololiveRows,hololiveConstant} from './hololive.ts'
import type { CustomSongsMode, RankedVocalType, HololiveSongsMode } from './forms.ts'
import type { Env, LevelItem } from './types.ts'

export const CUSTOM_SHEET_ID = '1Fpp_sJbGjuKxUAcWhZOM1YqHJJrUHTWE56lO4dthhak'
const METADATA_TAB = 'METADATA_RAW'

const R2_LEVEL_LIST_KEY = 'server/level-list/index-v2.json'
const R2_PLAYLISTS_KEY = 'server/playlists/index-v2.json'
const R2_CONSTANTS_KEY = 'server/constants/index-v5.json'
const R2_METADATA_ROWS_KEY = 'ranked-match/metadata-raw-v10.json'
const REFRESH_CACHE_MS = 2 * 60 * 60 * 1000
const rankedTierKey = (tier: RankedTier) =>
    `ranked-match/${tier.toUpperCase()}/pool.json`

const R2_RANKED_CUSTOM_KEY = 'ranked-match/CUSTOM/pool-v4.json'
const R2_CUSTOM_JACKETS_KEY = 'ranked-match/custom-jackets.json'
const DAY_MS = 24 * 60 * 60 * 1000
const SHEET_FETCH_TIMEOUT_MS = 90000

export const DEFAULT_LEVEL: LevelItem = {
    name: 'default',
    version: 1,
    title: 'Default Level',
    artists: 'XX!',
    author: 'XX!',
    rating: 25,
    engine: 'pjsekai',
    cover: { hash: '', url: '' },
    bgm: { hash: '', url: '' },
    data: { hash: '', url: '' },
    tags: [],
}

type Row = {
    jacketUrl?: string
    id: string
    input: string
    serverId: string
    privacy: string
    ranked: string
    playLevel: string
    difficulty: string
    tier: string
    isPlus: boolean
}

export type RankedCustomChart = SheetChart & {
    playLevel: number
    isAppend: boolean
}
export type SheetChart = {
    id: string
    url: string
    address: string
    name: string
    displayTitle?: string
    playLevel?: number
    constant?: number
    constantSource?: '39s' | 'custom' | 'rating' | 'judgment' | 'sheet'
    judgment?: string | null
    difficulty?: string
    noteCount?: number
    coverUrl?: string | null
    musicVocalIds?: number[]
    sekaiVocalVersion?: number
    isPlus?: boolean
    metadataVersion?: 7 | 8 | 9
}

export type EditionData = {
    edition: string
    groupStage: SheetChart[]
    final: SheetChart[]
    divisions: Record<string, string>
    ultimateParticipants: string[]
}

export type PlaylistData = {
    name: string
    charts: SheetChart[]
}

type StoredSnapshot<T> = {
    updatedAt: number
    data: T
}

export const stripTrailingSlash = (value: string) =>
    value.trim().replace(/\/+$/, '')

export function parseCSV(input: string): string[][] {
    const rows: string[][] = []
    let row: string[] = []
    let value = ''
    let quoted = false

    for (let i = 0; i < input.length; i++) {
        const char = input[i]!

        if (quoted) {
            if (char === '"' && input[i + 1] === '"') {
                value += '"'
                i++
            } else if (char === '"') {
                quoted = false
            } else {
                value += char
            }
        } else if (char === '"') {
            quoted = true
        } else if (char === ',') {
            row.push(value)
            value = ''
        } else if (char === '\n') {
            row.push(value.replace(/\r$/, ''))
            if (row.some(cell => cell.trim())) rows.push(row)
            row = []
            value = ''
        } else {
            value += char
        }
    }

    row.push(value.replace(/\r$/, ''))
    if (row.some(cell => cell.trim())) rows.push(row)

    return rows
}

async function fetchSheet(
    id: string,
    tab: string,
): Promise<string[][]> {
    const url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}&t=${Date.now()}`

    try {
        console.log(`[Sheets] Requesting spreadsheet ${id}, tab "${tab}".`)

        const response = await fetch(url, {
            headers: {
                Accept: 'text/csv,text/plain,*/*',
                'Cache-Control': 'no-cache',
            },
            signal: AbortSignal.timeout(SHEET_FETCH_TIMEOUT_MS),
            cache: 'no-store',
        })

        if (!response.ok) {
            throw new Error(
                `Google Sheets HTTP ${response.status} for tab "${tab}".`,
            )
        }

        const content =
            (await response.text()).replace(/^\uFEFF/, '')

        const trimmed = content.trimStart()

        if (
            !trimmed ||
            trimmed.startsWith('<!DOCTYPE') ||
            trimmed.startsWith('<html') ||
            trimmed.startsWith('google.visualization')
        ) {
            throw new Error(
                `Google Sheets did not return CSV for tab "${tab}".`,
            )
        }

        const parsed = parseCSV(content)

        if (!parsed.length) {
            throw new Error(`The "${tab}" tab is empty.`)
        }

        return parsed
    } catch (error) {
        console.error(
            `[Sheets] Failed to read spreadsheet ${id}, tab "${tab}".`,
            error,
        )

        throw error instanceof Error
            ? error
            : new Error(`Could not read Google Sheet tab "${tab}".`)
    }
}

function normalizeId(value: unknown): string {
    return String(value ?? '')
        .replace(/^\uFEFF/, '')
        .replace(/[\u200B-\u200D\u2060]/g, '')
        .trim()
        .replace(/^'/, '')
        .trim()
}

function chartFromUrl(
    id: string,
    rawInput: string,
): SheetChart | null {
    const raw = stripTrailingSlash(rawInput)

    if (!raw || raw === '-') return null

    try {
        let candidate = raw

        if (candidate.startsWith('sonolus://')) {
            candidate = candidate.replace(/^sonolus:\/\//i, 'https://')
        } else if (!/^https?:\/\//i.test(candidate)) {
            candidate = `https://${candidate}`
        }

        const url = new URL(candidate)

        if (
            url.protocol !== 'https:' &&
            url.protocol !== 'http:'
        ) return null

        const match = url.pathname.match(/\/levels\/([^/]+)\/?$/i)

        if (!match) return null

        const name = decodeURIComponent(match[1]!)

        if (!name) return null

        return {
            id,
            url: raw,
            address: stripTrailingSlash(url.origin),
            name,
        }
    } catch (error) {
        console.warn('[Sheets] Invalid level URL:', id, raw, error)
        return null
    }
}

function compareIdDescending(
    a: SheetChart,
    b: SheetChart,
): number {
    return b.id.localeCompare(a.id, undefined, {
        numeric: true,
        sensitivity: 'base',
    })
}

export function parseCustomRows(values: string[][]): Row[] {
    const headerIndex = values.findIndex(row => {
        const headers = row.map(
            cell => normalizeId(cell).toLowerCase(),
        )

        return (
            headers.includes('id') &&
            headers.includes('input') &&
            headers.includes('serverid') &&
            headers.includes('privacy')
        )
    })

    if (headerIndex < 0) {
        throw new Error(
            'The custom tab must contain id, input, serverId and privacy headers.',
        )
    }

    const headers = values[headerIndex]!.map(
        cell => normalizeId(cell).toLowerCase(),
    )

    const col = (name: string) => headers.indexOf(name)

    const idIndex = col('id')
    const inputIndex = col('input')
    const serverIdIndex = col('serverid')
    const privacyIndex = col('privacy')
    const rankedIndex = col('ranked')
    const playLevelIndex = col('playlevel')
    const difficultyIndex = col('difficulty')
    const overrideIndex = col('difficultyoverride')
    const tierIndexes = ['judgement_en', 'judgment_en', 'tier'].map(col).filter(i => i >= 0)
    const descriptionIndex=col('description')
    const plusIndex = col('isplus')
    const jacketIndex = col('jacketurl')

    return values
        .slice(headerIndex + 1)
        .map(cells => ({
            id: normalizeId(cells[idIndex]),
            input: stripTrailingSlash(normalizeId(cells[inputIndex])),
            jacketUrl: normalizeId(cells[jacketIndex]),
            serverId: normalizeId(cells[serverIdIndex]),
            privacy: normalizeId(cells[privacyIndex]),
            ranked: rankedIndex >= 0
                ? normalizeId(cells[rankedIndex]) : '',
            playLevel: playLevelIndex >= 0
                ? normalizeId(cells[playLevelIndex]) : '',
            difficulty: [overrideIndex,difficultyIndex].map(i=>normalizeId(cells[i])).find(value=>value&&value!=='-') || '',
            tier: [...(/^X/i.test(normalizeId(cells[idIndex]))?[normalizeId(cells[col('judgement_en')])]:[]),normalizeId(cells[descriptionIndex]).match(/(?:^|\r?\n)\s*Judg(?:e)?ment\s*[•:]\s*([^\r\n]+)/i)?.[1]||''].map(t=>t.replace(/\*/g,'').trim()).find(t=>t&&(t==='Unclear'||judgmentConstant(30,t,'ms',false)!==null)) || tierIndexes.map(i => normalizeId(cells[i]).replace(/\*/g, '').trim()).find(t => t && !/^(?:-|N\/A|#.*)$/i.test(t)) || '',
            isPlus: /^(true|1)$/i.test(normalizeId(cells[plusIndex])),
        }))
        .filter(row => row.id && row.input)
}

export function championshipReleased(id:string,privacy:string,winner:boolean){
    return /^(public|unlisted)$/i.test(privacy)&&(!/^X[WPSFU]\d{2}S\d+(?:_\d+)?$/i.test(id)||winner)
}

export function publishedCustomRows(regular:Row[],championship:Row[],spotlight=new Set<string>()):Row[]{
    // A public mirror must never override a withdrawn championship row.
    const reserved=new Set(championship.map(row=>row.input))
    return [
        ...regular.filter(row=>!/^X/i.test(row.id)&&!reserved.has(row.input)),
        ...championship.filter(row=>/^X/i.test(row.id)&&row.ranked.toLowerCase()==='true'&&championshipReleased(row.id,row.privacy,spotlight.has(row.input)))
    ]
}

async function customRows(env?:Env,spotlight?:Set<string>): Promise<Row[]> {
    const regular=parseCustomRows(await fetchSheet(CUSTOM_SHEET_ID, 'custom'))
    if(!env?.GOOGLE_SERVICE_ACCOUNT_EMAIL)return publishedCustomRows(regular,[])
    const championship=parseCustomRows((await readChampionshipSheetRanges(env,[{tab:'custom_XX!',range:'A:DS'}]))[0]!)
    return publishedCustomRows(regular,championship,spotlight)
}

function isCustomLevelId(id: string): boolean {
    const normalized = normalizeId(id).toUpperCase()

    return normalized.startsWith('60') ||
        normalized.startsWith('X')
}

function isPublicLevel(
    row: Pick<Row, 'privacy' | 'serverId' | 'id' | 'ranked'>,
): boolean {
    const privacy = normalizeId(row.privacy).toLowerCase()
    const serverId = normalizeId(row.serverId)

    return (privacy !== 'unlisted'||(/^X/i.test(row.id)&&row.ranked.toLowerCase()==='true')) && privacy !== 'private' && serverId !== '' &&
        serverId !== '-'
}

export const CUSTOM_LEVEL_PAGE_SIZE = 10

async function readBucketJson<T>(
    env: Env | undefined,
    key: string,
    maxAgeMs = DAY_MS,
): Promise<T | null> {
    const bucket = env?.SONOLUS_ASSETS_BUCKET

    if (!bucket) return null

    try {
        const obj = await bucket.get(key)

        if (!obj) return null

        const parsed =
            (await obj.json()) as StoredSnapshot<T>

        if (
            !parsed ||
            typeof parsed.updatedAt !== 'number' ||
            !('data' in parsed)
        ) return null

        if (Date.now() - parsed.updatedAt > maxAgeMs) {
            return null
        }

        return parsed.data
    } catch (error) {
        console.warn(`[R2] Failed reading ${key}:`, error)
        return null
    }
}

async function writeBucketJson<T>(
    env: Env | undefined,
    key: string,
    data: T,
): Promise<void> {
    const bucket = env?.SONOLUS_ASSETS_BUCKET

    if (!bucket) {
        throw new Error('SONOLUS_ASSETS_BUCKET R2 binding is missing.')
    }

    const payload: StoredSnapshot<T> = {
        updatedAt: Date.now(),
        data,
    }

    await bucket.put(key, JSON.stringify(payload), {
        httpMetadata: {
            contentType: 'application/json',
        },
    })
}

export const XX_JUDGMENT_TAB='judgment_XX!'

// Match by song ID. Sheet order is independent of METADATA_RAW.
export function fillCommunityJudgments(headers:string[],rows:string[][],community:string[][]){
    const labels=community[0]||[], col=(name:string)=>labels.indexOf(name), target=(name:string)=>headers.indexOf(name)
    if(col('title')<0||col('judgment')<0)return
    const normalize=(v:string)=>v.normalize('NFKC').toLowerCase().replace(/[~〜～ー]/g,'ー').replace(/[\s!！]/g,'')
    const aliases:Record<string,string>={'nyanyanyanya':'nyanyanyanyanyanyanya'}
    const titles=rows.map(row=>({row,id:row[target('id')],names:['title_jp','displayTitle','romanizedTitle','title_en'].map(k=>row[target(k)]||'').filter(Boolean)}))
    const translation:Record<string,string>={'最上位':'Top','上位':'High','適正':'Appropriate','下位':'Lower','最下位':'Last Place','最上位+':'Top+','最下位-':'Lowest-','個人差':'Unclear'}
    for(const entry of community.slice(1)){
        const id=entry[col('id')]?.trim(), title=entry[col('title')]?.trim()||'', key=normalize(title)
        const diff=({HARD:'hr',EXPERT:'ex',MASTER:'ms',APPEND:'ap'} as Record<string,string>)[entry[col('difficulty')]?.toUpperCase()]
        if(!diff||!key)continue
        let matches=id?titles.filter(x=>x.id===id):titles.filter(x=>x.names.includes(title))
        if(!id&&!matches.length)matches=titles.filter(x=>x.names.some(n=>normalize(n)===key||normalize(n)===aliases[key]))
        if(!id&&!matches.length&&key.length>=4)matches=titles.filter(x=>x.names.some(n=>normalize(n).includes(key)))
        if(matches.length!==1)continue
        const row=matches[0].row, level=target(diff+'PlayLevel')
        if(level>=0&&Number(row[level])!==Number(entry[col('lvl')]))continue
        const raw=entry[col('judgment')]?.trim()||'', value=translation[raw]||raw
        if(judgmentConstant(30,value,diff as OfficialDiff,false)===null)continue
        let en=target(diff+'Judgment_en')
        if(en<0)en=headers.push(diff+'Judgment_en')-1
        const native=target(diff+'Judgment')
        if([native,en].some(i=>i>=0&&!/^(?:-|N\/A|#N\/A)?$/i.test(row[i]?.trim()||'')))continue
        row[en]=value
        if(native>=0)row[native]=raw
    }
}

export function fillMissingJudgments(headers:string[],rows:string[][],extra:string[][]){
    const labels=extra[0]?.map(x=>x.trim())||[]
    const id=labels.indexOf('id'),target=headers.findIndex(x=>x.trim()==='id')
    if(id<0||target<0)return
    const byId=new Map<string,string[]>()
    for(const row of extra.slice(1)){
        const key=row[id]?.trim()
        if(!key)continue
        const merged=byId.get(key)||[]
        for(const d of ['hr','ex','ms','ap'] as const){
            const col=labels.indexOf(d+'Judgment_XX!')
            if(col<0)continue
            const value=row[col]?.trim()
            if(value&&judgmentConstant(30,value,d,false)!==null)merged[col]=value
        }
        byId.set(key,merged)
    }
    for(const d of ['hr','ex','ms','ap'] as const){
        const source=labels.indexOf(d+'Judgment_XX!')
        if(source<0)continue
        const native=headers.findIndex(x=>x.trim()===d+'Judgment')
        let english=headers.findIndex(x=>x.trim()===d+'Judgment_en')
        if(english<0)english=headers.push(d+'Judgment_en')-1
        for(const row of rows){
            const value=byId.get(row[target]?.trim()||'')?.[source]?.trim()
            if(!value||value==='-'||judgmentConstant(30,value,d,false)===null)continue
            if([native,english].some(i=>i>=0&&!/^(?:-|N\/A|#N\/A)?$/i.test(row[i]?.trim()||'')))continue
            row[english]=value.replace(/\s*\*+$/,'')+(value.trim().endsWith('*')?'***':'**')
        }
    }
}

function projectMetadataRows(rows: string[][]): string[][] {
    const headerIndex = rows.findIndex(row =>
        row.some(cell => rankingCompactHeader(cell) === 'id') &&
        row.some(cell => rankingCompactHeader(cell) === 'musicvocalids'),
    )

    if (headerIndex < 0) throw new Error('METADATA_RAW header not found.')

    const headers = rows[headerIndex]!
    const keys = headers.map(rankingCompactHeader)

    const required = new Set([
    'id',
    'displaytitle',
    'jacketurl',
    'musicvocalids',
    ...Array.from({length: 12}, (_, i) => `v${i + 2}musicvocaltype`),
    ...OFFICIAL_DIFFS.flatMap(diff => [
        `${diff}playlevel`,
        `${diff}isplus`,
        `${diff}levellinksbuga`,
        `${diff}totalnotecount`,
        `${diff}hololiveconstant`,
        `${diff}judgment`,
        `${diff}judgmenten`,
    ]),
])

    const selected = keys
        .map((key, index) => required.has(key) ? index : -1)
        .filter(index => index >= 0)

    return rows.map(row => selected.map(index => row[index] ?? ''))
}

async function getMetadataRows(
    env?: Env,
    forceRefresh = false,
): Promise<string[][]> {
    if (!forceRefresh) {
    const cached = await readBucketJson<string[][]>(
        env,
        R2_METADATA_ROWS_KEY,
        REFRESH_CACHE_MS,
    )

        if (
        cached &&
        cached.some(row =>
            row.some(cell => rankingCompactHeader(cell) === 'displaytitle'),
        ) &&
        cached.some(row =>
            row.some(cell => rankingCompactHeader(cell) === 'jacketurl'),
        )
    ) {
        try {
            const compact = projectMetadataRows(cached)

            if (compact[0]?.length !== cached[0]?.length && env) {
                await writeBucketJson(
                    env,
                    R2_METADATA_ROWS_KEY,
                    compact,
                ).catch(console.warn)
            }

            return compact
        } catch {
            console.warn('[Ranking] Invalid cached metadata. Fetching METADATA_RAW again.')
        }
    }
}

    const rows = await buildRankedMetadataRows()
    if (env) await writeBucketJson(env, R2_METADATA_ROWS_KEY, rows)
    return rows
}

// Run the large CSV merge in CI, outside the Worker's CPU budget.
export async function buildRankedMetadataRows(): Promise<string[][]> {
    const [main,extra,community,holo,ratings]=await Promise.all([
        fetchSheet(CUSTOM_SHEET_ID,METADATA_TAB),
        fetchSheet(CUSTOM_SHEET_ID,XX_JUDGMENT_TAB),
        fetchSheet(CUSTOM_SHEET_ID,'community').catch(()=>[]),
        fetchSheet(CUSTOM_SHEET_ID,'hololive'),
        fetchSheet(CUSTOM_SHEET_ID,'judgment_hololive'),
    ])
    const header=main.findIndex(row=>row.some(cell=>rankingCompactHeader(cell)==='displaytitle'))
    if(header>=0){fillCommunityJudgments(main[header],main.slice(header+1),community);fillMissingJudgments(main[header],main.slice(header+1),extra)}
    const rows=projectMetadataRows(main)
    if(!holo.length)throw Error('Empty Hololive metadata source')
    if(holo.length){
        for(const d of ['hr','ex'])if(!rows[0].includes(d+'HololiveConstant'))rows[0].push(d+'HololiveConstant')
        const hololive=hololiveRows(holo,ratings)
        if(!hololive.length)throw Error('Invalid Hololive metadata source')
        for(const song of hololive){
            rows.push(rows[0].map(k=>song[k.replace(/LevelLinkSbuga$/i,'LevelLink').replace(/HololiveConstant$/,'Ranked')]||''))
        }
    }

    return rows
}

export async function storeRankedMetadataRows(env: Env, input: unknown): Promise<number> {
    if (!Array.isArray(input) || input.length < 700 || input.length > 20000 || !input.every(row => Array.isArray(row) && row.length <= 100 && row.every(cell => typeof cell === 'string'))) throw Error('Invalid ranked metadata rows')
    const rows = projectMetadataRows(input as string[][])
    const header = rows[0]!
    const id = header.findIndex(cell => rankingCompactHeader(cell) === 'id')
    if (id < 0 || !header.some(cell => rankingCompactHeader(cell) === 'displaytitle') || !header.some(cell => rankingCompactHeader(cell) === 'jacketurl') || rows.filter(row => /^\d+$/.test(row[id] || '')).length < 700 || rows.filter(row => /^m\d{4,}$/.test(row[id] || '')).length < 260) throw Error('Incomplete ranked metadata')
    await writeBucketJson(env, R2_METADATA_ROWS_KEY, rows)
    return rows.length - 1
}
function buildCustomLevels(rows: Row[]): SheetChart[] {
    return rows
        .filter(row =>
            isCustomLevelId(row.id) &&
            isPublicLevel(row),
        )
        .map(row => chartFromUrl(row.id, row.input))
        .filter((chart): chart is SheetChart => chart !== null)
        .sort(compareIdDescending)
}

function buildConstantsMap(
    rows: Row[],
): Record<string, number> {
    const map: Record<string, number> = {}

    for (const row of rows) {
        const cleanInput = stripTrailingSlash(row.input)
        const diff = Object.entries(OFFICIAL_DIFF_ALIASES).find(([, aliases]) => aliases.includes(row.difficulty.toLowerCase()))?.[0] as OfficialDiff | undefined
        const level = Number(row.playLevel)
        const val = diff && level > 0 ? judgmentConstant(level, row.tier, diff, row.isPlus) ?? level + (row.isPlus ? 0.5 : 0) : null

        if (cleanInput && val !== null) {
            map[cleanInput] = val
        }
    }

    return map
}

export async function getConstantForAddress(
    address: string,
    env?: Env,
): Promise<number | null> {
    const cleanAddr = stripTrailingSlash(address)

    if (!cleanAddr) return null

    const cached =
        await readBucketJson<Record<string, number>>(
            env,
            R2_CONSTANTS_KEY,
        )

    if (
        cached &&
        typeof cached[cleanAddr] === 'number'
    ) return cached[cleanAddr]!

    const rows = await customRows(env)
    const map = buildConstantsMap(rows)

    await writeBucketJson(
        env,
        R2_CONSTANTS_KEY,
        map,
    ).catch(() => {})

    return map[cleanAddr] ?? null
}

export async function getCustomLevels(
    env?: Env,
): Promise<SheetChart[]> {
    const cached = await readBucketJson<SheetChart[]>(
        env,
        R2_LEVEL_LIST_KEY,
    )

    if (cached) return [...cached].sort(compareIdDescending)

    const charts = buildCustomLevels(await customRows(env))

    await writeBucketJson(
        env,
        R2_LEVEL_LIST_KEY,
        charts,
    ).catch(e =>
        console.warn('[R2] Could not cache level list:', e),
    )

    return charts
}

export async function loadLevelsByNames(
    names: string[],
    env?: Env,
): Promise<LevelItem[]> {
    if (!names.length) return []

    const charts = await getCustomLevels(env)

    const byName = new Map(
        charts.map(c => [c.name, c]),
    )

    const loaded: LevelItem[] = []

    for (const name of names) {
        const chart = byName.get(name)

        if (!chart) continue

        try {
            const endpoint =
                `${stripTrailingSlash(chart.address)}/sonolus/levels/${encodeURIComponent(chart.name)}`

            const res = await fetch(endpoint, {
                headers: {
                    Accept: 'application/json',
                    'Cache-Control': 'no-cache',
                },
                signal: AbortSignal.timeout(10000),
            })

            if (!res.ok) continue

            const data: any = await res.json()
            const item = data?.item ?? data

            if (item && typeof item.name === 'string') {
                loaded.push({
                    ...DEFAULT_LEVEL,
                    ...item,
                    source: chart.address,
                })
            }
        } catch {
            // Skip unavailable levels.
        }
    }

    return loaded
}

export async function getCustomLevelPage(
    page: number,
    env?: Env,
): Promise<{
    charts: SheetChart[]
    pageCount: number
}> {
    const all = await getCustomLevels(env)

    const safePage =
        Number.isInteger(page) && page >= 0
            ? page : 0

    const pageCount = Math.max(
        1,
        Math.ceil(all.length / CUSTOM_LEVEL_PAGE_SIZE),
    )

    const start = safePage * CUSTOM_LEVEL_PAGE_SIZE

    return {
        charts: all.slice(
            start,
            start + CUSTOM_LEVEL_PAGE_SIZE,
        ),
        pageCount,
    }
}

function suduPlaylistName(id: string): string | null {
    const match =
        normalizeId(id).toUpperCase().match(/^D(\d{2})/)

    if (!match) return null

    return `SUDU-${match[1]!.padStart(3, '0')}`
}

function buildPlaylists(rows: Row[]): PlaylistData[] {
    const charts = rows
        .filter(row => {
            const id = normalizeId(row.id).toUpperCase()

            return id.startsWith('X') ||
                id.startsWith('D')
        })
        .map(row => chartFromUrl(row.id, row.input))
        .filter((chart): chart is SheetChart => chart !== null)

    const groups = new Map<string, SheetChart[]>()

    for (const chart of charts) {
        const id = normalizeId(chart.id).toUpperCase()

        let title: string | null = null

        if (id.startsWith('D')) {
            title = suduPlaylistName(id)
        } else {
            const xMatch = id.match(/^X(\d+)/)

            if (xMatch) {
                title = `XX! Championship 20${xMatch[1]}`
            }
        }

        if (!title) continue

        const list = groups.get(title) ?? []

        list.push(chart)
        groups.set(title, list)
    }

    return [...groups.entries()]
        .map(([name, items]) => ({
            name,
            charts: items.sort(compareIdDescending),
        }))
        .sort((a, b) => {
            const aSudu = a.name.match(/^SUDU-(\d+)$/)
            const bSudu = b.name.match(/^SUDU-(\d+)$/)

            if (aSudu && bSudu) {
                return Number(aSudu[1]) - Number(bSudu[1])
            }

            if (aSudu) return -1
            if (bSudu) return 1

            return a.name.localeCompare(
                b.name,
                undefined,
                { numeric: true },
            )
        })
}

export async function getPlaylists(
    env?: Env,
): Promise<PlaylistData[]> {
    const cached = await readBucketJson<PlaylistData[]>(
        env,
        R2_PLAYLISTS_KEY,
    )

    if (cached) return cached

    const playlists = buildPlaylists(await customRows(env))

    await writeBucketJson(
        env,
        R2_PLAYLISTS_KEY,
        playlists,
    ).catch(e =>
        console.warn('[R2] Could not cache playlists:', e),
    )

    return playlists
}

export function getLiveEdition(date = new Date()): string {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Paris',
        year: 'numeric',
        month: 'numeric',
    }).formatToParts(date)

    const year = Number(
        parts.find(part => part.type === 'year')?.value,
    )

    const month = Number(
        parts.find(part => part.type === 'month')?.value,
    )

    if (month === 11) return `ULTIMATE ${year}`
    if (month === 12) return `WINTER ${year + 1}`
    if (month <= 2) return `WINTER ${year}`
    if (month <= 5) return `SPRING ${year}`
    if (month <= 8) return `SUMMER ${year}`

    return `FALL ${year}`
}

export async function getCurrentEdition(): Promise<string> {
    return getLiveEdition()
}

export function clearSheetCache(): void {
    // R2 acts as the persistent daily cache.
}

export const RANKED_TIERS = {
    master: {
        main: [30, 37] as const,
        append: [28, 39] as const,
    },
    diamond: {
        main: [29, 32] as const,
        append: [27, 30] as const,
    },
    platinum: {
        main: [28, 31] as const,
        append: null,
    },
    gold: {
        main: [26, 30] as const,
        append: null,
    },
    silver: {
        main: [25, 28] as const,
        append: null,
    },
    bronze: {
        main: [23, 27] as const,
        append: null,
    },
    beginner: {
        main: [18, 25] as const,
        append: null,
    },
} as const

export type RankedTier = keyof typeof RANKED_TIERS

export const HOLOLIVE_RANKED_RANGES: Record<RankedTier, readonly [number,number]> = {
    beginner:[16,23], bronze:[23,24], silver:[24,26], gold:[25,27], platinum:[26,28], diamond:[27,29], master:[28,Infinity],
}
export function hololiveInTier(level:number,tier:RankedTier):boolean {
    const [min,max]=HOLOLIVE_RANKED_RANGES[tier]
    return Number.isFinite(level)&&level>=min&&level<=max
}

const OFFICIAL_DIFFS = ['hr', 'ex', 'ms', 'ap'] as const

type OfficialDiff = typeof OFFICIAL_DIFFS[number]

const OFFICIAL_DIFF_NAMES: Record<OfficialDiff, string> = {
    hr: 'HARD',
    ex: 'EXPERT',
    ms: 'MASTER',
    ap: 'APPEND',
}

const OFFICIAL_DIFF_ALIASES: Record<
    OfficialDiff,
    readonly string[]
> = {
    hr: ['hr', 'hard'],
    ex: ['ex', 'expert'],
    ms: ['ms', 'master'],
    ap: ['ap', 'append'],
}

const rankingCompactHeader = (value: string) =>
    normalizeId(value)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')

const canonicalMusicId = (value: string) => {
    const id = normalizeId(value)

    return /^\d+$/.test(id)
        ? String(Number(id))
        : id.toLowerCase()
}

// Increment when judgment offsets change to invalidate derived PP and metadata caches.
export const JUDGMENT_SCALE_VERSION = '6'

export function judgmentConstant(level: number, judgment: string, diff: OfficialDiff, isPlus: boolean): number | null {
    const aliases: Record<string, string> = {appro: 'appropriate', low: 'lower', lp: 'last place'}
    const raw = normalizeId(judgment).replace(/\*/g, '').trim().toLowerCase()
    const key = aliases[raw] ?? raw
    const offsets: Record<string, number> = diff === 'ms' || diff === 'ap'
        ? isPlus
            ? {'top+': 2.0, top: 1.3, high: 0.9, unclear: 0.7, appropriate: 0.5, lower: 0.1, 'last place': -0.3, 'lowest-': -1.0}
            : {'top+': 1.5, top: 0.8, high: 0.4, unclear: 0.2, appropriate: 0, lower: -0.4, 'last place': -0.8, 'lowest-': -1.5}
        : {'top+': 1.5, top: 0.8, high: 0.5, unclear: 0.4, appropriate: 0.2, lower: -0.1, 'last place': -0.4, 'lowest-': -1}
    const offset = offsets[key]
    return offset === undefined ? null : Math.round((level + offset) * 10) / 10
}

export function rankedJudgmentConstant(level: number, judgment: string, diff: OfficialDiff, isPlus: boolean): number | null {
    const base = judgmentConstant(level, judgment, diff, isPlus)
    if (base === null || diff !== 'ex') return base
    const offset = Math.round((base - level) * 10)
    return [8, 5, 2, -1, -4].includes(offset) ? Math.round((base - 0.1) * 10) / 10 : base
}

export function currentPoolConstant<T extends SheetChart>(chart: T): T {
    if (chart.address === 'https://sonolus.holodori.best') return chart
    if (chart.constantSource !== 'judgment' || !chart.difficulty || !chart.judgment || !(Number(chart.playLevel) > 0)) return chart
    const diff = OFFICIAL_DIFFS.find(d => OFFICIAL_DIFF_NAMES[d] === chart.difficulty)
    if (!diff) return chart
    const constant = (/^https:\/\/sonolus\.(?:sbuga\.com|sekai\.best)$/.test(chart.address) || chart.address === 'https://sekairush.com' ? rankedJudgmentConstant : judgmentConstant)(Number(chart.playLevel), chart.judgment, diff, chart.isPlus === true)
    return constant === null || chart.constant === constant ? chart : {...chart, constant}
}

function inRange(
    level: number,
    range: readonly [number, number] | null,
): boolean {
    return !!range &&
        level >= Math.max(18, range[0]) &&
        level <= Math.min(39, range[1])
}

function resolveOfficialColumns(
    headers: string[],
): Record<
    OfficialDiff,
    {
        levelCol: number
        linkCol: number
    }
> {
    const resolved = {} as Record<
        OfficialDiff,
        {
            levelCol: number
            linkCol: number
        }
    >

    for (const diff of OFFICIAL_DIFFS) {
        const aliases = OFFICIAL_DIFF_ALIASES[diff]

        const levelCol = headers.findIndex(h =>
            aliases.some(alias =>
                h === `${alias}playlevel` ||
                h === `${alias}_playlevel` ||
                h === `${alias}level` ||
                h === `${alias}_level` ||
                h === `${alias}lvl` ||
                h === `${alias}_lvl`,
            ),
        )

        const linkCol = headers.findIndex(h =>
            aliases.some(alias =>
                h === alias ||
                h === `${alias}levellinksbuga` ||
                h === `${alias}_levellinksbuga` ||
                h === `${alias}link` ||
                h === `${alias}_link` ||
                h === `${alias}url` ||
                h === `${alias}_url`,
            ),
        )

        resolved[diff] = {
            levelCol,
            linkCol,
        }
    }

    return resolved
}

function parseMusicVocalIds(raw: string): number[] {
    return (raw.match(/\d+/g) ?? [])
        .map(Number)
        .filter(value =>
            Number.isSafeInteger(value) &&
            value > 0,
        )
}

function applyRankedVocalType(
    chart: SheetChart,
    vocalType: RankedVocalType,
): SheetChart {
    if (
        vocalType !== 'sekai' ||
        !chart.sekaiVocalVersion ||
        !chart.musicVocalIds
    ) return chart

    const vocalId =
        chart.musicVocalIds[chart.sekaiVocalVersion - 1]

    if (!vocalId) return chart

    const match = chart.name.match(
        /^(.*-\d+)-\d+-(hard|expert|master|append)$/i,
    )

    if (!match) return chart

    return {
        ...chart,
        name: `${match[1]}-${vocalId}-${match[2]}`,
    }
}


function officialRankedPoolFromSheet(
    values: string[][],
    tier: RankedTier,
): SheetChart[] {
    const headerIndex = values.findIndex(row =>
        row.some(cell => rankingCompactHeader(cell) === 'id') &&
        row.some(cell => rankingCompactHeader(cell) === 'musicvocalids'),
    )

    if (headerIndex < 0) {
        throw new Error('METADATA_RAW header row not found.')
    }

    const headers = values[headerIndex]!.map(cell =>
        normalizeId(cell).toLowerCase(),
    )

    const compactHeaders = headers.map(rankingCompactHeader)

        const idCol = compactHeaders.indexOf('id')
    const displayTitleCol = compactHeaders.indexOf('displaytitle')
    const musicVocalIdsCol = compactHeaders.indexOf('musicvocalids')
    const jacketUrlCol = compactHeaders.indexOf('jacketurl')

    const vocalTypeCols = Array.from(
        {length: 12},
        (_, index) => compactHeaders.indexOf(`v${index + 2}musicvocaltype`),
    )

    const cols = resolveOfficialColumns(headers)

    const noteCols = Object.fromEntries(
        OFFICIAL_DIFFS.map(diff => [
            diff,
            compactHeaders.indexOf(diff + 'totalnotecount'),
        ]),
    ) as Record<OfficialDiff, number>

    const judgmentCols = Object.fromEntries(
        OFFICIAL_DIFFS.map(diff => [
            diff,
            {
                native: compactHeaders.indexOf(`${diff}judgment`),
                english: compactHeaders.indexOf(`${diff}judgmenten`),
            },
        ]),
    ) as Record<OfficialDiff, {
        native: number
        english: number
    }>

    const plusCols = {ms: compactHeaders.indexOf('msisplus'), ap: compactHeaders.indexOf('apisplus')}
    const rules = RANKED_TIERS[tier]
    const pool: SheetChart[] = []

    for (let rowIdx = headerIndex + 1; rowIdx < values.length; rowIdx++) {
        const cells = values[rowIdx]!
        const rawId = idCol >= 0 ? normalizeId(cells[idCol]) : ''
        const rowId = rawId || String(rowIdx)
        const displayTitle = displayTitleCol >= 0
    ? normalizeId(cells[displayTitleCol])
    : ''

        let vocalMetadata: {
            musicVocalIds: number[]
            sekaiVocalVersion?: number
        } | undefined

        for (const diff of OFFICIAL_DIFFS) {
            const {levelCol, linkCol} = cols[diff]

            if (levelCol < 0 || linkCol < 0) continue

            const level = Number(normalizeId(cells[levelCol]))

            if (!Number.isFinite(level)) continue

            const range = diff === 'ap' ? rules.append : rules.main

            const isHololive = /^m\d+$/i.test(rawId)
            if (!(isHololive ? hololiveInTier(level,tier) : inRange(level, range))) continue

            const link = stripTrailingSlash(normalizeId(cells[linkCol]))

            if (!link || link === '-') continue

            const chart = chartFromUrl(`${rowId}-${diff}`, link)

            if (!chart) continue

            if (!vocalMetadata) {
                const musicVocalIds = musicVocalIdsCol >= 0
                    ? parseMusicVocalIds(normalizeId(cells[musicVocalIdsCol]))
                    : []

                const sekaiVocalVersionIndex = vocalTypeCols.findIndex(col =>
                    col >= 0 &&
                    normalizeId(cells[col]).toLowerCase().includes('sekai'),
                )

                const sekaiVocalVersion = sekaiVocalVersionIndex >= 0
                    ? sekaiVocalVersionIndex + 2
                    : undefined

                vocalMetadata = {
                    musicVocalIds,
                    ...(sekaiVocalVersion
                        ? {sekaiVocalVersion}
                        : {}),
                }
            }

            const judgmentColumns = judgmentCols[diff]

            const englishJudgment = judgmentColumns.english >= 0
                ? normalizeId(cells[judgmentColumns.english])
                : ''

            const nativeJudgment = judgmentColumns.native >= 0
                ? normalizeId(cells[judgmentColumns.native])
                : ''

            const judgment = englishJudgment && englishJudgment !== '-'
                ? englishJudgment
                : nativeJudgment

            const plusRaw = diff === 'ms' || diff === 'ap'
                ? normalizeId(cells[plusCols[diff]]) : ''
            const isPlus = /^(true|1)$/i.test(plusRaw)
            const judgmentValue = rankedJudgmentConstant(level, judgment, diff, isPlus)
            const holo=chart.address==='https://sonolus.holodori.best'
            const constant = holo ? (Number(cells[compactHeaders.indexOf(diff+'hololiveconstant')])||hololiveConstant(level)) : judgmentValue ?? (level + (isPlus ? 0.5 : 0))

            const noteCol = noteCols[diff]

            const sheetNotes = noteCol >= 0
                ? Number(normalizeId(cells[noteCol]))
                : NaN

            const noteCount =
                Number.isSafeInteger(sheetNotes) && sheetNotes > 0
                    ? sheetNotes
                    : undefined

            if(holo&&!noteCount)continue
            pool.push({
    ...chart,
    ...(displayTitle ? {displayTitle} : {}),
    playLevel: level,
    ...(/^(true|false|1|0)$/i.test(plusRaw) ? {isPlus} : {}),
    constant,
    constantSource: judgmentValue !== null ? 'judgment' : 'rating',
    judgment: judgment || null,
    difficulty: OFFICIAL_DIFF_NAMES[diff],
    noteCount,
        coverUrl: jacketUrlCol >= 0
        ? normalizeId(cells[jacketUrlCol]) || null
        : null,
    musicVocalIds: vocalMetadata.musicVocalIds,
    metadataVersion: 9,
    ...(vocalMetadata.sekaiVocalVersion
        ? {sekaiVocalVersion: vocalMetadata.sekaiVocalVersion}
        : {}),
})
        }
    }

    return pool
}

async function getCustomJacketMap(
    env?: Env,
    forceRefresh = false,
): Promise<Map<string, string>> {
    if (!forceRefresh) {
        const cached = await readBucketJson<Record<string, string>>(
            env,
            R2_CUSTOM_JACKETS_KEY,
            REFRESH_CACHE_MS,
        )

        if (cached) {
            return new Map(Object.entries(cached))
        }
    }

    const values = await fetchSheet(
        CUSTOM_SHEET_ID,
        'CUSTOM_METADATA_RAW',
    )

    const headerIndex = values.findIndex(row => {
        const headers = row.map(rankingCompactHeader)

        return headers.includes('jacketurl') &&
            headers.some(key =>
                ['id', 'lvlid', 'levelid'].includes(key),
            )
    })

    if (headerIndex < 0) {
        throw new Error(
            'CUSTOM_METADATA_RAW requires an ID column and jacketUrl column.',
        )
    }

    const headers = values[headerIndex]!.map(rankingCompactHeader)
    const jacketCol = headers.indexOf('jacketurl')

    const idCols = ['id', 'lvlid', 'levelid']
        .map(key => headers.indexOf(key))
        .filter(index => index >= 0)

    const map = new Map<string, string>()

    for (const cells of values.slice(headerIndex + 1)) {
        const jacket = normalizeId(cells[jacketCol])

        if (!jacket || jacket === '-') continue

        for (const col of idCols) {
            const id = normalizeId(cells[col])

            if (id) map.set(id, jacket)
        }
    }

    if (env) {
        await writeBucketJson(
            env,
            R2_CUSTOM_JACKETS_KEY,
            Object.fromEntries(map),
        )
    }

    return map
}

function buildAllCustomRanked(
    rows: Row[],
    jacketById: Map<string, string> = new Map(),
    spotlight=new Set<string>(),
): RankedCustomChart[] {
    const ALLOWED_CUSTOM_DIFFS = new Set([
        'hr', 'hard',
        'ex', 'expert',
        'ms', 'master',
        'ap', 'append',
    ])

    const pool: RankedCustomChart[] = []

    for (const row of rows) {
        if (row.ranked.toLowerCase() !== 'true'||(/^X/i.test(row.id)&&!championshipReleased(row.id,row.privacy,spotlight.has(row.input)))) continue

        const diffLower =
            row.difficulty.trim().toLowerCase()

        if (
            diffLower &&
            !ALLOWED_CUSTOM_DIFFS.has(diffLower)
        ) continue

        const playLevel = Number(row.playLevel)

        if (
            !Number.isFinite(playLevel) ||
            playLevel < 18 ||
            playLevel > 39
        ) continue

        const chart = chartFromUrl(row.id, row.input)

        if (!chart) continue

        const difficulty = Object.entries(
            OFFICIAL_DIFF_ALIASES,
        ).find(
            ([, aliases]) => aliases.includes(diffLower),
        )?.[0] as OfficialDiff | undefined

        const cc = difficulty ? judgmentConstant(playLevel, row.tier, difficulty, row.isPlus) : null
        pool.push({
            ...chart,
            coverUrl: row.jacketUrl?.startsWith('https://cdn.untitledcharts.com/')?row.jacketUrl:jacketById.get(normalizeId(row.id)) ?? null,
            playLevel,
            constant: cc ?? playLevel + (row.isPlus ? 0.5 : 0),
            constantSource: cc !== null ? 'judgment' : 'rating',
            judgment: row.tier || null,
            isPlus: row.isPlus,

            difficulty: difficulty
                ? OFFICIAL_DIFF_NAMES[difficulty]
                : undefined,

            isAppend: diffLower === 'append' ||
                diffLower === 'ap',
        })
    }

    return pool
}

function filterCustomRankedForTier(
    allCustom: RankedCustomChart[],
    tier: RankedTier,
): SheetChart[] {
    const rules = RANKED_TIERS[tier]

    return allCustom.filter(item =>
        inRange(
            item.playLevel,
            item.isAppend ? rules.append : rules.main,
        ),
    )
}

async function getRankedTierOfficialPool(
    tier: RankedTier,
    env?: Env,
): Promise<SheetChart[]> {
    const cached = await readBucketJson<SheetChart[]>(
        env,
        rankedTierKey(tier),
    )

    if (
                cached &&
        cached.every(c =>
            c.metadataVersion === 9 &&
            Object.prototype.hasOwnProperty.call(c, 'judgment') &&
            Object.prototype.hasOwnProperty.call(c, 'coverUrl') &&
            (
                c.constantSource === 'judgment' ||
                c.constantSource === 'rating'
            ),
        )
    ) {
        return cached.map(currentPoolConstant)
    }

    const metaRows = await getMetadataRows(env)

    const charts = officialRankedPoolFromSheet(
        metaRows,
        tier,
    )

    await writeBucketJson(
        env,
        rankedTierKey(tier),
        charts,
    ).catch(e =>
        console.warn(
            `[R2] Could not cache ranked tier ${tier}:`,
            e,
        ),
    )

    return charts
}

async function getRankedCustomPool(
    tier: RankedTier,
    env?: Env,
): Promise<SheetChart[]> {
    let cached = await readBucketJson<RankedCustomChart[]>(
        env,
        R2_RANKED_CUSTOM_KEY,
        Number.POSITIVE_INFINITY,
    )

    if (
        !cached ||
        cached.some(c =>
            !c.constantSource ||
            !Object.prototype.hasOwnProperty.call(c, 'coverUrl'),
        )
    ) {
        const rows = await customRows(env)
        const jacketById = await getCustomJacketMap(env)
        cached = buildAllCustomRanked(rows, jacketById)

        await writeBucketJson(
            env,
            R2_RANKED_CUSTOM_KEY,
            cached,
        ).catch(console.warn)
    }

    return filterCustomRankedForTier(cached, tier).map(currentPoolConstant)
}

export async function pickRankedLevel(
    tier: RankedTier,
    customSongs: CustomSongsMode,
    vocalType: RankedVocalType,
    env?: Env,
    exclude?: { address: string; name: string },
    hololiveSongs: HololiveSongsMode = 'off',
): Promise<SheetChart | null> {
    const includePjsk = customSongs !== 'customOnly' && hololiveSongs !== 'hololiveOnly'
    const includeHololive = hololiveSongs !== 'off'
    const official = !includePjsk && !includeHololive ? [] :
        (await getRankedTierOfficialPool(tier, env)).filter(chart =>
            chart.address === 'https://sonolus.holodori.best' ? includeHololive : includePjsk)

    const custom = customSongs === 'off'
        ? []
        : await getRankedCustomPool(tier, env)

    const pool = [...official, ...custom]

    if (pool.length === 0) return null

    const alternatives = exclude
        ? pool.filter(chart =>
            chart.address.replace(/\/+$/, '').toLowerCase() !== exclude.address.replace(/\/+$/, '').toLowerCase() ||
            chart.name.trim().toLowerCase() !== exclude.name.trim().toLowerCase()
        )
        : pool

    const choices = alternatives.length > 0 ? alternatives : pool
    const selected = choices[Math.floor(Math.random() * choices.length)]!

    const pick=applyRankedVocalType(selected, vocalType)
    if(env?.RANKING&&pick.difficulty){
        const ranking=env.RANKING.get(env.RANKING.idFromName('main'))
        const current=await ranking.liveChartRating(pick.address+'::'+pick.name,pick.difficulty)
        if(current)return {...pick,...current,constantSource:'judgment'}
    }
    return pick
}

export type RefreshSummary = {
    levels: number | null
    playlists: number | null
    constants: number | null
    rankedCustom: number | null
    rankedTiers: Partial<Record<RankedTier, number>>
    errors: string[]
}


export type RefreshTask =
    | { type: 'prepare' }
    | { type: 'custom'; spotlight?:Set<string> }
    | { type: 'official'; tier: RankedTier }

type RankedAddition={id:string;difficulty:string;custom:boolean;at:number}
const additionsKey=(scope:string)=>'ranked-match/changes/'+scope+'.json'
const rankedIdentity=(c:SheetChart)=>JSON.stringify([c.id,c.difficulty])
export function poolAdditions(previous:SheetChart[],current:SheetChart[],custom:boolean,at:number){
    const known=new Set(previous.map(rankedIdentity))
    const result:RankedAddition[]=[]
    for(const c of current){
        const key=rankedIdentity(c)
        if(known.has(key)||!c.difficulty)continue
        if(custom&&!Object.values(RANKED_TIERS).some(t=>inRange(Number(c.playLevel),c.difficulty==='APPEND'?t.append:t.main)))continue
        known.add(key)
        result.push({id:custom?c.id:c.id.replace(/-(hr|ex|ms|ap)$/,''),difficulty:c.difficulty,custom,at})
    }
    return result
}

async function newRankedEntries(env:Env,scope:RankedTier|'custom',current:SheetChart[]){
    const custom=scope==='custom'
    const old=await readBucketJson<SheetChart[]>(env,custom?R2_RANKED_CUSTOM_KEY:rankedTierKey(scope),Infinity)
    if(!old?.length||!current.length)return []
    if(!poolAdditions(old,current,custom,0).length)return []
    if(custom)return poolAdditions(old,current,true,Date.now())
    const rest=await Promise.all((Object.keys(RANKED_TIERS) as RankedTier[]).filter(t=>t!==scope).map(t=>readBucketJson<SheetChart[]>(env,rankedTierKey(t),Infinity)))
    if(rest.some(rows=>!rows?.length))return []
    return poolAdditions(old.concat(...rest.map(rows=>rows||[])),current,false,Date.now())
}
async function rememberRankedEntries(env:Env,scope:string,entries:RankedAddition[]){
    if(!entries.length)return
    const key=additionsKey(scope)
    const previous=await readBucketJson<RankedAddition[]>(env,key,Infinity)||[]
    await writeBucketJson(env,key,entries.concat(previous).slice(0,60))
}
export async function recentRankedEntries(env:Env){
    const feeds=await Promise.all([...Object.keys(RANKED_TIERS),'custom'].map(scope=>readBucketJson<RankedAddition[]>(env,additionsKey(scope),Infinity)))
    const seen=new Set<string>()
    return feeds.flatMap(rows=>rows||[]).sort((a,b)=>b.at-a.at).filter(entry=>{
        const key=JSON.stringify([entry.custom,entry.id,entry.difficulty])
        if(seen.has(key))return false
        seen.add(key)
        return true
    }).slice(0,60)
}

export async function refreshDailyAssets(
    env: Env,
    task: RefreshTask,
): Promise<RefreshSummary> {
    console.log(`[Refresh] Starting ${task.type} refresh...`)

    const summary: RefreshSummary = {
        levels: null,
        playlists: null,
        constants: null,
        rankedCustom: null,
        rankedTiers: {},
        errors: [],
    }

        if (task.type === 'prepare') {
    try {
        await getMetadataRows(env, true)
        console.log('[Refresh] Compact metadata cache prepared.')
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        console.error('[Refresh] Preparation failed:', msg)
        summary.errors.push(`prepare: ${msg}`)
    }

    return summary
}

    if (task.type === 'custom') {
        try {
            const rows = await customRows(env,task.spotlight)

            const customCharts = buildCustomLevels(rows)
            await writeBucketJson(env, R2_LEVEL_LIST_KEY, customCharts)
            summary.levels = customCharts.length

            const playlists = buildPlaylists(rows)
            await writeBucketJson(env, R2_PLAYLISTS_KEY, playlists)
            summary.playlists = playlists.length

            const constantsMap = buildConstantsMap(rows)
            await writeBucketJson(env, R2_CONSTANTS_KEY, constantsMap)
            summary.constants = Object.keys(constantsMap).length

            const jacketById = await getCustomJacketMap(env, true)
            const allCustomRanked = buildAllCustomRanked(rows, jacketById,task.spotlight)
            const additions=await newRankedEntries(env,'custom',allCustomRanked)
            await writeBucketJson(env, R2_RANKED_CUSTOM_KEY, allCustomRanked)
            await rememberRankedEntries(env,'custom',additions).catch(console.warn)
            summary.rankedCustom = allCustomRanked.length
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error)
            console.error('[Refresh] Failed custom tab step:', msg)
            summary.errors.push(`custom: ${msg}`)
        }

        return summary
    }

    try {
    const metaRows = await getMetadataRows(env)

    const charts = officialRankedPoolFromSheet(
        metaRows,
        task.tier,
    )

        const additions=await newRankedEntries(env,task.tier,charts)
        await writeBucketJson(
            env,
            rankedTierKey(task.tier),
            charts,
        )

        await rememberRankedEntries(env,task.tier,additions).catch(console.warn)
        summary.rankedTiers[task.tier] = charts.length
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        console.error(`[Refresh] Failed ${task.tier} pool refresh:`, msg)
        summary.errors.push(`${task.tier}: ${msg}`)
    }

    return summary
}