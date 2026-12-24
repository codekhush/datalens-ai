import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { useDocument } from '@/hooks/useDocuments'
import { formatBytes, formatNumber } from '@/lib/format'
import { StatusBadge } from './StatusBadge'

interface DocumentDetailProps {
  id: string
  onReindex: () => void
  onDelete: () => void
  reindexing: boolean
}

/** Body of the slide-over panel: metadata, error, and a preview of the chunks the retriever searches. */
export function DocumentDetail({ id, onReindex, onDelete, reindexing }: DocumentDetailProps) {
  const { data: doc, isPending, isError, error } = useDocument(id)

  if (isPending) return <div className="h-40 animate-pulse rounded-lg bg-panel-2" />
  if (isError) return <p className="text-sm text-red-300">{error.message}</p>

  const processing = doc.status === 'queued' || doc.status === 'parsing'

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line text-sm">
        <Stat label="Status" value={<StatusBadge status={doc.status} />} />
        <Stat label="File" value={<span className="truncate">{doc.filename}</span>} />
        <Stat label="Pages" value={doc.pages !== null ? formatNumber(doc.pages) : '—'} />
        <Stat label="Chunks" value={doc.chunks !== null ? formatNumber(doc.chunks) : '—'} />
        <Stat label="Size" value={formatBytes(doc.size_bytes)} />
        <Stat label="Uploaded" value={new Date(doc.uploaded_at).toLocaleString()} />
      </dl>

      {doc.error && (
        <div className="flex gap-2 rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2.5 text-sm text-red-300">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          {doc.error}
        </div>
      )}

      <div className="flex gap-2">
        <Button onClick={onReindex} loading={reindexing} disabled={processing}>
          <RefreshCw className="size-3.5" />
          Re-index
        </Button>
        <Button variant="ghost" onClick={onDelete} className="text-red-300 hover:text-red-200">
          <Trash2 className="size-3.5" />
          Delete
        </Button>
      </div>

      <section>
        <h3 className="mb-1 text-sm font-medium">Chunk preview</h3>
        <p className="mb-3 text-xs text-subtle">
          The PDF is split into overlapping chunks (~800 tokens). Each keeps its page number, so answers can cite it.
        </p>
        {processing && <p className="text-sm text-muted">Chunks appear once indexing finishes…</p>}
        {doc.status === 'failed' && <p className="text-sm text-muted">No chunks — ingestion failed.</p>}
        <ol className="space-y-2">
          {doc.chunk_preview.map((c) => (
            <li key={c.chunk_id} className="rounded-lg border border-line bg-bg p-3">
              <div className="mb-1.5 flex gap-3 font-mono text-[11px] text-subtle">
                <span>{c.chunk_id}</span>
                <span>p.{c.page}</span>
                <span>{c.tokens} tokens</span>
              </div>
              <p className="text-sm leading-relaxed text-muted">{c.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 bg-panel px-3 py-2.5">
      <dt className="text-[11px] text-subtle">{label}</dt>
      <dd className="mt-0.5 flex min-w-0 text-fg">{value}</dd>
    </div>
  )
}
