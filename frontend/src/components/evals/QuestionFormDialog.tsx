import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, Input, Select, inputClass } from '@/components/ui/Field'
import { useSaveQuestion } from '@/hooks/useEvals'
import { cn } from '@/lib/cn'
import { CATEGORIES, TOOLS } from '@/lib/evals'
import type { GoldenQuestion, QuestionCategory, ToolName } from '@/types/api'

interface QuestionFormDialogProps {
  /** Question to edit, or null to add a new one. Parent remounts this via `key` each time. */
  editing: GoldenQuestion | null
  onClose: () => void
}

export function QuestionFormDialog({ editing, onClose }: QuestionFormDialogProps) {
  const [question, setQuestion] = useState(editing?.question ?? '')
  const [category, setCategory] = useState<QuestionCategory>(editing?.category ?? 'document')
  const [expectedAnswer, setExpectedAnswer] = useState(editing?.expected_answer ?? '')
  const [sources, setSources] = useState(editing?.expected_sources.join(', ') ?? '')
  const [tools, setTools] = useState<ToolName[]>(editing?.expected_tools ?? ['search_documents'])
  const [touched, setTouched] = useState(false)
  const save = useSaveQuestion()

  const errors = {
    question: question.trim().length < 10 ? 'Write the full question (10+ characters).' : undefined,
    expectedAnswer: expectedAnswer.trim() ? undefined : 'Required — the judge compares against this.',
    tools: tools.length ? undefined : 'Pick at least one tool.',
  }
  const valid = !errors.question && !errors.expectedAnswer && !errors.tools

  const toggleTool = (t: ToolName) => setTools((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    save.mutate(
      {
        id: editing?.id ?? null,
        q: {
          question: question.trim(),
          category,
          expected_answer: expectedAnswer.trim(),
          expected_sources: sources.split(',').map((s) => s.trim()).filter(Boolean),
          // keep a stable order regardless of click order
          expected_tools: TOOLS.filter((t) => tools.includes(t)),
        },
      },
      {
        onSuccess: () => {
          toast.success(editing ? 'Question updated' : 'Question added')
          onClose()
        },
        onError: (err) => toast.error(err.message),
      },
    )
  }

  return (
    <Dialog open onClose={onClose} title={editing ? 'Edit golden question' : 'Add golden question'} description="A question with a known answer, used to score the agent.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Question" htmlFor="q-question" error={touched ? errors.question : undefined}>
          <textarea
            id="q-question"
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className={cn(inputClass, 'h-auto resize-y py-2')}
          />
        </Field>

        <Field label="Category" htmlFor="q-category" hint="Unanswerable = the data doesn't contain the answer; the agent should say so.">
          <Select id="q-category" value={category} onChange={(e) => setCategory(e.target.value as QuestionCategory)}>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Expected answer (short)" htmlFor="q-answer" error={touched ? errors.expectedAnswer : undefined}>
          <Input id="q-answer" value={expectedAnswer} onChange={(e) => setExpectedAnswer(e.target.value)} />
        </Field>

        <Field label="Expected sources" htmlFor="q-sources" hint='Comma-separated, e.g. "infosys_fy24 p.58, financials"'>
          <Input id="q-sources" value={sources} onChange={(e) => setSources(e.target.value)} className="font-mono text-xs" />
        </Field>

        <Field label="Expected tools" error={touched ? errors.tools : undefined}>
          <div className="flex flex-wrap gap-1.5">
            {TOOLS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tools.includes(t)}
                onClick={() => toggleTool(t)}
                className={cn(
                  'rounded-md border px-2 py-1 font-mono text-xs transition-colors',
                  tools.includes(t) ? 'border-accent/50 bg-accent-soft text-accent-strong' : 'border-line text-muted hover:text-fg',
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={save.isPending}>
            {editing ? 'Save changes' : 'Add question'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
