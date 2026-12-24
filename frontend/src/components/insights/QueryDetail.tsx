import { AgentTrace } from '@/components/ask/AgentTrace'
import { formatMs, formatNumber, formatUsd } from '@/lib/format'
import type { QueryLog } from '@/types/api'

/** Drill-down for one logged query: every metric, plus the agent trace when it was recorded. */
export function QueryDetail({ log }: { log: QueryLog }) {
  const items: [string, string][] = [
    ['When', new Date(log.created_at).toLocaleString()],
    ['Model', log.model],
    ['Latency', formatMs(log.latency_ms)],
    ['Cost', formatUsd(log.cost_usd)],
    ['Input tokens', formatNumber(log.input_tokens)],
    ['Output tokens', formatNumber(log.output_tokens)],
    ['Found in data', log.found ? 'Yes' : 'No'],
    ['Confidence', log.confidence],
  ]

  return (
    <div className="space-y-6">
      <p className="rounded-lg border border-line bg-bg px-3 py-2.5 text-sm">{log.question}</p>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line text-sm">
        {items.map(([label, value]) => (
          <div key={label} className="bg-panel px-3 py-2.5">
            <dt className="text-[11px] text-subtle">{label}</dt>
            <dd className="mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h3 className="mb-2 text-sm font-medium">Tools used</h3>
        <div className="flex flex-wrap gap-1.5">
          {log.tools_used.length === 0 && <span className="text-sm text-muted">None</span>}
          {log.tools_used.map((t) => (
            <span key={t} className="rounded-md border border-line px-2 py-0.5 font-mono text-xs text-muted">
              {t}
            </span>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-medium">Agent trace</h3>
        {log.trace ? (
          <AgentTrace steps={log.trace} live={false} defaultOpen />
        ) : (
          <p className="text-sm text-muted">
            No trace stored for this query. Traces are recorded for new questions — ask one on the Ask page and it
            will appear here.
          </p>
        )}
      </section>
    </div>
  )
}
