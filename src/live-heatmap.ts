// Aggregate decoded replay inputs without running replay engines.
export type HeatmapInput = { inputs: { time: number[]; judgment: number[] } }
export function buildLiveHeatmap(replays: HeatmapInput[], duration: number, bins = 240) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(bins) || bins < 1 || bins > 4096) throw Error('Invalid heatmap dimensions')
  const sums = Array<number>(bins).fill(0), counts = Array<number>(bins).fill(0)
  const weights = [3, 0, 1, 2]
  let players = 0
  for (const replay of replays) {
    const input = replay?.inputs
    if (!Array.isArray(input?.time) || !Array.isArray(input?.judgment) || input.time.length !== input.judgment.length) continue
    let time = 0, valid = false
    for (let i = 0; i < input.time.length; i++) {
      const delta = input.time[i], judgment = input.judgment[i]
      if (!Number.isFinite(delta)) break
      time += delta
      if (time < 0 || time > duration || !Number.isInteger(judgment) || judgment < 0 || judgment > 3) continue
      const bin = Math.min(bins - 1, Math.floor(time / duration * bins))
      sums[bin] += weights[judgment]
      counts[bin]++
      valid = true
    }
    if (valid) players++
  }
  return { duration, players, counts, values: sums.map((sum, i) => counts[i] ? sum / counts[i] / 3 : null) }
}

export function combineLiveHeatmaps(heatmaps: ReturnType<typeof buildLiveHeatmap>[]) {
  const duration = Math.max(0, ...heatmaps.map(h => h.duration))
  const bins = Math.ceil(duration * 2)
  const sums = Array<number>(bins).fill(0), counts = Array<number>(bins).fill(0)
  let players = 0
  for (const h of heatmaps) {
    if (!h.players || !h.values.length) continue
    players += h.players
    for (let i = 0; i < h.values.length; i++) {
      const value = h.values[i], count = h.counts?.[i] ?? 0
      if (value === null || !Number.isFinite(value) || count <= 0) continue
      const bin = Math.min(bins - 1, Math.floor((i + 0.5) * h.duration / h.values.length * 2))
      sums[bin] += value * count
      counts[bin] += count
    }
  }
  return { duration, players, counts, values: sums.map((sum, i) => counts[i] ? sum / counts[i] : null) }
}
