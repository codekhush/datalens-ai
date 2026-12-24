import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { FinancialFormDialog } from '@/components/data/FinancialFormDialog'
import { ImportDialog } from '@/components/data/ImportDialog'
import { TrendChart } from '@/components/data/TrendChart'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/hooks/useAuth'
import { useDeleteFinancial, useFinancials, useUpdateFinancial } from '@/hooks/useFinancials'
import { seriesColor } from '@/lib/chartColors'
import { cn } from '@/lib/cn'
import { downloadText, METRICS, toCsv } from '@/lib/financials'
import type { FinancialRow, FinancialRowInput } from '@/types/api'

export function DataPage() {
  const { data: rows = [], isPending, isError, error } = useFinancials()
  const remove = useDeleteFinancial()
  const update = useUpdateFinancial()
  const { requireAdmin } = useAuth()

  const [metricKey, setMetricKey] = useState<(typeof METRICS)[number]['key']>('revenue_cr')
  const [company, setCompany] = useState('all')
  // `form` is null when closed; `editing` null inside it means "add new".
  const [form, setForm] = useState<{ editing: FinancialRow | null } | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [toDelete, setToDelete] = useState<FinancialRow | null>(null)

  const metric = METRICS.find((m) => m.key === metricKey)!
  // Sorted list of every company — fixes each company's chart colour even when filtered.
  const companies = useMemo(() => [...new Set(rows.map((r) => r.company))].sort(), [rows])

  const visible = rows
    .filter((r) => company === 'all' || r.company === company)
    .sort((a, b) => a.company.localeCompare(b.company) || a.fiscal_year.localeCompare(b.fiscal_year))

  const exportCsv = () => {
    downloadText(`financials_${new Date().toISOString().slice(0, 10)}.csv`, toCsv(visible))
    toast.success(`Exported ${visible.length} rows`)
  }

  // If the server rejects the edit, the hook has already rolled the table back; we explain why.
  const doUpdate = (id: number, row: FinancialRowInput) => {
    const label = `${row.company} ${row.fiscal_year}`
    update.mutate(
      { id, row },
      {
        onSuccess: () => toast.success(`Updated ${label}`),
        onError: (e) => toast.error(`Couldn't update ${label}`, { description: `${e.message} Changes were reverted.` }),
      },
    )
  }

  const doDelete = () => {
    if (!toDelete) return
    const label = `${toDelete.company} ${toDelete.fiscal_year}`
    // Optimistic: the row disappears now; close the prompt without waiting.
    remove.mutate(toDelete.id, {
      onSuccess: () => toast.success(`Deleted ${label}`),
      onError: (e) => toast.error(`Couldn't delete ${label}`, { description: `${e.message} The row was restored.` }),
    })
    setToDelete(null)
  }

  return (
    <>
      <PageHeader
        title="Data"
        description="The financials table the query_sql tool reads. Amounts in ₹ crore."
        actions={
          <>
            <Button onClick={() => requireAdmin(() => setImportOpen(true))}>
              <Upload className="size-4" /> Import
            </Button>
            <Button onClick={exportCsv} disabled={visible.length === 0}>
              <Download className="size-4" /> Export
            </Button>
            <Button variant="primary" onClick={() => requireAdmin(() => setForm({ editing: null }))}>
              <Plus className="size-4" /> Add row
            </Button>
          </>
        }
      />

      <div className="space-y-5 p-6">
        {/* Filters — one row, above everything they affect */}
        <div className="flex flex-wrap items-center gap-2">
          <Select value={company} onChange={(e) => setCompany(e.target.value)} className="sm:w-48" aria-label="Company">
            <option value="all">All companies</option>
            {companies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <div role="tablist" aria-label="Metric" className="flex flex-wrap gap-1 rounded-lg border border-line bg-panel p-1">
            {METRICS.map((m) => (
              <button
                key={m.key}
                role="tab"
                aria-selected={m.key === metricKey}
                onClick={() => setMetricKey(m.key)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs transition-colors',
                  m.key === metricKey ? 'bg-panel-2 text-fg' : 'text-muted hover:text-fg',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chart */}
        <section className="rounded-xl border border-line bg-panel p-4">
          <h2 className="mb-2 text-sm font-medium">
            {metric.label} by year <span className="font-normal text-subtle">· {metric.unit}</span>
          </h2>
          {isPending ? (
            <div className="h-72 animate-pulse rounded-lg bg-panel-2" />
          ) : (
            <TrendChart rows={visible} metric={metric} companies={companies} />
          )}
        </section>

        {/* Table — doubles as the chart's accessible "table view" */}
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-panel text-xs text-subtle">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Company</th>
                <th className="px-4 py-2.5 text-left font-medium">Year</th>
                {METRICS.map((m) => (
                  <th
                    key={m.key}
                    className={cn('px-4 py-2.5 text-right font-medium', m.key === metricKey && 'text-fg')}
                  >
                    {m.label}
                    <div className="font-normal text-subtle">{m.unit}</div>
                  </th>
                ))}
                <th className="px-4 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {isPending && (
                <tr>
                  <td colSpan={9} className="px-4 py-3">
                    <div className="h-24 animate-pulse rounded bg-panel-2" />
                  </td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-muted">
                    Could not load data: {error.message}
                  </td>
                </tr>
              )}
              {!isPending && visible.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-muted">
                    No rows yet — add one or import a CSV.
                  </td>
                </tr>
              )}
              {visible.map((r) => (
                <tr key={r.id} className="group border-t border-line hover:bg-panel">
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-0.5 w-3 rounded"
                        style={{ background: seriesColor(companies, r.company) }}
                      />
                      {r.company}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted">{r.fiscal_year}</td>
                  {METRICS.map((m) => {
                    const v = r[m.key]
                    return (
                      <td
                        key={m.key}
                        className={cn(
                          'px-4 py-2.5 text-right font-mono text-xs whitespace-nowrap tabular-nums',
                          m.key === metricKey ? 'text-fg' : 'text-muted',
                        )}
                      >
                        {v === null ? <span className="text-subtle">—</span> : m.cell(v)}
                      </td>
                    )
                  })}
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" aria-label={`Edit ${r.company} ${r.fiscal_year}`} onClick={() => requireAdmin(() => setForm({ editing: r }))}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${r.company} ${r.fiscal_year}`}
                        className="hover:text-red-300"
                        onClick={() => requireAdmin(() => setToDelete(r))}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <FinancialFormDialog
          key={form.editing?.id ?? 'new'} // new key → fresh form state each time it opens
          open
          editing={form.editing}
          companies={companies}
          onClose={() => setForm(null)}
          onUpdate={doUpdate}
        />
      )}
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
      <ConfirmDialog
        open={toDelete !== null}
        title="Delete row?"
        message={toDelete ? `${toDelete.company} ${toDelete.fiscal_year} will be removed from the financials table.` : ''}
        onConfirm={doDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
