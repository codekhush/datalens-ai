import type { QueryLog } from '@/types/api'
import { pickScenario } from './chat'
import { seeded } from './evals'
import { exampleQuestions } from './examples'

/** Seed questions: the examples plus a couple the agent should refuse / not find. */
const SEED_QUESTIONS = [...exampleQuestions, 'What was Wipro revenue in FY24?', 'Write me a poem about markets']

/**
 * ~80 fake queries over the 14 days before page load, for the Insights page.
 * Each question goes through the same mock agent as the chat (pickScenario),
 * so its tools, model and found/confidence are consistent with what Ask shows.
 */
export function buildQueryLogs(now = new Date()): QueryLog[] {
  const rnd = seeded(42)
  const logs: QueryLog[] = []
  for (let i = 0; i < 80; i++) {
    // Weight towards the real examples; refusals are rarer.
    const question = SEED_QUESTIONS[rnd() < 0.88 ? Math.floor(rnd() * exampleQuestions.length) : exampleQuestions.length + Math.floor(rnd() * 2)]
    const scenario = pickScenario(question)
    const strong = scenario.model === 'gpt-4o'
    const toolCount = scenario.answer.tools_used.length
    const input = Math.round(800 + toolCount * 1200 + rnd() * 1500)
    const output = Math.round(150 + rnd() * 450)
    const cost = strong ? (input * 2.5 + output * 10) / 1e6 : (input * 0.15 + output * 0.6) / 1e6
    logs.push({
      id: `q_${String(i + 1).padStart(3, '0')}`,
      question,
      created_at: new Date(now.getTime() - rnd() * 14 * 86400_000).toISOString(),
      model: scenario.model,
      tools_used: scenario.answer.tools_used,
      latency_ms: Math.round((strong ? 3500 : 1600) + toolCount * 500 + rnd() * 2500),
      input_tokens: input,
      output_tokens: output,
      cost_usd: +cost.toFixed(5),
      found: scenario.answer.found,
      confidence: scenario.answer.confidence,
      trace: null, // seeded history has no stored trace; live chats do
    })
  }
  return logs.sort((a, b) => b.created_at.localeCompare(a.created_at))
}
