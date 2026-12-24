import { useDocuments } from '@/hooks/useDocuments'
import { config } from '@/lib/config'

/**
 * Tiny summary in the sidebar footer. It's the first component that reads
 * from the (mock) API — a smoke test for the whole data layer.
 */
export function DatasetStatus() {
  const { data, isPending, isError } = useDocuments()

  const indexed = data?.filter((d) => d.status === 'indexed') ?? []
  const companies = new Set(indexed.map((d) => d.company)).size

  return (
    <div className="space-y-1.5 text-xs">
      <div className="flex items-center gap-2 text-subtle">
        <span className={`size-1.5 rounded-full ${config.useMocks ? 'bg-amber-400' : 'bg-accent'}`} />
        {config.useMocks ? 'Mock API (in-browser)' : 'Live API'}
      </div>
      <div className="text-muted">
        {isPending && 'Loading dataset…'}
        {isError && <span className="text-red-400">API unreachable</span>}
        {data && `${companies} companies · ${indexed.length} reports indexed`}
      </div>
    </div>
  )
}
