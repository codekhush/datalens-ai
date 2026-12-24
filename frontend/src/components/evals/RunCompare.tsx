import { ArrowDown, ArrowUp, Check, Minus, X } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { EVAL_METRICS, formatDelta, formatMetric, isImprovement, pct, type EvalMetricDef } from '@/lib/evals'
import type { EvalConfig, EvalRun, GoldenQuestion } from '@/types/api'

interface RunCompareProps {
  a: EvalRun // baseline
  b: EvalRun // candidate
  questions: GoldenQuestion[]
}

/** Baseline vs candidate: config diff, metric deltas, then per-question changes. */
export function RunCompare({ a, b, questions }: RunCompareProps) {
  return (
    <div className="space-y-5">
      <ConfigDiff a={a.config} b={b.config} />
      <MetricTable a={a} b={b} />
      <QuestionDiff a={a} b={b} questions={questions} />
    </div>
  )
}

function ConfigDiff({ a, b }: { a: EvalConfig; b: EvalConfig }) {
  const keys = Object.keys(a) as (keyof EvalConfig)[]
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      {keys.map((k) => {
        const changed = a[k] !== b[k]
        return (
          <span
            key={k}
            className={cn('rounded-md border px-2 py-1 font-mono', changed ? 'border-amber-400/40 bg-amber-400/5 text-amber-200' : 'border-line text-subtle')}
          >
            {k}: {changed ? `${String(a[k])} → ${String(b[k])}` : String(a[k])}
          </span>
        )
      })}
    </div>
  )
}

function MetricTable({ a, b }: { a: EvalRun; b: EvalRun }) {
  if (!a.metrics || !b.metrics) return <p className="text-sm text-muted">Both runs need to finish before they can be compared.</p>
  const ma = a.metrics
  const mb = b.metrics

  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-panel text-left text-xs text-subtle">
          <tr>
            <th className="px-4 py-2.5 font-medium">Metric</th>
            <th className="px-4 py-2.5 text-right font-medium">A · baseline</th>
            <th className="px-4 py-2.5 text-right font-medium">B · candidate</th>
            <th className="w-[28%] px-4 py-2.5 font-medium">
              <span className="sr-only">Comparison bars</span>
            </th>
            <th className="px-4 py-2.5 text-right font-medium">Change</th>
          </tr>
        </thead>
        <tbody>
          {EVAL_METRICS.map((def) => (
            <tr key={def.key} className="border-t border-line">
              <td className="px-4 py-2.5">
                <div>{def.label}</div>
                <div className="text-[11px] text-subtle">{def.description}</div>
              </td>
              <td className="px-4 py-2.5 text-right font-mono text-xs text-muted tabular-nums">{formatMetric(def, ma[def.key])}</td>
              <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">{formatMetric(def, mb[def.key])}</td>
              <td className="px-4 py-2.5">{def.kind === 'score' && <PairBars a={ma[def.key]} b={mb[def.key]} />}</td>
              <td className="px-4 py-2.5 text-right">
                <Delta def={def} delta={mb[def.key] - ma[def.key]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex gap-4 border-t border-line px-4 py-2 text-[11px] text-subtle">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-3 rounded-sm bg-zinc-500" /> A · baseline
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-3 rounded-sm bg-accent" /> B · candidate
        </span>
      </div>
    </div>
  )
}

/** Two thin bars on a shared 0–100% scale, so the gap between runs is visible at a glance. */
function PairBars({ a, b }: { a: number; b: number }) {
  return (
    <div className="space-y-[2px]" aria-hidden>
      <div className="h-1.5 rounded-r-sm bg-zinc-500" style={{ width: `${a * 100}%` }} />
      <div className="h-1.5 rounded-r-sm bg-accent" style={{ width: `${b * 100}%` }} />
    </div>
  )
}

/** Change with an arrow + words, so "better/worse" never relies on colour alone. */
function Delta({ def, delta }: { def: EvalMetricDef; delta: number }) {
  const better = isImprovement(def, delta)
  const Icon = delta > 0 ? ArrowUp : delta < 0 ? ArrowDown : Minus
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-mono text-xs whitespace-nowrap',
        better === true && 'text-accent-strong',
        better === false && 'text-red-300',
        better === null && 'text-subtle',
      )}
      title={better === null ? 'No change' : better ? 'Better' : 'Worse'}
    >
      <Icon className="size-3" />
      {formatDelta(def, delta)}
    </span>
  )
}

function QuestionDiff({ a, b, questions }: RunCompareProps) {
  const [onlyChanged, setOnlyChanged] = useState(true)
  const byId = new Map(a.results.map((r) => [r.question_id, r]))

  const rows = b.results
    .map((rb) => ({ rb, ra: byId.get(rb.question_id), q: questions.find((q) => q.id === rb.question_id) }))
    .map((x) => ({ ...x, delta: x.ra ? x.rb.correctness - x.ra.correctness : 0 }))
    .filter((x) => !onlyChanged || Math.abs(x.delta) >= 0.05)
    .sort((x, y) => x.delta - y.delta) // biggest regressions first — those are what you fix next

  return (
    <section className="rounded-xl border border-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <h3 className="text-sm font-medium">Per-question results</h3>
          <p className="text-xs text-subtle">Correctness by question, biggest regressions first.</p>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} className="accent-emerald-500" />
          Only changed (±5 pts)
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-subtle">
            <tr>
              <th className="px-4 py-2 font-medium">Question</th>
              <th className="px-4 py-2 text-right font-medium">A</th>
              <th className="px-4 py-2 text-right font-medium">B</th>
              <th className="px-4 py-2 text-right font-medium">Change</th>
              <th className="px-4 py-2 text-center font-medium">Retrieval hit (B)</th>
              <th className="px-4 py-2 text-center font-medium">Tools (B)</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted">
                  No question changed by 5 points or more.
                </td>
              </tr>
            )}
            {rows.map(({ rb, ra, q, delta }) => (
              <tr key={rb.question_id} className="border-t border-line">
                <td className="max-w-md px-4 py-2 text-muted">{q?.question ?? rb.question_id}</td>
                <td className="px-4 py-2 text-right font-mono text-xs text-muted">{ra ? pct(ra.correctness) : '—'}</td>
                <td className="px-4 py-2 text-right font-mono text-xs">{pct(rb.correctness)}</td>
                <td className="px-4 py-2 text-right">
                  <Delta def={EVAL_METRICS[0]} delta={delta} />
                </td>
                <td className="px-4 py-2 text-center">
                  <Bool value={rb.retrieval_hit} />
                </td>
                <td className="px-4 py-2 text-center">
                  <Bool value={rb.tools_correct} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Bool({ value }: { value: boolean }) {
  return value ? (
    <Check className="mx-auto size-3.5 text-accent" aria-label="yes" />
  ) : (
    <X className="mx-auto size-3.5 text-red-300" aria-label="no" />
  )
}
