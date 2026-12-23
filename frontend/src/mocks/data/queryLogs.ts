import type { QueryLog, ToolName } from '@/types/api'
import { exampleQuestions } from './examples'
import { seeded } from './evals'

const TOOL_SETS: ToolName[][] = [
  ['search_documents'],
  ['query_sql'],
  ['query_sql', 'calculator'],
  ['query_sql', 'search_documents'],
  ['query_sql', 'search_documents', 'calculator'],
]

/** ~80 fake queries spread over the last 14 days, for the Insights page. */
export function buildQueryLogs(now = new Date('2026-12-23T12:00:00Z')): QueryLog[] {
  const rnd = seeded(42)
  const logs: QueryLog[] = []
  for (let i = 0; i < 80; i++) {
    const tools = TOOL_SETS[Math.floor(rnd() * TOOL_SETS.length)]
    const strong = tools.length >= 2 && rnd() < 0.6
    const input = Math.round(1500 + rnd() * 4000)
    const output = Math.round(150 + rnd() * 450)
    const cost = strong ? (input * 2.5 + output * 10) / 1e6 : (input * 0.15 + output * 0.6) / 1e6
    const found = rnd() > 0.1
    logs.push({
      id: `q_${String(i + 1).padStart(3, '0')}`,
      question: exampleQuestions[i % exampleQuestions.length],
      created_at: new Date(now.getTime() - rnd() * 14 * 86400_000).toISOString(),
      model: strong ? 'gpt-4o' : 'gpt-4o-mini',
      tools_used: tools,
      latency_ms: Math.round((strong ? 3500 : 1800) + rnd() * 4000),
      input_tokens: input,
      output_tokens: output,
      cost_usd: +cost.toFixed(5),
      found,
      confidence: !found ? 'low' : rnd() < 0.7 ? 'high' : 'medium',
    })
  }
  return logs.sort((a, b) => b.created_at.localeCompare(a.created_at))
}
