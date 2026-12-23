import type {
  AppSettings,
  DocumentInfo,
  EvalRun,
  FinancialRow,
  GoldenQuestion,
  QueryLog,
} from '@/types/api'
import { documentsSeed } from './data/documents'
import { evalRunsSeed, goldenSeed } from './data/evals'
import { financialsSeed } from './data/financials'
import { buildQueryLogs } from './data/queryLogs'
import { settingsSeed } from './data/settings'

/**
 * In-memory "database" for the mock backend.
 * Lives only in the browser tab: create/edit/delete work while you use the app,
 * and a page reload resets everything to the seed data.
 *
 * structuredClone() copies the seeds so mutations never touch the originals.
 */
export const db = {
  documents: structuredClone(documentsSeed) as DocumentInfo[],
  financials: structuredClone(financialsSeed) as FinancialRow[],
  golden: structuredClone(goldenSeed) as GoldenQuestion[],
  evalRuns: structuredClone(evalRunsSeed) as EvalRun[],
  queryLogs: buildQueryLogs() as QueryLog[],
  settings: structuredClone(settingsSeed) as AppSettings,
}

let counter = 1000
/** Simple unique id generator for new records. */
export const nextId = (prefix: string) => `${prefix}_${++counter}`

/**
 * Pretend to run the ingestion pipeline on a document:
 * queued → parsing → indexed. The UI polls and sees the status change.
 */
export function simulateIngestion(doc: DocumentInfo) {
  doc.status = 'queued'
  doc.error = null
  doc.pages = null
  doc.chunks = null
  setTimeout(() => {
    doc.status = 'parsing'
  }, 1500)
  setTimeout(() => {
    doc.status = 'indexed'
    doc.pages = 280 + Math.floor(Math.random() * 150)
    doc.chunks = Math.round(doc.pages * 3.7)
  }, 6000)
}
