import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'sonner'
import App from './App'
import { AuthProvider } from './components/auth/AuthProvider'
import { config } from './lib/config'
import { queryClient } from './lib/queryClient'
import './index.css'

/**
 * Start the mock backend (MSW) before rendering, so the very first fetch is
 * intercepted. The dynamic import() means MSW isn't even downloaded when
 * mocks are off.
 */
async function enableMocking() {
  if (!config.useMocks) return
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
}

enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {/* Makes the query cache available to every component via hooks */}
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
        </AuthProvider>
        {/* Renders toast notifications triggered anywhere via toast() */}
        <Toaster theme="dark" position="bottom-right" richColors closeButton />
      </QueryClientProvider>
    </StrictMode>,
  )
})
