/**
 * API contract between the React app and the FastAPI backend.
 *
 * These types mirror the backend's Pydantic models field-for-field, so the
 * JSON on the wire uses snake_case (Python style). Keeping one shape on both
 * sides means no mapping layer: what FastAPI sends is exactly what we type here.
 *
 * Today the mock backend (src/mocks) returns these shapes; later the real
 * backend will, and no component needs to change.
 */

// ─── Shared ────────────────────────────────────────────────────────────────

export type Company = 'Infosys' | 'TCS' | 'HDFC Bank'
export type FiscalYear = 'FY22' | 'FY23' | 'FY24'
export type ToolName = 'search_documents' | 'query_sql' | 'calculator'
export type Confidence = 'high' | 'medium' | 'low'

// ─── Chat (spec §6.3 + §7) ─────────────────────────────────────────────────

export interface Citation {
  source_type: 'document' | 'sql'
  company: string | null
  fiscal_year: string | null
  page: number | null
  /** Short quote from the chunk, or a summary of the SQL rows. */
  snippet: string
}

export interface Answer {
  /** Markdown, concise. */
  answer: string
  citations: Citation[]
  tools_used: ToolName[]
  confidence: Confidence
  /** False when the data doesn't contain the answer. */
  found: boolean
}

/** One node/tool execution inside the agent graph, shown in the "agent trace". */
export interface TraceStep {
  id: string
  node: 'planner' | 'tool' | 'grounding_check' | 'answer'
  tool: ToolName | null
  /** Truncated input (e.g. the search query or SQL). */
  input: string
  /** Truncated output. */
  output: string
  latency_ms: number
}

export interface ChatMetrics {
  model: string
  latency_ms: number
  input_tokens: number
  output_tokens: number
  cost_usd: number
}

export interface ChatRequest {
  question: string
  session_id: string | null
}

/**
 * Server-Sent Events emitted by POST /api/chat, in order:
 *   step*  → token*  → final      (or `error` at any point)
 * Each SSE message is `data: <json>\n\n` where json is one of these.
 */
export type ChatEvent =
  | { type: 'step'; step: TraceStep }
  | { type: 'token'; content: string }
  | { type: 'final'; answer: Answer; trace: TraceStep[]; metrics: ChatMetrics }
  | { type: 'error'; message: string }

// ─── Library: documents ────────────────────────────────────────────────────

export type DocumentStatus = 'queued' | 'parsing' | 'indexed' | 'failed'

export interface DocumentInfo {
  id: string
  company: string
  fiscal_year: string
  filename: string
  size_bytes: number
  status: DocumentStatus
  /** Null until parsing has finished. */
  pages: number | null
  chunks: number | null
  uploaded_at: string // ISO 8601
  error: string | null
}

export interface Chunk {
  chunk_id: string
  page: number
  tokens: number
  text: string
}

export interface DocumentDetail extends DocumentInfo {
  chunk_preview: Chunk[]
}

// ─── Data: structured financials (spec §3.2) ───────────────────────────────

export interface FinancialRow {
  id: number
  company: string
  fiscal_year: string
  revenue_cr: number
  net_profit_cr: number
  /** Not meaningful for banks, hence nullable. */
  operating_margin_pct: number | null
  employees: number
  eps: number
  total_assets_cr: number
}

/** Body for create/update — the server assigns `id`. */
export type FinancialRowInput = Omit<FinancialRow, 'id'>

/** Result of POST /financials/import — rows are upserted by (company, fiscal_year). */
export interface ImportResult {
  created: number
  updated: number
}

// ─── Evals (spec §9) ───────────────────────────────────────────────────────

export type QuestionCategory = 'document' | 'sql' | 'mixed' | 'unanswerable'

export interface GoldenQuestion {
  id: string
  question: string
  category: QuestionCategory
  expected_answer: string
  /** e.g. "infosys_fy24 p.42" or "financials" */
  expected_sources: string[]
  expected_tools: ToolName[]
}

export type GoldenQuestionInput = Omit<GoldenQuestion, 'id'>

export interface EvalConfig {
  chunk_size: number
  top_k: number
  grounding_check: boolean
  model: string
}

export interface EvalMetrics {
  answer_correctness: number // 0–1
  faithfulness: number // 0–1
  retrieval_hit_rate: number // 0–1
  tool_selection_accuracy: number // 0–1
  unanswerable_handling: number // 0–1
  latency_p50_ms: number
  latency_p95_ms: number
  avg_cost_usd: number
}

export interface EvalQuestionResult {
  question_id: string
  correctness: number
  faithfulness: number
  retrieval_hit: boolean
  tools_correct: boolean
  latency_ms: number
  cost_usd: number
}

export interface EvalRun {
  id: string
  name: string
  config: EvalConfig
  status: 'running' | 'completed' | 'failed'
  started_at: string
  finished_at: string | null
  metrics: EvalMetrics | null
  results: EvalQuestionResult[]
}

// ─── Insights: query log ───────────────────────────────────────────────────

export interface QueryLog {
  id: string
  question: string
  created_at: string
  model: string
  tools_used: ToolName[]
  latency_ms: number
  input_tokens: number
  output_tokens: number
  cost_usd: number
  found: boolean
  confidence: Confidence
  /** Agent steps for this query; null for older logs recorded without a trace. */
  trace: TraceStep[] | null
}

// ─── Settings & auth ───────────────────────────────────────────────────────

export interface AppSettings {
  llm_provider: 'openai' | 'anthropic'
  default_model: string
  strong_model: string
  top_k: number
  grounding_check: boolean
  max_tool_calls: number
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: 'bearer'
}

/** GET /auth/me — who the current token belongs to. */
export interface AuthUser {
  username: string
  role: 'admin'
}

// ─── Misc ──────────────────────────────────────────────────────────────────

/** Error body FastAPI returns on 4xx/5xx: `{ "detail": "..." }`. */
export interface ApiErrorBody {
  detail: string
}
