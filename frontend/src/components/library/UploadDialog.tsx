import clsx from 'clsx'
import { FileUp, FileText } from 'lucide-react'
import { useState, type DragEvent, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, Input, Select } from '@/components/ui/Field'
import { useUploadDocument } from '@/hooks/useDocuments'
import { formatBytes } from '@/lib/format'

const MAX_BYTES = 50 * 1024 * 1024
const FISCAL_YEARS = ['FY20', 'FY21', 'FY22', 'FY23', 'FY24', 'FY25', 'FY26']

interface UploadDialogProps {
  open: boolean
  onClose: () => void
  /** Existing company names, offered as suggestions. */
  companies: string[]
}

export function UploadDialog({ open, onClose, companies }: UploadDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [company, setCompany] = useState('')
  const [fiscalYear, setFiscalYear] = useState('FY24')
  const [dragging, setDragging] = useState(false)
  const [touched, setTouched] = useState(false)
  const upload = useUploadDocument()

  // Client-side validation gives instant feedback; the server validates again.
  const errors = {
    file: !file
      ? 'Choose a PDF to upload.'
      : !file.name.toLowerCase().endsWith('.pdf')
        ? 'Only PDF files are supported.'
        : file.size > MAX_BYTES
          ? `File is too large (max ${formatBytes(MAX_BYTES)}).`
          : undefined,
    company: company.trim() ? undefined : 'Company is required.',
  }
  const valid = !errors.file && !errors.company

  const close = () => {
    setFile(null)
    setCompany('')
    setFiscalYear('FY24')
    setTouched(false)
    upload.reset() // clear any previous server error
    onClose()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid || !file) return
    upload.mutate(
      { file, company: company.trim(), fiscalYear },
      {
        onSuccess: (doc) => {
          toast.success(`Uploaded ${doc.filename}`, { description: 'Ingestion started — status updates live.' })
          close()
        },
      },
    )
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) setFile(dropped)
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Upload annual report"
      description="The PDF is parsed, chunked, embedded and added to the search index."
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <label
          onDragOver={(e) => {
            e.preventDefault() // required, or the browser won't allow a drop
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={clsx(
            'flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors',
            dragging ? 'border-accent bg-accent-soft' : 'border-line hover:border-subtle',
          )}
        >
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          {file ? (
            <>
              <FileText className="size-6 text-accent" />
              <span className="text-sm font-medium">{file.name}</span>
              <span className="text-xs text-subtle">{formatBytes(file.size)} · click to change</span>
            </>
          ) : (
            <>
              <FileUp className="size-6 text-subtle" />
              <span className="text-sm">
                Drop a PDF here or <span className="text-accent-strong">browse</span>
              </span>
              <span className="text-xs text-subtle">Up to {formatBytes(MAX_BYTES)}</span>
            </>
          )}
        </label>
        {touched && errors.file && <p className="-mt-2 text-xs text-red-400">{errors.file}</p>}

        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Field label="Company" htmlFor="company" error={touched ? errors.company : undefined}>
            <Input
              id="company"
              list="company-options"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Infosys"
              autoComplete="off"
            />
            {/* <datalist> = native autocomplete suggestions, still allows new values */}
            <datalist id="company-options">
              {companies.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Fiscal year" htmlFor="fiscal-year">
            <Select id="fiscal-year" value={fiscalYear} onChange={(e) => setFiscalYear(e.target.value)}>
              {FISCAL_YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </Select>
          </Field>
        </div>

        {upload.isError && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-300">
            {upload.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={close} disabled={upload.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={upload.isPending}>
            Upload
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
