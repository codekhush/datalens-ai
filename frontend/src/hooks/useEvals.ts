import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryClient'
import type { GoldenQuestionInput } from '@/types/api'

// ─── Golden questions (plain CRUD: invalidate on success, no optimistic tricks) ─

export function useGoldenQuestions() {
  return useQuery({ queryKey: queryKeys.goldenQuestions, queryFn: api.evals.questions })
}

export function useSaveQuestion() {
  const qc = useQueryClient()
  return useMutation({
    // One mutation for both add and edit: an id means "update".
    mutationFn: ({ id, q }: { id: string | null; q: GoldenQuestionInput }) =>
      id ? api.evals.updateQuestion(id, q) : api.evals.createQuestion(q),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.goldenQuestions }),
  })
}

export function useDeleteQuestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.evals.removeQuestion(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.goldenQuestions }),
  })
}

// ─── Runs ──────────────────────────────────────────────────────────────────

/** All eval runs; polls every 2 s while one is still running. */
export function useEvalRuns() {
  return useQuery({
    queryKey: queryKeys.evalRuns,
    queryFn: api.evals.runs,
    refetchInterval: (query) => (query.state.data?.some((r) => r.status === 'running') ? 2000 : false),
  })
}

export function useStartRun() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => api.evals.startRun(name),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.evalRuns }),
  })
}
