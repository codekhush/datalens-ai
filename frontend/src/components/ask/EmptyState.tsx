import clsx from 'clsx'
import { ScanSearch } from 'lucide-react'
import { useDocuments } from '@/hooks/useDocuments'
import { useExamples } from '@/hooks/useExamples'

/** Shown before the first question: intro, example questions and the dataset panel. */
export function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-12 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
        <ScanSearch className="size-6" />
      </div>
      <h2 className="text-2xl font-semibold tracking-tight">Ask the annual reports</h2>
      <p className="mt-2 max-w-md text-sm text-muted">
        DataLens searches report PDFs and a financials table, runs calculations, and answers with citations — or
        tells you when the data doesn&apos;t have the answer.
      </p>

      <ExampleQuestions onPick={onPick} />
      <DatasetPanel />
    </div>
  )
}

function ExampleQuestions({ onPick }: { onPick: (q: string) => void }) {
  const { data: examples, isPending } = useExamples()

  return (
    <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
      {isPending &&
        Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-panel" />)}
      {examples?.map((q) => (
        <button
          key={q}
          type="button"
          onClick={() => onPick(q)}
          className="rounded-xl border border-line bg-panel px-4 py-3 text-left text-sm text-muted transition-colors hover:border-accent/40 hover:text-fg"
        >
          {q}
        </button>
      ))}
    </div>
  )
}

/** Company × year grid showing which reports are indexed (spec §8 "dataset panel"). */
function DatasetPanel() {
  const { data: docs } = useDocuments()
  if (!docs) return null

  const companies = [...new Set(docs.map((d) => d.company))]
  const years = [...new Set(docs.map((d) => d.fiscal_year))].sort()
  const statusOf = (c: string, y: string) => docs.find((d) => d.company === c && d.fiscal_year === y)?.status

  return (
    <div className="mt-10 w-full rounded-xl border border-line bg-panel p-4 text-left">
      <div className="mb-3 text-xs font-medium text-muted">Indexed dataset</div>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-subtle">
            <th className="pb-2 text-left font-normal">Company</th>
            {years.map((y) => (
              <th key={y} className="pb-2 text-center font-normal">
                {y}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {companies.map((c) => (
            <tr key={c} className="border-t border-line">
              <td className="py-2 text-fg">{c}</td>
              {years.map((y) => {
                const status = statusOf(c, y)
                return (
                  <td key={y} className="py-2 text-center">
                    <span
                      title={status ?? 'missing'}
                      className={clsx(
                        'inline-block size-2 rounded-full',
                        status === 'indexed' && 'bg-accent',
                        status === 'failed' && 'bg-red-400',
                        (status === 'queued' || status === 'parsing') && 'animate-pulse bg-amber-400',
                        !status && 'bg-line',
                      )}
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex gap-4 text-[11px] text-subtle">
        <Legend className="bg-accent" label="indexed" />
        <Legend className="bg-amber-400" label="processing" />
        <Legend className="bg-red-400" label="failed" />
      </div>
    </div>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={clsx('size-1.5 rounded-full', className)} />
      {label}
    </span>
  )
}
