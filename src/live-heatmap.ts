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
  return { duration, players, values: sums.map((sum, i) => counts[i] ? sum / counts[i] / 3 : null) }
}
