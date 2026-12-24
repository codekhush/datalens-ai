import { CheckCircle2, FileSpreadsheet, XCircle } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useImportFinancials } from '@/hooks/useFinancials'
import { CSV_COLUMNS, previewCsv, type CsvImportPreview } from '@/lib/financials'

interface ImportDialogProps {
  open: boolean
  onClose: () => void
}

/**
 * Two-step import: pick a CSV → see what will happen (valid rows, errors per line) → confirm.
 * Parsing and validation run in the browser, so the user gets feedback before anything is sent.
 */
export function ImportDialog({ open, onClose }: ImportDialogProps) {
  const [fileName, setFileName] = useState<string | null>(null)
  const [preview, setPreview] = useState<CsvImportPreview | null>(null)
  const importRows = useImportFinancials()

  const close = () => {
    setFileName(null)
    setPreview(null)
    importRows.reset()
    onClose()
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setFileName(file.name)
    setPreview(previewCsv(await file.text())) // File.text() reads the file in the browser
  }

  const confirm = () => {
    if (!preview) return
    importRows.mutate(preview.valid, {
      onSuccess: ({ created, updated }) => {
        toast.success('Import complete', { description: `${created} added, ${updated} updated.` })
        close()
      },
      onError: (err) => toast.error(err.message),
    })
  }

  return (
    <Dialog open={open} onClose={close} title="Import CSV" description="Rows are matched on company + fiscal year: existing rows are updated, new ones added.">
      <div className="space-y-4">
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line px-4 py-4 hover:border-subtle">
          <FileSpreadsheet className="size-5 text-subtle" />
          <span className="text-sm">{fileName ?? 'Choose a .csv file'}</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <p className="text-xs text-subtle">
          Expected columns: <span className="font-mono">{CSV_COLUMNS.join(', ')}</span>. Tip: export first to get a template.
        </p>

        {preview?.fatal && <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-300">{preview.fatal}</p>}

        {preview && !preview.fatal && (
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-accent-strong">
              <CheckCircle2 className="size-4" />
              {preview.valid.length} valid row{preview.valid.length === 1 ? '' : 's'} ready to import
            </div>
            {preview.invalid.length > 0 && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2">
                <div className="mb-1 flex items-center gap-2 text-red-300">
                  <XCircle className="size-4" />
                  {preview.invalid.length} row{preview.invalid.length === 1 ? '' : 's'} will be skipped
                </div>
                <ul className="max-h-32 space-y-0.5 overflow-y-auto font-mono text-xs text-red-300/80">
                  {preview.invalid.map(({ line, errors }) => (
                    <li key={line}>
                      line {line}: {Object.entries(errors).map(([k, v]) => `${k} — ${v}`).join('; ')}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={close}>Cancel</Button>
          <Button
            variant="primary"
            onClick={confirm}
            loading={importRows.isPending}
            disabled={!preview || !!preview.fatal || preview.valid.length === 0}
          >
            Import {preview?.valid.length ? preview.valid.length : ''} rows
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
