import type { ReactElement, ReactNode } from 'react'
import {
  Bar,
  BarChart,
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
import { CHART, SERIES_COLORS } from '@/lib/chartColors'
import { formatMs, formatUsd } from '@/lib/format'

/**
 * The three Insights charts. Each shows ONE measure on ONE axis — cost, latency
 * and tool usage have different units, so they get separate charts instead of
 * a dual-axis combo (which makes readers compare scales that aren't comparable).
 */

const axisProps = {
  stroke: CHART.grid,
  tick: { fill: CHART.axisText, fontSize: 11 },
  tickLine: false,
} as const

const legendProps = {
  verticalAlign: 'top' as const,
  align: 'left' as const,
  height: 28,
  wrapperStyle: { fontSize: 12 },
  formatter: (value: string) => <span className="text-muted">{value}</span>,
}

// ─── Cost per day, stacked by model ────────────────────────────────────────

export interface CostDay {
  day: string // display label, e.g. "24 Dec"
  [model: string]: number | string
}

export function CostPerDayChart({ data, models, colorOf }: { data: CostDay[]; models: string[]; colorOf: (m: string) => string }) {
  return (
    <ChartFrame>
      <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 4 }} barCategoryGap="30%">
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} minTickGap={16} />
        <YAxis {...axisProps} axisLine={false} width={52} tickFormatter={(v: number) => `$${v.toFixed(v < 0.1 ? 3 : 2)}`} />
        <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={(p) => <SeriesTooltip {...p} format={formatUsd} total />} />
        <Legend {...legendProps} iconType="square" />
        {models.map((m, i) => (
          <Bar
            key={m}
            dataKey={m}
            name={m}
            stackId="cost"
            fill={colorOf(m)}
            maxBarSize={24}
            // Round only the top of the stack; 2px surface stroke = gap between segments
            radius={i === models.length - 1 ? [4, 4, 0, 0] : 0}
            stroke={CHART.surface}
            strokeWidth={2}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ChartFrame>
  )
}

// ─── Latency p50 / p95 per day ─────────────────────────────────────────────

export interface LatencyDay {
  day: string
  p50: number | null
  p95: number | null
}

const P50 = SERIES_COLORS[2] // aqua
const P95 = SERIES_COLORS[3] // yellow — adjacent pair validated for colour-blind separation

export function LatencyChart({ data }: { data: LatencyDay[] }) {
  return (
    <ChartFrame>
      <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 4 }}>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} minTickGap={16} padding={{ left: 12, right: 12 }} />
        <YAxis {...axisProps} axisLine={false} width={52} tickFormatter={(v: number) => formatMs(v)} />
        <Tooltip cursor={{ stroke: CHART.cursor }} content={(p) => <SeriesTooltip {...p} format={formatMs} />} />
        <Legend {...legendProps} iconType="plainline" />
        {(
          [
            ['p95', 'p95 (slow tail)', P95],
            ['p50', 'p50 (median)', P50],
          ] as const
        ).map(([key, name, color]) => (
          <Line
            key={key}
            dataKey={key}
            name={name}
            stroke={color}
            strokeWidth={2}
            dot={{ r: 4, fill: color, stroke: CHART.surface, strokeWidth: 2 }}
            activeDot={{ r: 5, fill: color, stroke: CHART.surface, strokeWidth: 2 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ChartFrame>
  )
}

// ─── Tool usage ────────────────────────────────────────────────────────────

export interface ToolUsage {
  tool: string
  queries: number
  share: number // 0–1 of all queries in range
}

/** Horizontal bars, one series → one colour, no legend; value labelled at each bar's tip. */
export function ToolUsageChart({ data }: { data: ToolUsage[] }) {
  return (
    <ChartFrame>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 56, bottom: 0, left: 4 }} barCategoryGap="35%">
        <CartesianGrid stroke={CHART.grid} horizontal={false} />
        <XAxis type="number" {...axisProps} allowDecimals={false} />
        <YAxis type="category" dataKey="tool" {...axisProps} axisLine={false} width={120} tick={{ fill: CHART.axisText, fontSize: 11, fontFamily: 'var(--font-mono)' }} />
        <Tooltip
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          content={({ active, payload }) =>
            active && payload?.[0] ? (
              <TooltipBox title={String(payload[0].payload.tool)}>
                <Row label="Queries" value={String(payload[0].payload.queries)} />
                <Row label="Share of queries" value={`${Math.round(payload[0].payload.share * 100)}%`} />
              </TooltipBox>
            ) : null
          }
        />
        <Bar
          dataKey="queries"
          fill={SERIES_COLORS[6]}
          maxBarSize={24}
          radius={[0, 4, 4, 0]}
          isAnimationActive={false}
          label={{ position: 'right', fill: CHART.label, fontSize: 11 }}
        />
      </BarChart>
    </ChartFrame>
  )
}

// ─── Shared bits ───────────────────────────────────────────────────────────

function ChartFrame({ children }: { children: ReactElement }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  )
}

function SeriesTooltip({ active, payload, label, format, total }: TooltipContentProps & { format: (v: number) => string; total?: boolean }) {
  if (!active || !payload?.length) return null
  const values = payload.filter((p) => typeof p.value === 'number')
  return (
    <TooltipBox title={String(label)}>
      {values.map((p) => (
        <Row key={String(p.dataKey)} label={String(p.name)} value={format(Number(p.value))} color={p.color} />
      ))}
      {total && values.length > 1 && <Row label="Total" value={format(values.reduce((s, p) => s + Number(p.value), 0))} />}
      {values.length === 0 && <div className="text-subtle">No queries</div>}
    </TooltipBox>
  )
}

function TooltipBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-xs shadow-xl">
      <div className="mb-1.5 font-medium text-fg">{title}</div>
      {children}
    </div>
  )
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center justify-between gap-6 py-0.5">
      <span className="flex items-center gap-1.5 text-muted">
        {color && <span className="size-2 rounded-sm" style={{ background: color }} />}
        {label}
      </span>
      <span className="font-mono text-fg tabular-nums">{value}</span>
    </div>
  )
}
