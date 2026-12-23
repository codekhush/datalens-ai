import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface MarkdownProps {
  text: string
  /** Called with a 0-based citation index when an inline [n] marker is clicked. */
  onCite?: (index: number) => void
}

/**
 * Renders the answer's markdown (lists, bold, tables via remark-gfm).
 *
 * The agent writes citation markers like "[1]". Before rendering, we turn each
 * into a markdown link to "#cite-1", then override how links render so those
 * become small clickable buttons instead of real links.
 */
export function Markdown({ text, onCite }: MarkdownProps) {
  // "[1]" → "[\[1\]](#cite-1)"   (but leave real links "[text](url)" alone)
  const withCiteLinks = text.replace(/\[(\d{1,2})\](?!\()/g, '[\\[$1\\]](#cite-$1)')

  return (
    <div className="prose prose-sm prose-invert max-w-none prose-p:leading-relaxed prose-strong:text-fg prose-table:text-xs prose-th:text-muted prose-td:py-1.5">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ href, children }) {
            if (href?.startsWith('#cite-')) {
              const n = Number(href.slice(6))
              return (
                <button
                  type="button"
                  onClick={() => onCite?.(n - 1)}
                  className="mx-0.5 rounded bg-accent-soft px-1 align-super font-mono text-[10px] text-accent-strong no-underline hover:bg-accent/25"
                >
                  {n}
                </button>
              )
            }
            return (
              <a href={href} target="_blank" rel="noreferrer" className="text-accent-strong">
                {children}
              </a>
            )
          },
        }}
      >
        {withCiteLinks}
      </ReactMarkdown>
    </div>
  )
}
