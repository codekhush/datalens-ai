import type { LucideIcon } from 'lucide-react'

interface ComingSoonProps {
  icon: LucideIcon
  features: string[]
}

/** Temporary placeholder so every route renders something while we build pages one by one. */
export function ComingSoon({ icon: Icon, features }: ComingSoonProps) {
  return (
    <div className="p-6">
      <div className="rounded-xl border border-dashed border-line bg-panel p-8">
        <Icon className="mb-4 size-6 text-accent" />
        <p className="mb-3 text-sm font-medium">Planned for this page</p>
        <ul className="space-y-1.5 text-sm text-muted">
          {features.map((f) => (
            <li key={f} className="flex gap-2">
              <span className="text-accent">•</span>
              {f}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
