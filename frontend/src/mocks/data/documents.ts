import type { Chunk, DocumentInfo } from '@/types/api'

const MB = 1024 * 1024

export const documentsSeed: DocumentInfo[] = [
  { id: 'infosys_fy22', company: 'Infosys', fiscal_year: 'FY22', filename: 'infosys_fy22.pdf', size_bytes: 14.2 * MB, status: 'indexed', pages: 312, chunks: 1184, uploaded_at: '2026-12-01T10:02:00Z', error: null },
  { id: 'infosys_fy23', company: 'Infosys', fiscal_year: 'FY23', filename: 'infosys_fy23.pdf', size_bytes: 15.8 * MB, status: 'indexed', pages: 336, chunks: 1270, uploaded_at: '2026-12-01T10:04:00Z', error: null },
  { id: 'infosys_fy24', company: 'Infosys', fiscal_year: 'FY24', filename: 'infosys_fy24.pdf', size_bytes: 16.4 * MB, status: 'indexed', pages: 348, chunks: 1322, uploaded_at: '2026-12-01T10:06:00Z', error: null },
  { id: 'tcs_fy22', company: 'TCS', fiscal_year: 'FY22', filename: 'tcs_fy22.pdf', size_bytes: 11.9 * MB, status: 'indexed', pages: 290, chunks: 1041, uploaded_at: '2026-12-01T10:08:00Z', error: null },
  { id: 'tcs_fy23', company: 'TCS', fiscal_year: 'FY23', filename: 'tcs_fy23.pdf', size_bytes: 12.6 * MB, status: 'indexed', pages: 302, chunks: 1096, uploaded_at: '2026-12-01T10:10:00Z', error: null },
  { id: 'tcs_fy24', company: 'TCS', fiscal_year: 'FY24', filename: 'tcs_fy24.pdf', size_bytes: 13.1 * MB, status: 'indexed', pages: 318, chunks: 1150, uploaded_at: '2026-12-01T10:12:00Z', error: null },
  { id: 'hdfc_bank_fy22', company: 'HDFC Bank', fiscal_year: 'FY22', filename: 'hdfc_bank_fy22.pdf', size_bytes: 18.7 * MB, status: 'failed', pages: null, chunks: null, uploaded_at: '2026-12-01T10:14:00Z', error: 'No extractable text on 41% of pages (scanned images). OCR is not enabled.' },
  { id: 'hdfc_bank_fy23', company: 'HDFC Bank', fiscal_year: 'FY23', filename: 'hdfc_bank_fy23.pdf', size_bytes: 19.3 * MB, status: 'indexed', pages: 402, chunks: 1488, uploaded_at: '2026-12-01T10:16:00Z', error: null },
  { id: 'hdfc_bank_fy24', company: 'HDFC Bank', fiscal_year: 'FY24', filename: 'hdfc_bank_fy24.pdf', size_bytes: 19.9 * MB, status: 'indexed', pages: 426, chunks: 1563, uploaded_at: '2026-12-01T10:18:00Z', error: null },
]

/** A few believable chunks; the mock reuses them for every document's preview. */
export function sampleChunks(doc: DocumentInfo): Chunk[] {
  const c = doc.company
  const y = doc.fiscal_year
  return [
    { chunk_id: `${doc.id}_0001`, page: 3, tokens: 612, text: `${c} — Integrated Annual Report ${y}. This report covers the financial and non-financial performance of the company for the fiscal year, including strategy, risk management, governance and sustainability disclosures.` },
    { chunk_id: `${doc.id}_0042`, page: 14, tokens: 784, text: `Letter to shareholders. During ${y}, demand environments remained uneven across our key markets. Clients prioritised cost-optimisation programmes and vendor consolidation, while discretionary spending on large transformation deals slowed in the second half.` },
    { chunk_id: `${doc.id}_0187`, page: 58, tokens: 801, text: `Key risks. (1) Macroeconomic slowdown in North America and Europe affecting client budgets. (2) Talent attrition and wage inflation. (3) Currency volatility. (4) Rapid adoption of generative AI changing the delivery model and pricing of services.` },
    { chunk_id: `${doc.id}_0410`, page: 121, tokens: 768, text: `Financial highlights. Revenue grew year-on-year in constant currency terms. Operating margin was impacted by wage revisions, partially offset by utilisation improvements and a favourable currency movement.` },
  ]
}
