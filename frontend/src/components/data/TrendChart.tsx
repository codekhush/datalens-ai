import { useMemo } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { CHART, seriesColor } from '@/lib/chartColors'
import { cn } from '@/lib/cn'
import type { MetricDef } from '@/lib/financials'
import type { FinancialRow } from '@/types/api'

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 2 })

interface TrendChartProps {
  rows: FinancialRow[]
  metric: MetricDef
  /** All companies in the table (sorted) — fixes each company's colour slot. */
  companies: string[]
}

type Point = { fiscal_year: string } & Record<string, number | null | string>

export function TrendChart({ rows, metric, companies }: TrendChartProps) {
  // Reshape rows (one per company-year) into one point per year: { fiscal_year, Infosys: 121641, TCS: … }
  const { data, series, missing } = useMemo(() => {
    const years = [...new Set(rows.map((r) => r.fiscal_year))].sort()
    // Only companies with at least one value for this metric get a line (and a legend entry).
    const present = companies.filter((c) => rows.some((r) => r.company === c && r[metric.key] !== null))
    const missing = companies.filter((c) => rows.some((r) => r.company === c) && !present.includes(c))
    const data: Point[] = years.map((y) => {
      const point: Point = { fiscal_year: y }
      for (const c of present) {
        point[c] = rows.find((r) => r.company === c && r.fiscal_year === y)?.[metric.key] ?? null
      }
      return point
    })
    return { data, series: present, missing }
  }, [rows, metric, companies])

  const colorOf = (company: string) => seriesColor(companies, company)
  const hasGaps = data.some((p) => series.some((c) => p[c] === null))

  if (data.length === 0) {
    return <div className="grid h-72 place-items-center text-sm text-muted">No data to chart.</div>
  }

  return (
    <div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 88, bottom: 4, left: 4 }}>
            {/* Recessive grid: horizontal hairlines only, solid */}
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            <XAxis
              dataKey="fiscal_year"
              stroke={CHART.grid}
              tick={{ fill: CHART.axisText, fontSize: 11 }}
              tickLine={false}
              padding={{ left: 24, right: 24 }}
            />
            <YAxis
              stroke={CHART.grid}
              tick={{ fill: CHART.axisText, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(v: number) => compact.format(v)}
              label={{ value: metric.unit, angle: -90, position: 'insideLeft', fill: CHART.axisText, fontSize: 11, dx: 4 }}
            />
            {/* Crosshair + tooltip on hover */}
            <Tooltip
              cursor={{ stroke: CHART.cursor, strokeWidth: 1 }}
              content={(props) => <ChartTooltip {...props} metric={metric} />}
            />
            <Legend
              verticalAlign="top"
              align="left"
              height={28}
              iconType="plainline"
              wrapperStyle={{ fontSize: 12, color: CHART.axisText }}
              formatter={(value) => <span className="text-muted">{value}</span>}
            />
            {series.map((company) => (
              <Line
                key={company}
                type="monotone"
                dataKey={company}
                name={company}
                stroke={colorOf(company)}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                connectNulls={false} // a missing value is a gap, not a guess
                isAnimationActive={false}
                // ≥8px markers with a 2px surface-colour ring so crossings stay legible
                dot={{ r: 4, fill: colorOf(company), stroke: CHART.surface, strokeWidth: 2 }}
                activeDot={{ r: 5, fill: colorOf(company), stroke: CHART.surface, strokeWidth: 2 }}
                // Direct label at the line's end only — never a number on every point
                label={(p: { x?: number | string; y?: number | string; index?: number; value?: unknown }) =>
                  p.index === lastIndex(data, company) && typeof p.value === 'number' ? (
                    <text key={company} x={Number(p.x) + 10} y={Number(p.y)} dy={4} fill={CHART.label} fontSize={11}>
                      {company}
                    </text>
                  ) : (
                    <g key={`${company}-${p.index}`} />
                  )
                }
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {(hasGaps || missing.length > 0) && (
        <p className="mt-2 text-xs text-subtle">
          {missing.length > 0 && `No ${metric.label.toLowerCase()} data for ${missing.join(', ')}. `}
          {hasGaps && 'Gaps in a line mean a missing value.'}
        </p>
      )}
    </div>
  )
}

function lastIndex(data: Point[], company: string) {
  for (let i = data.length - 1; i >= 0; i--) if (typeof data[i][company] === 'number') return i
  return -1
}

function ChartTooltip({ active, payload, label, metric }: TooltipContentProps & { metric: MetricDef }) {
  if (!active || !payload?.length) return null
  // Largest value first, so the tooltip order matches the lines top-to-bottom
  const items = [...payload].sort((a, b) => (Number(b.value) || -Infinity) - (Number(a.value) || -Infinity))
  return (
    <div className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-xs shadow-xl">
      <div className="mb-1.5 font-medium text-fg">
        {String(label)} · {metric.label}
      </div>
      {items.map((item) => (
        <div key={String(item.dataKey)} className="flex items-center justify-between gap-6 py-0.5">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="h-0.5 w-3 rounded" style={{ background: item.color }} />
            {item.name}
          </span>
          <span className={cn('font-mono tabular-nums', item.value === null ? 'text-subtle' : 'text-fg')}>
            {typeof item.value === 'number' ? metric.format(item.value) : 'n/a'}
          </span>
        </div>
      ))}
    </div>
  )
}
