import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryClient'

export function useQueryLogs() {
  return useQuery({ queryKey: queryKeys.queryLogs, queryFn: api.insights.queries })
}
