import type { ChatEvent, ChatRequest } from '@/types/api'
import { ApiError } from './api'
import { config } from './config'

/**
 * POST /api/chat and read the Server-Sent Events stream.
 *
 * Why not the browser's built-in EventSource? It only supports GET requests,
 * and we need to POST a JSON body. So we read the response body ourselves:
 *
 *   response.body  →  bytes  →  text  →  split on blank lines  →  JSON events
 *
 * `onEvent` is called once per event as soon as it arrives, which is what
 * makes the answer appear word by word.
 */
export async function streamChat(
  body: ChatRequest,
  onEvent: (event: ChatEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${config.apiUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify(body),
    signal, // lets the "Stop" button cancel the request
  })

  if (!res.ok || !res.body) {
    let message = `${res.status} ${res.statusText}`
    try {
      message = (await res.json()).detail ?? message
    } catch {
      /* not JSON */
    }
    throw new ApiError(res.status, message)
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value

    // A network chunk can hold several events, or half of one.
    // Process every complete event (ending in a blank line) and keep the rest.
    let boundary: number
    while ((boundary = buffer.indexOf('\n\n')) !== -1) {
      const raw = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      const event = parseSseMessage(raw)
      if (event) onEvent(event)
    }
  }
}

/** Turn one SSE message (`data: {...}` lines) into a ChatEvent. */
function parseSseMessage(raw: string): ChatEvent | null {
  const data = raw
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
    .join('\n')
  if (!data) return null // e.g. a `: keep-alive` comment
  try {
    return JSON.parse(data) as ChatEvent
  } catch {
    console.warn('Malformed SSE event', data)
    return null
  }
}
