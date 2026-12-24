import { SERIES_COLORS } from '@/lib/chartColors'
import { CATEGORIES } from '@/lib/evals'
import type { QuestionCategory } from '@/types/api'

/** Coloured dot + text label — the label carries the meaning, colour only helps scanning. */
export function CategoryBadge({ category }: { category: QuestionCategory }) {
  const i = CATEGORIES.findIndex((c) => c.key === category)
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-line px-1.5 py-0.5 text-[11px] whitespace-nowrap text-muted">
      <span className="size-1.5 rounded-full" style={{ background: SERIES_COLORS[i] }} />
      {CATEGORIES[i]?.label ?? category}
    </span>
  )
}
