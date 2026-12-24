import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { AuthContext, type AuthContextValue } from '@/hooks/useAuth'
import { api } from '@/lib/api'
import { clearToken, getToken } from '@/lib/auth'
import { queryKeys } from '@/lib/queryClient'
import { LoginDialog } from './LoginDialog'

/**
 * Holds "who is logged in" for the whole app and owns the single login dialog.
 *
 * The current user is just another cached query (['auth','me']): on load we ask the
 * server who the stored token belongs to. No token → we don't even ask.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [loginOpen, setLoginOpen] = useState(false)
  // The action a visitor tried before being asked to log in; run it after login.
  // A ref, because changing it shouldn't re-render anything.
  const pending = useRef<(() => void) | null>(null)

  const { data: user = null } = useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => (getToken() ? api.auth.me() : null),
    retry: false,
    staleTime: Infinity,
  })

  const requireAdmin = useCallback(
    (action: () => void) => {
      if (user) return action()
      pending.current = action
      setLoginOpen(true)
    },
    [user],
  )

  const logout = useCallback(() => {
    clearToken()
    qc.setQueryData(queryKeys.me, null)
    toast.success('Logged out — back to read-only demo mode')
  }, [qc])

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAdmin: user !== null, requireAdmin, openLogin: () => setLoginOpen(true), logout }),
    [user, requireAdmin, logout],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
      {loginOpen && (
        <LoginDialog
          onClose={() => {
            pending.current = null
            setLoginOpen(false)
          }}
          onSuccess={() => {
            setLoginOpen(false)
            const action = pending.current
            pending.current = null
            // Run after the dialog has closed, so a dialog the action opens doesn't fight it for focus.
            if (action) setTimeout(action, 0)
          }}
        />
      )}
    </AuthContext.Provider>
  )
}
