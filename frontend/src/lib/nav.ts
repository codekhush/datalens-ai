import {
  BarChart3,
  Database,
  FlaskConical,
  Library,
  MessageSquare,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  description: string
  icon: LucideIcon
}

/**
 * Single source of truth for the app's pages.
 * The sidebar renders from this list, so adding a page = one entry here + one <Route>.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Ask', description: 'Chat with your reports and financial data', icon: MessageSquare },
  { to: '/library', label: 'Library', description: 'Annual report PDFs and their indexing status', icon: Library },
  { to: '/data', label: 'Data', description: 'Structured financials the SQL tool queries', icon: Database },
  { to: '/evals', label: 'Evals', description: 'Golden questions and evaluation runs', icon: FlaskConical },
  { to: '/insights', label: 'Insights', description: 'Latency, cost and tool usage across queries', icon: BarChart3 },
  { to: '/settings', label: 'Settings', description: 'Model, retrieval and access settings', icon: Settings },
]
