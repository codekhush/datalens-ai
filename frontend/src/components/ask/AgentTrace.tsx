import clsx from 'clsx'
import { Calculator, ChevronRight, Database, FileSearch, ListChecks, Loader2, Route, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { formatMs } from '@/lib/format'
import type { TraceStep } from '@/types/api'

interface AgentTraceProps {
  steps: TraceStep[]
  /** True while the agent is still working — the trace stays expanded and shows a spinner. */
  live: boolean
  /** Start expanded (e.g. in a detail view). */
  defaultOpen?: boolean
}

/** Icon + label for each kind of step in the LangGraph agent. */
function describe(step: TraceStep) {
  if (step.node === 'tool') {
    if (step.tool === 'search_documents') return { icon: FileSearch, label: 'search_documents' }
    if (step.tool === 'query_sql') return { icon: Database, label: 'query_sql' }
    return { icon: Calculator, label: 'calculator' }
  }
  if (step.node === 'planner') return { icon: Route, label: 'Planner' }
  if (step.node === 'grounding_check') return { icon: ListChecks, label: 'Grounding check' }
  return { icon: Sparkles, label: 'Answer' }
}

export function AgentTrace({ steps, live, defaultOpen = false }: AgentTraceProps) {
  const [open, setOpen] = useState(defaultOpen)
  const expanded = open || live
  const total = steps.reduce((sum, s) => sum + s.latency_ms, 0)

  if (steps.length === 0 && !live) return null

  return (
    <div className="rounded-lg border border-line bg-bg/60">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={live}
        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-muted hover:text-fg disabled:hover:text-muted"
      >
        <ChevronRight className={clsx('size-3.5 transition-transform', expanded && 'rotate-90')} />
        <span className="font-medium">Agent trace</span>
        <span className="text-subtle">
          · {steps.length} step{steps.length === 1 ? '' : 's'}
          {!live && ` · ${formatMs(total)}`}
        </span>
      </button>

      {expanded && (
        <ol className="space-y-px border-t border-line px-3 py-2">
          {steps.map((step) => {
            const { icon: Icon, label } = describe(step)
            return (
              <li key={step.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-x-2.5 py-1.5 text-xs">
                <Icon className={clsx('mt-0.5 size-3.5', step.node === 'tool' ? 'text-accent' : 'text-subtle')} />
                <div className="min-w-0 space-y-0.5">
                  <div className={clsx(step.node === 'tool' ? 'font-mono text-fg' : 'text-fg')}>{label}</div>
                  <div className="truncate font-mono text-[11px] text-subtle" title={step.input}>
                    → {step.input}
                  </div>
                  <div className="truncate text-[11px] text-muted" title={step.output}>
                    ← {step.output}
                  </div>
                </div>
                <span className="font-mono text-[11px] text-subtle">{formatMs(step.latency_ms)}</span>
              </li>
            )
          })}
          {live && (
            <li className="flex items-center gap-2.5 py-1.5 text-xs text-subtle">
              <Loader2 className="size-3.5 animate-spin text-accent" />
              Working…
            </li>
          )}
        </ol>
      )}
    </div>
  )
}
