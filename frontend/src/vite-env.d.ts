/// <reference types="vite/client" />

/** Typed env vars. Only variables prefixed with VITE_ are exposed to the browser. */
interface ImportMetaEnv {
  /** Backend origin, e.g. https://datalens-api.onrender.com. Empty = same origin. */
  readonly VITE_API_URL?: string
  /** "false" to disable the mock backend and talk to the real API. */
  readonly VITE_USE_MOCKS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
