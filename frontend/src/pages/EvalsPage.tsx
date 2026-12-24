import { useSearchParams } from 'react-router'
import { GoldenSetTab } from '@/components/evals/GoldenSetTab'
import { RunsTab } from '@/components/evals/RunsTab'
import { PageHeader } from '@/components/ui/PageHeader'
import { cn } from '@/lib/cn'

const TABS = [
  { key: 'runs', label: 'Runs' },
  { key: 'golden', label: 'Golden set' },
] as const

export function EvalsPage() {
  // Active tab lives in the URL (?tab=golden) so it survives refresh and can be linked.
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'golden' ? 'golden' : 'runs'

  return (
    <>
      <PageHeader
        title="Evals"
        description="Measure the agent on questions with known answers — and see whether a change actually helped."
      />
      <div className="border-b border-line px-6">
        <div role="tablist" className="-mb-px flex gap-5">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setParams(t.key === 'runs' ? {} : { tab: t.key })}
              className={cn(
                'border-b-2 py-2.5 text-sm transition-colors',
                tab === t.key ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="p-6">{tab === 'runs' ? <RunsTab /> : <GoldenSetTab />}</div>
    </>
  )
}
