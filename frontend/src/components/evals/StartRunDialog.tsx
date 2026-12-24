import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, Input } from '@/components/ui/Field'
import { useGoldenQuestions, useStartRun } from '@/hooks/useEvals'
import { useSettings } from '@/hooks/useSettings'

/** Starts an eval run with the *current* settings — change settings first to compare configurations. */
export function StartRunDialog({ onClose, onStarted }: { onClose: () => void; onStarted: (id: string) => void }) {
  const [name, setName] = useState('')
  const { data: settings } = useSettings()
  const { data: questions } = useGoldenQuestions()
  const start = useStartRun()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    start.mutate(name.trim(), {
      onSuccess: (run) => {
        toast.info(`Started “${run.name}”`, { description: `Running ${questions?.length ?? ''} questions…` })
        onStarted(run.id)
        onClose()
      },
      onError: (err) => toast.error(err.message),
    })
  }

  return (
    <Dialog open onClose={onClose} title="Run evaluation" description="Runs every golden question through the agent and scores the answers.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Run name" htmlFor="run-name" hint="Describe what changed, e.g. “top-k 8 + grounding check”.">
          <Input id="run-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" autoFocus />
        </Field>

        <div className="rounded-lg border border-line bg-bg p-3 text-xs">
          <div className="mb-2 font-medium text-muted">Configuration (from Settings)</div>
          {settings ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono">
              <dt className="text-subtle">model</dt>
              <dd>{settings.default_model}</dd>
              <dt className="text-subtle">top_k</dt>
              <dd>{settings.top_k}</dd>
              <dt className="text-subtle">grounding_check</dt>
              <dd>{String(settings.grounding_check)}</dd>
              <dt className="text-subtle">questions</dt>
              <dd>{questions?.length ?? '…'}</dd>
            </dl>
          ) : (
            <div className="h-16 animate-pulse rounded bg-panel-2" />
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={start.isPending}>
            Start run
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
