import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useReducer, useRef } from 'react'
import { streamChat } from '@/lib/chat'
import { queryKeys } from '@/lib/queryClient'
import type { Answer, ChatEvent, ChatMetrics, TraceStep } from '@/types/api'

/** Max characters per question (guardrail, spec §6.4). The backend enforces it too. */
export const MAX_QUESTION_LENGTH = 1000

// ─── UI-only message shapes ────────────────────────────────────────────────

export interface UserMessage {
  id: string
  role: 'user'
  content: string
}

export interface AssistantMessage {
  id: string
  role: 'assistant'
  status: 'thinking' | 'streaming' | 'done' | 'error' | 'stopped'
  /** Text streamed so far (replaced by answer.answer once `final` arrives). */
  content: string
  steps: TraceStep[]
  answer: Answer | null
  metrics: ChatMetrics | null
  error: string | null
}

export type ChatMessage = UserMessage | AssistantMessage

interface ChatState {
  sessionId: string
  messages: ChatMessage[]
}

// ─── Reducer ───────────────────────────────────────────────────────────────
// A reducer is a pure function: (state, action) → new state.
// Every way the conversation can change is listed here, in one place.

type Action =
  | { type: 'ask'; user: UserMessage; assistant: AssistantMessage }
  | { type: 'event'; id: string; event: ChatEvent }
  | { type: 'fail'; id: string; error: string }
  | { type: 'stop'; id: string }
  | { type: 'reset' }

function updateAssistant(state: ChatState, id: string, fn: (m: AssistantMessage) => AssistantMessage): ChatState {
  return {
    ...state,
    messages: state.messages.map((m) => (m.id === id && m.role === 'assistant' ? fn(m) : m)),
  }
}

function reducer(state: ChatState, action: Action): ChatState {
  switch (action.type) {
    case 'ask':
      return { ...state, messages: [...state.messages, action.user, action.assistant] }

    case 'event': {
      const { event } = action
      return updateAssistant(state, action.id, (m) => {
        switch (event.type) {
          case 'step':
            return { ...m, steps: [...m.steps, event.step] }
          case 'token':
            return { ...m, status: 'streaming', content: m.content + event.content }
          case 'final':
            return {
              ...m,
              status: 'done',
              content: event.answer.answer,
              answer: event.answer,
              steps: event.trace,
              metrics: event.metrics,
            }
          case 'error':
            return { ...m, status: 'error', error: event.message }
        }
      })
    }

    case 'fail':
      return updateAssistant(state, action.id, (m) => ({ ...m, status: 'error', error: action.error }))

    case 'stop':
      return updateAssistant(state, action.id, (m) => ({ ...m, status: 'stopped' }))

    case 'reset':
      return initialState()
  }
}

const initialState = (): ChatState => ({ sessionId: crypto.randomUUID(), messages: [] })

// ─── Hook ──────────────────────────────────────────────────────────────────

/**
 * Owns the conversation for the Ask page.
 * Components get `messages` to render and `ask / stop / reset` to call.
 */
export function useChat() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState)
  // useRef keeps the AbortController between renders without causing re-renders.
  const abortRef = useRef<AbortController | null>(null)
  const queryClient = useQueryClient()

  const last = state.messages.at(-1)
  const isBusy = last?.role === 'assistant' && (last.status === 'thinking' || last.status === 'streaming')

  const ask = useCallback(
    async (raw: string) => {
      const question = raw.trim().slice(0, MAX_QUESTION_LENGTH)
      if (!question || isBusy) return

      const assistantId = crypto.randomUUID()
      dispatch({
        type: 'ask',
        user: { id: crypto.randomUUID(), role: 'user', content: question },
        assistant: {
          id: assistantId,
          role: 'assistant',
          status: 'thinking',
          content: '',
          steps: [],
          answer: null,
          metrics: null,
          error: null,
        },
      })

      const controller = new AbortController()
      abortRef.current = controller
      try {
        await streamChat(
          { question, session_id: state.sessionId },
          (event) => {
            dispatch({ type: 'event', id: assistantId, event })
            // The backend logs every answered question — refresh the Insights data.
            if (event.type === 'final') queryClient.invalidateQueries({ queryKey: queryKeys.queryLogs })
          },
          controller.signal,
        )
      } catch (err) {
        if (controller.signal.aborted) dispatch({ type: 'stop', id: assistantId })
        else dispatch({ type: 'fail', id: assistantId, error: err instanceof Error ? err.message : 'Request failed' })
      } finally {
        abortRef.current = null
      }
    },
    [isBusy, state.sessionId, queryClient],
  )

  const stop = useCallback(() => abortRef.current?.abort(), [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    dispatch({ type: 'reset' })
  }, [])

  return { messages: state.messages, isBusy, ask, stop, reset }
}
