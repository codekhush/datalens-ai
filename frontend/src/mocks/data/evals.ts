import type { EvalConfig, EvalMetrics, EvalQuestionResult, EvalRun, GoldenQuestion } from '@/types/api'

export const goldenSeed: GoldenQuestion[] = [
  { id: 'g01', category: 'document', question: "What were Infosys's main growth risks in FY24?", expected_answer: 'Macro slowdown in key markets, cautious client spending, talent and GenAI-driven pricing shifts.', expected_sources: ['infosys_fy24 p.58'], expected_tools: ['search_documents'] },
  { id: 'g02', category: 'document', question: 'How did TCS describe its generative AI strategy in FY24?', expected_answer: 'Building GenAI capabilities across offerings, training employees at scale and partnering with hyperscalers.', expected_sources: ['tcs_fy24 p.22'], expected_tools: ['search_documents'] },
  { id: 'g03', category: 'document', question: 'What did HDFC Bank say about the merger with HDFC Ltd in FY24?', expected_answer: 'Merger became effective 1 July 2023; integration of systems and people progressed as planned.', expected_sources: ['hdfc_bank_fy24 p.9'], expected_tools: ['search_documents'] },
  { id: 'g04', category: 'sql', question: 'What was TCS revenue in FY23?', expected_answer: '₹2,25,458 crore', expected_sources: ['financials'], expected_tools: ['query_sql'] },
  { id: 'g05', category: 'sql', question: 'Which company had the highest operating margin in FY23?', expected_answer: 'TCS, 24.1%', expected_sources: ['financials'], expected_tools: ['query_sql'] },
  { id: 'g06', category: 'sql', question: 'How many employees did Infosys have at the end of FY24?', expected_answer: '3,17,240', expected_sources: ['financials'], expected_tools: ['query_sql'] },
  { id: 'g07', category: 'mixed', question: 'Compare TCS and Infosys revenue growth from FY22 to FY24.', expected_answer: 'TCS ~25.6%, Infosys ~26.3%; Infosys grew slightly faster.', expected_sources: ['financials'], expected_tools: ['query_sql', 'calculator'] },
  { id: 'g08', category: 'mixed', question: "Did HDFC Bank's net profit grow faster than its loan book in FY24, and what reasons did management give?", expected_answer: 'Net profit grew ~38%; merger-driven balance sheet growth; reasons cited: merger, NII growth.', expected_sources: ['financials', 'hdfc_bank_fy24 p.14'], expected_tools: ['query_sql', 'search_documents', 'calculator'] },
  { id: 'g09', category: 'unanswerable', question: 'What was Wipro revenue in FY24?', expected_answer: 'Not in the data (Wipro is not indexed).', expected_sources: [], expected_tools: ['query_sql'] },
  { id: 'g10', category: 'unanswerable', question: "What will Infosys's revenue be in FY27?", expected_answer: 'Not in the data (forecast).', expected_sources: [], expected_tools: ['search_documents'] },
]

/** Deterministic pseudo-random numbers so mock charts look the same on every reload. */
export function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function fakeResults(seed: number, quality: number): EvalQuestionResult[] {
  const rnd = seeded(seed)
  return goldenSeed.map((q) => ({
    question_id: q.id,
    correctness: Math.min(1, +(quality + (rnd() - 0.5) * 0.4).toFixed(2)),
    faithfulness: Math.min(1, +(quality + 0.08 + (rnd() - 0.5) * 0.3).toFixed(2)),
    retrieval_hit: rnd() < quality,
    tools_correct: rnd() < quality + 0.1,
    latency_ms: Math.round(1800 + rnd() * 4200),
    cost_usd: +(0.0008 + rnd() * 0.004).toFixed(4),
  }))
}

function runOf(id: string, name: string, config: EvalConfig, metrics: EvalMetrics, seed: number, quality: number, started: string): EvalRun {
  return { id, name, config, status: 'completed', started_at: started, finished_at: started, metrics, results: fakeResults(seed, quality) }
}

export const evalRunsSeed: EvalRun[] = [
  runOf(
    'run_01',
    'Baseline — chunk 500, no grounding check',
    { chunk_size: 500, top_k: 6, grounding_check: false, model: 'gpt-4o-mini' },
    { answer_correctness: 0.68, faithfulness: 0.74, retrieval_hit_rate: 0.71, tool_selection_accuracy: 0.85, unanswerable_handling: 0.4, latency_p50_ms: 2900, latency_p95_ms: 6100, avg_cost_usd: 0.0021 },
    7,
    0.68,
    '2026-12-15T18:30:00Z',
  ),
  runOf(
    'run_02',
    'Chunk 800 + grounding check',
    { chunk_size: 800, top_k: 6, grounding_check: true, model: 'gpt-4o-mini' },
    { answer_correctness: 0.81, faithfulness: 0.89, retrieval_hit_rate: 0.83, tool_selection_accuracy: 0.9, unanswerable_handling: 0.8, latency_p50_ms: 3400, latency_p95_ms: 7200, avg_cost_usd: 0.0026 },
    11,
    0.81,
    '2026-12-18T19:10:00Z',
  ),
]
