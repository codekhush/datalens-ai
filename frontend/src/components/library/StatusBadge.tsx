import clsx from 'clsx'
import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react'
import type { DocumentStatus } from '@/types/api'

const styles: Record<DocumentStatus, { label: string; icon: typeof Clock; className: string }> = {
  queued: { label: 'Queued', icon: Clock, className: 'bg-panel-2 text-muted' },
  parsing: { label: 'Parsing', icon: Loader2, className: 'bg-amber-400/10 text-amber-300' },
  indexed: { label: 'Indexed', icon: CheckCircle2, className: 'bg-accent-soft text-accent-strong' },
  failed: { label: 'Failed', icon: AlertCircle, className: 'bg-red-400/10 text-red-300' },
}

export function StatusBadge({ status }: { status: DocumentStatus }) {
  const { label, icon: Icon, className } = styles[status]
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium', className)}>
      <Icon className={clsx('size-3', status === 'parsing' && 'animate-spin')} />
      {label}
    </span>
  )
}
