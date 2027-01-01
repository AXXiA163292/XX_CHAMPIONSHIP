import {qualificationPlay,type QualificationAttempt} from './qualification-replay.ts'
import * as userDirectory from './users.ts'
import {LiveRoom} from './live-room.ts'
import type {RoundReplay} from './live-replays.ts'
import {persistRoundReplay} from './live-state.ts'
import {initializeBroadcast,readBroadcast,changeBroadcast,type BroadcastState,type BroadcastCommand} from './live-state.ts'
import { DurableObject } from 'cloudflare:workers'
import type { Env } from './types.ts'
import { ensureChampionshipSheets, readChampionshipSheetTabs, readChampionshipSheetRanges, replaceChampionshipSheetTabs, listChampionshipSheetNames, deleteChampionshipSheetTabs } from './google-sheets.ts'

const textColumns = ['id','group','endedAtUTC','label','kind','mode','chartId','song','difficulty','handle','player','grade','levelUrl'] as const
const numberColumns = ['rating','constant','noteCount','perfect','great','good','miss','combo','points'] as const
// Keep existing round columns in place for sheets created before jacket snapshots.
const columns = [...textColumns,...numberColumns,'jacketUrl','rewindOf','rewindApplied'] as const
export type ChampionshipPlay = { jacketUrl: string; rewindOf: string; rewindApplied: string } & Record<typeof textColumns[number],string> & Record<typeof numberColumns[number],number>

function cleanPlay(value: unknown): ChampionshipPlay[] {
    if (!value || typeof value !== 'object') return []
    const row = value as Record<string,unknown>
    const play = {} as ChampionshipPlay
    play.rewindOf = cleanText(row.rewindOf,64)
    play.rewindApplied = cleanText(row.rewindApplied,3)
    play.jacketUrl = cleanText(row.jacketUrl,2048)
    for (const key of textColumns) play[key] = cleanText(row[key], key === 'levelUrl' ? 2048 : 256)
    for (const key of numberColumns) {
        const n = Number(row[key])
        play[key] = Number.isFinite(n) && n >= 0 ? n : 0
    }
    return play.id && play.group && /^\d+$/.test(play.handle) ? [play] : []
}

type QualificationScore = ChampionshipParticipant['qualificationScores'][number]

function bestByChart(scores: QualificationScore[]) {
    const best = new Map<string, QualificationScore>()
    for (const score of scores) {
        const previous = best.get(score.chartId)
        if (score.chartId && (!previous || score.pp > previous.pp)) best.set(score.chartId, score)
    }
    return best
}

function qualificationTotal(scores: QualificationScore[]) {
    return scores.map(s => s.pp).sort((a,b) => b-a).slice(0,6)
        .reduce((total,points,index) => total + points * 0.6 ** index,0)
}

export function qualificationView(edition: ChampionshipEdition, viewer: string, admin: boolean, ended: boolean) {
    const total = (p: ChampionshipParticipant) => p.qualificationScores.length
        ? qualificationTotal(p.qualificationScores) : p.skill
    const ordered = ended && !admin
        ? edition.participants.slice().sort((a,b) => (total(b) ?? 0) - (total(a) ?? 0))
        : edition.participants
    const eligible = ordered.filter(p => total(p) != null)
    const entry = edition.entryStandard
    const standard = edition.qualificationStandard
    const counts = ended && !admin ? {
        entries: eligible.filter(p => entry != null && total(p)! >= entry && p.groupId !== 'Wildcard').length,
        qualified: eligible.filter(p => standard != null && total(p)! >= standard).length,
        lower: eligible.filter(p => entry != null && standard != null && total(p)! >= entry && total(p)! < standard).length,
    } : undefined
    const participants = ordered.map(p => {
        if (admin) return p
        const own = !!viewer && viewer === p.handle
        return {
            ...p,
            qualificationStatus: ended && total(p) != null ? (standard != null && total(p)! >= standard ? 'Q' : entry != null && total(p)! >= entry ? 'q' : '') : '',
            skill: own ? total(p) : null,
            qualificationScores: own && !ended ? p.qualificationScores : [],
            results: p.results.filter(r => r.phase !== 'qualification' || (own && ended)),
        }
    })
    return {participants, counts}
}

// Compare against the same revision that passed the Sheets conflict check.
function mergeQualificationResults(draft: ChampionshipStore, current: ChampionshipStore, corrections: string[]) {
    const overrides = new Set(corrections)
    for (const edition of draft.editions) {
        const previous = current.editions.find(e => e.code === edition.code)
        const players = new Map(previous?.participants.map(p => [p.handle,p] as const))
        for (const player of edition.participants) {
            const best = bestByChart(players.get(player.handle)?.qualificationScores ?? [])
            const incoming = bestByChart(player.qualificationScores)
            if (!best.size && !incoming.size) continue
            for (const id of best.keys()) {
                if (overrides.has(JSON.stringify([edition.code,player.handle,id]))) best.delete(id)
            }
            player.qualificationScores = [...bestByChart([...best.values(), ...incoming.values()]).values()]
            player.skill = qualificationTotal(player.qualificationScores)
        }
    }
}

export function recordPlays(edition: ChampionshipEdition, plays: ChampionshipPlay[]) {
    const skills: Record<string,{total:number; best:number}> = {}
    const duplicate = edition.rounds.some(row => row.id === plays[0]?.id)
    if (!duplicate) edition.rounds.push(...plays)
    for (const row of plays) {
        if (row.group !== 'Q') continue
        const period = edition.periods.qualification
        const ended = Date.parse(row.endedAtUTC)
        const pool = edition.qualification
        if (!edition.active || !(Date.parse(period.startsAt) <= ended && ended <= Date.parse(period.endsAt))) continue
        if (![...pool.A,...pool.B].some(c => c.url && c.id === row.chartId)) continue
        if (row.grade !== 'X' && (!['allPerfect','fullCombo','pass','fail'].includes(row.grade) ||
            row.mode !== 'pp' || !Number.isFinite(row.points) || row.points < 0 ||
            ![row.perfect,row.great,row.good,row.miss,row.combo,row.noteCount].every(n=>Number.isSafeInteger(n)&&n>=0) ||
            !row.noteCount || row.combo > row.noteCount || row.perfect+row.great+row.good+row.miss !== row.noteCount)) continue
        let p = edition.participants.find(p => p.handle === row.handle)
        if (!p) {
            if (duplicate || !/^\d{1,24}$/.test(row.handle) || row.grade === 'X') continue
            p = {handle:row.handle,displayName:row.player||row.handle,groupId:'',finalsBracket:'',skill:null,results:[],qualificationScores:[]}
            edition.participants.push(p)
        }
        const scores = p.qualificationScores = [...bestByChart(p.qualificationScores).values()]
        const best = scores.find(score => score.chartId === row.chartId)
        const pp = Math.round(row.points * 10) / 10
        if (!duplicate && row.grade !== 'X' && row.chartId && (!best || pp > best.pp)) {
            const {chartId,difficulty,noteCount,great,good,miss,combo} = row
            const score = {chartId,difficulty,noteCount,great,good,miss,combo,pp}
            if (best) Object.assign(best,score)
            else scores.push(score)
        }
        p.skill = qualificationTotal(scores)
        skills[p.handle] = {total:p.skill,best:scores.find(score => score.chartId === row.chartId)?.pp ?? 0}
    }
    return {duplicate,skills}
}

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
    isPlus?: boolean
    description?: string
    noteCount?: number | null
    previewUrl?: string
}

export type ChampionshipChart = {
    submissionType?: 'spotlight' | 'custom'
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
    isPlus?: boolean
    description?: string
    noteCount?: number | null
    previewUrl?: string
}

export function visibleSpotlightScores(charts:ChampionshipChart[], totals:{id:string;score:number}[], handle:string){
    const scores=new Map(totals.map(row=>[row.id,row.score]))
    const ranked=charts.filter(chart=>scores.has(chart.id)).sort((a,b)=>scores.get(b.id)!-scores.get(a.id)!)
    const winners=new Set(ranked.slice(0,2).map(chart=>chart.id))
    return charts.flatMap(chart=>{
        const winner=winners.has(chart.id)
        const owner=!!handle && [chart,...(chart.alternateCharts||[])].some(c=>
            c.url && Array.from((c.author||'').matchAll(/#([0-9]+)(?![a-zA-Z0-9_])/g)).some(match=>match[1]===handle))
        return winner||owner?[{id:chart.id,score:scores.get(chart.id)??0,winner}]:[]
    })
}

export function spotlightSlots(endsAt:string,now:number,ultimate:boolean,twoSets:boolean){
    return !ultimate && now>=Date.parse(endsAt)+3*86400000+15*60000 ? (twoSets?1:2) : 0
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
    qualificationStandard?: number | null
    entryStandard?: number | null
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
    spotlightSubmissions?: ChampionshipChart[]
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
    rounds: ChampionshipPlay[]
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

    const linkKey = (link:string) => link.replace(/^sonolus:\/\//i,'https://').replace('/sonolus/levels/','/levels/').replace(/\/+$/,'')
    const primary = linkKey(url)
    const seen = new Set([primary])
    const alternateUrls = Array.isArray(raw.alternateUrls)
        ? raw.alternateUrls.map(v => cleanText(v, 1000)).filter(v=>v && linkKey(v)!==primary).slice(0,maxAlternateUrls)
        : []

    const alternateCharts = includeAlternateCharts && Array.isArray(raw.alternateCharts)
        ? raw.alternateCharts.slice(0, 2).flatMap((entry, alternateIndex) => {
            const alternate = cleanChart(entry, alternateIndex, 0, false)
            if(!alternate?.url || seen.has(linkKey(alternate.url)))return []
            seen.add(linkKey(alternate.url))
            return alternate ? [{
                id: alternate.id,
                url: alternate.url,
                title: alternate.title,
                jacketUrl: alternate.jacketUrl,
                artists: alternate.artists,
                author: alternate.author,
                difficulty: alternate.difficulty,
                rating: alternate.rating,
                isPlus: alternate.isPlus,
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
        ...(raw.submissionType==='custom'||raw.submissionType==='spotlight'?{submissionType:raw.submissionType}:{}),
        url,
        title,
        jacketUrl: cleanText(raw.jacketUrl, 1000),
        artists: cleanText(raw.artists, 200),
        author: cleanText(raw.author, 120),
        difficulty: cleanText(raw.difficulty, 24),
        rating,
        ...(typeof raw.isPlus==='boolean'?{isPlus:raw.isPlus}:{}),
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
        qualificationStandard: raw.qualificationStandard == null || String(raw.qualificationStandard).trim() === '' || !Number.isFinite(Number(raw.qualificationStandard)) ? null : Math.max(0, Number(raw.qualificationStandard)),
        entryStandard: raw.entryStandard == null || String(raw.entryStandard).trim() === '' || !Number.isFinite(Number(raw.entryStandard)) ? null : Math.max(0, Number(raw.entryStandard)),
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
        spotlightSubmissions: cleanCharts(raw.spotlightSubmissions, 500, 2).filter(chart=>Boolean(chart.url)),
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
        rounds: Array.isArray(raw.rounds) ? raw.rounds.flatMap(cleanPlay) : [],
        ...(chartVisibilityRaw ? {
            chartVisibility: {
                qualification: chartVisibilityRaw.qualification === true,
                groupStage: chartVisibilityRaw.groupStage === true,
                finals: chartVisibilityRaw.finals === true,
            },
        } : {}),
    }
}


// Draft quotas: groups, Q per group, q, direct qualifiers.
export const QUALIFICATION_QUOTAS = [[3,1,3,0],[3,1,3,1],[3,1,3,2],[4,1,5,0],[4,1,4,1],[4,1,4,2],[5,1,6,0],[4,2,4,0],[4,2,3,1],[4,2,3,2],[4,2,3,3],[5,2,5,0],[5,2,4,1],[5,2,4,2],[5,2,4,3],[6,2,6,0],[5,3,3,0],[5,3,2,1],[5,3,2,2],[5,3,1,3],[5,3,1,4],[6,3,2,0],[6,3,2,1],[6,3,1,2],[6,3,1,3],[6,3,0,4],[7,3,2,0],[6,3,5,0],[6,3,5,1],[6,3,4,2],[6,3,4,3],[6,3,3,4],[6,3,3,5],[7,3,5,0],[7,3,5,1],[7,3,4,2],[7,3,4,3],[7,3,3,4],[7,3,3,5],[6,4,5,0],[6,4,5,1],[6,4,4,2],[6,4,4,3],[6,4,3,4],[6,4,3,5],[6,4,2,6],[6,4,2,7],[7,4,5,0],[7,4,5,1],[7,4,4,2],[7,4,4,3],[7,4,3,4],[7,4,3,5],[7,4,2,6],[7,5,1,0],[7,5,1,1],[7,5,1,2],[7,5,0,3],[7,5,0,4],[7,4,6,5],[7,4,6,6],[7,4,5,7],[7,4,5,8],[8,5,1,0],[8,5,1,1],[8,5,0,2],[8,5,0,3],[8,4,7,4],[8,4,7,5],[8,4,6,6],[8,4,6,7],[8,4,5,8],[9,5,1,0],[9,5,0,1],[9,5,0,2],[9,4,8,3],[9,4,8,4],[9,4,7,5],[9,4,7,6],[9,4,6,7],[9,4,6,8],[10,5,0,0],[10,5,0,1],[10,4,9,2],[10,4,9,3],[10,4,8,4],[10,4,8,5],[10,4,7,6],[10,4,7,7],[10,4,6,8],[11,5,0,0]] as const
export function applyQualificationAssignments(ed: ChampionshipEdition, now = Date.now()): void {
    const end = Date.parse(ed.periods.qualification.endsAt)
    if (!Number.isFinite(end) || now < end || ed.entryStandard == null) return
    const ultimate = /^U\d{2}$/.test(ed.code)
    if (!ultimate && (ed.qualificationStandard == null || ed.entryStandard > ed.qualificationStandard)) return
    const ranked = ed.participants.filter(p => p.qualificationScores.length > 0 || p.skill != null).map(p => {
        if (p.qualificationScores.length) p.skill = p.qualificationScores.map(s => s.pp).sort((a,b)=>b-a).slice(0,6).reduce((sum,pp,i)=>sum+pp*Math.pow(.6,i),0)
        return p
    }).sort((a,b)=>(b.skill??0)-(a.skill??0)||a.handle.localeCompare(b.handle))
    if (ultimate) {
        for (const p of ed.participants) if (p.groupId !== 'Wildcard') p.groupId = ranked.includes(p) && (p.skill??0) >= ed.entryStandard! ? 'X' : ''
        return
    }
    const eligible = ranked.filter(p => (p.skill??0) >= ed.qualificationStandard!).slice(0,99)
    const lower = ranked.filter(p => (p.skill??0) >= ed.entryStandard! && (p.skill??0) < ed.qualificationStandard!).slice(0,39)
    if (eligible.length < 9) return
    const [count,,,direct] = QUALIFICATION_QUOTAS[eligible.length-9]!
    const groupStarted = Date.parse(ed.periods.groupPhase.startsAt)
    if (ed.rounds.some(r => /^[A-K]$/.test(r.group)) || (Number.isFinite(groupStarted) && now >= groupStarted)) return
    for (const p of ed.participants) { p.groupId = ''; p.finalsBracket = '' }
    for (const p of lower) { p.groupId = 'L'; p.finalsBracket = 'lower' }
    eligible.slice(0,direct).forEach(p => { p.groupId = 'X'; p.finalsBracket = 'upper' })
    const ids = Array.from({length:count},(_,i)=>String.fromCharCode(65+i))
    for (const id of ids) if (!ed.groups.some(g=>g.id===id)) ed.groups.push({id,name:'Group '+id,set:'A',period:ed.periods.groups[id]??EMPTY_PERIOD()})
    eligible.slice(direct).forEach((p,i)=>{const block=Math.floor(i/count),slot=i%count;p.groupId=ids[block%2===0?slot:count-1-slot]!;p.finalsBracket=ed.finalsCharts.middleEnabled?'middle':'upper'})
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
        applyQualificationAssignments(edition)
        editions.push(edition)
    }

    return {
        version: 1,
        updatedAt: cleanText(raw.updatedAt, 100) || new Date(0).toISOString(),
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

    private serialize<T>(task: () => Promise<T>): Promise<T> {
        const result = this.writeQueue.then(task)
        this.writeQueue = result.then(() => undefined, () => undefined)
        return result
    }

    async spotlightBallot(code:string, voter:string, ballot?:{id:string;points:number;weight:number}[], admin=false, legacyVoter=''){
        return this.serialize(async()=>{
            const key='spotlight-ballots:'+code
            const ballots=await this.state.storage.get<Record<string,{admin:boolean;votedAt?:number;choices:{id:string;points:number;weight:number}[]}>>(key)||{}
            // Migrate old Discord-keyed ballots to the stable Sonolus identity without double-counting.
            const legacy=legacyVoter!==voter&&legacyVoter?ballots[legacyVoter]:undefined
            if(legacy){if(!ballots[voter])ballots[voter]=legacy;delete ballots[legacyVoter]}
            if(ballot)ballots[voter]={admin,choices:ballot,votedAt:Date.now()}
            if(legacy||ballot)await this.state.storage.put(key,ballots)
            return ballots[voter]?.choices||[]
        })
    }

    async spotlightTotals(code:string){
        const ballots=await this.state.storage.get<Record<string,{admin:boolean;votedAt?:number;choices:{id:string;points:number;weight:number}[]}>>('spotlight-ballots:'+code)||{}
        const admin=new Map<string,number>(),community=new Map<string,number>()
        for(const ballot of Object.values(ballots))for(const choice of ballot.choices){
            const target=ballot.admin?admin:community
            target.set(choice.id,(target.get(choice.id)||0)+choice.points*choice.weight)
        }
        const sum=(m:Map<string,number>)=>Array.from(m.values()).reduce((a,b)=>a+b,0)
        const a=sum(admin),c=sum(community)
        // Allocate whole points while keeping both pools exactly equal.
        const votes=Object.entries(ballots).flatMap(([voter,ballot])=>{
            const ranked=ballot.choices.slice().sort((x,y)=>y.points-x.points)
            return ballot.choices.map(choice=>{
                const units=choice.points*choice.weight
                const scaled=ballot.admin&&a&&c?units*c:units
                const divisor=ballot.admin&&a&&c?a:1
                return {id:choice.id,remainder:scaled%divisor,vote:{
                    voter,admin:ballot.admin,points:choice.points,weight:choice.weight,
                    votedAt:ballot.votedAt,rank:ranked.indexOf(choice)+1,
                    weightedPoints:Math.floor(scaled/divisor)
                }}
            })
        })
        if(a&&c){
            const host=votes.filter(x=>x.vote.admin).sort((x,y)=>y.remainder-x.remainder||x.vote.rank-y.vote.rank)
            const leftover=c-host.reduce((sum,x)=>sum+x.vote.weightedPoints,0)
            for(const x of host.slice(0,leftover))x.vote.weightedPoints++
        }
        return Array.from(new Set([...admin.keys(),...community.keys()])).map(id=>{
            const entries=votes.filter(x=>x.id===id).map(x=>x.vote)
            return {id,votes:entries,score:entries.reduce((sum,v)=>sum+v.weightedPoints,0)}
        }).sort((a,b)=>b.score-a.score)
    }

    // Dedicated named instance of the existing Championship Durable Object.
    async directoryRead(): Promise<userDirectory.UserDirectoryStore> {
        return this.serialize(() => this.directoryLoad())
    }

    private async directoryLoad(): Promise<userDirectory.UserDirectoryStore> {
        const stored = await this.state.storage.get<userDirectory.UserDirectoryStore>('user-directory:v1')
        if (stored) return stored
        throw new Error('User directory storage is missing. Restore the directory from a backup before continuing.')
    }

    async directoryWrite(value: unknown): Promise<userDirectory.UserDirectoryStore> {
        return this.serialize(async () => {
            await this.directoryLoad()
            const store = userDirectory.normalizeUserDirectory(value)
            store.updatedAt = new Date().toISOString()
            await this.state.storage.put('user-directory:v1', store)
            return store
        })
    }

    async directoryEdit(oldHandle:string,value:unknown):Promise<userDirectory.DirectoryUser>{
        return this.serialize(async()=>{
            const store=await this.directoryLoad(),old=store.users.find(u=>u.handle===oldHandle)
            if(!old)throw Error('User no longer exists.')
            const next=userDirectory.normalizeDirectoryUser({...old,...(value as object),createdAt:old.createdAt,updatedAt:new Date().toISOString()})
            if(!next||store.users.some(u=>u.handle!==oldHandle&&(u.handle===next.handle||!!next.discordId&&u.discordId===next.discordId)))throw Error('Handle or Discord UID already exists.')
            const bucket=this.communityBucket
            if(!bucket)throw Error('Profile storage unavailable.')
            const from='personal/'+oldHandle+'/',to='personal/'+next.handle+'/',copied:string[]=[],originals:string[]=[]
            if(from!==to){
                if((await bucket.list({prefix:to,limit:1})).objects.length)throw Error('Target handle already has profile data.')
                try{
                    let cursor:string|undefined
                    do{
                        const page=await bucket.list({prefix:from,cursor,limit:100})
                        for(const entry of page.objects){
                            const object=await bucket.get(entry.key);if(!object)throw Error('Profile changed during migration. Retry.')
                            const key=to+entry.key.slice(from.length)
                            const saved=await bucket.put(key,object.body,{httpMetadata:object.httpMetadata,customMetadata:object.customMetadata,onlyIf:{etagDoesNotMatch:'*'}})
                            if(!saved)throw Error('Target profile changed during migration.')
                            copied.push(key);originals.push(entry.key)
                        }
                        cursor=page.truncated?page.cursor:undefined
                    }while(cursor)
                }catch(error){if(copied.length)await bucket.delete(copied).catch(()=>{});throw error}
            }
            store.users=store.users.map(u=>u.handle===oldHandle?next:u);store.updatedAt=next.updatedAt
            try{await this.state.storage.put('user-directory:v1',store)}catch(error){if(copied.length)await bucket.delete(copied).catch(()=>{});throw error}
            if(originals.length)for(let i=0;i<originals.length;i+=1000)await bucket.delete(originals.slice(i,i+1000))
            return next
        })
    }

    async directoryRegister(provider:'sonolus'|'discord',id:string,name:string,sonolusHandle=''):Promise<userDirectory.DirectoryUser>{
        return this.serialize(async()=>{
            const store=await this.directoryLoad()
            if(!/^[0-9]{1,24}$/.test(id))throw Error('Invalid identity')
            const existing=store.users.find(u=>provider==='discord'?u.discordId===id:u.handle===id)
            if(existing){
                if(provider==='sonolus'&&existing.handle===existing.discordId)throw Error('Discord-only account')
                return existing
            }
            const handle=provider==='discord'&&sonolusHandle?sonolusHandle:id
            if(!/^[0-9]{1,24}$/.test(handle))throw Error('Invalid Sonolus handle')
            if(store.users.length>=5000||store.users.some(u=>u.handle===handle))throw Error('Account unavailable')
            const now=new Date().toISOString()
            const user=userDirectory.normalizeDirectoryUser({handle,displayName:name||id,discordId:provider==='discord'?id:'',rankedMatch:false,createdAt:now,updatedAt:now})
            if(!user)throw Error('Invalid identity')
            store.users.push(user);store.updatedAt=now
            await this.state.storage.put('user-directory:v1',store)
            return user
        })
    }

    // Room start/end signals are stored separately from Sheets and never block gameplay.
    async liveRecordRoundTiming(code:string,group:string,chart:string,roundId:string,startedAt:number,endedAt?:number) {
        if(!code||!group||!chart||!roundId||!Number.isFinite(startedAt))return
        const key='replay-timing:'+JSON.stringify([code,group,chart])
        await this.state.storage.transaction(async tx=>{
            const old=await tx.get<{roundId:string;startedAt:number;endedAt?:number}>(key)
            if(old&&old.startedAt>startedAt)return
            await tx.put(key,{roundId,startedAt,endedAt:endedAt??(old?.roundId===roundId?old.endedAt:undefined)})
        })
    }
    async liveReadRoundTiming(code:string,group:string,chart:string) {
        return this.state.storage.get<{roundId:string;startedAt:number;endedAt?:number}>('replay-timing:'+JSON.stringify([code,group,chart]))
    }
    async liveUltimatePick(chart:ChampionshipChart) {
        if(!/^F[1-6]$/.test(chart.id)||!chart.url)throw Error('Invalid Ultimate pick')
        await this.state.storage.put('ultimate-pick:'+chart.id,chart)
    }
    async liveReadUltimatePick(round:string) {
        return this.state.storage.get<ChampionshipChart>('ultimate-pick:'+round)
    }
    // Broadcast state is temporary. Only the director's activity renews it.
    private async expireLiveBroadcast():Promise<boolean> {
        const storage=this.state.storage
        const state=await storage.get<BroadcastState>('broadcast')
        if(!state)return false
        const saved=await storage.get<number>('test-live-expiry')
        // Existing leases may be newer than the last scene change. Respect those.
        const deadline=saved??(Math.max(state.sceneStartedAt??0,state.timeline.anchorMs??0)+1800000)
        if(Date.now()>=deadline){
            await storage.delete(['broadcast','test-live-expiry'])
            await storage.deleteAlarm()
            this.liveRoom?.notifyRevision(-1)
            this.liveRoom?.close()
            this.liveRoom=undefined
            return true
        }
        if(await storage.getAlarm()!==deadline)await storage.setAlarm(deadline)
        return false
    }
    private async touchLiveBroadcast(){
        const storage=this.state.storage
        const now=Date.now(),expiry=await storage.get<number>('test-live-expiry')
        // Avoid a storage write for every replay asset or polling request.
        if(expiry!==undefined&&expiry-now>1790000)return
        const next=now+1800000
        await storage.put('test-live-expiry',next)
        await storage.setAlarm(next)
    }
    async alarm(){
        await this.serialize(()=>this.expireLiveBroadcast())
    }
    // Listing a live never keeps it alive.
    async liveStatus(actor:string){
        return this.serialize(async()=>{
            if(await this.expireLiveBroadcast())return false
            const state=await this.state.storage.get<BroadcastState>('broadcast')
            return !!state&&state.session.host===actor
        })
    }
    async liveTerminate(actor:string){
        return this.serialize(async()=>{
            const storage=this.state.storage
            const state=await storage.get<BroadcastState>('broadcast')
            if(!state||state.session.host!==actor)return false
            await storage.delete(['broadcast','test-live-expiry'])
            await storage.deleteAlarm()
            this.liveRoom?.notifyRevision(-1)
            this.liveRoom?.close()
            this.liveRoom=undefined
            return true
        })
    }
    async liveInitialize(state:BroadcastState,actor:string) {
        return this.serialize(async()=>{
            await this.expireLiveBroadcast()
            const next=await initializeBroadcast(this.state.storage,state,actor)
            await this.touchLiveBroadcast()
            this.liveRoom?.notifyRevision(next.revision,next)
            return next
        })
    }
    async livePersistReplay(actor:string,revision:number,replay:RoundReplay) {
        return this.serialize(async()=>{
            if(await this.expireLiveBroadcast())throw Error('Broadcast expired')
            const next=await persistRoundReplay(this.state.storage,actor,revision,replay)
            await this.touchLiveBroadcast()
            this.liveRoom?.notifyRevision(next.revision,next)
            return next
        })
    }
    private liveRoom?:LiveRoom
    async fetch(request:Request){
        if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response(null,{status:426})
        const [client,server]=Object.values(new WebSocketPair())
        server.accept()
        this.liveRoom??=new LiveRoom()
        this.liveRoom.connect(server,request.headers.get('identity')!,request.headers.get('role')==='studio',
            JSON.parse(request.headers.get('ice')||'[]'),request.headers.get('resume')||'')
        return new Response(null,{status:101,webSocket:client})
    }
    async liveRead(actor?:string) {
        return this.serialize(async()=>{
            if(await this.expireLiveBroadcast())return null
            const next=await readBroadcast(this.state.storage,actor)
            if(next&&actor===next.session.host)await this.touchLiveBroadcast()
            return next
        })
    }
    async liveChange(actor:string,revision:number,command:BroadcastCommand) {
        return this.serialize(async()=>{
            if(await this.expireLiveBroadcast())throw Error('Broadcast expired')
            const next=await changeBroadcast(this.state.storage,actor,revision,command,Date.now())
            if(actor===next.session.host)await this.touchLiveBroadcast()
            this.liveRoom?.notifyRevision(next.revision,next)
            return next
        })
    }

    async resultsRevision(): Promise<string> {
        return await this.state.storage.get<string>('resultsRevision') || ''
    }

    private publicSnapshot?: {expires:number;store:ChampionshipStore}

    // Share only the underlying sheet data. Visibility is evaluated for each request.
    publicSheetSnapshot() {
        return this.serialize(async()=>{
            if(this.publicSnapshot && this.publicSnapshot.expires>Date.now())return this.publicSnapshot.store
            const store=await loadChampionshipStore(this.env)
            this.publicSnapshot={expires:Date.now()+10000,store}
            return store
        })
    }

    saveSheets(value: ChampionshipStore, base: string, corrections: string[] = []) {
        return this.serialize(async () => {
            const current = await loadChampionshipStore(this.env)
            if (base !== current.updatedAt) throw new Error('CONFLICT: Championship results changed. Reload before editing again.')
            this.publicSnapshot=undefined
            mergeQualificationResults(value, current, corrections)
            const saved = await writeChampionshipSheetStore(this.env, value, current)
            await this.state.storage.put('resultsRevision',crypto.randomUUID())
            return saved
        })
    }

    submitQualificationReplay(attempt:QualificationAttempt) {
        return this.submitQualificationReplays([attempt])
    }

    submitQualificationReplays(attempts:QualificationAttempt[]) {
        return this.serialize(async()=>{
            const store=await loadChampionshipStore(this.env)
            let accepted=false
            for(const edition of store.editions){
                let revision=''
                for(const attempt of attempts){
                    const row=qualificationPlay(edition,attempt)
                    if(!row)continue
                    const {duplicate,skills}=recordPlays(edition,[row])
                    if(!skills[row.handle])continue
                    accepted=true
                    if(!duplicate)revision=row.id
                }
                if(!revision)continue
                edition.updatedAt=new Date().toISOString()
                this.publicSnapshot=undefined
                await replaceChampionshipSheetTabs(this.env,{[edition.code]:editionSheetRows(edition)})
                await this.state.storage.put('resultsRevision',revision)
            }
            return accepted
        })
    }

    submitRound(code: string, rows: ChampionshipPlay[]) {
        return this.serialize(async () => {
            if (!/^[WPSFU]\d{2}$/.test(code)) throw new Error('Invalid edition')
            if (!rows.length) throw new Error('Empty championship round')
            const tabs = await readChampionshipSheetTabs(this.env,[code])
            const edition = readEditionSheet(code,tabs[code] || [])
            if (!edition) throw new Error('Missing championship edition '+code)
            const {duplicate,skills} = recordPlays(edition,rows.flatMap(cleanPlay))
            if (!duplicate) {
                edition.updatedAt = new Date().toISOString()
                this.publicSnapshot=undefined
                await replaceChampionshipSheetTabs(this.env,{[code]:editionSheetRows(edition)})
            }
            await this.state.storage.put('resultsRevision',rows[0]!.id)
            return skills
        })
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

const sheetsEnabled = (env: Env): boolean => {
    if (!env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !(env.GOOGLE_SERVICE_ACCOUNT_KEY || env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY)) {
        throw new Error('Google Sheets is the Championship source of truth. Configure GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY in the Worker before using Championship.')
    }
    return true
}
const cellJson = <T>(value: string | undefined, fallback: T): T => { try { return value ? JSON.parse(value) as T : fallback } catch { return fallback } }
const cellNumber = (value: string | undefined): number | null => { if (!value?.trim()) return null; const n = Number(value); return Number.isFinite(n) ? n : null }

const SECTION_HEADERS = {
    charts:['Phase','Set','Bracket','Slot','ID','Title','URL','Jacket URL','Jacket Preview','Artists','Author','Difficulty','Rating','Description','Note Count','Preview URL','Alternate URLs JSON','Alternate Charts JSON','Plus'],
    groups:['Group ID','Name','Set','Starts At','Ends At'],
    participants:['Handle','Display Name','Group ID','Skill','Finals Bracket'],
    results:['Handle','Result ID','Phase','Label','Value','Note','Updated At'],
    scores:['Handle','Chart ID','Difficulty','Note Count','PP','Great','Good','Miss','Combo'],
} as const

const CHART_CELL_FIELDS = ['id','title','url','jacketUrl','artists','author','difficulty','rating','description','noteCount','previewUrl','alternateUrls','alternateCharts','isPlus'] as const
const CHART_CELL_HEADERS = ['ID','Title','URL','Jacket URL','Artists','Author','Difficulty','Rating','Description','Note Count','Preview URL','Alternate URLs JSON','Alternate Charts JSON','Plus']

function chartCells(chart:ChampionshipChart|undefined):(string|number|boolean)[]{
    if(!chart)return Array(CHART_CELL_FIELDS.length).fill('')
    return [chart.id,chart.title,chart.url,chart.jacketUrl,chart.artists||'',chart.author||'',chart.difficulty||'',chart.rating??'',chart.description||'',chart.noteCount??'',chart.previewUrl||'',JSON.stringify(chart.alternateUrls||[]),JSON.stringify(chart.alternateCharts||[]),chart.isPlus??'']
}

function chartFromCells(row:string[],start:number,slot:number,width:number=CHART_CELL_FIELDS.length):ChampionshipChart|null{
    const value=(index:number)=>row[start+index]||''
    if(!CHART_CELL_FIELDS.slice(0,width).some((_,index)=>Boolean(value(index))))return null
    return {
        id:value(0)||'chart-'+slot,title:value(1),url:value(2),jacketUrl:value(3),artists:value(4),author:value(5),difficulty:value(6),
        rating:cellNumber(value(7)),description:value(8),noteCount:cellNumber(value(9)),previewUrl:value(10),
        alternateUrls:cellJson(value(11),[]),alternateCharts:cellJson(value(12),[]),
        ...(width>13&&value(13)!==''?{isPlus:value(13).toLowerCase()==='true'}:{}),
    }
}

function editionSheetRows(edition:ChampionshipEdition):(string|number|boolean)[][]{
    const rows:(string|number|boolean)[][]=[
        [edition.name],
        [],
        ['OVERVIEW'],
        ['Code',edition.code,'Theme',edition.theme,'Active',edition.active,'Created At',edition.createdAt,'Updated At',edition.updatedAt,'Qualification Enabled',edition.qualification.enabled,'Group Stage Enabled',edition.groupStage.enabled,'Qualification Standard',edition.qualificationStandard??'','Entry Standard',edition.entryStandard??''],
        [],
        ['PERIODS'],
        ['Spotlight','Starts At',edition.periods.spotlight.startsAt,'Ends At',edition.periods.spotlight.endsAt],
        ['Qualification','Starts At',edition.periods.qualification.startsAt,'Ends At',edition.periods.qualification.endsAt],
        ['Group Phase','Starts At',edition.periods.groupPhase.startsAt,'Ends At',edition.periods.groupPhase.endsAt],
        ['Finals','Starts At',edition.periods.finals.startsAt,'Ends At',edition.periods.finals.endsAt],
        ['Middle Bracket','Starts At',edition.periods.finals.middleBracket?.startsAt||'','Ends At',edition.periods.finals.middleBracket?.endsAt||''],
        ['Lower Bracket','Starts At',edition.periods.finals.lowerBracket?.startsAt||'','Ends At',edition.periods.finals.lowerBracket?.endsAt||''],
        ['Finals Settings','Separate Brackets',edition.finalsCharts.separateBrackets,'Middle Enabled',edition.finalsCharts.middleEnabled],
        ['Chart Visibility','Qualification',edition.chartVisibility?edition.chartVisibility.qualification:'','Group Stage',edition.chartVisibility?edition.chartVisibility.groupStage:'','Finals',edition.chartVisibility?edition.chartVisibility.finals:''],
        [],
        ['QUALIFICATIONS'],
    ]
    const addSetSection=(left:string,right:string,a:ChampionshipChart[],b:ChampionshipChart[])=>{
        rows.push(['Slot',...CHART_CELL_HEADERS.map(x=>left+' · '+x),...CHART_CELL_HEADERS.map(x=>right+' · '+x)])
        for(let i=0;i<6;i++)rows.push(['Q'+(i+1),...chartCells(a[i]),...chartCells(b[i])])
        rows.push([])
    }
    addSetSection('Setlist A','Setlist B',edition.qualification.A,edition.qualification.B)
    rows.push(['GROUP PHASE'])
    addSetSection('Songpool A','Songpool B',edition.groupStage.A,edition.groupStage.B)
    rows.push(['FINALS'])
    rows.push(['Slot',...CHART_CELL_HEADERS.map(x=>'Upper Bracket · '+x),...CHART_CELL_HEADERS.map(x=>'Middle Bracket · '+x),...CHART_CELL_HEADERS.map(x=>'Lower Bracket · '+x)])
    for(let i=0;i<6;i++)rows.push(['F'+(i+1),...chartCells((/^U\d{2}$/.test(edition.code)?edition.finalsCharts.standard[i]:edition.finalsCharts.upper[i])),...chartCells(edition.finalsCharts.middle[i]),...chartCells(edition.finalsCharts.lower[i])])
    rows.push([],['GROUPS'],['Group ID','Name','Set','Starts At','Ends At'])
    for(const group of edition.groups)rows.push([group.id,group.name,group.set,group.period.startsAt,group.period.endsAt])
    rows.push([],['PARTICIPANTS'],[...SECTION_HEADERS.participants])
    for(const participant of edition.participants)rows.push([participant.handle,participant.displayName,participant.groupId,participant.skill??'',participant.finalsBracket])
    rows.push([],['RESULTS'],[...SECTION_HEADERS.results])
    for(const participant of edition.participants)for(const result of participant.results)rows.push([participant.handle,result.id,result.phase,result.label,result.value,result.note,result.updatedAt])
    rows.push([],['ROUND DETAILS'],[...columns])
    for(const play of edition.rounds) rows.push(columns.map(key=>play[key]))
    rows.push([],['QUALIFICATION SCORES'],[...SECTION_HEADERS.scores])
    for(const participant of edition.participants)for(const score of participant.qualificationScores)rows.push([participant.handle,score.chartId,score.difficulty||'',score.noteCount??'',score.pp,score.great,score.good,score.miss,score.combo])
    for(const chart of edition.spotlightSubmissions||[]) rows.push(['Spotlight Submission',...chartCells(chart),chart.submissionType||'spotlight'])
    return rows
}

function sectionStart(rows:string[][],name:string):number{return rows.findIndex(row=>row[0]===name)}

function readNewEditionSheet(code:string,rows:string[][]):ChampionshipEdition|null{
    if(!rows.length||rows[0]?.[0]==='XX! CHAMPIONSHIP')return null
    const overview=rows.find(row=>row[0]==='Code')
    if(!overview)return null
    const getPeriod=(name:string):PhasePeriod=>{
        const row=rows.find(item=>item[0]===name)
        return {startsAt:row?.[2]||'',endsAt:row?.[4]||''}
    }
    const finalsSettings=rows.find(row=>row[0]==='Finals Settings')||[]
    const visibility=rows.find(row=>row[0]==='Chart Visibility')
    const groupsStart=sectionStart(rows,'GROUPS')
    const participantsStart=sectionStart(rows,'PARTICIPANTS')
    const resultsStart=sectionStart(rows,'RESULTS')
    const scoresStart=sectionStart(rows,'QUALIFICATION SCORES')
    const chartSection=(name:string,kind:'sets'|'finals')=>{
        const start=sectionStart(rows,name)
        if(start<0)return kind==='sets'?{A:[],B:[]}:{upper:[],middle:[],lower:[]}
        const header=start+1
        const width=rows[header]?.[14]?.endsWith(' · Plus')||rows.slice(header+1,header+7).some(row=>/^([QF])?\d+$/.test(row[0]||'')&&/^(true|false)$/i.test(row[14]||''))?14:13
        const output:any=kind==='sets'?{A:[],B:[]}:{upper:[],middle:[],lower:[]}
        const end=rows.findIndex((row,index)=>index>header&&(['GROUP PHASE','FINALS','GROUPS'].includes(row[0]||'')))
        const stop=end<0?rows.length:end
        for(let index=header+1;index<stop;index++){
            const row=rows[index]||[]
            const slot=Number(String(row[0]||'').replace(/^[QF]/,''))
            if(!slot)continue
            if(kind==='sets'){
                const a=chartFromCells(row,1,slot,width),b=chartFromCells(row,1+width,slot,width)
                if(a)output.A[slot-1]=a
                if(b)output.B[slot-1]=b
            }else{
                const upper=chartFromCells(row,1,slot,width),middle=chartFromCells(row,1+width,slot,width),lower=chartFromCells(row,1+width*2,slot,width)
                if(upper)output.upper[slot-1]=upper
                if(middle)output.middle[slot-1]=middle
                if(lower)output.lower[slot-1]=lower
            }
        }
        for(const key of Object.keys(output))output[key]=Array.from(output[key],(chart,index)=>chart||{id:'chart-'+(index+1),url:'',title:'',jacketUrl:''})
        return output
    }
    const qualification=chartSection('QUALIFICATIONS','sets')
    const groupStage=chartSection('GROUP PHASE','sets')
    const finals=chartSection('FINALS','finals')
    const edition:any={
        spotlightSubmissions:rows.filter(row=>row[0]==='Spotlight Submission').map((row,index)=>{const width=['custom','spotlight'].includes(row[14]||'')?13:14;const chart=chartFromCells(row,1,index+1,width);if(chart)chart.submissionType=row[1+width]==='custom'?'custom':'spotlight';return chart}).filter(Boolean),
        code,name:rows[0][0]||'',theme:overview[3]||'',active:!['false','0','no'].includes((overview[5]||'true').toLowerCase()),
        createdAt:overview[7]||'',updatedAt:overview[9]||'',qualificationStandard:cellNumber(overview[15]),entryStandard:cellNumber(overview[17]),
        periods:{
            spotlight:getPeriod('Spotlight'),qualification:getPeriod('Qualification'),groupPhase:getPeriod('Group Phase'),
            groups:{},finals:{...getPeriod('Finals'),middleBracket:getPeriod('Middle Bracket'),lowerBracket:getPeriod('Lower Bracket')},
        },
        qualification:{enabled:!['false','0','no'].includes(String(overview[11]??'false').toLowerCase()),...qualification},
        groupStage:{enabled:!['false','0','no'].includes(String(overview[13]??'false').toLowerCase()),...groupStage},
        finalsCharts:{
            separateBrackets:!['false','0','no'].includes(String(finalsSettings[2]??'false').toLowerCase()),
            middleEnabled:!['false','0','no'].includes(String(finalsSettings[4]??'false').toLowerCase()),
            ...finals,
            standard:/^U\d{2}$/.test(code)?finals.upper:[],
            upper:/^U\d{2}$/.test(code)?[]:finals.upper,
        },
        groups:[],participants:[],chartVisibility:visibility&&[visibility[2],visibility[4],visibility[6]].some(value=>String(value??'')!=='')?{qualification:String(visibility[2]||'').toLowerCase()==='true',groupStage:String(visibility[4]||'').toLowerCase()==='true',finals:String(visibility[6]||'').toLowerCase()==='true'}:undefined,
    }
    if(groupsStart>=0){for(const row of rows.slice(groupsStart+2,participantsStart>groupsStart?participantsStart:rows.length))if(row[0]){const period={startsAt:row[3]||'',endsAt:row[4]||''};edition.groups.push({id:row[0],name:row[1]||row[0],set:row[2]==='B'?'B':'A',period});edition.periods.groups[row[0]]=period}}
    const participantMap=new Map<string,any>()
    if(participantsStart>=0){const end=resultsStart>participantsStart?resultsStart:rows.length;for(const row of rows.slice(participantsStart+2,end))if(row[0]){const p={handle:row[0],displayName:row[1]||'',groupId:row[2]||'',skill:cellNumber(row[3]),finalsBracket:row[4]||'',results:[],qualificationScores:[]};edition.participants.push(p);participantMap.set(p.handle,p)}}
    const roundsStart=sectionStart(rows,'ROUND DETAILS')
    if(roundsStart>=0)edition.rounds=rows.slice(roundsStart+2,scoresStart<0?undefined:scoresStart)
        .map(row=>Object.fromEntries(columns.map((key,i)=>[key,row[i]])))
    if(resultsStart>=0){const end=roundsStart>resultsStart?roundsStart:scoresStart>resultsStart?scoresStart:rows.length;for(const row of rows.slice(resultsStart+2,end)){const p=participantMap.get(row[0]||'');if(p)p.results.push({id:row[1]||'',phase:row[2]||'',label:row[3]||'',value:row[4]||'',note:row[5]||'',updatedAt:row[6]||''})}}
    if(scoresStart>=0)for(const row of rows.slice(scoresStart+2)){const p=participantMap.get(row[0]||'');if(p)p.qualificationScores.push({chartId:row[1]||'',difficulty:row[2]||'',noteCount:cellNumber(row[3]),pp:Number(row[4]||0),great:Number(row[5]||0),good:Number(row[6]||0),miss:Number(row[7]||0),combo:Number(row[8]||0)})}
    return normalizeChampionshipStore({editions:[edition]}).editions[0]||null
}

function readEditionSheet(code:string,rows:string[][]):ChampionshipEdition|null{
    return readNewEditionSheet(code,rows)||readLegacyEditionSheet(code,rows)
}

function sectionRows(rows:string[][],name:string):string[][]{
    const marker=rows.findIndex(row=>row[0]===name)
    if(marker<0)return []
    let end=rows.findIndex((row,index)=>index>marker&&['CHARTS','GROUPS','PARTICIPANTS','RESULTS','QUALIFICATION SCORES'].includes(row[0]||''))
    if(end<0)end=rows.length
    return rows.slice(marker+2,end)
}

function readLegacyEditionSheet(code:string,rows:string[][]):ChampionshipEdition|null{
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

async function writeChampionshipSheetStore(env:Env,value:unknown,current:ChampionshipStore):Promise<ChampionshipStore>{
    const store=normalizeChampionshipStore(value)
    const now=new Date().toISOString()
    store.updatedAt=now
    for(const edition of store.editions)edition.updatedAt=now
    let stored:Record<string,string[][]>={}
    const output:Record<string,(string|number|boolean)[][]>={}
    for(const edition of store.editions)output[edition.code]=editionSheetRows(edition)
    if(Object.keys(output).length){
        await replaceChampionshipSheetTabs(env,output)
        stored=await readChampionshipSheetTabs(env,Object.keys(output))
        for(const [code,rows] of Object.entries(output)){
            const actual=stored[code]||[]
            for(let row=0;row<Math.max(rows.length,actual.length);row++){
                const expected=rows[row]||[],received=actual[row]||[]
                for(let col=0;col<Math.max(expected.length,received.length);col++){
                    if(String(expected[col]??'')!==String(received[col]??'')){
                        console.error('Google Sheets Championship write mismatch',{code,row:row+1,column:col+1})
                        throw new Error('Google Sheets did not persist '+code+' row '+(row+1)+' column '+(col+1)+'.')
                    }
                }
            }
        }
        console.info('Google Sheets Championship write confirmed',{editions:Object.keys(output),rows:Object.values(output).reduce((sum,rows)=>sum+rows.length,0)})
    }
    const names=current.editions.map(e=>e.code)
    const activeCodes=new Set(store.editions.map(edition=>edition.code))
    await deleteChampionshipSheetTabs(env,names.filter(name=>/^[WPSFU]\d{2}$/.test(name)&&!activeCodes.has(name)))
    return storeFromSheetTabs(Object.keys(output),stored)
}

async function readChampionshipSheetStoreNoLegacy(env:Env):Promise<ChampionshipStore>{
    const names=await listChampionshipSheetNames(env)
    const codes=names.filter(name=>/^[WPSFU]\d{2}$/.test(name))
    const tabs=await readChampionshipSheetTabs(env,codes)
    return storeFromSheetTabs(codes,tabs)
}

async function storeFromSheetTabs(codes:string[],tabs:Record<string,string[][]>):Promise<ChampionshipStore>{
    const editions=codes.flatMap(code=>{const edition=readEditionSheet(code,tabs[code]||[]);if(!edition)throw new Error('Unrecognized championship sheet layout: '+code);return [edition]})
    const store=normalizeChampionshipStore({editions})
    store.updatedAt=await sheetStoreFingerprint(store)
    return store
}

async function loadChampionshipStore(env:Env):Promise<ChampionshipStore>{
    sheetsEnabled(env)
    await ensureChampionshipSheets(env)
    return await readChampionshipSheetStoreNoLegacy(env)
}

// Sheets is authoritative: do not share an in-flight I/O promise between requests.
export async function readChampionshipStore(env: Env): Promise<ChampionshipStore> {
    return normalizeChampionshipStore(await loadChampionshipStore(env))
}

export async function writeChampionshipStore(env:Env,value:unknown,_baseUpdatedAt='',corrections:string[]=[]):Promise<ChampionshipStore>{
    sheetsEnabled(env)
    await ensureChampionshipSheets(env)
    const saved=await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main')).saveSheets(normalizeChampionshipStore(value),_baseUpdatedAt,corrections)
    return saved
}

export async function removeChampionshipQualificationChart(env:Env,editionCode:string,set:'A'|'B',index:number):Promise<ChampionshipStore>{
    sheetsEnabled(env)
    const store=await readChampionshipStore(env)
    const edition=store.editions.find(entry=>entry.code===editionCode)
    if(!edition)throw new Error('Championship edition was not found.')
    if(!Number.isInteger(index)||index<0||index>=6)throw new Error('Invalid qualification chart slot.')
    const charts=edition.qualification[set]
    while(charts.length<=index)charts.push({id:'chart-'+set+'-'+(charts.length+1),url:'',title:'',jacketUrl:''})
    const existing=charts[index]!
    charts[index]={...existing,id:existing.id||'chart-'+set+'-'+(index+1),url:'',title:'',jacketUrl:'',artists:'',author:'',difficulty:'',rating:null,description:'',noteCount:null,previewUrl:'',alternateUrls:[],alternateCharts:[]}
    const saved=await writeChampionshipStore(env,store,store.updatedAt)
    return saved
}

export async function readActiveChampionshipEditionNames(env:Env):Promise<string[]>{
    const store=await readChampionshipStore(env)
    return store.editions.filter(edition=>edition.active).map(edition=>edition.name)
}

export async function readChampionshipEditions(env: Env): Promise<ChampionshipEdition[]> {
    return (await readChampionshipStore(env)).editions
}
