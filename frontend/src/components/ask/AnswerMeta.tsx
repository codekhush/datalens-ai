import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Clock, Coins, Cpu, Wrench } from 'lucide-react'
import { formatMs, formatNumber, formatUsd } from '@/lib/format'
import type { Answer, ChatMetrics } from '@/types/api'

const confidenceStyle = {
  high: 'bg-accent-soft text-accent-strong',
  medium: 'bg-amber-400/10 text-amber-300',
  low: 'bg-red-400/10 text-red-300',
}

/** Footer under each answer: confidence, model, latency, cost (spec §8 "footer metrics"). */
export function AnswerMeta({ answer, metrics }: { answer: Answer; metrics: ChatMetrics }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-subtle">
      {answer.found ? (
        <span className={clsx('rounded px-1.5 py-0.5 font-medium', confidenceStyle[answer.confidence])}>
          {answer.confidence} confidence
        </span>
      ) : (
        <span className="rounded bg-panel-2 px-1.5 py-0.5 font-medium text-muted">not found in data</span>
      )}
      <Item icon={Cpu}>{metrics.model}</Item>
      <Item icon={Clock}>{formatMs(metrics.latency_ms)}</Item>
      <Item icon={Coins} title={`${formatNumber(metrics.input_tokens)} in / ${formatNumber(metrics.output_tokens)} out tokens`}>
        {formatUsd(metrics.cost_usd)}
      </Item>
      {answer.tools_used.length > 0 && <Item icon={Wrench}>{answer.tools_used.join(', ')}</Item>}
    </div>
  )
}

function Item({ icon: Icon, children, title }: { icon: typeof Cpu; children: ReactNode; title?: string }) {
  return (
    <span className="flex items-center gap-1" title={title}>
      <Icon className="size-3" />
      {children}
    </span>
  )
}
