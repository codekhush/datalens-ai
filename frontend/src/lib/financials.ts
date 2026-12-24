import type { FinancialRow, FinancialRowInput } from '@/types/api'
import { formatNumber } from './format'

/**
 * Everything the Data page knows about the `financials` table, in one place:
 * column definitions, validation, and CSV import/export.
 * The add/edit form and the CSV importer share the same validator, so a value
 * that's rejected in one is rejected in the other.
 */

type NumericKey = Exclude<keyof FinancialRowInput, 'company' | 'fiscal_year'>

export interface MetricDef {
  key: NumericKey
  label: string
  /** Short unit shown in headers/axes. */
  unit: string
  format: (v: number) => string
  /** Table cell format: number only — the unit is already in the column header. */
  cell: (v: number) => string
  /** Can the value be empty? (operating margin is not meaningful for banks) */
  nullable?: boolean
  /** Allowed range for validation. */
  min: number
  max: number
  integer?: boolean
}

export const METRICS: MetricDef[] = [
  { key: 'revenue_cr', label: 'Revenue', unit: '₹ cr', format: (v) => `₹${formatNumber(v)} cr`, cell: formatNumber, min: 0, max: 1e8 },
  { key: 'net_profit_cr', label: 'Net profit', unit: '₹ cr', format: (v) => `₹${formatNumber(v)} cr`, cell: formatNumber, min: -1e7, max: 1e8 },
  { key: 'operating_margin_pct', label: 'Operating margin', unit: '%', format: (v) => `${v.toFixed(1)}%`, cell: (v) => v.toFixed(1), nullable: true, min: -100, max: 100 },
  { key: 'employees', label: 'Employees', unit: 'people', format: formatNumber, cell: formatNumber, min: 0, max: 1e8, integer: true },
  { key: 'eps', label: 'EPS', unit: '₹', format: (v) => `₹${v.toFixed(2)}`, cell: (v) => v.toFixed(2), min: -1e4, max: 1e5 },
  { key: 'total_assets_cr', label: 'Total assets', unit: '₹ cr', format: (v) => `₹${formatNumber(v)} cr`, cell: formatNumber, min: 0, max: 1e9 },
]

export const CSV_COLUMNS = ['company', 'fiscal_year', ...METRICS.map((m) => m.key)] as const

/** Raw string values, as typed in a form or read from a CSV cell. */
export type RawRow = Record<(typeof CSV_COLUMNS)[number], string>

export type RowErrors = Partial<Record<keyof RawRow, string>>

export const emptyRawRow = (): RawRow =>
  Object.fromEntries(CSV_COLUMNS.map((c) => [c, ''])) as RawRow

export const toRawRow = (row: FinancialRowInput): RawRow =>
  Object.fromEntries(CSV_COLUMNS.map((c) => [c, row[c] === null ? '' : String(row[c])])) as RawRow

/**
 * Validate and convert one row of strings into a typed FinancialRowInput.
 * Returns either { row } or { errors } (field → message).
 */
export function parseRow(raw: RawRow): { row: FinancialRowInput; errors?: undefined } | { row?: undefined; errors: RowErrors } {
  const errors: RowErrors = {}
  const company = raw.company.trim()
  const fiscal_year = raw.fiscal_year.trim().toUpperCase()

  if (!company) errors.company = 'Required'
  if (!/^FY\d{2}$/.test(fiscal_year)) errors.fiscal_year = 'Use the form FY24'

  const values: Partial<Record<NumericKey, number | null>> = {}
  for (const m of METRICS) {
    const text = raw[m.key].trim().replace(/,/g, '') // allow "1,21,641"
    if (text === '') {
      if (m.nullable) values[m.key] = null
      else errors[m.key] = 'Required'
      continue
    }
    const n = Number(text)
    if (!Number.isFinite(n)) errors[m.key] = 'Not a number'
    else if (n < m.min || n > m.max) errors[m.key] = `Must be between ${m.min} and ${m.max}`
    else if (m.integer && !Number.isInteger(n)) errors[m.key] = 'Whole number'
    else values[m.key] = n
  }

  if (Object.keys(errors).length > 0) return { errors }
  return { row: { company, fiscal_year, ...values } as FinancialRowInput }
}

// ─── CSV ───────────────────────────────────────────────────────────────────

/** Quote a cell only when it needs it (comma, quote or newline). */
const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

export function toCsv(rows: FinancialRow[]): string {
  const lines = rows.map((r) => CSV_COLUMNS.map((c) => csvCell(r[c] === null ? '' : String(r[c]))).join(','))
  return [CSV_COLUMNS.join(','), ...lines].join('\n')
}

/** Trigger a browser download of some text, without a server. */
export function downloadText(filename: string, text: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Minimal CSV parser: handles quoted cells with commas, escaped quotes ("")
 * and CRLF line endings. Enough for spreadsheet exports; not a full RFC 4180 parser.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') inQuotes = false
      else cell += ch
    } else if (ch === '"') inQuotes = true
    else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell !== '' || row.length > 0) rows.push([...row, cell])
  return rows.filter((r) => r.some((c) => c.trim() !== '')) // drop blank lines
}

export interface CsvImportPreview {
  valid: FinancialRowInput[]
  invalid: { line: number; errors: RowErrors }[]
  /** Set when the file can't be used at all (e.g. missing columns). */
  fatal: string | null
}

/** Parse a CSV file's text and validate every row against the same rules as the form. */
export function previewCsv(text: string): CsvImportPreview {
  const [header, ...body] = parseCsv(text)
  if (!header) return { valid: [], invalid: [], fatal: 'The file is empty.' }

  const cols = header.map((h) => h.trim().toLowerCase())
  const missing = CSV_COLUMNS.filter((c) => !cols.includes(c))
  if (missing.length > 0) return { valid: [], invalid: [], fatal: `Missing column(s): ${missing.join(', ')}` }

  const valid: FinancialRowInput[] = []
  const invalid: CsvImportPreview['invalid'] = []
  body.forEach((cells, i) => {
    const raw = Object.fromEntries(CSV_COLUMNS.map((c) => [c, cells[cols.indexOf(c)] ?? ''])) as RawRow
    const result = parseRow(raw)
    if (result.row) valid.push(result.row)
    else invalid.push({ line: i + 2, errors: result.errors }) // +2: 1-based and header line
  })
  return { valid, invalid, fatal: null }
}
