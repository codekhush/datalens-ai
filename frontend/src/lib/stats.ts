/** Small statistics helpers for the Insights page. */

/**
 * The p-th percentile (0–100) using linear interpolation between ranks.
 * p50 = median: half of the queries were faster than this.
 * p95 = the slow tail: only 5% of queries were slower.
 */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const rank = (p / 100) * (sorted.length - 1)
  const lo = Math.floor(rank)
  const hi = Math.ceil(rank)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (rank - lo)
}

export const sum = (values: number[]) => values.reduce((s, v) => s + v, 0)

/** Local calendar day, e.g. "2026-12-24" — used to bucket queries per day. */
export const dayKey = (iso: string | Date) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Every day from `from` to `to` inclusive — so days with no queries still appear (as zero). */
export function daysBetween(from: Date, to: Date): string[] {
  const days: string[] = []
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  while (d <= to) {
    days.push(dayKey(d))
    d.setDate(d.getDate() + 1)
  }
  return days
}

/** "2026-12-24" → "24 Dec" */
export const shortDay = (key: string) =>
  new Date(`${key}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
