import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryClient'

export function useExamples() {
  return useQuery({
    queryKey: queryKeys.examples,
    queryFn: api.examples,
    staleTime: Infinity, // examples never change during a session
  })
}
