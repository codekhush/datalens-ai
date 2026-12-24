import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryClient'
import type { AppSettings } from '@/types/api'

export function useSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: api.settings.get })
}

export function useUpdateSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<AppSettings>) => api.settings.update(patch),
    // The server returns the full settings object — put it straight into the cache, no refetch needed.
    onSuccess: (settings) => qc.setQueryData(queryKeys.settings, settings),
  })
}
