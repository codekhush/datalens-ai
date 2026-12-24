import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryClient'
import type { FinancialRow, FinancialRowInput } from '@/types/api'

export function useFinancials() {
  return useQuery({ queryKey: queryKeys.financials, queryFn: api.financials.list })
}

export function useCreateFinancial() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (row: FinancialRowInput) => api.financials.create(row),
    // Not optimistic: we don't know the new row's id until the server replies.
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.financials }),
  })
}

/**
 * Optimistic update — the table changes the instant you hit Save:
 *
 *   onMutate  → snapshot the cache, write the new value into it immediately
 *   onError   → put the snapshot back (rollback)
 *   onSettled → refetch either way, so the cache ends up matching the server
 *
 * The UI feels instant, and a failure undoes itself.
 */
export function useUpdateFinancial() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, row }: { id: number; row: FinancialRowInput }) => api.financials.update(id, row),
    onMutate: async ({ id, row }) => {
      await qc.cancelQueries({ queryKey: queryKeys.financials }) // don't let an in-flight fetch overwrite us
      const previous = qc.getQueryData<FinancialRow[]>(queryKeys.financials)
      qc.setQueryData<FinancialRow[]>(queryKeys.financials, (old) => old?.map((r) => (r.id === id ? { ...row, id } : r)))
      return { previous } // becomes `context` in onError
    },
    onError: (_err, _vars, context) => qc.setQueryData(queryKeys.financials, context?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.financials }),
  })
}

/** Optimistic delete — same pattern: remove the row now, restore it if the server says no. */
export function useDeleteFinancial() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.financials.remove(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: queryKeys.financials })
      const previous = qc.getQueryData<FinancialRow[]>(queryKeys.financials)
      qc.setQueryData<FinancialRow[]>(queryKeys.financials, (old) => old?.filter((r) => r.id !== id))
      return { previous }
    },
    onError: (_err, _id, context) => qc.setQueryData(queryKeys.financials, context?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.financials }),
  })
}

export function useImportFinancials() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (rows: FinancialRowInput[]) => api.financials.importRows(rows),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.financials }),
  })
}
