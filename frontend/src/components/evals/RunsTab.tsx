import { Loader2, Play } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { useAuth } from '@/hooks/useAuth'
import { useEvalRuns, useGoldenQuestions } from '@/hooks/useEvals'
import { cn } from '@/lib/cn'
import { EVAL_METRICS, formatMetric } from '@/lib/evals'
import type { EvalRun } from '@/types/api'
import { RunCompare } from './RunCompare'
import { StartRunDialog } from './StartRunDialog'

// The columns shown in the runs list (a subset of all metrics).
const LIST_METRICS = EVAL_METRICS.filter((m) =>
  ['answer_correctness', 'faithfulness', 'retrieval_hit_rate', 'latency_p50_ms', 'avg_cost_usd'].includes(m.key),
)

export function RunsTab() {
  const { data: runs = [], isPending } = useEvalRuns()
  const { data: questions = [] } = useGoldenQuestions()
  const [startOpen, setStartOpen] = useState(false)
  const { requireAdmin } = useAuth()

  // Selected runs to compare. null = "use the default": B = newest run, A = the one before it.
  const [aId, setAId] = useState<string | null>(null)
  const [bId, setBId] = useState<string | null>(null)
  const sorted = [...runs].sort((x, y) => x.started_at.localeCompare(y.started_at))
  const b = sorted.find((r) => r.id === bId) ?? sorted.at(-1)
  const a = sorted.find((r) => r.id === aId) ?? sorted.filter((r) => r.id !== b?.id).at(-1)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          {runs.length} run{runs.length === 1 ? '' : 's'} · each run scores every golden question
        </p>
        <Button variant="primary" onClick={() => requireAdmin(() => setStartOpen(true))} disabled={runs.some((r) => r.status === 'running')}>
          <Play className="size-3.5" /> Run eval
        </Button>
      </div>

      {/* Runs list */}
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-panel text-left text-xs text-subtle">
            <tr>
              <th className="px-4 py-2.5 font-medium">Run</th>
              <th className="px-4 py-2.5 font-medium">Config</th>
              {LIST_METRICS.map((m) => (
                <th key={m.key} className="px-4 py-2.5 text-right font-medium">
                  {m.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td colSpan={7} className="px-4 py-3">
                  <div className="h-16 animate-pulse rounded bg-panel-2" />
                </td>
              </tr>
            )}
            {[...sorted].reverse().map((run) => (
              <tr key={run.id} className={cn('border-t border-line', (run.id === a?.id || run.id === b?.id) && 'bg-panel')}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {run.id === b?.id && <Tag>B</Tag>}
                    {run.id === a?.id && <Tag muted>A</Tag>}
                    <span className="font-medium">{run.name}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-subtle">{new Date(run.started_at).toLocaleString()}</div>
                </td>
                <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap text-muted">
                  chunk {run.config.chunk_size} · k {run.config.top_k}
                  <br />
                  {run.config.grounding_check ? 'grounding on' : 'grounding off'} · {run.config.model}
                </td>
                {run.status === 'running' ? (
                  <td colSpan={LIST_METRICS.length} className="px-4 py-3 text-right text-xs text-amber-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="size-3.5 animate-spin" /> Running…
                    </span>
                  </td>
                ) : (
                  LIST_METRICS.map((m) => (
                    <td key={m.key} className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {run.metrics ? formatMetric(m, run.metrics[m.key]) : '—'}
                    </td>
                  ))
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Comparison */}
      {a && b && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <h2 className="mr-auto text-base font-semibold">Compare runs</h2>
            <RunSelect label="A · baseline" runs={sorted} value={a.id} onChange={setAId} />
            <RunSelect label="B · candidate" runs={sorted} value={b.id} onChange={setBId} />
          </div>
          {a.id === b.id ? (
            <p className="text-sm text-muted">Pick two different runs.</p>
          ) : (
            <RunCompare a={a} b={b} questions={questions} />
          )}
        </section>
      )}

      {startOpen && <StartRunDialog onClose={() => setStartOpen(false)} onStarted={(id) => { setAId(b?.id ?? null); setBId(id) }} />}
    </div>
  )
}

function RunSelect({ label, runs, value, onChange }: { label: string; runs: EvalRun[]; value: string; onChange: (id: string) => void }) {
  return (
    <label className="text-xs text-subtle">
      <span className="mb-1 block">{label}</span>
      <Select value={value} onChange={(e) => onChange(e.target.value)} className="sm:w-72">
        {runs.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
            {r.status === 'running' ? ' (running)' : ''}
          </option>
        ))}
      </Select>
    </label>
  )
}

function Tag({ children, muted }: { children: string; muted?: boolean }) {
  return (
    <span className={cn('grid size-5 place-items-center rounded font-mono text-[10px] font-semibold', muted ? 'bg-zinc-600 text-white' : 'bg-accent text-bg')}>
      {children}
    </span>
  )
}
