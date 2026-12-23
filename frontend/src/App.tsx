import { BrowserRouter, Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { AskPage } from '@/pages/AskPage'
import { DataPage } from '@/pages/DataPage'
import { EvalsPage } from '@/pages/EvalsPage'
import { InsightsPage } from '@/pages/InsightsPage'
import { LibraryPage } from '@/pages/LibraryPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { SettingsPage } from '@/pages/SettingsPage'

/**
 * Routing table.
 * The parent <Route element={<AppLayout />}> wraps every child route,
 * so the sidebar stays put and only the <Outlet /> content changes.
 */
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<AskPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="data" element={<DataPage />} />
          <Route path="evals" element={<EvalsPage />} />
          <Route path="insights" element={<InsightsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
