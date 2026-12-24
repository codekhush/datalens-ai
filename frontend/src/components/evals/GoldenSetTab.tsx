import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useAuth } from '@/hooks/useAuth'
import { useDeleteQuestion, useGoldenQuestions } from '@/hooks/useEvals'
import { cn } from '@/lib/cn'
import { CATEGORIES } from '@/lib/evals'
import type { GoldenQuestion, QuestionCategory } from '@/types/api'
import { CategoryBadge } from './CategoryBadge'
import { QuestionFormDialog } from './QuestionFormDialog'

export function GoldenSetTab() {
  const { data: questions = [], isPending, isError, error } = useGoldenQuestions()
  const remove = useDeleteQuestion()
  const { requireAdmin } = useAuth()
  const [filter, setFilter] = useState<'all' | QuestionCategory>('all')
  const [form, setForm] = useState<{ editing: GoldenQuestion | null } | null>(null)
  const [toDelete, setToDelete] = useState<GoldenQuestion | null>(null)

  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.key, questions.filter((q) => q.category === c.key).length]))
  const visible = questions.filter((q) => filter === 'all' || q.category === filter)
  const targetTotal = CATEGORIES.reduce((s, c) => s + c.target, 0)

  const doDelete = () => {
    if (!toDelete) return
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Question deleted')
        setToDelete(null)
      },
      onError: (e) => toast.error(e.message),
    })
  }

  return (
    <div className="space-y-5">
      {/* Coverage vs the spec's target mix — doubles as a category filter */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <CoverageCard label="All questions" count={questions.length} target={targetTotal} active={filter === 'all'} onClick={() => setFilter('all')} />
        {CATEGORIES.map((c) => (
          <CoverageCard
            key={c.key}
            label={c.label}
            count={counts[c.key]}
            target={c.target}
            active={filter === c.key}
            onClick={() => setFilter(c.key)}
          />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          {visible.length} question{visible.length === 1 ? '' : 's'}
          {filter !== 'all' && ` in ${CATEGORIES.find((c) => c.key === filter)?.label}`}
        </p>
        <Button variant="primary" onClick={() => requireAdmin(() => setForm({ editing: null }))}>
          <Plus className="size-4" /> Add question
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-panel text-left text-xs text-subtle">
            <tr>
              <th className="w-[38%] px-4 py-2.5 font-medium">Question</th>
              <th className="px-4 py-2.5 font-medium">Category</th>
              <th className="px-4 py-2.5 font-medium">Expected answer</th>
              <th className="px-4 py-2.5 font-medium">Tools</th>
              <th className="px-4 py-2.5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td colSpan={5} className="px-4 py-3">
                  <div className="h-24 animate-pulse rounded bg-panel-2" />
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted">
                  {error.message}
                </td>
              </tr>
            )}
            {!isPending && visible.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted">
                  No questions here yet.
                </td>
              </tr>
            )}
            {visible.map((q) => (
              <tr key={q.id} className="border-t border-line align-top hover:bg-panel">
                <td className="px-4 py-3">
                  <div>{q.question}</div>
                  {q.expected_sources.length > 0 && (
                    <div className="mt-1 font-mono text-[11px] text-subtle">{q.expected_sources.join(' · ')}</div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <CategoryBadge category={q.category} />
                </td>
                <td className="px-4 py-3 text-muted">{q.expected_answer}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    {q.expected_tools.map((t) => (
                      <span key={t} className="font-mono text-[11px] text-muted">
                        {t}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" aria-label="Edit question" onClick={() => requireAdmin(() => setForm({ editing: q }))}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label="Delete question" className="hover:text-red-300" onClick={() => requireAdmin(() => setToDelete(q))}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && <QuestionFormDialog key={form.editing?.id ?? 'new'} editing={form.editing} onClose={() => setForm(null)} />}
      <ConfirmDialog
        open={toDelete !== null}
        title="Delete question?"
        message={toDelete ? `“${toDelete.question}” will be removed from the golden set. Past run results keep their scores.` : ''}
        loading={remove.isPending}
        onConfirm={doDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

function CoverageCard(props: { label: string; count: number; target: number; active: boolean; onClick: () => void }) {
  const { label, count, target, active, onClick } = props
  const ratio = Math.min(1, count / target)
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-xl border bg-panel px-4 py-3 text-left transition-colors',
        active ? 'border-accent/50' : 'border-line hover:border-subtle',
      )}
    >
      <div className="text-xs text-subtle">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular-nums">
        {count} <span className="text-sm font-normal text-subtle">/ {target}</span>
      </div>
      {/* Progress toward the target mix from the spec (15 doc · 10 SQL · 10 mixed · 5 unanswerable) */}
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-panel-2">
        <div className="h-full rounded-full bg-accent" style={{ width: `${ratio * 100}%` }} />
      </div>
    </button>
  )
}
