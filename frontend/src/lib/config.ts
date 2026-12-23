/** Runtime config read from Vite env vars (see src/vite-env.d.ts). */
export const config = {
  apiUrl: (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, ''),
  // Mocks are ON unless explicitly disabled — until the backend exists (Phase 2).
  useMocks: import.meta.env.VITE_USE_MOCKS !== 'false',
}
