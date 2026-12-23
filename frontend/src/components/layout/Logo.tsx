import { ScanSearch } from 'lucide-react'

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent">
        <ScanSearch className="size-4.5" />
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold tracking-tight">DataLens AI</div>
        <div className="text-[11px] text-subtle">Agentic RAG over reports</div>
      </div>
    </div>
  )
}
