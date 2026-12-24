/**
 * Where the admin's access token lives in the browser.
 *
 * Trade-off: localStorage survives reloads and is simple, but any script on the
 * page can read it (an XSS bug could leak it). A production app would prefer an
 * httpOnly cookie set by the backend, which JavaScript can't read at all.
 * For a demo with a single admin, localStorage keeps the flow easy to follow.
 */
const KEY = 'datalens.token'

export const getToken = () => localStorage.getItem(KEY)
export const setToken = (token: string) => localStorage.setItem(KEY, token)
export const clearToken = () => localStorage.removeItem(KEY)
