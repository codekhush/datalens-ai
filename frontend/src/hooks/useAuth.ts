import { createContext, useContext } from 'react'
import type { AuthUser } from '@/types/api'

export interface AuthContextValue {
  user: AuthUser | null
  isAdmin: boolean
  /**
   * Wrap any write action: runs it right away for an admin; for a visitor it
   * opens the login dialog and runs the action after a successful login.
   *   onClick={() => requireAdmin(() => setUploadOpen(true))}
   */
  requireAdmin: (action: () => void) => void
  openLogin: () => void
  logout: () => void
}

/**
 * React Context = a value any component can read without passing props down
 * through every level. <AuthProvider> (components/auth) supplies it near the top.
 */
export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth() must be used inside <AuthProvider>')
  return ctx
}
