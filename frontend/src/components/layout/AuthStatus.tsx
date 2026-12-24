import { LogIn, LogOut, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

/** Sidebar footer: who you are and how to switch. */
export function AuthStatus() {
  const { user, openLogin, logout } = useAuth()

  if (user) {
    return (
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 text-accent-strong">
          <ShieldCheck className="size-3.5" /> Admin · {user.username}
        </span>
        <button type="button" onClick={logout} className="flex items-center gap-1 text-muted hover:text-fg">
          <LogOut className="size-3.5" /> Log out
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="text-subtle">Read-only demo</span>
      <button type="button" onClick={openLogin} className="flex items-center gap-1 text-muted hover:text-fg">
        <LogIn className="size-3.5" /> Admin login
      </button>
    </div>
  )
}
