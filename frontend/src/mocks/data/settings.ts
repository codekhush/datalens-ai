import type { AppSettings } from '@/types/api'

export const settingsSeed: AppSettings = {
  llm_provider: 'openai',
  default_model: 'gpt-4o-mini',
  strong_model: 'gpt-4o',
  top_k: 6,
  grounding_check: true,
  max_tool_calls: 6,
}
