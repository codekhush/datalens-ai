import clsx from 'clsx'
import { Code2 } from 'lucide-react'
import { NavLink } from 'react-router'
import { NAV_ITEMS } from '@/lib/nav'
import { AuthStatus } from './AuthStatus'
import { DatasetStatus } from './DatasetStatus'
import { Logo } from './Logo'

interface SidebarProps {
  /** Called after a link is clicked — used to close the drawer on mobile. */
  onNavigate?: () => void
}

export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2 pt-1">
        <Logo />
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'} // without `end`, "/" would match every route
            onClick={onNavigate}
            // NavLink gives us `isActive`, so we can style the current page
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-accent-soft font-medium text-accent-strong'
                  : 'text-muted hover:bg-panel-2 hover:text-fg',
              )
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-3 border-t border-line px-2 pt-4">
        <DatasetStatus />
        <AuthStatus />
        <a
          href="https://github.com/codekhush/datalens-rag-khush"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 text-xs text-muted hover:text-fg"
        >
          <Code2 className="size-3.5" />
          Source on GitHub
        </a>
      </div>
    </div>
  )
}
