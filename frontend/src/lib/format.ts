/** Small display helpers shared across pages. */

export const formatMs = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`)

/** Costs are tiny (fractions of a cent), so show enough decimals to be useful. */
export const formatUsd = (usd: number) => (usd < 0.01 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(2)}`)

/** Indian digit grouping (1,23,456) — matches how the reports print numbers. */
export const formatNumber = (n: number) => n.toLocaleString('en-IN')

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`
}
