import clsx from 'clsx'
import { Database, FileText, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { Citation } from '@/types/api'

interface CitationsProps {
  citations: Citation[]
  /** Which citation is open (controlled by the parent so inline [n] clicks can open it too). */
  selected: number | null
  onSelect: (index: number | null) => void
}

/** Numbered source chips under an answer; clicking one shows the snippet and where it came from. */
export function Citations({ citations, selected, onSelect }: CitationsProps) {
  const cardRef = useRef<HTMLDivElement>(null)

  // When a citation opens, make sure its card is visible (it may open below the fold).
  // Runs only when `selected` changes — not on every re-render while other answers stream.
  useEffect(() => {
    if (selected !== null) cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selected])

  if (citations.length === 0) return null
  const open = selected !== null ? citations[selected] : null

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {citations.map((c, i) => {
          const Icon = c.source_type === 'sql' ? Database : FileText
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSelect(selected === i ? null : i)}
              className={clsx(
                'flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors',
                selected === i
                  ? 'border-accent/50 bg-accent-soft text-accent-strong'
                  : 'border-line text-muted hover:border-subtle hover:text-fg',
              )}
            >
              <span className="font-mono text-[10px] opacity-70">{i + 1}</span>
              <Icon className="size-3" />
              {sourceLabel(c)}
            </button>
          )
        })}
      </div>

      {open && (
        <div
          ref={cardRef}
          className="relative rounded-lg border border-line bg-bg p-3 text-sm"
        >
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="absolute top-2 right-2 rounded p-1 text-subtle hover:bg-panel-2 hover:text-fg"
            aria-label="Close citation"
          >
            <X className="size-3.5" />
          </button>
          <div className="mb-1.5 text-xs text-subtle">
            {open.source_type === 'sql' ? 'SQL · financials table' : 'Annual report'} · {sourceLabel(open)}
          </div>
          <p className={clsx('pr-6 text-muted', open.source_type === 'sql' ? 'font-mono text-xs' : 'italic')}>
            {open.source_type === 'document' ? `“${open.snippet}”` : open.snippet}
          </p>
        </div>
      )}
    </div>
  )
}

function sourceLabel(c: Citation) {
  const parts = [c.company, c.fiscal_year].filter(Boolean).join(' ')
  return c.page ? `${parts} · p.${c.page}` : parts || 'source'
}
