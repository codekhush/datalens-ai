import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryClient'
import type { DocumentInfo } from '@/types/api'

const isProcessing = (d?: Pick<DocumentInfo, 'status'>) => d?.status === 'queued' || d?.status === 'parsing'

// ─── Reads (useQuery) ──────────────────────────────────────────────────────

/**
 * List of documents in the library.
 * While any document is still being ingested, poll every 2 s so its status
 * updates live (queued → parsing → indexed) — then stop polling.
 */
export function useDocuments() {
  return useQuery({
    queryKey: queryKeys.documents,
    queryFn: api.documents.list,
    refetchInterval: (query) => (query.state.data?.some(isProcessing) ? 2000 : false),
  })
}

/** One document with its chunk preview. `id = null` means "nothing selected" (query is skipped). */
export function useDocument(id: string | null) {
  return useQuery({
    queryKey: queryKeys.document(id ?? ''),
    queryFn: () => api.documents.get(id!),
    enabled: id !== null,
    refetchInterval: (query) => (isProcessing(query.state.data) ? 2000 : false),
  })
}

// ─── Writes (useMutation) ──────────────────────────────────────────────────
// After a write succeeds we "invalidate" the cached list: TanStack Query marks
// it stale and refetches it, so every component showing documents updates.
// invalidateQueries({ queryKey: ['documents'] }) also matches ['documents', id].

export function useUploadDocument() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { file: File; company: string; fiscalYear: string }) =>
      api.documents.upload(v.file, v.company, v.fiscalYear),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.documents }),
  })
}

export function useReindexDocument() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.documents.reindex(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.documents }),
  })
}

export function useDeleteDocument() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.documents.remove(id),
    onSuccess: (_data, id) => {
      // Drop the deleted document's detail from the cache, then refresh the list.
      qc.removeQueries({ queryKey: queryKeys.document(id) })
      return qc.invalidateQueries({ queryKey: queryKeys.documents })
    },
  })
}
