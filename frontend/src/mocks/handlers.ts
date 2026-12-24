import { delay, http, HttpResponse } from 'msw'
import type {
  ChatEvent,
  ChatRequest,
  DocumentDetail,
  DocumentInfo,
  EvalRun,
  FinancialRowInput,
  GoldenQuestionInput,
  AppSettings,
} from '@/types/api'
import { MOCK_ADMIN, issueToken, userFromToken } from './data/auth'
import { pickScenario } from './data/chat'
import { sampleChunks } from './data/documents'
import { exampleQuestions } from './data/examples'
import { db, nextId, simulateIngestion } from './db'

/**
 * Mock backend: one handler per endpoint the real FastAPI app will expose.
 * MSW's Service Worker catches the browser's fetch() calls to these URLs
 * and answers with these functions instead of hitting a server.
 *
 * `await delay()` adds a realistic 100–400 ms network delay so loading
 * states in the UI actually show up.
 */

const API = '/api'

const notFound = (what: string) => HttpResponse.json({ detail: `${what} not found` }, { status: 404 })

const bearer = (request: Request) => request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? null

/** Writes anyone may do: asking a question and logging in. Everything else that changes data needs admin. */
const PUBLIC_WRITES = [`${API}/chat`, `${API}/auth/login`]

export const handlers = [
  // ─── Auth guard ("middleware") ───────────────────────────────────────────
  // MSW tries handlers in order. This one matches every request first: if it's a
  // write without a valid admin token it answers 401; otherwise it returns nothing,
  // and MSW moves on to the real handler below. The real backend does the same with
  // a FastAPI dependency — hiding buttons in the UI is convenience, THIS is security.
  http.all(`${API}/*`, ({ request }) => {
    const path = new URL(request.url).pathname
    const isWrite = request.method !== 'GET'
    if (isWrite && !PUBLIC_WRITES.includes(path) && !userFromToken(bearer(request))) {
      return HttpResponse.json({ detail: 'Admin login required.' }, { status: 401 })
    }
  }),

  http.post(`${API}/auth/login`, async ({ request }) => {
    await delay(400)
    const { username, password } = (await request.json()) as { username: string; password: string }
    if (username !== MOCK_ADMIN.username || password !== MOCK_ADMIN.password) {
      return HttpResponse.json({ detail: 'Incorrect username or password.' }, { status: 401 })
    }
    return HttpResponse.json({ access_token: issueToken(username), token_type: 'bearer' })
  }),

  http.get(`${API}/auth/me`, ({ request }) => {
    const username = userFromToken(bearer(request))
    return username
      ? HttpResponse.json({ username, role: 'admin' })
      : HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 })
  }),

  // ─── Meta ────────────────────────────────────────────────────────────────
  http.get(`${API}/health`, () => HttpResponse.json({ status: 'ok', mode: 'mock' })),

  http.get(`${API}/examples`, async () => {
    await delay()
    return HttpResponse.json(exampleQuestions)
  }),

  // ─── Chat (Server-Sent Events stream) ────────────────────────────────────
  http.post(`${API}/chat`, async ({ request }) => {
    const { question } = (await request.json()) as ChatRequest
    const scenario = pickScenario(question)
    const encoder = new TextEncoder()
    const started = performance.now()

    // An SSE message is the text `data: <payload>\n\n`.
    const sse = (event: ChatEvent) => encoder.encode(`data: ${JSON.stringify(event)}\n\n`)

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        // 1. Agent steps, one by one (sped up 3× so the demo feels snappy).
        const trace = scenario.steps.map((s, i) => ({ ...s, id: `step_${i + 1}` }))
        for (const step of trace) {
          await delay(Math.max(150, step.latency_ms / 3))
          controller.enqueue(sse({ type: 'step', step }))
        }

        // 2. Stream the answer text word by word, like an LLM would.
        const words = scenario.answer.answer.split(/(\s+)/)
        for (const word of words) {
          await delay(12)
          controller.enqueue(sse({ type: 'token', content: word }))
        }

        // 3. Final structured payload + metrics.
        const input_tokens = 1800 + Math.round(Math.random() * 2500)
        const output_tokens = 120 + Math.round(scenario.answer.answer.length / 4)
        const strong = scenario.model === 'gpt-4o'
        const cost_usd = strong
          ? (input_tokens * 2.5 + output_tokens * 10) / 1e6
          : (input_tokens * 0.15 + output_tokens * 0.6) / 1e6
        const metrics = {
          model: scenario.model,
          latency_ms: Math.round(performance.now() - started),
          input_tokens,
          output_tokens,
          cost_usd: +cost_usd.toFixed(5),
        }
        controller.enqueue(sse({ type: 'final', answer: scenario.answer, trace, metrics }))

        // Log it so it shows up on the Insights page.
        db.queryLogs.unshift({
          id: nextId('q'),
          question,
          created_at: new Date().toISOString(),
          model: metrics.model,
          tools_used: scenario.answer.tools_used,
          latency_ms: metrics.latency_ms,
          input_tokens,
          output_tokens,
          cost_usd: metrics.cost_usd,
          found: scenario.answer.found,
          confidence: scenario.answer.confidence,
          trace,
        })
        controller.close()
      },
    })

    return new HttpResponse(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    })
  }),

  // ─── Documents (Library) ─────────────────────────────────────────────────
  http.get(`${API}/documents`, async () => {
    await delay()
    return HttpResponse.json(db.documents)
  }),

  http.get(`${API}/documents/:id`, async ({ params }) => {
    await delay()
    const doc = db.documents.find((d) => d.id === params.id)
    if (!doc) return notFound('Document')
    const detail: DocumentDetail = {
      ...doc,
      chunk_preview: doc.status === 'indexed' ? sampleChunks(doc) : [],
    }
    return HttpResponse.json(detail)
  }),

  // Upload = multipart form: file + company + fiscal_year
  http.post(`${API}/documents`, async ({ request }) => {
    await delay(600)
    const form = await request.formData()
    const file = form.get('file')
    const company = String(form.get('company') ?? '').trim()
    const fiscal_year = String(form.get('fiscal_year') ?? '').trim()

    if (!(file instanceof File) || !file.name.toLowerCase().endsWith('.pdf')) {
      return HttpResponse.json({ detail: 'Please upload a PDF file.' }, { status: 422 })
    }
    if (!company || !fiscal_year) {
      return HttpResponse.json({ detail: 'Company and fiscal year are required.' }, { status: 422 })
    }
    const id = `${company}_${fiscal_year}`.toLowerCase().replace(/\s+/g, '_')
    if (db.documents.some((d) => d.id === id)) {
      return HttpResponse.json({ detail: `A report for ${company} ${fiscal_year} already exists.` }, { status: 409 })
    }

    const doc: DocumentInfo = {
      id,
      company,
      fiscal_year,
      filename: file.name,
      size_bytes: file.size,
      status: 'queued',
      pages: null,
      chunks: null,
      uploaded_at: new Date().toISOString(),
      error: null,
    }
    db.documents.push(doc)
    simulateIngestion(doc)
    return HttpResponse.json(doc, { status: 201 })
  }),

  http.post(`${API}/documents/:id/reindex`, async ({ params }) => {
    await delay()
    const doc = db.documents.find((d) => d.id === params.id)
    if (!doc) return notFound('Document')
    simulateIngestion(doc)
    return HttpResponse.json(doc, { status: 202 })
  }),

  http.delete(`${API}/documents/:id`, async ({ params }) => {
    await delay()
    const before = db.documents.length
    db.documents = db.documents.filter((d) => d.id !== params.id)
    if (db.documents.length === before) return notFound('Document')
    return new HttpResponse(null, { status: 204 })
  }),

  // ─── Financials (Data) ───────────────────────────────────────────────────
  http.get(`${API}/financials`, async () => {
    await delay()
    return HttpResponse.json(db.financials)
  }),

  http.post(`${API}/financials`, async ({ request }) => {
    await delay()
    const body = (await request.json()) as FinancialRowInput
    if (db.financials.some((r) => r.company === body.company && r.fiscal_year === body.fiscal_year)) {
      return HttpResponse.json({ detail: `${body.company} ${body.fiscal_year} already exists.` }, { status: 409 })
    }
    const row = { ...body, id: Math.max(0, ...db.financials.map((r) => r.id)) + 1 }
    db.financials.push(row)
    return HttpResponse.json(row, { status: 201 })
  }),

  // Bulk upsert from CSV: match on (company, fiscal_year) → update, else create.
  // Registered before `/financials/:id` routes; the paths can't collide anyway (POST vs PUT).
  http.post(`${API}/financials/import`, async ({ request }) => {
    await delay(500)
    const { rows } = (await request.json()) as { rows: FinancialRowInput[] }
    let created = 0
    let updated = 0
    for (const row of rows) {
      const existing = db.financials.find((r) => r.company === row.company && r.fiscal_year === row.fiscal_year)
      if (existing) {
        Object.assign(existing, row)
        updated++
      } else {
        db.financials.push({ ...row, id: Math.max(0, ...db.financials.map((r) => r.id)) + 1 })
        created++
      }
    }
    return HttpResponse.json({ created, updated })
  }),

  http.put(`${API}/financials/:id`, async ({ params, request }) => {
    await delay()
    const id = Number(params.id)
    const idx = db.financials.findIndex((r) => r.id === id)
    if (idx === -1) return notFound('Row')
    const body = (await request.json()) as FinancialRowInput
    if (db.financials.some((r) => r.id !== id && r.company === body.company && r.fiscal_year === body.fiscal_year)) {
      return HttpResponse.json({ detail: `${body.company} ${body.fiscal_year} already exists.` }, { status: 409 })
    }
    db.financials[idx] = { ...body, id }
    return HttpResponse.json(db.financials[idx])
  }),

  http.delete(`${API}/financials/:id`, async ({ params }) => {
    await delay()
    db.financials = db.financials.filter((r) => r.id !== Number(params.id))
    return new HttpResponse(null, { status: 204 })
  }),

  // ─── Evals: golden questions ─────────────────────────────────────────────
  http.get(`${API}/evals/questions`, async () => {
    await delay()
    return HttpResponse.json(db.golden)
  }),

  http.post(`${API}/evals/questions`, async ({ request }) => {
    await delay()
    const body = (await request.json()) as GoldenQuestionInput
    const q = { ...body, id: nextId('g') }
    db.golden.push(q)
    return HttpResponse.json(q, { status: 201 })
  }),

  http.put(`${API}/evals/questions/:id`, async ({ params, request }) => {
    await delay()
    const idx = db.golden.findIndex((q) => q.id === params.id)
    if (idx === -1) return notFound('Question')
    const body = (await request.json()) as GoldenQuestionInput
    db.golden[idx] = { ...body, id: db.golden[idx].id }
    return HttpResponse.json(db.golden[idx])
  }),

  http.delete(`${API}/evals/questions/:id`, async ({ params }) => {
    await delay()
    db.golden = db.golden.filter((q) => q.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),

  // ─── Evals: runs ─────────────────────────────────────────────────────────
  http.get(`${API}/evals/runs`, async () => {
    await delay()
    return HttpResponse.json(db.evalRuns)
  }),

  http.get(`${API}/evals/runs/:id`, async ({ params }) => {
    await delay()
    const run = db.evalRuns.find((r) => r.id === params.id)
    return run ? HttpResponse.json(run) : notFound('Run')
  }),

  // Start a run with the current settings; it "finishes" after a few seconds.
  http.post(`${API}/evals/runs`, async ({ request }) => {
    await delay()
    const { name } = (await request.json()) as { name: string }
    const s = db.settings
    const run: EvalRun = {
      id: nextId('run'),
      name: name || `Run ${db.evalRuns.length + 1}`,
      config: { chunk_size: 800, top_k: s.top_k, grounding_check: s.grounding_check, model: s.default_model },
      status: 'running',
      started_at: new Date().toISOString(),
      finished_at: null,
      metrics: null,
      results: [],
    }
    db.evalRuns.push(run)
    setTimeout(() => {
      const base = db.evalRuns[db.evalRuns.length - 2]?.metrics
      const jitter = () => (Math.random() - 0.5) * 0.08
      run.status = 'completed'
      run.finished_at = new Date().toISOString()
      run.metrics = base && {
        ...base,
        answer_correctness: +Math.min(1, base.answer_correctness + jitter()).toFixed(2),
        faithfulness: +Math.min(1, base.faithfulness + jitter()).toFixed(2),
        retrieval_hit_rate: +Math.min(1, base.retrieval_hit_rate + jitter()).toFixed(2),
      }
      // Per-question scores: previous run's results with some noise, so the comparison has something to show.
      const prev = db.evalRuns[db.evalRuns.length - 2]?.results ?? []
      run.results = prev.map((r) => ({
        ...r,
        correctness: +Math.min(1, Math.max(0, r.correctness + (Math.random() - 0.5) * 0.3)).toFixed(2),
        retrieval_hit: Math.random() < 0.85 ? r.retrieval_hit : !r.retrieval_hit,
      }))
    }, 8000)
    return HttpResponse.json(run, { status: 202 })
  }),

  // ─── Insights ────────────────────────────────────────────────────────────
  http.get(`${API}/insights/queries`, async () => {
    await delay()
    return HttpResponse.json(db.queryLogs)
  }),

  // ─── Settings ────────────────────────────────────────────────────────────
  http.get(`${API}/settings`, async () => {
    await delay()
    return HttpResponse.json(db.settings)
  }),

  http.put(`${API}/settings`, async ({ request }) => {
    await delay()
    const patch = (await request.json()) as Partial<AppSettings>
    if (patch.top_k !== undefined && (patch.top_k < 1 || patch.top_k > 20)) {
      return HttpResponse.json({ detail: 'top_k must be between 1 and 20.' }, { status: 422 })
    }
    if (patch.max_tool_calls !== undefined && (patch.max_tool_calls < 1 || patch.max_tool_calls > 10)) {
      return HttpResponse.json({ detail: 'max_tool_calls must be between 1 and 10.' }, { status: 422 })
    }
    db.settings = { ...db.settings, ...patch }
    return HttpResponse.json(db.settings)
  }),
]
