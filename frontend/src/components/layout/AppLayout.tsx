import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Outlet } from 'react-router'
import { Logo } from './Logo'
import { Sidebar } from './Sidebar'

/**
 * The shell every page renders inside.
 * - Desktop (lg+): fixed sidebar on the left.
 * - Mobile: top bar with a menu button that opens the sidebar as a drawer.
 * <Outlet /> is where React Router renders the current page.
 */
export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <div className="flex h-full">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-line bg-panel lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-line bg-panel">
            <button
              className="absolute top-4 right-3 rounded-md p-1.5 text-muted hover:bg-panel-2"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
            >
              <X className="size-4" />
            </button>
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="flex items-center gap-3 border-b border-line bg-panel px-4 py-3 lg:hidden">
          <button
            className="rounded-md p-1.5 text-muted hover:bg-panel-2"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <Logo />
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
