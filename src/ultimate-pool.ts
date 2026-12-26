import type {ChampionshipChart, ChampionshipEdition} from './championship.ts'

export const ultimateSeasons = ['winter','spring','summer','fall'] as const
const codes = ['W','P','S','F']

export function seasonalCharts(editions: ChampionshipEdition[], year: string, slot: number) {
    const code = codes[slot - 1]
    if (!code) return []
    const edition = editions.find(e => e.code.toUpperCase() === code + year.slice(-2))
    if (!edition) return []
    const {groupStage: groups, finalsCharts: finals} = edition
    const charts = [...groups.A, ...(groups.enabled ? groups.B : []),
        ...(finals.separateBrackets ? [...finals.upper, ...finals.middle, ...finals.lower]
            : finals.standard.length ? finals.standard : [...finals.upper, ...finals.lower])]
    const seen = new Set<string>()
    return charts.filter(chart => {
        if (/loved/i.test([chart.id, chart.title, chart.url].join(' '))) return false
        const key = levelKey(chart)
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
    })
}

function levelKey(chart: ChampionshipChart) {
    try {
        const url = new URL(chart.url.trim().replace(/^sonolus:\/\//i,'https://'))
        const name = url.pathname.match(/\/levels\/([^/]+)\/?$/i)?.[1]
        return name ? (url.origin + '|' + decodeURIComponent(name)).toLowerCase() : ''
    } catch { return '' }
}

// The room has already made and stored the draw. Keep the replay tied to that winner.
export function livePickPool(editions: ChampionshipEdition[], edition: ChampionshipEdition, label: string) {
    const slot = Number(label.slice(1))
    if (!/^U\d\d$/i.test(edition.code) || !/^F[1-4]$/.test(label)) return []
    const used = new Set(edition.finalsCharts.standard.slice(0,slot).map(levelKey))
    return seasonalCharts(editions, edition.code, slot)
        .filter(c => Number(c.rating) >= 32 && !used.has(levelKey(c)))
        .map(c => ({title:c.title, jacketUrl:c.jacketUrl, difficulty:c.difficulty, rating:c.rating, isPlus:c.isPlus}))
}
