import { Lock, LogIn, LogOut, RotateCcw, ShieldCheck } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/hooks/useAuth'
import { useSettings, useUpdateSettings } from '@/hooks/useSettings'
import { cn } from '@/lib/cn'
import { config } from '@/lib/config'
import type { AppSettings } from '@/types/api'

/** Models offered per provider: [default, strong] defaults come first. */
const MODELS: Record<AppSettings['llm_provider'], { options: string[]; default: string; strong: string }> = {
  openai: { options: ['gpt-4o-mini', 'gpt-4o'], default: 'gpt-4o-mini', strong: 'gpt-4o' },
  anthropic: {
    options: ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'],
    default: 'claude-haiku-5-5',
    strong: 'claude-sonnet-5-5',
  },
}

export function SettingsPage() {
  const { data: settings, isPending, isError, error } = useSettings()
  const { isAdmin } = useAuth()

  return (
    <>
      <PageHeader title="Settings" description="How the agent answers: which models it uses and how much it retrieves." />
      <div className="grid gap-5 p-6 xl:grid-cols-[1fr_20rem]">
        <div>
          {!isAdmin && <ReadOnlyBanner />}
          {isPending && <div className="h-96 animate-pulse rounded-xl bg-panel" />}
          {isError && <p className="text-sm text-red-300">Could not load settings: {error.message}</p>}
          {/*
            key = the saved settings: after a successful save the server returns new settings,
            the key changes, and React mounts a fresh form whose draft starts from the saved values.
          */}
          {settings && <SettingsForm key={JSON.stringify(settings)} saved={settings} readOnly={!isAdmin} />}
        </div>
        <aside className="space-y-5">
          <AccessCard />
          <EnvironmentCard />
        </aside>
      </div>
    </>
  )
}

function SettingsForm({ saved, readOnly }: { saved: AppSettings; readOnly: boolean }) {
  const [draft, setDraft] = useState(saved)
  const update = useUpdateSettings()
  const { requireAdmin } = useAuth()

  // Only send fields that actually changed.
  const changes = (Object.keys(draft) as (keyof AppSettings)[]).filter((k) => draft[k] !== saved[k])
  const dirty = changes.length > 0

  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => setDraft((d) => ({ ...d, [key]: value }))

  const setProvider = (provider: AppSettings['llm_provider']) =>
    // Switching provider also switches both models to that provider's defaults.
    setDraft((d) => ({ ...d, llm_provider: provider, default_model: MODELS[provider].default, strong_model: MODELS[provider].strong }))

  const save = () =>
    requireAdmin(() =>
      update.mutate(Object.fromEntries(changes.map((k) => [k, draft[k]])), {
        onSuccess: () => toast.success('Settings saved', { description: 'New questions and eval runs will use them.' }),
        onError: (e) => toast.error(e.message),
      }),
    )

  const models = MODELS[draft.llm_provider]

  return (
    <div className="space-y-5">
      <Section title="Models" description="Questions go to the default model; multi-step questions, or ones that fail the grounding check, are routed to the strong model.">
        <Field label="Provider">
          <div role="radiogroup" className="flex gap-1 rounded-lg border border-line bg-bg p-1 sm:w-fit">
            {(Object.keys(MODELS) as AppSettings['llm_provider'][]).map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={draft.llm_provider === p}
                disabled={readOnly}
                onClick={() => setProvider(p)}
                className={cn(
                  'rounded-md px-3 py-1 text-sm capitalize disabled:cursor-not-allowed',
                  draft.llm_provider === p ? 'bg-panel-2 text-fg' : 'text-muted hover:text-fg disabled:hover:text-muted',
                )}
              >
                {p === 'openai' ? 'OpenAI' : 'Anthropic'}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Default model" htmlFor="s-default" hint="Fast and cheap — used for most questions.">
            <Select id="s-default" value={draft.default_model} disabled={readOnly} onChange={(e) => set('default_model', e.target.value)}>
              {models.options.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
          </Field>
          <Field label="Strong model" htmlFor="s-strong" hint="Slower, pricier — used for hard questions.">
            <Select id="s-strong" value={draft.strong_model} disabled={readOnly} onChange={(e) => set('strong_model', e.target.value)}>
              {models.options.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
          </Field>
        </div>
      </Section>

      <Section title="Retrieval & agent" description="Trade-offs between answer quality, latency and cost. Run an eval after changing these to see the effect.">
        <Field label={`Chunks retrieved per search (top_k): ${draft.top_k}`} htmlFor="s-topk" hint="More chunks = more context for the answer, but more tokens (cost) and more noise.">
          <input
            id="s-topk"
            type="range"
            min={1}
            max={20}
            value={draft.top_k}
            disabled={readOnly}
            onChange={(e) => set('top_k', Number(e.target.value))}
            className="w-full accent-emerald-500 disabled:opacity-50"
          />
        </Field>
        <Field label="Max tool calls per question" htmlFor="s-maxtools" hint="Hard stop so a confused agent can't loop forever (spec: 6).">
          <Input
            id="s-maxtools"
            type="number"
            min={1}
            max={10}
            value={draft.max_tool_calls}
            disabled={readOnly}
            onChange={(e) => set('max_tool_calls', Number(e.target.value))}
            className="sm:w-28"
          />
        </Field>
        <Toggle
          label="Grounding check"
          description="Verify the draft answer against tool outputs before replying; retry or say “not found” if unsupported. Improves faithfulness, adds latency."
          checked={draft.grounding_check}
          disabled={readOnly}
          onChange={(v) => set('grounding_check', v)}
        />
      </Section>

      {/* Save bar */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {dirty && <span className="mr-auto text-xs text-amber-300">{changes.length} unsaved change{changes.length === 1 ? '' : 's'}</span>}
        <Button onClick={() => setDraft(saved)} disabled={!dirty || update.isPending}>
          <RotateCcw className="size-3.5" /> Reset
        </Button>
        <Button variant="primary" onClick={save} disabled={!dirty} loading={update.isPending}>
          {readOnly && <Lock className="size-3.5" />} Save settings
        </Button>
      </div>
    </div>
  )
}

function ReadOnlyBanner() {
  const { openLogin } = useAuth()
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/5 px-4 py-3 text-sm">
      <span className="flex items-center gap-2 text-amber-200">
        <Lock className="size-4" /> You&apos;re viewing the public demo. Settings are read-only.
      </span>
      <Button size="sm" onClick={openLogin}>
        <LogIn className="size-3.5" /> Admin login
      </Button>
    </div>
  )
}

function AccessCard() {
  const { user, openLogin, logout } = useAuth()
  return (
    <Section title="Access">
      {user ? (
        <>
          <p className="flex items-center gap-2 text-sm text-accent-strong">
            <ShieldCheck className="size-4" /> Logged in as {user.username}
          </p>
          <p className="text-xs text-subtle">You can upload reports, edit data, run evals and change settings.</p>
          <Button size="sm" onClick={logout}>
            <LogOut className="size-3.5" /> Log out
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">Visitor (read-only)</p>
          <p className="text-xs text-subtle">
            Anyone can browse and ask questions. Uploading, editing, running evals and changing settings need an admin
            login — the server rejects those requests without a valid token.
          </p>
          <Button size="sm" onClick={openLogin}>
            <LogIn className="size-3.5" /> Admin login
          </Button>
        </>
      )}
    </Section>
  )
}

function EnvironmentCard() {
  return (
    <Section title="Environment">
      <dl className="space-y-2 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-subtle">API</dt>
          <dd>{config.useMocks ? 'Mock (in-browser, MSW)' : 'Live'}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-subtle">Base URL</dt>
          <dd className="truncate font-mono">{config.apiUrl || window.location.origin}</dd>
        </div>
      </dl>
      {config.useMocks && (
        <p className="text-xs text-subtle">Mock data resets when you reload the page. Set VITE_USE_MOCKS=false to use the real backend.</p>
      )}
    </Section>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-line bg-panel p-5">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-1 text-xs text-subtle">{description}</p>}
      </div>
      {children}
    </section>
  )
}

function Toggle(props: { label: string; description: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  const { label, description, checked, disabled, onChange } = props
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-xs font-medium text-muted">{label}</div>
        <p className="mt-0.5 text-xs text-subtle">{description}</p>
      </div>
      {/* A switch is a button with role="switch" + aria-checked, so screen readers announce on/off */}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-accent' : 'bg-line',
        )}
      >
        <span className={cn('absolute top-0.5 left-0.5 size-4 rounded-full bg-white transition-transform', checked && 'translate-x-4')} />
      </button>
    </div>
  )
}
