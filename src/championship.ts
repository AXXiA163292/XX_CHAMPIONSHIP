import { DurableObject } from 'cloudflare:workers'
import type { Env } from './types.ts'
import { ensureChampionshipSheets, ensureEditionSheets, readChampionshipSheetTab, readChampionshipSheetTabs, readChampionshipSheetRanges, replaceChampionshipSheetTabs, setChampionshipSystemValue, listChampionshipSheetNames, deleteChampionshipSheetTabs } from './google-sheets.ts'

export type ChampionshipPhase = 'spotlight' | 'qualification' | 'group' | 'finals'

export type PhasePeriod = {
    startsAt: string
    endsAt: string
}

export type FinalsPeriod = PhasePeriod & {
    middleBracket?: PhasePeriod
    lowerBracket?: PhasePeriod
}

export type ChampionshipChartAlternate = {
    id: string
    url: string
    title: string
    jacketUrl: string
    artists?: string
    author?: string
    difficulty?: string
    rating?: number | null
    description?: string
    noteCount?: number | null
    previewUrl?: string
}

export type ChampionshipChart = {
    id: string
    url: string
    title: string
    jacketUrl: string
    alternateUrls?: string[]
    alternateCharts?: ChampionshipChartAlternate[]
    artists?: string
    author?: string
    difficulty?: string
    rating?: number | null
    description?: string
    noteCount?: number | null
    previewUrl?: string
}

export type ChampionshipChartSets = {
    enabled: boolean
    A: ChampionshipChart[]
    B: ChampionshipChart[]
}

export type ChampionshipGroup = {
    id: string
    name: string
    set: 'A' | 'B'
    period: PhasePeriod
}

export type ChampionshipResult = {
    id: string
    phase: ChampionshipPhase
    label: string
    value: string
    note: string
    updatedAt: string
}

export type ChampionshipParticipant = {
    handle: string
    displayName: string
    groupId: string
    skill: number | null
    results: ChampionshipResult[]
    qualificationScores: { chartId: string; difficulty?: string; noteCount?: number | null; pp: number; great: number; good: number; miss: number; combo: number }[]
    finalsBracket: 'upper' | 'middle' | 'lower' | ''
}

export type ChampionshipEdition = {
    code: string
    name: string
    theme: string
    active: boolean
    createdAt: string
    updatedAt: string
    periods: {
        spotlight: PhasePeriod
        qualification: PhasePeriod
        groupPhase: PhasePeriod
        groups: Record<string, PhasePeriod>
        finals: FinalsPeriod
    }
    qualification: ChampionshipChartSets
    groupStage: ChampionshipChartSets
    finalsCharts: {
        separateBrackets: boolean
        middleEnabled: boolean
        standard: ChampionshipChart[]
        upper: ChampionshipChart[]
        middle: ChampionshipChart[]
        lower: ChampionshipChart[]
    }
    groups: ChampionshipGroup[]
    participants: ChampionshipParticipant[]
    chartVisibility?: {
        qualification: boolean
        groupStage: boolean
        finals: boolean
    }
}

export type ChampionshipStore = {
    version: 1
    updatedAt: string
    editions: ChampionshipEdition[]
}

export const CHAMPIONSHIP_STORE_KEY = 'championship/editions.json'

const EMPTY_PERIOD = (): PhasePeriod => ({ startsAt: '', endsAt: '' })

const cleanText = (value: unknown, max = 160): string =>
    String(value ?? '').trim().slice(0, max)

const cleanPeriod = (value: unknown): PhasePeriod => {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}

    return {
        startsAt: cleanText(raw.startsAt, 40),
        endsAt: cleanText(raw.endsAt, 40),
    }
}

const cleanChart = (
    value: unknown,
    index: number,
    maxAlternateUrls = 0,
    includeAlternateCharts = true,
): ChampionshipChart | null => {
    if (!value || typeof value !== 'object') return null
    const raw = value as Record<string, unknown>
    const input = cleanText(raw.url, 1000)
    let url = input
    let title = cleanText(raw.title, 120)

    if (url) {
        try {
            const parsed = new URL(url.replace(/^sonolus:\/\//i, 'https://'))
            if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
                throw new Error('Invalid chart URL protocol')
            }
        } catch {
            if (!title) title = input.slice(0, 120)
            url = ''
        }
    }

    const alternateUrls = Array.isArray(raw.alternateUrls)
        ? raw.alternateUrls.slice(0, maxAlternateUrls).map(v => cleanText(v, 1000))
        : []

    const alternateCharts = includeAlternateCharts && Array.isArray(raw.alternateCharts)
        ? raw.alternateCharts.slice(0, 2).flatMap((entry, alternateIndex) => {
            const alternate = cleanChart(entry, alternateIndex, 0, false)
            return alternate ? [{
                id: alternate.id,
                url: alternate.url,
                title: alternate.title,
                jacketUrl: alternate.jacketUrl,
                artists: alternate.artists,
                author: alternate.author,
                difficulty: alternate.difficulty,
                rating: alternate.rating,
                description: alternate.description,
                noteCount: alternate.noteCount,
                previewUrl: alternate.previewUrl,
            }] : []
        })
        : []

    const ratingValue = raw.rating
    const rating = ratingValue !== null && ratingValue !== undefined && ratingValue !== '' && Number.isFinite(Number(ratingValue))
        ? Number(ratingValue)
        : null

    const noteCountValue = raw.noteCount
    const noteCount = noteCountValue !== null && noteCountValue !== undefined && Number.isSafeInteger(Number(noteCountValue)) && Number(noteCountValue) > 0
        ? Number(noteCountValue)
        : null

    return {
        id: cleanText(raw.id, 48) || `chart-${index + 1}`,
        url,
        title,
        jacketUrl: cleanText(raw.jacketUrl, 1000),
        artists: cleanText(raw.artists, 200),
        author: cleanText(raw.author, 120),
        difficulty: cleanText(raw.difficulty, 24),
        rating,
        description: cleanText(raw.description, 4000),
        noteCount,
        previewUrl: cleanText(raw.previewUrl, 1000),
        ...(alternateUrls.some(Boolean) ? { alternateUrls } : {}),
        ...(alternateCharts.length ? { alternateCharts } : {}),
    }
}

const cleanCharts = (value: unknown, max = 12, maxAlternateUrls = 0): ChampionshipChart[] =>
    Array.isArray(value)
        ? Array.from({ length: Math.min(value.length, max) }, (_, index) =>
            cleanChart(value[index], index, maxAlternateUrls) ?? {
                id: `chart-${index + 1}`,
                url: '',
                title: '',
                jacketUrl: '',
            },
        )
        : []

const cleanFinalCharts = (value: unknown, max = 6): ChampionshipChart[] =>
    cleanCharts(value, max).map((chart, index) => ({ ...chart, id: `F${index + 1}` }))

const cleanSets = (value: unknown, maxCharts = 6, maxAlternateUrls = 0): ChampionshipChartSets => {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}

    return {
        enabled: raw.enabled === true,
        A: cleanCharts(raw.A, maxCharts, maxAlternateUrls),
        B: cleanCharts(raw.B, maxCharts, maxAlternateUrls),
    }
}

const cleanResults = (value: unknown): ChampionshipResult[] => {
    if (!Array.isArray(value)) return []

    return value.flatMap((entry, index) => {
        if (!entry || typeof entry !== 'object') return []
        const raw = entry as Record<string, unknown>
        const phase = String(raw.phase ?? '')
        if (!['spotlight', 'qualification', 'group', 'finals'].includes(phase)) return []

        return [{
            id: cleanText(raw.id, 48) || `result-${index + 1}`,
            phase: phase as ChampionshipPhase,
            label: cleanText(raw.label, 80),
            value: cleanText(raw.value, 500),
            note: cleanText(raw.note, 500),
            updatedAt: cleanText(raw.updatedAt, 40),
        }]
    }).slice(0, 200)
}

const cleanParticipant = (value: unknown, legacyLowerBracket = false): ChampionshipParticipant | null => {
    if (!value || typeof value !== 'object') return null

    const raw = value as Record<string, unknown>
    const handle = cleanText(raw.handle, 24)
    if (!/^[0-9]{1,24}$/.test(handle)) return null

    const skillValue = raw.skill
    const skill = skillValue === null || skillValue === undefined || skillValue === ''
        ? null
        : Number(skillValue)

    const rawBracket = String(raw.finalsBracket ?? '')
    const finalsBracket = legacyLowerBracket && rawBracket === 'lower' ? 'middle' : rawBracket

    return {
        handle,
        displayName: cleanText(raw.displayName, 48),
        groupId: cleanText(raw.groupId, 32),
        finalsBracket: finalsBracket === 'upper' || finalsBracket === 'middle' || finalsBracket === 'lower'
            ? finalsBracket
            : '',
        skill: skill !== null && Number.isFinite(skill) && skill >= 0
            ? Math.min(skill, 100000)
            : null,
        results: cleanResults(raw.results),
        qualificationScores: Array.isArray(raw.qualificationScores)
            ? raw.qualificationScores.flatMap((entry) => {
                if (!entry || typeof entry !== 'object') return []
                const score = entry as Record<string, unknown>
                const count = (key: string) => {
                    const n = Number(score[key] ?? 0)
                    return Number.isFinite(n) ? Math.max(0, Math.min(1000000, Math.floor(n))) : 0
                }
                const pp = Number(score.pp ?? 0)
                return [{
                    chartId: cleanText(score.chartId, 1000),
                    difficulty: cleanText(score.difficulty, 24),
                    noteCount: score.noteCount !== null && score.noteCount !== undefined && score.noteCount !== '' && Number.isSafeInteger(Number(score.noteCount)) && Number(score.noteCount) > 0 ? Number(score.noteCount) : null,
                    pp: Number.isFinite(pp) ? Math.max(0, Math.min(100000, pp)) : 0,
                    great: count('great'),
                    good: count('good'),
                    miss: count('miss'),
                    combo: count('combo'),
                }]
            }).slice(0, 24)
            : [],
    }
}

const cleanGroup = (value: unknown, index: number): ChampionshipGroup | null => {
    if (!value || typeof value !== 'object') return null

    const raw = value as Record<string, unknown>
    const id = cleanText(raw.id, 32) || `group-${index + 1}`

    return {
        id,
        name: cleanText(raw.name, 48) || id,
        set: raw.set === 'B' ? 'B' : 'A',
        period: cleanPeriod(raw.period),
    }
}

export function normalizeChampionshipEdition(value: unknown): ChampionshipEdition | null {
    if (!value || typeof value !== 'object') return null

    const raw = value as Record<string, unknown>
    const rawCode = cleanText(raw.code, 8).toUpperCase()
    const name = cleanText(raw.name, 80)
    const code = editionCodeFromName(name) || rawCode
    const ultimateEdition = /\bULTIMATE\b/i.test(name) || cleanText(raw.theme, 120).toUpperCase() === 'ULTIMATE'

    if (!/^[A-Z][A-Z0-9]{1,7}$/.test(code) || !name) return null

    const periodsRaw = raw.periods && typeof raw.periods === 'object'
        ? raw.periods as Record<string, unknown>
        : {}
    const groupPeriodsRaw = periodsRaw.groups && typeof periodsRaw.groups === 'object'
        ? periodsRaw.groups as Record<string, unknown>
        : {}
    const groupsRaw = Array.isArray(raw.groups) ? raw.groups : []
    const participantsRaw = Array.isArray(raw.participants) ? raw.participants : []
    const finalsRaw = raw.finalsCharts && typeof raw.finalsCharts === 'object'
        ? raw.finalsCharts as Record<string, unknown>
        : {}

    const hasMiddleBracketSchema = Object.prototype.hasOwnProperty.call(finalsRaw, 'middle')
    const standardFinalCharts = cleanFinalCharts(finalsRaw.standard, 6)
    const legacyMiddleCharts = cleanFinalCharts(finalsRaw.lower, 4)
    const rawUpperFinalCharts = cleanFinalCharts(finalsRaw.upper, 4)
    const rawMiddleFinalCharts = hasMiddleBracketSchema
        ? cleanFinalCharts(finalsRaw.middle, 4)
        : Array.from({ length: Math.max(standardFinalCharts.length, legacyMiddleCharts.length) }, (_, index) => {
            const standard = standardFinalCharts[index]
            const legacy = legacyMiddleCharts[index]
            return standard && String(standard.url || '').trim() ? standard : legacy || standard || {
                id: `F${index + 1}`,
                url: '',
                title: '',
                jacketUrl: '',
            }
        })

    const upperUrls = rawUpperFinalCharts.map(chart => String(chart.url || '').trim())
    const middleUrls = rawMiddleFinalCharts.map(chart => String(chart.url || '').trim())
    const hasDistinctMiddleBracket = !ultimateEdition && (
        finalsRaw.middleEnabled === true ||
        (finalsRaw.separateBrackets === true &&
            upperUrls.some(Boolean) &&
            middleUrls.some(Boolean) &&
            upperUrls.some((url, index) => url !== middleUrls[index]))
    )

    const upperFinalCharts = !upperUrls.some(Boolean) && middleUrls.some(Boolean)
        ? rawMiddleFinalCharts
        : rawUpperFinalCharts
    const middleFinalCharts = hasDistinctMiddleBracket ? rawMiddleFinalCharts : upperFinalCharts
    const lowerFinalCharts = !ultimateEdition && hasMiddleBracketSchema
        ? cleanFinalCharts(finalsRaw.lower, 6)
        : []

    const groups = groupsRaw
        .map(cleanGroup)
        .filter((group): group is ChampionshipGroup => group !== null)
        .slice(0, 64)

    const groupPeriods: Record<string, PhasePeriod> = {}
    for (const [key, period] of Object.entries(groupPeriodsRaw)) {
        const cleanKey = cleanText(key, 32)
        if (cleanKey) groupPeriods[cleanKey] = cleanPeriod(period)
    }
    for (const group of groups) {
        const storedPeriod = groupPeriods[group.id] ?? EMPTY_PERIOD()
        const mergedPeriod: PhasePeriod = {
            startsAt: group.period.startsAt || storedPeriod.startsAt,
            endsAt: group.period.endsAt || storedPeriod.endsAt,
        }
        group.period = mergedPeriod
        groupPeriods[group.id] = mergedPeriod
    }

    const participants = participantsRaw
        .map(entry => cleanParticipant(entry, !hasMiddleBracketSchema))
        .filter((participant): participant is ChampionshipParticipant => participant !== null)
        .slice(0, 1000)

    if (ultimateEdition) {
        participants.forEach(participant => { participant.finalsBracket = '' })
    }

    const finalsPeriod = cleanPeriod(periodsRaw.finals) as FinalsPeriod
    const finalsRawPeriod = periodsRaw.finals && typeof periodsRaw.finals === 'object'
        ? periodsRaw.finals as Record<string, unknown>
        : {}
    const hasMiddleBracketPeriodSchema = Object.prototype.hasOwnProperty.call(finalsRawPeriod, 'middleBracket')
    const hasCurrentFinalsSchema = hasMiddleBracketSchema || Object.prototype.hasOwnProperty.call(finalsRaw, 'middleEnabled')
    const hasSeparateMiddleBracket = hasMiddleBracketPeriodSchema || finalsRaw.middleEnabled === true || finalsRaw.separateBrackets === true
    const legacyMiddlePeriod = hasMiddleBracketPeriodSchema
        ? finalsRawPeriod.middleBracket
        : !hasCurrentFinalsSchema && hasSeparateMiddleBracket ? finalsRawPeriod.lowerBracket : null

    if (legacyMiddlePeriod && typeof legacyMiddlePeriod === 'object') {
        finalsPeriod.middleBracket = cleanPeriod(legacyMiddlePeriod)
    } else {
        finalsPeriod.middleBracket = EMPTY_PERIOD()
    }

    if (finalsRawPeriod.lowerBracket && typeof finalsRawPeriod.lowerBracket === 'object' && (hasMiddleBracketPeriodSchema || hasCurrentFinalsSchema || !hasSeparateMiddleBracket)) {
        finalsPeriod.lowerBracket = cleanPeriod(finalsRawPeriod.lowerBracket)
    } else {
        finalsPeriod.lowerBracket = EMPTY_PERIOD()
    }

    if (!finalsPeriod.endsAt && finalsPeriod.startsAt) {
        const start = Date.parse(finalsPeriod.startsAt)
        if (Number.isFinite(start)) finalsPeriod.endsAt = new Date(start + 30 * 60_000).toISOString()
    }

    for (const period of [finalsPeriod.middleBracket, finalsPeriod.lowerBracket]) {
        if (period?.startsAt && !period.endsAt) {
            const start = Date.parse(period.startsAt)
            if (Number.isFinite(start)) period.endsAt = new Date(start + 30 * 60_000).toISOString()
        }
    }

    if (!hasDistinctMiddleBracket) delete finalsPeriod.middleBracket

    const previousStarts = (hasDistinctMiddleBracket
        ? [finalsPeriod.startsAt, finalsPeriod.middleBracket?.startsAt]
        : [finalsPeriod.startsAt])
        .map(value => Date.parse(value || ''))
        .filter(Number.isFinite)

    if (previousStarts.length) {
        const earliestLowerStart = Math.max(...previousStarts) + 30 * 60_000
        const currentLowerStart = Date.parse(finalsPeriod.lowerBracket?.startsAt || '')
        if (!Number.isFinite(currentLowerStart) || currentLowerStart < earliestLowerStart) {
            const currentLowerEnd = Date.parse(finalsPeriod.lowerBracket?.endsAt || '')
            const duration = Number.isFinite(currentLowerStart) && Number.isFinite(currentLowerEnd) && currentLowerEnd > currentLowerStart
                ? currentLowerEnd - currentLowerStart
                : 30 * 60_000
            finalsPeriod.lowerBracket.startsAt = new Date(earliestLowerStart).toISOString()
            finalsPeriod.lowerBracket.endsAt = new Date(earliestLowerStart + duration).toISOString()
        }
    }

    if (ultimateEdition) {
        delete finalsPeriod.middleBracket
        delete finalsPeriod.lowerBracket
    }

    const chartVisibilityRaw = raw.chartVisibility && typeof raw.chartVisibility === 'object'
        ? raw.chartVisibility as Record<string, unknown>
        : null

    const createdAt = cleanText(raw.createdAt, 40) || new Date().toISOString()
    const updatedAt = cleanText(raw.updatedAt, 40) || createdAt

    return {
        code,
        name,
        theme: cleanText(raw.theme, 120),
        active: raw.active !== false,
        createdAt,
        updatedAt,
        periods: {
            spotlight: cleanPeriod(periodsRaw.spotlight),
            qualification: cleanPeriod(periodsRaw.qualification),
            groupPhase: cleanPeriod(periodsRaw.groupPhase),
            groups: groupPeriods,
            finals: finalsPeriod,
        },
        qualification: cleanSets(raw.qualification, 6, 2),
        groupStage: cleanSets(raw.groupStage, 6, 0),
        finalsCharts: {
            separateBrackets: hasDistinctMiddleBracket,
            middleEnabled: hasDistinctMiddleBracket,
            standard: ultimateEdition ? standardFinalCharts : [],
            upper: ultimateEdition ? [] : upperFinalCharts,
            middle: ultimateEdition ? [] : middleFinalCharts,
            lower: lowerFinalCharts,
        },
        groups,
        participants,
        ...(chartVisibilityRaw ? {
            chartVisibility: {
                qualification: chartVisibilityRaw.qualification === true,
                groupStage: chartVisibilityRaw.groupStage === true,
                finals: chartVisibilityRaw.finals === true,
            },
        } : {}),
    }
}

export function normalizeChampionshipStore(value: unknown): ChampionshipStore {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}
    const editionsRaw = Array.isArray(raw.editions) ? raw.editions : []
    const editions: ChampionshipEdition[] = []
    const codes = new Set<string>()

    for (const entry of editionsRaw) {
        const edition = normalizeChampionshipEdition(entry)
        if (!edition || codes.has(edition.code)) continue
        codes.add(edition.code)
        editions.push(edition)
    }

    return {
        version: 1,
        updatedAt: cleanText(raw.updatedAt, 40) || new Date(0).toISOString(),
        editions: editions.slice(0, 100),
    }
}

export function editionCodeFromName(name: string): string | null {
    const match = /^(WINTER|SPRING|SUMMER|FALL|AUTUMN|ULTIMATE)\s+(20\d{2})$/i.exec(name.trim())
    if (!match) return null

    const prefix: Record<string, string> = {
        WINTER: 'W',
        SPRING: 'P',
        SUMMER: 'S',
        ULTIMATE: 'U',
        FALL: 'F',
        AUTUMN: 'F',
    }

    return `${prefix[match[1]!.toUpperCase()]}${match[2]!.slice(-2)}`
}

export function editionNameFromCode(code: string): string {
    const match = /^([WPSFU])(\d{2})$/i.exec(code.trim())
    if (!match) return code.trim().toUpperCase()

    const name: Record<string, string> = {
        W: 'WINTER',
        P: 'SPRING',
        S: 'SUMMER',
        F: 'FALL',
        U: 'ULTIMATE',
    }

    return `${name[match[1]!.toUpperCase()]} 20${match[2]}`
}

export class Championship extends DurableObject<Env> {
    private readonly state: DurableObjectState
    private readonly communityBucket?: R2Bucket
    private initialization: Promise<ChampionshipStore> | null = null
    private writeQueue: Promise<void> = Promise.resolve()

    constructor(ctx: DurableObjectState, env: Env) {
        super(ctx, env)
        this.state = ctx
        this.communityBucket = env.COMMUNITY_BUCKET
    }

    private async loadStore(): Promise<ChampionshipStore> {
        if (this.initialization) return this.initialization

        this.initialization = (async () => {
            const stored = await this.state.storage.get<ChampionshipStore>('store')
            if (stored) return normalizeChampionshipStore(stored)

            const store = normalizeChampionshipStore(null)
            await this.state.storage.put('store', store)
            return store
        })()

        try {
            return await this.initialization
        } catch (error) {
            this.initialization = null
            throw error
        }
    }

    async getStore(): Promise<ChampionshipStore> {
        return this.loadStore()
    }

    async clearStore(): Promise<void> {
        await this.state.storage.delete('store')
        if (await this.state.storage.get('store') !== undefined) throw new Error('Legacy Durable Object Championship data could not be deleted.')
        this.initialization = null
    }

    async putCommunityStore(value: unknown, _baseUpdatedAt = ''): Promise<ChampionshipStore> {
        const bucket = this.communityBucket
        if (!bucket) throw new Error('COMMUNITY_BUCKET is not configured.')

        const store = normalizeChampionshipStore(value)
        const operation = this.writeQueue.then(async () => {
            const currentObject = await bucket.get(CHAMPIONSHIP_STORE_KEY)
            let current = normalizeChampionshipStore(null)
            if (currentObject) {
                try { current = normalizeChampionshipStore(await currentObject.json<unknown>()) } catch { /* unreadable: treat as empty */ }
            }
            const now = new Date().toISOString()
            const before = new Map(current.editions.map(edition => [edition.code, JSON.stringify({ ...edition, updatedAt: '' })]))
            for (const edition of store.editions) {
                const previous = before.get(edition.code)
                if (previous === undefined || previous !== JSON.stringify({ ...edition, updatedAt: '' })) edition.updatedAt = now
            }
            store.updatedAt = now

            await bucket.put(CHAMPIONSHIP_STORE_KEY, JSON.stringify(store), {
                httpMetadata: { contentType: 'application/json' },
            })
            const object = await bucket.get(CHAMPIONSHIP_STORE_KEY)
            if (!object) throw new Error('Championship save could not be verified in community storage.')
            const verified = normalizeChampionshipStore(await object.json<unknown>())
            if (verified.updatedAt !== store.updatedAt || JSON.stringify(verified.editions) !== JSON.stringify(store.editions)) {
                throw new Error('Championship save verification did not match the submitted data.')
            }
            return verified
        })

        this.writeQueue = operation.then(() => undefined, () => undefined)
        return operation
    }

    async removeCommunityQualificationChart(
        editionCode: string,
        set: 'A' | 'B',
        index: number,
    ): Promise<ChampionshipStore> {
        const bucket = this.communityBucket
        if (!bucket) throw new Error('COMMUNITY_BUCKET is not configured.')
        if (!Number.isInteger(index) || index < 0 || index >= 6) {
            throw new Error('Invalid qualification chart slot.')
        }

        const operation = this.writeQueue.then(async () => {
            const object = await bucket.get(CHAMPIONSHIP_STORE_KEY)
            if (!object) throw new Error('Championship data was not found in community storage.')

            const store = normalizeChampionshipStore(await object.json<unknown>())
            const edition = store.editions.find((entry) => entry.code === editionCode)
            if (!edition) throw new Error('Championship edition was not found.')

            const charts = edition.qualification[set]
            while (charts.length <= index) {
                charts.push({
                    id: `chart-${set}-${charts.length + 1}`,
                    url: '',
                    title: '',
                    jacketUrl: '',
                })
            }

            const existing = charts[index]!
            charts[index] = {
                id: existing.id || `chart-${set}-${index + 1}`,
                url: '',
                title: '',
                jacketUrl: '',
                artists: '',
                author: '',
                difficulty: '',
                rating: null,
                description: '',
                noteCount: null,
                previewUrl: '',
                alternateUrls: [],
                alternateCharts: [],
            }
            store.updatedAt = new Date().toISOString()
            edition.updatedAt = store.updatedAt

            await bucket.put(CHAMPIONSHIP_STORE_KEY, JSON.stringify(store), {
                httpMetadata: { contentType: 'application/json' },
            })

            const verifiedObject = await bucket.get(CHAMPIONSHIP_STORE_KEY)
            if (!verifiedObject) throw new Error('Qualification chart removal could not be verified in community storage.')
            const verified = normalizeChampionshipStore(await verifiedObject.json<unknown>())
            const verifiedEdition = verified.editions.find((entry) => entry.code === editionCode)
            const verifiedChart = verifiedEdition?.qualification[set][index]
            const hasAlternate = Boolean(
                verifiedChart?.alternateUrls?.some(Boolean) ||
                verifiedChart?.alternateCharts?.some((chart) => Boolean(chart.url || chart.title)),
            )
            if (verified.updatedAt !== store.updatedAt || !verifiedChart || verifiedChart.url || verifiedChart.title || hasAlternate) {
                throw new Error('Qualification chart removal did not match the stored data.')
            }
            return verified
        })

        this.writeQueue = operation.then(() => undefined, () => undefined)
        return operation
    }

    async putStore(value: unknown): Promise<ChampionshipStore> {
        const store = normalizeChampionshipStore(value)
        store.updatedAt = new Date().toISOString()

        const operation = this.writeQueue.then(async () => {
            await this.loadStore()
            await this.state.storage.put('store', store)
            if (this.communityBucket) {
                await this.communityBucket.put(CHAMPIONSHIP_STORE_KEY, JSON.stringify(store), {
                    httpMetadata: { contentType: 'application/json' },
                }).catch(() => {})
            }
        })
        this.writeQueue = operation.catch(() => {})
        await operation
        return store
    }
}

const championshipObject = (env: Env) =>
    env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main'))

const CHAMPIONSHIP_MIGRATION_KEY = 'championship/storage-migration-v1.json'
const CHAMPIONSHIP_BACKUP_KEY = 'championship/editions.before-r2-migration.json'

async function migrateChampionshipToCommunityBucket(env: Env): Promise<void> {
    const bucket = env.COMMUNITY_BUCKET
    if (!bucket) throw new Error('COMMUNITY_BUCKET is not configured.')

    const marker = await bucket.get(CHAMPIONSHIP_MIGRATION_KEY)
    if (marker) return

    const [existingObject, durableStore] = await Promise.all([
        bucket.get(CHAMPIONSHIP_STORE_KEY),
        championshipObject(env).getStore().catch(() => null),
    ])

    let existingRaw = ''
    let existingStore = normalizeChampionshipStore(null)
    if (existingObject) {
        existingRaw = await existingObject.text()
        try {
            existingStore = normalizeChampionshipStore(JSON.parse(existingRaw))
        } catch {
            existingStore = normalizeChampionshipStore(null)
        }
    }

    const durableHasData = !!durableStore && durableStore.editions.length > 0
    const existingHasData = existingStore.editions.length > 0
    const durableTime = Date.parse(durableStore?.updatedAt || '') || 0
    const existingTime = Date.parse(existingStore.updatedAt || '') || 0
    const useDurableStore = durableHasData && (!existingHasData || durableTime >= existingTime)
    const migrated = useDurableStore ? durableStore! : existingStore

    if (useDurableStore && existingRaw) {
        const backup = await bucket.get(CHAMPIONSHIP_BACKUP_KEY)
        if (!backup) {
            await bucket.put(CHAMPIONSHIP_BACKUP_KEY, existingRaw, {
                httpMetadata: { contentType: 'application/json' },
            })
        }
    }

    await bucket.put(CHAMPIONSHIP_STORE_KEY, JSON.stringify(migrated), {
        httpMetadata: { contentType: 'application/json' },
    })
    await bucket.put(CHAMPIONSHIP_MIGRATION_KEY, JSON.stringify({
        version: 1,
        source: useDurableStore ? 'durable-objects' : 'existing-r2-or-empty',
        completedAt: new Date().toISOString(),
    }), {
        httpMetadata: { contentType: 'application/json' },
    })
}

const sheetsEnabled = (env: Env): boolean => {
    if (!env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !(env.GOOGLE_SERVICE_ACCOUNT_KEY || env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY)) {
        throw new Error('Google Sheets is the Championship source of truth. Configure GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY in the Worker before using Championship.')
    }
    return true
}
const cellJson = <T>(value: string | undefined, fallback: T): T => { try { return value ? JSON.parse(value) as T : fallback } catch { return fallback } }
const cellNumber = (value: string | undefined): number | null => { if (!value?.trim()) return null; const n = Number(value); return Number.isFinite(n) ? n : null }

const cellJson = <T>(value:string|undefined,fallback:T):T=>{try{return value?JSON.parse(value) as T:fallback}catch{return fallback}}
const cellNumber = (value:string|undefined):number|null=>{if(!value?.trim())return null;const n=Number(value);return Number.isFinite(n)?n:null}

const SECTION_HEADERS = {
    charts:['Phase','Set','Bracket','Slot','ID','Title','URL','Jacket URL','Jacket Preview','Artists','Author','Difficulty','Rating','Description','Note Count','Preview URL','Alternate URLs JSON','Alternate Charts JSON'],
    groups:['Group ID','Name','Set','Starts At','Ends At'],
    participants:['Handle','Display Name','Group ID','Skill','Finals Bracket'],
    results:['Handle','Result ID','Phase','Label','Value','Note','Updated At'],
    scores:['Handle','Chart ID','Difficulty','Note Count','PP','Great','Good','Miss','Combo'],
} as const

function editionSheetRows(edition:ChampionshipEdition):(string|number|boolean)[][]{
    const rows:(string|number|boolean)[][]=[
        ['XX! CHAMPIONSHIP',edition.name,edition.code],
        [],
        ['EDITION','Code','Name','Theme','Active','Created At','Updated At','Periods JSON','Qualification Enabled','Group Stage Enabled','Finals Settings JSON','Chart Visibility JSON'],
        ['EDITION',edition.code,edition.name,edition.theme,edition.active,edition.createdAt,edition.updatedAt,JSON.stringify(edition.periods),edition.qualification.enabled,edition.groupStage.enabled,JSON.stringify({separateBrackets:edition.finalsCharts.separateBrackets,middleEnabled:edition.finalsCharts.middleEnabled}),edition.chartVisibility?JSON.stringify(edition.chartVisibility):''],
        [],
        ['CHARTS'],
        [...SECTION_HEADERS.charts],
    ]
    const addCharts=(phase:string,set:string,bracket:string,list:ChampionshipChart[])=>list.forEach((chart,index)=>{
        const row=rows.length+1
        rows.push([phase,set,bracket,index+1,chart.id,chart.title,chart.url,chart.jacketUrl,chart.jacketUrl?'=IF(H'+row+'="","",IMAGE(H'+row+'))':'',chart.artists||'',chart.author||'',chart.difficulty||'',chart.rating??'',chart.description||'',chart.noteCount??'',chart.previewUrl||'',JSON.stringify(chart.alternateUrls||[]),JSON.stringify(chart.alternateCharts||[])])
    })
    addCharts('qualification','A','',edition.qualification.A);addCharts('qualification','B','',edition.qualification.B)
    addCharts('group','A','',edition.groupStage.A);addCharts('group','B','',edition.groupStage.B)
    addCharts('finals','','standard',edition.finalsCharts.standard);addCharts('finals','','upper',edition.finalsCharts.upper)
    addCharts('finals','','middle',edition.finalsCharts.middle);addCharts('finals','','lower',edition.finalsCharts.lower)
    rows.push([],['GROUPS'],[...SECTION_HEADERS.groups])
    for(const group of edition.groups) rows.push([group.id,group.name,group.set,group.period.startsAt,group.period.endsAt])
    rows.push([],['PARTICIPANTS'],[...SECTION_HEADERS.participants])
    for(const participant of edition.participants) rows.push([participant.handle,participant.displayName,participant.groupId,participant.skill??'',participant.finalsBracket])
    rows.push([],['RESULTS'],[...SECTION_HEADERS.results])
    for(const participant of edition.participants) for(const result of participant.results) rows.push([participant.handle,result.id,result.phase,result.label,result.value,result.note,result.updatedAt])
    rows.push([],['QUALIFICATION SCORES'],[...SECTION_HEADERS.scores])
    for(const participant of edition.participants) for(const score of participant.qualificationScores) rows.push([participant.handle,score.chartId,score.difficulty||'',score.noteCount??'',score.pp,score.great,score.good,score.miss,score.combo])
    return rows
}

function sectionRows(rows:string[][],name:string):string[][]{
    const marker=rows.findIndex(row=>row[0]===name)
    if(marker<0)return []
    let end=rows.findIndex((row,index)=>index>marker&&['CHARTS','GROUPS','PARTICIPANTS','RESULTS','QUALIFICATION SCORES'].includes(row[0]||''))
    if(end<0)end=rows.length
    return rows.slice(marker+2,end)
}

function readEditionSheet(code:string,rows:string[][]):ChampionshipEdition|null{
    const meta=rows.find(row=>row[0]==='EDITION'&&row[1]===code)
    if(!meta)return null
    const rawCharts=sectionRows(rows,'CHARTS')
    const edition:any={
        code,name:meta[2]||'',theme:meta[3]||'',active:!['false','0','no'].includes((meta[4]||'true').toLowerCase()),
        createdAt:meta[5]||'',updatedAt:meta[6]||'',periods:cellJson(meta[7],{}),
        qualification:{enabled:!['false','0','no'].includes((meta[8]||'false').toLowerCase()),A:[],B:[]},
        groupStage:{enabled:!['false','0','no'].includes((meta[9]||'false').toLowerCase()),A:[],B:[]},
        finalsCharts:{...cellJson(meta[10],{separateBrackets:false,middleEnabled:false}),standard:[],upper:[],middle:[],lower:[]},
        groups:[],participants:[],chartVisibility:cellJson(meta[11],null),
    }
    for(const row of rawCharts){
        const chart:ChampionshipChart={id:row[4]||'',title:row[5]||'',url:row[6]||'',jacketUrl:row[7]||'',artists:row[9]||'',author:row[10]||'',difficulty:row[11]||'',rating:cellNumber(row[12]),description:row[13]||'',noteCount:cellNumber(row[14]),previewUrl:row[15]||'',alternateUrls:cellJson(row[16],[]),alternateCharts:cellJson(row[17],[])}
        const phase=row[0]
        if(phase==='qualification'||phase==='group') (phase==='qualification'?edition.qualification:edition.groupStage)[row[1]==='B'?'B':'A'].push({...chart,__slot:Number(row[3])||0})
        else if(phase==='finals'&&['standard','upper','middle','lower'].includes(row[2])) edition.finalsCharts[row[2]].push({...chart,__slot:Number(row[3])||0})
    }
    for(const list of [edition.qualification.A,edition.qualification.B,edition.groupStage.A,edition.groupStage.B,edition.finalsCharts.standard,edition.finalsCharts.upper,edition.finalsCharts.middle,edition.finalsCharts.lower]){
        list.sort((a:any,b:any)=>(a.__slot||0)-(b.__slot||0))
        for(const chart of list)delete chart.__slot
    }
    for(const row of sectionRows(rows,'GROUPS'))if(row[0])edition.groups.push({id:row[0],name:row[1]||row[0],set:row[2]==='B'?'B':'A',period:{startsAt:row[3]||'',endsAt:row[4]||''}})
    const participants=new Map<string,any>()
    for(const row of sectionRows(rows,'PARTICIPANTS'))if(row[0]){
        const participant={handle:row[0],displayName:row[1]||'',groupId:row[2]||'',skill:cellNumber(row[3]),finalsBracket:row[4]||'',results:[],qualificationScores:[]}
        edition.participants.push(participant);participants.set(row[0],participant)
    }
    for(const row of sectionRows(rows,'RESULTS')){const p=participants.get(row[0]||'');if(p)p.results.push({id:row[1]||'',phase:row[2]||'',label:row[3]||'',value:row[4]||'',note:row[5]||'',updatedAt:row[6]||''})}
    for(const row of sectionRows(rows,'QUALIFICATION SCORES')){const p=participants.get(row[0]||'');if(p)p.qualificationScores.push({chartId:row[1]||'',difficulty:row[2]||'',noteCount:cellNumber(row[3]),pp:Number(row[4]||0),great:Number(row[5]||0),good:Number(row[6]||0),miss:Number(row[7]||0),combo:Number(row[8]||0)})}
    return normalizeChampionshipStore({editions:[edition]}).editions[0]||null
}

async function sheetStoreFingerprint(store:ChampionshipStore):Promise<string>{
    const value=JSON.stringify({...store,updatedAt:''})
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))
    return 'sheets:'+Array.from(digest,byte=>byte.toString(16).padStart(2,'0')).join('')
}

async function readLegacyChampionshipSheetStore(env: Env): Promise<ChampionshipStore> {
    await ensureChampionshipSheets(env)
    const tabs = await readChampionshipSheetTabs(env, [
        'Editions', 'Charts', 'Groups', 'Participants', 'Results', 'Qualification Scores',
    ])
    const er = tabs.Editions ?? []
    const cr = tabs.Charts ?? []
    const gr = tabs.Groups ?? []
    const pr = tabs.Participants ?? []
    const rr = tabs.Results ?? []
    const sr = tabs['Qualification Scores'] ?? []
    const editions = new Map<string,any>()
    for (const row of er.slice(1)) {
        const code = (row[0] || '').trim()
        if (!code) continue
        editions.set(code,{
            code,name:row[1] || '',theme:row[2] || '',active:!['false','0','no'].includes((row[3] || 'true').toLowerCase()),
            createdAt:row[4] || '',updatedAt:row[5] || '',periods:cellJson(row[6],{}),
            qualification:{enabled:cellJson<{enabled?:boolean}>(row[7],{}).enabled === true,A:[],B:[]},
            groupStage:{enabled:cellJson<{enabled?:boolean}>(row[8],{}).enabled === true,A:[],B:[]},
            finalsCharts:{...cellJson(row[9],{separateBrackets:false,middleEnabled:false}),standard:[],upper:[],middle:[],lower:[]},
            groups:[],participants:[],chartVisibility:cellJson(row[10],null),
        })
    }
    for (const row of cr.slice(1)) {
        const edition = editions.get(row[0] || '')
        if (!edition) continue
        const chart: ChampionshipChart = {id:row[5] || '',title:row[6] || '',url:row[7] || '',jacketUrl:row[8] || '',artists:row[10] || '',author:row[11] || '',difficulty:row[12] || '',rating:cellNumber(row[13]),description:row[14] || '',noteCount:cellNumber(row[15]),previewUrl:row[16] || '',alternateUrls:cellJson(row[17],[]),alternateCharts:cellJson(row[18],[])}
        const phase = row[1]
        if (phase === 'qualification' || phase === 'group') (phase === 'qualification' ? edition.qualification : edition.groupStage)[row[2] === 'B' ? 'B' : 'A'].push({ ...chart, __slot: Number(row[4]) || 0 } as ChampionshipChart & { __slot: number })
        else if (phase === 'finals') {
            const bracket = row[3] as 'standard'|'upper'|'middle'|'lower'
            if (['standard','upper','middle','lower'].includes(bracket)) edition.finalsCharts[bracket].push({ ...chart, __slot: Number(row[4]) || 0 } as ChampionshipChart & { __slot: number })
        }
    }
    for (const edition of editions.values()) {
        for (const list of [edition.qualification.A,edition.qualification.B,edition.groupStage.A,edition.groupStage.B,edition.finalsCharts.standard,edition.finalsCharts.upper,edition.finalsCharts.middle,edition.finalsCharts.lower]) {
            list.sort((a: any,b: any) => (a.__slot || 0) - (b.__slot || 0))
            for (const chart of list) delete (chart as any).__slot
        }
    }
    for (const row of gr.slice(1)) {
        const edition = editions.get(row[0] || '')
        if (edition && row[1]) edition.groups.push({id:row[1],name:row[2] || row[1],set:row[3] === 'B' ? 'B' : 'A',period:{startsAt:row[4] || '',endsAt:row[5] || ''}})
    }
    const participantMap = new Map<string,any>()
    for (const row of pr.slice(1)) {
        const edition = editions.get(row[0] || '')
        if (!edition || !row[1]) continue
        const participant = {handle:row[1],displayName:row[2] || '',groupId:row[3] || '',skill:cellNumber(row[4]),finalsBracket:row[5] || '',results:[],qualificationScores:[]}
        edition.participants.push(participant)
        participantMap.set(row[0]+':'+row[1],participant)
    }
    for (const row of rr.slice(1)) {
        const p = participantMap.get((row[0] || '')+':'+(row[1] || ''))
        if (p) p.results.push({id:row[2] || '',phase:row[3] || '',label:row[4] || '',value:row[5] || '',note:row[6] || '',updatedAt:row[7] || ''})
    }
    for (const row of sr.slice(1)) {
        const p = participantMap.get((row[0] || '')+':'+(row[1] || ''))
        if (p) p.qualificationScores.push({chartId:row[2] || '',difficulty:row[3] || '',noteCount:cellNumber(row[4]),pp:Number(row[5] || 0),great:Number(row[6] || 0),good:Number(row[7] || 0),miss:Number(row[8] || 0),combo:Number(row[9] || 0)})
    }
    const store = normalizeChampionshipStore({updatedAt:'',editions:[...editions.values()]})
    store.updatedAt = await sheetStoreFingerprint(store)
    return store
}



async function readChampionshipSheetStore(env:Env):Promise<ChampionshipStore>{
    await ensureChampionshipSheets(env)
    const names=await listChampionshipSheetNames(env)
    const legacyNames=['Editions','Charts','Groups','Participants','Results','Qualification Scores']
    if(names.includes('Editions')){
        const legacyRows=await readChampionshipSheetTab(env,'Editions')
        if(legacyRows.length>1){
            const legacy=await readLegacyChampionshipSheetStore(env)
            const saved=await writeChampionshipSheetStore(env,legacy)
            await setChampionshipSystemValue(env,'Championship Migrated','TRUE')
            await championshipObject(env).clearStore()
            if(env.COMMUNITY_BUCKET){
                await Promise.all([env.COMMUNITY_BUCKET.delete(CHAMPIONSHIP_STORE_KEY),env.COMMUNITY_BUCKET.delete(CHAMPIONSHIP_MIGRATION_KEY),env.COMMUNITY_BUCKET.delete(CHAMPIONSHIP_BACKUP_KEY)])
                const remaining=await Promise.all([env.COMMUNITY_BUCKET.get(CHAMPIONSHIP_STORE_KEY),env.COMMUNITY_BUCKET.get(CHAMPIONSHIP_MIGRATION_KEY),env.COMMUNITY_BUCKET.get(CHAMPIONSHIP_BACKUP_KEY)])
                if(remaining.some(Boolean))throw new Error('Legacy Championship copies could not be fully removed from R2.')
            }
            await deleteChampionshipSheetTabs(env,legacyNames)
            return saved
        }
    }
    const codes=names.filter(name=>/^[WPSFU]\d{2}$/.test(name))
    const tabs=await readChampionshipSheetTabs(env,codes)
    const editions=codes.flatMap(code=>{const edition=readEditionSheet(code,tabs[code]||[]);return edition?[edition]:[]})
    const store=normalizeChampionshipStore({editions})
    store.updatedAt=await sheetStoreFingerprint(store)
    return store
}

async function writeChampionshipSheetStore(env:Env,value:unknown):Promise<ChampionshipStore>{
    const store=normalizeChampionshipStore(value)
    const now=new Date().toISOString()
    store.updatedAt=now
    for(const edition of store.editions)edition.updatedAt=now
    const definitions=store.editions.map(edition=>({code:edition.code,name:edition.name}))
    await ensureEditionSheets(env,definitions)
    const output:Record<string,(string|number|boolean)[][]>={}
    for(const edition of store.editions)output[edition.code]=editionSheetRows(edition)
    if(Object.keys(output).length)await replaceChampionshipSheetTabs(env,output)
    const names=await listChampionshipSheetNames(env)
    const activeCodes=new Set(store.editions.map(edition=>edition.code))
    await deleteChampionshipSheetTabs(env,names.filter(name=>/^[WPSFU]\d{2}$/.test(name)&&!activeCodes.has(name)))
    const verified=await readChampionshipSheetStoreNoLegacy(env)
    if(JSON.stringify({...verified,updatedAt:''})!==JSON.stringify({...store,updatedAt:''}))throw new Error('Google Sheets save verification failed: stored data differs.')
    return verified
}

async function readChampionshipSheetStoreNoLegacy(env:Env):Promise<ChampionshipStore>{
    const names=await listChampionshipSheetNames(env)
    const codes=names.filter(name=>/^[WPSFU]\d{2}$/.test(name))
    const tabs=await readChampionshipSheetTabs(env,codes)
    const editions=codes.flatMap(code=>{const edition=readEditionSheet(code,tabs[code]||[]);return edition?[edition]:[]})
    const store=normalizeChampionshipStore({editions})
    store.updatedAt=await sheetStoreFingerprint(store)
    return store
}

async function migrateChampionshipToSheets(env:Env):Promise<ChampionshipStore>{
    const bucket=env.COMMUNITY_BUCKET
    if(!bucket)throw new Error('COMMUNITY_BUCKET is required for the initial Championship migration.')
    await migrateChampionshipToCommunityBucket(env)
    const object=await bucket.get(CHAMPIONSHIP_STORE_KEY)
    const source=object?normalizeChampionshipStore(await object.json<unknown>()):normalizeChampionshipStore(null)
    const saved=await writeChampionshipSheetStore(env,source)
    await setChampionshipSystemValue(env,'Championship Migrated','TRUE')
    const userRows=await readChampionshipSheetTab(env,'User')
    const systemStart=userRows.findIndex(row=>row[0]==='SYSTEM')
    const usersStart=userRows.findIndex(row=>row[0]==='USERS')
    const marker=userRows.slice(systemStart+2,usersStart>systemStart?usersStart:undefined).some(row=>row[0]==='Championship Migrated'&&String(row[1]).toLowerCase()==='true')
    if(!marker)throw new Error('Championship migration marker could not be verified. Legacy data was retained.')
    await championshipObject(env).clearStore()
    await Promise.all([bucket.delete(CHAMPIONSHIP_STORE_KEY),bucket.delete(CHAMPIONSHIP_MIGRATION_KEY),bucket.delete(CHAMPIONSHIP_BACKUP_KEY)])
    const remaining=await Promise.all([bucket.get(CHAMPIONSHIP_STORE_KEY),bucket.get(CHAMPIONSHIP_MIGRATION_KEY),bucket.get(CHAMPIONSHIP_BACKUP_KEY)])
    if(remaining.some(Boolean))throw new Error('Championship migration completed in Sheets, but legacy R2 data could not be fully deleted.')
    return saved
}

async function loadChampionshipStore(env:Env):Promise<ChampionshipStore>{
    sheetsEnabled(env)
    await ensureChampionshipSheets(env)
    const names=await listChampionshipSheetNames(env)
    const legacyExists=names.includes('Editions')&&(await readChampionshipSheetTab(env,'Editions')).length>1
    const editionExists=names.some(name=>/^[WPSFU]\d{2}$/.test(name))
    if(legacyExists||editionExists)return readChampionshipSheetStore(env)
    const userRows=await readChampionshipSheetTab(env,'User')
    const systemStart=userRows.findIndex(row=>row[0]==='SYSTEM')
    const usersStart=userRows.findIndex(row=>row[0]==='USERS')
    const migrated=userRows.slice(systemStart+2,usersStart>systemStart?usersStart:undefined).some(row=>row[0]==='Championship Migrated'&&String(row[1]).toLowerCase()==='true')
    return migrated?readChampionshipSheetStore(env):migrateChampionshipToSheets(env)
}

let championshipStoreCache: { value: ChampionshipStore; expiresAt: number } | null = null
let championshipStorePending: Promise<ChampionshipStore> | null = null

export async function readChampionshipStore(env: Env): Promise<ChampionshipStore> {
    if (championshipStoreCache && Date.now() < championshipStoreCache.expiresAt) {
        return normalizeChampionshipStore(championshipStoreCache.value)
    }
    if (championshipStorePending) return normalizeChampionshipStore(await championshipStorePending)
    championshipStorePending = loadChampionshipStore(env)
    try {
        const value = await championshipStorePending
        championshipStoreCache = { value, expiresAt: Date.now() + 60_000 }
        return normalizeChampionshipStore(value)
    } finally {
        championshipStorePending = null
    }
}

export async function writeChampionshipStore(env: Env,value: unknown,baseUpdatedAt = ''): Promise<ChampionshipStore> {
    if (sheetsEnabled(env)) {
        await readChampionshipStore(env)
        const saved = await writeChampionshipSheetStore(env,value)
        championshipStoreCache = { value: saved, expiresAt: Date.now() + 60_000 }
        activeEditionNamesCache = null
        return saved
    }
    const bucket = env.COMMUNITY_BUCKET
    if (!bucket) throw new Error('COMMUNITY_BUCKET is not configured.')
    await migrateChampionshipToCommunityBucket(env)
    return championshipObject(env).putCommunityStore(value,baseUpdatedAt)
}

export async function removeChampionshipQualificationChart(env: Env,editionCode: string,set: 'A'|'B',index: number): Promise<ChampionshipStore> {
    if (sheetsEnabled(env)) {
        const store = await readChampionshipStore(env)
        const edition = store.editions.find(entry => entry.code === editionCode)
        if (!edition) throw new Error('Championship edition was not found.')
        if (!Number.isInteger(index) || index < 0 || index >= 6) throw new Error('Invalid qualification chart slot.')
        const charts = edition.qualification[set]
        while (charts.length <= index) charts.push({id:'chart-'+set+'-'+(charts.length+1),url:'',title:'',jacketUrl:''})
        const existing = charts[index]!
        charts[index] = {...existing,id:existing.id || 'chart-'+set+'-'+(index+1),url:'',title:'',jacketUrl:'',artists:'',author:'',difficulty:'',rating:null,description:'',noteCount:null,previewUrl:'',alternateUrls:[],alternateCharts:[]}
        const saved = await writeChampionshipSheetStore(env,store)
        championshipStoreCache = { value: saved, expiresAt: Date.now() + 60_000 }
        activeEditionNamesCache = null
        return saved
    }
    await migrateChampionshipToCommunityBucket(env)
    return championshipObject(env).removeCommunityQualificationChart(editionCode,set,index)
}

let activeEditionNamesCache: { value: string[]; expiresAt: number } | null = null
let activeEditionNamesPending: Promise<string[]> | null = null

export async function readActiveChampionshipEditionNames(env:Env):Promise<string[]>{
    if(activeEditionNamesCache&&Date.now()<activeEditionNamesCache.expiresAt)return [...activeEditionNamesCache.value]
    if(activeEditionNamesPending)return [...await activeEditionNamesPending]
    activeEditionNamesPending=(async()=>{
        sheetsEnabled(env)
        await ensureChampionshipSheets(env)
        const codes=(await listChampionshipSheetNames(env)).filter(name=>/^[WPSFU]\d{2}$/.test(name))
        let names:string[]
        if(!codes.length){
            const store=await readChampionshipStore(env)
            names=store.editions.filter(edition=>edition.active).map(edition=>edition.name)
        }else{
            const data=await readChampionshipSheetRanges(env,codes.map(tab=>({tab,range:'A4:E4'})))
            names=data.flatMap(rows=>{
                const row=rows[0]||[]
                return row[0]==='EDITION'&&!['false','0','no'].includes(String(row[4]??'true').toLowerCase())&&row[2]?[String(row[2])]:[]
            })
        }
        activeEditionNamesCache={value:names,expiresAt:Date.now()+60_000}
        return names
    })()
    try{return [...await activeEditionNamesPending]}finally{activeEditionNamesPending=null}
}

export async function readChampionshipEditions(env: Env): Promise<ChampionshipEdition[]> {
    return (await readChampionshipStore(env)).editions
}