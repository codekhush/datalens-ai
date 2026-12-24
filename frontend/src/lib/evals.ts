import type { EvalMetrics, QuestionCategory, ToolName } from '@/types/api'
import { formatMs, formatUsd } from './format'

/** How each eval metric is shown, and which direction counts as "better". */
export interface EvalMetricDef {
  key: keyof EvalMetrics
  label: string
  description: string
  higherIsBetter: boolean
  /** Scores are 0–1 and shown as %; latency/cost use their own formats. */
  kind: 'score' | 'ms' | 'usd'
}

export const EVAL_METRICS: EvalMetricDef[] = [
  { key: 'answer_correctness', label: 'Answer correctness', description: 'LLM judge vs expected answer', higherIsBetter: true, kind: 'score' },
  { key: 'faithfulness', label: 'Faithfulness', description: 'Every claim supported by cited context', higherIsBetter: true, kind: 'score' },
  { key: 'retrieval_hit_rate', label: 'Retrieval hit rate@k', description: 'Expected page among retrieved chunks', higherIsBetter: true, kind: 'score' },
  { key: 'tool_selection_accuracy', label: 'Tool selection', description: 'Agent used the expected tools', higherIsBetter: true, kind: 'score' },
  { key: 'unanswerable_handling', label: 'Unanswerable handling', description: 'Correctly returned found=false', higherIsBetter: true, kind: 'score' },
  { key: 'latency_p50_ms', label: 'Latency p50', description: 'Median time per question', higherIsBetter: false, kind: 'ms' },
  { key: 'latency_p95_ms', label: 'Latency p95', description: 'Slowest 5% of questions', higherIsBetter: false, kind: 'ms' },
  { key: 'avg_cost_usd', label: 'Avg cost / question', description: 'LLM + embedding spend', higherIsBetter: false, kind: 'usd' },
]

export const pct = (v: number) => `${Math.round(v * 100)}%`

export function formatMetric(def: EvalMetricDef, v: number) {
  if (def.kind === 'score') return pct(v)
  if (def.kind === 'ms') return formatMs(v)
  return formatUsd(v)
}

/** Difference B − A, formatted with a sign; for scores in percentage points. */
export function formatDelta(def: EvalMetricDef, delta: number) {
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '±'
  const abs = Math.abs(delta)
  if (def.kind === 'score') return `${sign}${Math.round(abs * 100)} pts`
  if (def.kind === 'ms') return `${sign}${formatMs(abs)}`
  return `${sign}${formatUsd(abs)}`
}

/** Does this delta count as an improvement? (null when there's no change) */
export function isImprovement(def: EvalMetricDef, delta: number): boolean | null {
  if (Math.abs(delta) < 1e-9) return null
  return def.higherIsBetter ? delta > 0 : delta < 0
}

export const CATEGORIES: { key: QuestionCategory; label: string; target: number }[] = [
  { key: 'document', label: 'Document', target: 15 },
  { key: 'sql', label: 'SQL', target: 10 },
  { key: 'mixed', label: 'Mixed', target: 10 },
  { key: 'unanswerable', label: 'Unanswerable', target: 5 },
]

export const TOOLS: ToolName[] = ['search_documents', 'query_sql', 'calculator']
