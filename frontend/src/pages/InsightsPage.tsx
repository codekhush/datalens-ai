import { Search } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { CostPerDayChart, LatencyChart, ToolUsageChart, type CostDay, type LatencyDay } from '@/components/insights/InsightsCharts'
import { QueryDetail } from '@/components/insights/QueryDetail'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { useQueryLogs } from '@/hooks/useQueryLogs'
import { seriesColor } from '@/lib/chartColors'
import { cn } from '@/lib/cn'
import { formatMs, formatNumber, formatUsd } from '@/lib/format'
import { TOOLS } from '@/lib/evals'
import { dayKey, daysBetween, percentile, shortDay, sum } from '@/lib/stats'

const RANGES = [
  { key: '1d', label: '24 hours', days: 1 },
  { key: '7d', label: '7 days', days: 7 },
  { key: '14d', label: '14 days', days: 14 },
] as const
type RangeKey = (typeof RANGES)[number]['key']

// Fixed colour order for models so each model keeps its colour when filtered.
const MODEL_ORDER = ['gpt-4o-mini', 'gpt-4o']
const PAGE_SIZE = 20

export function InsightsPage() {
  // dataUpdatedAt = when this data was fetched. We use it as "now" for the time range: it's stable
  // across re-renders (unlike new Date()), and moves forward whenever fresh logs arrive.
  const { data: logs = [], isPending, isError, error, dataUpdatedAt } = useQueryLogs()
  const [range, setRange] = useState<RangeKey>('7d')
  const [model, setModel] = useState('all')
  const [search, setSearch] = useState('')
  const [shown, setShown] = useState(PAGE_SIZE)
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('q')

  const models = useMemo(
    () => [...new Set([...MODEL_ORDER, ...logs.map((l) => l.model)])].filter((m) => logs.some((l) => l.model === m)),
    [logs],
  )
  const colorOf = (m: string) => seriesColor([...new Set([...MODEL_ORDER, ...models])], m)

  // Everything below is derived from the raw logs + filters. useMemo skips the work
  // when nothing it depends on changed (e.g. while typing in the search box).
  const view = useMemo(() => {
    const days = RANGES.find((r) => r.key === range)!.days
    const now = new Date(dataUpdatedAt)
    const since = new Date(now.getTime() - days * 86_400_000)
    const inRange = logs.filter((l) => new Date(l.created_at) >= since && (model === 'all' || l.model === model))

    const latencies = inRange.map((l) => l.latency_ms)
    const kpis = {
      queries: inRange.length,
      p50: percentile(latencies, 50),
      p95: percentile(latencies, 95),
      totalCost: sum(inRange.map((l) => l.cost_usd)),
      avgCost: inRange.length ? sum(inRange.map((l) => l.cost_usd)) / inRange.length : 0,
      foundRate: inRange.length ? inRange.filter((l) => l.found).length / inRange.length : 0,
    }

    // Bucket per day — including empty days, so gaps in usage are visible.
    const dayKeys = daysBetween(since, now)
    const byDay = new Map(dayKeys.map((d) => [d, [] as typeof inRange]))
    for (const l of inRange) byDay.get(dayKey(l.created_at))?.push(l)

    const cost: CostDay[] = dayKeys.map((d) => {
      const row: CostDay = { day: shortDay(d) }
      for (const m of models) row[m] = +sum(byDay.get(d)!.filter((l) => l.model === m).map((l) => l.cost_usd)).toFixed(5)
      return row
    })
    const latency: LatencyDay[] = dayKeys.map((d) => {
      const ls = byDay.get(d)!.map((l) => l.latency_ms)
      return { day: shortDay(d), p50: ls.length ? percentile(ls, 50) : null, p95: ls.length ? percentile(ls, 95) : null }
    })
    const tools = TOOLS.map((tool) => {
      const queries = inRange.filter((l) => l.tools_used.includes(tool)).length
      return { tool, queries, share: inRange.length ? queries / inRange.length : 0 }
    }).sort((a, b) => b.queries - a.queries)

    return { inRange, kpis, cost, latency, tools }
  }, [logs, range, model, models, dataUpdatedAt])

  const tableRows = view.inRange.filter((l) => l.question.toLowerCase().includes(search.toLowerCase()))
  const selected = logs.find((l) => l.id === selectedId)
  const visibleModels = model === 'all' ? models : [model]

  return (
    <>
      <PageHeader title="Insights" description="Every question the agent answered: speed, cost and which tools it used." />

      <div className="space-y-5 p-6">
        {/* Filters — one row, above everything they affect */}
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Time range" className="flex gap-1 rounded-lg border border-line bg-panel p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                role="tab"
                aria-selected={range === r.key}
                onClick={() => setRange(r.key)}
                className={cn('rounded-md px-2.5 py-1 text-xs', range === r.key ? 'bg-panel-2 text-fg' : 'text-muted hover:text-fg')}
              >
                {r.label}
              </button>
            ))}
          </div>
          <Select value={model} onChange={(e) => setModel(e.target.value)} className="sm:w-44" aria-label="Model">
            <option value="all">All models</option>
            {models.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </div>

        {isError && <p className="text-sm text-red-300">Could not load query logs: {error.message}</p>}

        {/* KPI tiles — single headline numbers don't need a chart */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Queries" value={formatNumber(view.kpis.queries)} loading={isPending} />
          <Kpi label="Latency p50" value={formatMs(view.kpis.p50)} loading={isPending} />
          <Kpi label="Latency p95" value={formatMs(view.kpis.p95)} loading={isPending} />
          <Kpi label="Total cost" value={formatUsd(view.kpis.totalCost)} loading={isPending} />
          <Kpi label="Avg cost / query" value={formatUsd(view.kpis.avgCost)} loading={isPending} />
          <Kpi label="Answered from data" value={`${Math.round(view.kpis.foundRate * 100)}%`} loading={isPending} />
        </div>

        {/* Charts */}
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard title="Cost per day" subtitle="USD, stacked by model">
            <CostPerDayChart data={view.cost} models={visibleModels} colorOf={colorOf} />
          </ChartCard>
          <ChartCard title="Latency per day" subtitle="p50 = median · p95 = slowest 5%">
            <LatencyChart data={view.latency} />
          </ChartCard>
        </div>
        <ChartCard title="Tool usage" subtitle="Queries that called each tool (a query can use several)">
          <ToolUsageChart data={view.tools} />
        </ChartCard>

        {/* Query log */}
        <section className="rounded-xl border border-line">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <h2 className="text-sm font-medium">Query log</h2>
              <p className="text-xs text-subtle">{tableRows.length} queries · click one to see its details and trace</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions…" className="pl-9" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="text-left text-xs text-subtle">
                <tr>
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-4 py-2 font-medium">Question</th>
                  <th className="px-4 py-2 font-medium">Model</th>
                  <th className="px-4 py-2 font-medium">Tools</th>
                  <th className="px-4 py-2 text-right font-medium">Latency</th>
                  <th className="px-4 py-2 text-right font-medium">Tokens</th>
                  <th className="px-4 py-2 text-right font-medium">Cost</th>
                  <th className="px-4 py-2 font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.length === 0 && !isPending && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted">
                      No queries in this range.
                    </td>
                  </tr>
                )}
                {tableRows.slice(0, shown).map((l) => (
                  <tr key={l.id} onClick={() => setParams({ q: l.id })} className="cursor-pointer border-t border-line hover:bg-panel">
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap text-muted">
                      {new Date(l.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="max-w-sm truncate px-4 py-2.5" title={l.question}>
                      {l.question}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="flex items-center gap-1.5 font-mono text-xs text-muted">
                        <span className="size-2 rounded-sm" style={{ background: colorOf(l.model) }} />
                        {l.model}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-subtle">{l.tools_used.join(', ') || '—'}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">{formatMs(l.latency_ms)}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-muted tabular-nums">
                      {formatNumber(l.input_tokens + l.output_tokens)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">{formatUsd(l.cost_usd)}</td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap">
                      {l.found ? <span className="text-muted">{l.confidence} confidence</span> : <span className="text-subtle">not found</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {tableRows.length > shown && (
            <div className="border-t border-line px-4 py-3 text-center">
              <Button size="sm" variant="ghost" onClick={() => setShown((n) => n + PAGE_SIZE)}>
                Show more ({tableRows.length - shown} remaining)
              </Button>
            </div>
          )}
        </section>
      </div>

      <Dialog
        open={selectedId !== null}
        onClose={() => params.has('q') && setParams({})}
        placement="right"
        title="Query details"
        description={selected?.id}
      >
        {selected ? <QueryDetail log={selected} /> : <p className="text-sm text-muted">Query not found.</p>}
      </Dialog>
    </>
  )
}

function Kpi({ label, value, loading }: { label: string; value: string; loading: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-4 py-3">
      <div className="text-xs text-subtle">{label}</div>
      {loading ? <div className="mt-2 h-6 w-16 animate-pulse rounded bg-panel-2" /> : <div className="mt-1 text-xl font-semibold">{value}</div>}
    </div>
  )
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-panel p-4">
      <h2 className="text-sm font-medium">{title}</h2>
      <p className="mb-3 text-xs text-subtle">{subtitle}</p>
      {children}
    </section>
  )
}
