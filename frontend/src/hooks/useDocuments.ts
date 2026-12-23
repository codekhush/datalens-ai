import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryClient'

/**
 * List of documents in the library.
 * While any document is still being ingested, poll every 2 s so its status
 * updates live (queued → parsing → indexed) — then stop polling.
 */
export function useDocuments() {
  return useQuery({
    queryKey: queryKeys.documents,
    queryFn: api.documents.list,
    refetchInterval: (query) =>
      query.state.data?.some((d) => d.status === 'queued' || d.status === 'parsing') ? 2000 : false,
  })
}
