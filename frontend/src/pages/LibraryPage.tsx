import clsx from 'clsx'
import { FileText, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { DocumentDetail } from '@/components/library/DocumentDetail'
import { StatusBadge } from '@/components/library/StatusBadge'
import { UploadDialog } from '@/components/library/UploadDialog'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/hooks/useAuth'
import { useDeleteDocument, useDocuments, useReindexDocument } from '@/hooks/useDocuments'
import { formatBytes, formatNumber } from '@/lib/format'
import type { DocumentInfo, DocumentStatus } from '@/types/api'

export function LibraryPage() {
  const { data: docs = [], isPending, isError, error } = useDocuments()
  const reindex = useReindexDocument()
  const remove = useDeleteDocument()
  const { requireAdmin } = useAuth()

  // The open document lives in the URL (?doc=tcs_fy24), so a detail view can be linked/bookmarked
  // and the browser's Back button closes it.
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('doc')
  const openDoc = (id: string) => setParams({ doc: id })
  // Guard: <dialog> also fires onClose when it closes because the URL changed (e.g. Back button).
  const closeDoc = () => params.has('doc') && setParams({})

  const [uploadOpen, setUploadOpen] = useState(false)
  const [toDelete, setToDelete] = useState<DocumentInfo | null>(null)
  const [query, setQuery] = useState('')
  const [company, setCompany] = useState('all')
  const [status, setStatus] = useState<'all' | DocumentStatus>('all')

  const companies = useMemo(() => [...new Set(docs.map((d) => d.company))].sort(), [docs])

  // Filtering happens in the browser — fine for tens of documents.
  const filtered = docs.filter(
    (d) =>
      (company === 'all' || d.company === company) &&
      (status === 'all' || d.status === status) &&
      `${d.company} ${d.fiscal_year} ${d.filename}`.toLowerCase().includes(query.toLowerCase()),
  )

  const indexed = docs.filter((d) => d.status === 'indexed')
  const totals = {
    reports: docs.length,
    indexed: indexed.length,
    pages: indexed.reduce((s, d) => s + (d.pages ?? 0), 0),
    chunks: indexed.reduce((s, d) => s + (d.chunks ?? 0), 0),
  }

  const doReindex = (doc: DocumentInfo) =>
    reindex.mutate(doc.id, {
      onSuccess: () => toast.info(`Re-indexing ${doc.filename}`),
      onError: (e) => toast.error(e.message),
    })

  const doDelete = () => {
    if (!toDelete) return
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success(`Deleted ${toDelete.filename}`)
        if (selectedId === toDelete.id) closeDoc()
        setToDelete(null)
      },
      onError: (e) => toast.error(e.message),
    })
  }

  const selected = docs.find((d) => d.id === selectedId)

  return (
    <>
      <PageHeader
        title="Library"
        description="Annual report PDFs the agent searches. Upload, re-index or remove reports."
        actions={
          <Button variant="primary" onClick={() => requireAdmin(() => setUploadOpen(true))}>
            <Plus className="size-4" />
            Upload PDF
          </Button>
        }
      />

      <div className="space-y-5 p-6">
        {/* Summary */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Reports" value={totals.reports} />
          <StatCard label="Indexed" value={totals.indexed} />
          <StatCard label="Pages indexed" value={totals.pages} />
          <StatCard label="Chunks in index" value={totals.chunks} />
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search reports…" className="pl-9" />
          </div>
          <Select value={company} onChange={(e) => setCompany(e.target.value)} className="sm:w-44" aria-label="Company">
            <option value="all">All companies</option>
            {companies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="sm:w-44"
            aria-label="Status"
          >
            <option value="all">Any status</option>
            <option value="indexed">Indexed</option>
            <option value="parsing">Parsing</option>
            <option value="queued">Queued</option>
            <option value="failed">Failed</option>
          </Select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-panel text-left text-xs text-subtle">
              <tr>
                <Th>Report</Th>
                <Th>Status</Th>
                <Th align="right">Pages</Th>
                <Th align="right">Chunks</Th>
                <Th align="right">Size</Th>
                <Th>Uploaded</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {isPending && <PlaceholderRows />}
              {isError && <EmptyRow>Could not load documents: {error.message}</EmptyRow>}
              {!isPending && !isError && filtered.length === 0 && (
                <EmptyRow>{docs.length === 0 ? 'No reports yet — upload one to get started.' : 'No reports match these filters.'}</EmptyRow>
              )}
              {filtered.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => openDoc(d.id)}
                  className={clsx(
                    'cursor-pointer border-t border-line transition-colors hover:bg-panel',
                    selectedId === d.id && 'bg-panel',
                  )}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <FileText className="size-4 shrink-0 text-subtle" />
                      <div className="min-w-0">
                        <div className="font-medium">
                          {d.company} <span className="text-muted">{d.fiscal_year}</span>
                        </div>
                        <div className="truncate text-xs text-subtle">{d.filename}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-muted">{d.pages !== null ? formatNumber(d.pages) : '—'}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-muted">{d.chunks !== null ? formatNumber(d.chunks) : '—'}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-muted">{formatBytes(d.size_bytes)}</td>
                  <td className="px-4 py-3 text-xs text-muted">{new Date(d.uploaded_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {/* stopPropagation: clicking an action shouldn't also open the row */}
                    <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Re-index"
                        aria-label={`Re-index ${d.filename}`}
                        disabled={d.status === 'queued' || d.status === 'parsing'}
                        onClick={() => requireAdmin(() => doReindex(d))}
                      >
                        <RefreshCw className="size-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Delete"
                        aria-label={`Delete ${d.filename}`}
                        className="hover:text-red-300"
                        onClick={() => requireAdmin(() => setToDelete(d))}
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

      <UploadDialog open={uploadOpen} onClose={() => setUploadOpen(false)} companies={companies} />

      <Dialog
        open={selectedId !== null}
        onClose={closeDoc}
        placement="right"
        title={selected ? `${selected.company} ${selected.fiscal_year}` : 'Report'}
        description={selected?.filename}
      >
        {selectedId && (
          <DocumentDetail
            id={selectedId}
            reindexing={reindex.isPending}
            onReindex={() => selected && requireAdmin(() => doReindex(selected))}
            onDelete={() => selected && requireAdmin(() => setToDelete(selected))}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete report?"
        message={
          toDelete
            ? `${toDelete.filename} and its ${toDelete.chunks ?? 0} chunks will be removed from the index. The agent will no longer be able to cite it.`
            : ''
        }
        loading={remove.isPending}
        onConfirm={doDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-4 py-3">
      <div className="text-xs text-subtle">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums">{formatNumber(value)}</div>
    </div>
  )
}

function Th({ children, align = 'left' }: { children: ReactNode; align?: 'left' | 'right' }) {
  return <th className={clsx('px-4 py-2.5 font-medium', align === 'right' && 'text-right')}>{children}</th>
}

function EmptyRow({ children }: { children: ReactNode }) {
  return (
    <tr className="border-t border-line">
      <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted">
        {children}
      </td>
    </tr>
  )
}

function PlaceholderRows() {
  return Array.from({ length: 4 }).map((_, i) => (
    <tr key={i} className="border-t border-line">
      <td colSpan={7} className="px-4 py-3">
        <div className="h-8 animate-pulse rounded bg-panel-2" />
      </td>
    </tr>
  ))
}
