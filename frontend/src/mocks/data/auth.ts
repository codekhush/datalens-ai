/**
 * Mock-only admin credentials for the demo backend in the browser.
 * The real backend (Phase 2) reads its admin credentials from environment
 * variables and issues signed JWTs — nothing like this ships to production.
 */
export const MOCK_ADMIN = { username: 'admin', password: 'datalens-demo' }

/**
 * Mock tokens are stateless: "mock." + base64(username). That keeps you logged in
 * across reloads even though the in-memory mock db resets. A real token is a
 * signed JWT — it can't be forged by editing it, unlike this one.
 */
export const issueToken = (username: string) => `mock.${btoa(username)}`

export function userFromToken(token: string | null): string | null {
  if (!token?.startsWith('mock.')) return null
  try {
    const username = atob(token.slice(5))
    return username === MOCK_ADMIN.username ? username : null
  } catch {
    return null
  }
}
