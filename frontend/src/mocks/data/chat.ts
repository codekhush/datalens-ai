import type { Answer, TraceStep } from '@/types/api'

/**
 * A fake "agent". It picks a canned scenario by looking for keywords in the
 * question. The real LangGraph agent (Phase 3) will replace all of this —
 * but it will emit the same shapes, so the UI won't notice.
 */
export interface ChatScenario {
  model: string
  steps: Omit<TraceStep, 'id'>[]
  answer: Answer
}

const offTopic: ChatScenario = {
  model: 'gpt-4o-mini',
  steps: [
    { node: 'planner', tool: null, input: 'Classify question', output: 'off_topic — not about the indexed reports or financials', latency_ms: 410 },
    { node: 'answer', tool: null, input: 'Polite refusal', output: 'Refused, suggested supported questions', latency_ms: 380 },
  ],
  answer: {
    answer:
      "I can only answer questions about the indexed annual reports and financial data (Infosys, TCS and HDFC Bank, FY22–FY24).\n\nTry something like:\n- *What were Infosys's main growth risks in FY24?*\n- *Compare TCS and Infosys revenue growth from FY22 to FY24.*",
    citations: [],
    tools_used: [],
    confidence: 'high',
    found: false,
  },
}

const notFound: ChatScenario = {
  model: 'gpt-4o-mini',
  steps: [
    { node: 'planner', tool: null, input: 'Plan tools', output: 'needs: query_sql', latency_ms: 520 },
    { node: 'tool', tool: 'query_sql', input: "SELECT * FROM financials WHERE company = 'Wipro'", output: '0 rows', latency_ms: 38 },
    { node: 'grounding_check', tool: null, input: 'Check draft against tool outputs', output: 'unsupported — no data for this company', latency_ms: 610 },
    { node: 'answer', tool: null, input: 'Compose answer', output: 'found=false', latency_ms: 450 },
  ],
  answer: {
    answer:
      "I couldn't find this in the reports. The dataset only covers **Infosys, TCS and HDFC Bank** for **FY22–FY24**, so there is no data for that company.",
    citations: [],
    tools_used: ['query_sql'],
    confidence: 'high',
    found: false,
  },
}

const risks: ChatScenario = {
  model: 'gpt-4o-mini',
  steps: [
    { node: 'planner', tool: null, input: 'Plan tools', output: 'needs: search_documents (company=Infosys, fiscal_year=FY24)', latency_ms: 640 },
    { node: 'tool', tool: 'search_documents', input: 'query="growth risks" company=Infosys fiscal_year=FY24 k=6', output: '6 chunks · top score 0.82 · pages 58, 61, 14, 22', latency_ms: 210 },
    { node: 'grounding_check', tool: null, input: 'Check draft against 6 chunks', output: 'supported — 4/4 claims cited', latency_ms: 720 },
    { node: 'answer', tool: null, input: 'Compose structured answer', output: 'found=true, 3 citations', latency_ms: 980 },
  ],
  answer: {
    answer:
      "Infosys's FY24 report highlights four main growth risks:\n\n1. **Macroeconomic slowdown** in North America and Europe, which tightened client budgets [1].\n2. **Cautious discretionary spending** — clients favoured cost-optimisation deals over large transformation programmes [2].\n3. **Talent and wage pressure**, affecting margins [1].\n4. **Generative AI** changing delivery models and pricing of services [3].",
    citations: [
      { source_type: 'document', company: 'Infosys', fiscal_year: 'FY24', page: 58, snippet: 'Macroeconomic slowdown in North America and Europe affecting client budgets… Talent attrition and wage inflation.' },
      { source_type: 'document', company: 'Infosys', fiscal_year: 'FY24', page: 14, snippet: 'Clients prioritised cost-optimisation programmes and vendor consolidation, while discretionary spending slowed.' },
      { source_type: 'document', company: 'Infosys', fiscal_year: 'FY24', page: 61, snippet: 'Rapid adoption of generative AI changing the delivery model and pricing of services.' },
    ],
    tools_used: ['search_documents'],
    confidence: 'high',
    found: true,
  },
}

const compareRevenue: ChatScenario = {
  model: 'gpt-4o-mini',
  steps: [
    { node: 'planner', tool: null, input: 'Plan tools', output: 'needs: query_sql, calculator', latency_ms: 590 },
    { node: 'tool', tool: 'query_sql', input: "SELECT company, fiscal_year, revenue_cr FROM financials WHERE company IN ('TCS','Infosys') AND fiscal_year IN ('FY22','FY24')", output: '4 rows', latency_ms: 41 },
    { node: 'tool', tool: 'calculator', input: '(240893 - 191754) / 191754 * 100', output: '25.63', latency_ms: 2 },
    { node: 'tool', tool: 'calculator', input: '(153670 - 121641) / 121641 * 100', output: '26.33', latency_ms: 2 },
    { node: 'grounding_check', tool: null, input: 'Check draft against tool outputs', output: 'supported — all numbers from SQL/calculator', latency_ms: 540 },
    { node: 'answer', tool: null, input: 'Compose structured answer', output: 'found=true, 2 citations', latency_ms: 870 },
  ],
  answer: {
    answer:
      '| Company | FY22 revenue | FY24 revenue | Growth |\n|---|---:|---:|---:|\n| TCS | ₹1,91,754 cr | ₹2,40,893 cr | **25.6%** |\n| Infosys | ₹1,21,641 cr | ₹1,53,670 cr | **26.3%** |\n\nInfosys grew slightly faster in percentage terms (26.3% vs 25.6%), while TCS added more revenue in absolute terms (₹49,139 cr vs ₹32,029 cr) [1][2].',
    citations: [
      { source_type: 'sql', company: 'TCS', fiscal_year: 'FY22–FY24', page: null, snippet: 'financials: TCS FY22 revenue_cr=191754, FY24 revenue_cr=240893' },
      { source_type: 'sql', company: 'Infosys', fiscal_year: 'FY22–FY24', page: null, snippet: 'financials: Infosys FY22 revenue_cr=121641, FY24 revenue_cr=153670' },
    ],
    tools_used: ['query_sql', 'calculator'],
    confidence: 'high',
    found: true,
  },
}

const mixed: ChatScenario = {
  model: 'gpt-4o', // multi-step → routed to the strong model (spec §6.5)
  steps: [
    { node: 'planner', tool: null, input: 'Plan tools', output: 'multi-step: query_sql + search_documents → route to gpt-4o', latency_ms: 700 },
    { node: 'tool', tool: 'query_sql', input: "SELECT fiscal_year, net_profit_cr, total_assets_cr FROM financials WHERE company='HDFC Bank' AND fiscal_year IN ('FY23','FY24')", output: '2 rows', latency_ms: 39 },
    { node: 'tool', tool: 'search_documents', input: 'query="net profit growth reasons" company="HDFC Bank" fiscal_year=FY24', output: '6 chunks · top score 0.79 · pages 9, 14, 31', latency_ms: 230 },
    { node: 'tool', tool: 'calculator', input: '(60812 - 44109) / 44109 * 100', output: '37.87', latency_ms: 2 },
    { node: 'grounding_check', tool: null, input: 'Check draft against tool outputs', output: 'partially supported — loan book figure not in data', latency_ms: 810 },
    { node: 'answer', tool: null, input: 'Compose structured answer', output: 'found=true, confidence=medium', latency_ms: 1320 },
  ],
  answer: {
    answer:
      "HDFC Bank's net profit grew **37.9%** in FY24 (₹44,109 cr → ₹60,812 cr) [1].\n\nThe dataset has no separate loan-book figure, so I can't compare the two growth rates directly. Management attributed the profit growth mainly to the **merger with HDFC Ltd** (effective 1 July 2023) and higher net interest income [2][3].",
    citations: [
      { source_type: 'sql', company: 'HDFC Bank', fiscal_year: 'FY23–FY24', page: null, snippet: 'financials: HDFC Bank FY23 net_profit_cr=44109, FY24 net_profit_cr=60812' },
      { source_type: 'document', company: 'HDFC Bank', fiscal_year: 'FY24', page: 9, snippet: 'The merger of HDFC Ltd with and into the Bank became effective on July 1, 2023.' },
      { source_type: 'document', company: 'HDFC Bank', fiscal_year: 'FY24', page: 14, snippet: 'Net interest income grew on the back of a larger balance sheet following the merger.' },
    ],
    tools_used: ['query_sql', 'search_documents', 'calculator'],
    confidence: 'medium',
    found: true,
  },
}

export function pickScenario(question: string): ChatScenario {
  const q = question.toLowerCase()
  if (/poem|joke|recipe|weather|song/.test(q)) return offTopic
  if (/wipro|hcl|reliance|tech mahindra|fy2[5-9]/.test(q)) return notFound
  if (/hdfc/.test(q)) return mixed
  // Check "risk/strategy" (document questions) BEFORE numeric keywords —
  // "growth risks" contains "growth" but is a document question.
  if (/risk|strateg|describe|said|say/.test(q)) return risks
  if (/compare|growth|revenue|margin|profit|highest|eps|employees/.test(q)) return compareRevenue
  return risks
}
