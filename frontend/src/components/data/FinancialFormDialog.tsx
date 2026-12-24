import { useState, type ChangeEvent, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, Input } from '@/components/ui/Field'
import { useCreateFinancial } from '@/hooks/useFinancials'
import { emptyRawRow, METRICS, parseRow, toRawRow, type RawRow, type RowErrors } from '@/lib/financials'
import type { FinancialRow, FinancialRowInput } from '@/types/api'

interface FinancialFormDialogProps {
  open: boolean
  /** The row being edited, or null to add a new one. */
  editing: FinancialRow | null
  companies: string[]
  onClose: () => void
  /**
   * Called to save an edit. The *page* runs the mutation, not this dialog: the dialog
   * unmounts as soon as it closes, and TanStack Query skips callbacks passed to
   * mutate() once the calling component is gone — so a failure toast would never show.
   */
  onUpdate: (id: number, row: FinancialRowInput) => void
}

/**
 * Add / edit one company-year row.
 * The parent gives this component a `key` that changes per row, so React
 * mounts a fresh instance — and `useState`'s initial value is re-read — every time it opens.
 */
export function FinancialFormDialog({ open, editing, companies, onClose, onUpdate }: FinancialFormDialogProps) {
  const [raw, setRaw] = useState<RawRow>(() => (editing ? toRawRow(editing) : emptyRawRow()))
  const [errors, setErrors] = useState<RowErrors>({})
  const create = useCreateFinancial()

  const set = (key: keyof RawRow) => (e: ChangeEvent<HTMLInputElement>) =>
    setRaw((r) => ({ ...r, [key]: e.target.value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const result = parseRow(raw)
    if (!result.row) {
      setErrors(result.errors)
      return
    }
    const label = `${result.row.company} ${result.row.fiscal_year}`

    if (editing) {
      // Optimistic: the table shows the new values immediately, so close right away.
      onUpdate(editing.id, result.row)
      onClose()
    } else {
      create.mutate(result.row, {
        onSuccess: () => {
          toast.success(`Added ${label}`)
          onClose()
        },
        onError: (err) => toast.error(err.message),
      })
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? `Edit ${editing.company} ${editing.fiscal_year}` : 'Add financials row'}
      description="Values the query_sql tool can read. Amounts are in ₹ crore."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field label="Company" htmlFor="f-company" error={errors.company}>
            <Input id="f-company" list="f-companies" value={raw.company} onChange={set('company')} autoComplete="off" />
            <datalist id="f-companies">
              {companies.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Fiscal year" htmlFor="f-year" error={errors.fiscal_year}>
            <Input id="f-year" value={raw.fiscal_year} onChange={set('fiscal_year')} placeholder="FY24" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {METRICS.map((m) => (
            <Field
              key={m.key}
              label={`${m.label} (${m.unit})`}
              htmlFor={`f-${m.key}`}
              error={errors[m.key]}
              hint={m.nullable ? 'Optional' : undefined}
            >
              <Input id={`f-${m.key}`} inputMode="decimal" value={raw[m.key]} onChange={set(m.key)} className="font-mono" />
            </Field>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={create.isPending}>
            {editing ? 'Save changes' : 'Add row'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
