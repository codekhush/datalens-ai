import { QueryClient } from '@tanstack/react-query'

/**
 * TanStack Query's cache. Every server response is stored here under a
 * "query key", e.g. ['documents']. Components that ask for the same key
 * share one request and one cached result.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // treat data as fresh for 30 s → no refetch on every mount
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

/** Query keys in one place so invalidation can't drift out of sync with reads. */
export const queryKeys = {
  me: ['auth', 'me'] as const,
  examples: ['examples'] as const,
  documents: ['documents'] as const,
  document: (id: string) => ['documents', id] as const,
  financials: ['financials'] as const,
  goldenQuestions: ['evals', 'questions'] as const,
  evalRuns: ['evals', 'runs'] as const,
  queryLogs: ['insights', 'queries'] as const,
  settings: ['settings'] as const,
}
