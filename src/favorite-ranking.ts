const tiers = ['SSS','SS','S','A','B','C','D','E']
const identity = (key: string) => key.split(':').slice(0,2).join(':')

// Older saves only published ranks after an entire session ended.
// Restore completed tier orders without replacing already persisted manual ranks.
export function recoverFavoriteRanks(state: any): string[] {
    const ranked: string[] = Array.isArray(state?.ranked) ? state.ranked.filter((k: unknown): k is string => typeof k === 'string') : []
    if (state?.tierVersion !== 1 || !state.tierAssignments || !state.sessions) return ranked
    const assigned = (key: string) => state.tierAssignments[identity(key)]
    const seen = new Set(ranked.map(identity))
    const sessions = Object.values(state.sessions) as any[]
    // Prefer the active session if an older and newer session overlap.
    sessions.sort((a,b) => Number(b?.kind === state.kind) - Number(a?.kind === state.kind) || Number(b?.completedAt || 0) - Number(a?.completedAt || 0))
    let changed = false
    for (const tier of tiers) {
        for (const session of sessions) {
            if (!Array.isArray(session?.orders?.[tier])) continue
            const order: string[] = session.orders[tier].filter((k: unknown): k is string => typeof k === 'string' && assigned(k) === tier)
            for (let i=0; i<order.length; i++) {
                const key = order[i], id = identity(key)
                if (seen.has(id)) continue
                const next = order.slice(i+1).find(k => seen.has(identity(k)))
                const prev = order.slice(0,i).reverse().find(k => seen.has(identity(k)))
                let at = next ? ranked.findIndex(k => identity(k) === identity(next)) : prev ? ranked.findIndex(k => identity(k) === identity(prev))+1 : ranked.findIndex(k => assigned(k) === tier)
                if (at < 0) at = ranked.length
                ranked.splice(at,0,key)
                seen.add(id)
                changed = true
            }
        }
    }
    if (!changed) return ranked
    const orderOf = (k: string) => { const i = tiers.indexOf(assigned(k)); return i < 0 ? tiers.length : i }
    return ranked.sort((a,b) => orderOf(a)-orderOf(b))
}
