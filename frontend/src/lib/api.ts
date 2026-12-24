import type {
  AppSettings,
  AuthUser,
  LoginRequest,
  LoginResponse,
  DocumentDetail,
  DocumentInfo,
  EvalRun,
  FinancialRow,
  FinancialRowInput,
  GoldenQuestion,
  GoldenQuestionInput,
  ImportResult,
  QueryLog,
} from '@/types/api'
import { clearToken, getToken } from './auth'
import { config } from './config'
import { queryClient, queryKeys } from './queryClient'

/** Thrown for any non-2xx response, carrying FastAPI's `detail` message. */
export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/**
 * The one place that talks HTTP. Every API call goes through here, so
 * base URL, JSON headers and error handling live in a single function.
 */
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData
  const token = getToken()
  const res = await fetch(`${config.apiUrl}/api${path}`, {
    ...init,
    headers: {
      // FormData sets its own multipart Content-Type (with boundary), so don't override it.
      ...(isForm || !init.body ? {} : { 'Content-Type': 'application/json' }),
      // Attach the admin token (if logged in) to every request. Public endpoints ignore it.
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  })

  // A 401 while we *had* a token means it's no longer valid (expired / revoked):
  // forget it so the UI falls back to visitor mode.
  if (res.status === 401 && token) {
    clearToken()
    queryClient.setQueryData(queryKeys.me, null)
  }

  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`
    try {
      const body = await res.json()
      if (typeof body?.detail === 'string') message = body.detail
    } catch {
      /* body wasn't JSON — keep the status text */
    }
    throw new ApiError(res.status, message)
  }

  // 204 No Content has no body to parse.
  return (res.status === 204 ? undefined : await res.json()) as T
}

const json = (body: unknown) => JSON.stringify(body)

/** Typed API surface, grouped by resource. Components never call fetch() directly. */
export const api = {
  health: () => request<{ status: string; mode?: string }>('/health'),

  auth: {
    login: (body: LoginRequest) => request<LoginResponse>('/auth/login', { method: 'POST', body: json(body) }),
    me: () => request<AuthUser>('/auth/me'),
  },
  examples: () => request<string[]>('/examples'),

  documents: {
    list: () => request<DocumentInfo[]>('/documents'),
    get: (id: string) => request<DocumentDetail>(`/documents/${id}`),
    upload: (file: File, company: string, fiscalYear: string) => {
      const form = new FormData()
      form.append('file', file)
      form.append('company', company)
      form.append('fiscal_year', fiscalYear)
      return request<DocumentInfo>('/documents', { method: 'POST', body: form })
    },
    reindex: (id: string) => request<DocumentInfo>(`/documents/${id}/reindex`, { method: 'POST' }),
    remove: (id: string) => request<void>(`/documents/${id}`, { method: 'DELETE' }),
  },

  financials: {
    list: () => request<FinancialRow[]>('/financials'),
    create: (row: FinancialRowInput) => request<FinancialRow>('/financials', { method: 'POST', body: json(row) }),
    update: (id: number, row: FinancialRowInput) =>
      request<FinancialRow>(`/financials/${id}`, { method: 'PUT', body: json(row) }),
    remove: (id: number) => request<void>(`/financials/${id}`, { method: 'DELETE' }),
    importRows: (rows: FinancialRowInput[]) =>
      request<ImportResult>('/financials/import', { method: 'POST', body: json({ rows }) }),
  },

  evals: {
    questions: () => request<GoldenQuestion[]>('/evals/questions'),
    createQuestion: (q: GoldenQuestionInput) =>
      request<GoldenQuestion>('/evals/questions', { method: 'POST', body: json(q) }),
    updateQuestion: (id: string, q: GoldenQuestionInput) =>
      request<GoldenQuestion>(`/evals/questions/${id}`, { method: 'PUT', body: json(q) }),
    removeQuestion: (id: string) => request<void>(`/evals/questions/${id}`, { method: 'DELETE' }),
    runs: () => request<EvalRun[]>('/evals/runs'),
    run: (id: string) => request<EvalRun>(`/evals/runs/${id}`),
    startRun: (name: string) => request<EvalRun>('/evals/runs', { method: 'POST', body: json({ name }) }),
  },

  insights: {
    queries: () => request<QueryLog[]>('/insights/queries'),
  },

  settings: {
    get: () => request<AppSettings>('/settings'),
    update: (patch: Partial<AppSettings>) => request<AppSettings>('/settings', { method: 'PUT', body: json(patch) }),
  },
}
