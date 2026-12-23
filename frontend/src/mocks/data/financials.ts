import type { FinancialRow } from '@/types/api'

/**
 * Approximate public figures (₹ crore) from the companies' annual reports.
 * Good enough for a demo; the real values will come from data/raw/financials.csv.
 * HDFC Bank FY24 reflects the HDFC Ltd merger, hence the jump in assets.
 */
export const financialsSeed: FinancialRow[] = [
  { id: 1, company: 'Infosys', fiscal_year: 'FY22', revenue_cr: 121641, net_profit_cr: 22110, operating_margin_pct: 23.0, employees: 314015, eps: 52.52, total_assets_cr: 117885 },
  { id: 2, company: 'Infosys', fiscal_year: 'FY23', revenue_cr: 146767, net_profit_cr: 24095, operating_margin_pct: 21.0, employees: 343234, eps: 57.63, total_assets_cr: 125816 },
  { id: 3, company: 'Infosys', fiscal_year: 'FY24', revenue_cr: 153670, net_profit_cr: 26233, operating_margin_pct: 20.7, employees: 317240, eps: 63.39, total_assets_cr: 137814 },
  { id: 4, company: 'TCS', fiscal_year: 'FY22', revenue_cr: 191754, net_profit_cr: 38327, operating_margin_pct: 25.3, employees: 592195, eps: 103.62, total_assets_cr: 141514 },
  { id: 5, company: 'TCS', fiscal_year: 'FY23', revenue_cr: 225458, net_profit_cr: 42147, operating_margin_pct: 24.1, employees: 614795, eps: 115.19, total_assets_cr: 143651 },
  { id: 6, company: 'TCS', fiscal_year: 'FY24', revenue_cr: 240893, net_profit_cr: 45908, operating_margin_pct: 24.6, employees: 601546, eps: 126.88, total_assets_cr: 146449 },
  { id: 7, company: 'HDFC Bank', fiscal_year: 'FY22', revenue_cr: 157263, net_profit_cr: 36961, operating_margin_pct: null, employees: 141579, eps: 66.8, total_assets_cr: 2068535 },
  { id: 8, company: 'HDFC Bank', fiscal_year: 'FY23', revenue_cr: 192808, net_profit_cr: 44109, operating_margin_pct: null, employees: 173222, eps: 79.05, total_assets_cr: 2466081 },
  { id: 9, company: 'HDFC Bank', fiscal_year: 'FY24', revenue_cr: 283649, net_profit_cr: 60812, operating_margin_pct: null, employees: 213527, eps: 84.33, total_assets_cr: 3617623 },
]
