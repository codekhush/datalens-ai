import { SquarePen } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { ChatInput } from '@/components/ask/ChatInput'
import { ChatMessage } from '@/components/ask/ChatMessage'
import { EmptyState } from '@/components/ask/EmptyState'
import { useChat } from '@/hooks/useChat'

/**
 * The chat page. Layout is a column:
 *   header (fixed) / messages (scrolls) / input (pinned to the bottom)
 * All conversation logic lives in useChat(); this file only arranges the UI.
 */
export function AskPage() {
  const { messages, isBusy, ask, stop, reset } = useChat()
  const scrollRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)

  // Follow the answer as it streams — unless the user scrolled up to read something.
  useEffect(() => {
    const el = scrollRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [messages])

  const onScroll = () => {
    const el = scrollRef.current
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  const hasMessages = messages.length > 0

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-6 py-3">
        <div>
          <h1 className="text-sm font-semibold">Ask</h1>
          <p className="text-xs text-subtle">Answers come only from the reports and financials table, with sources.</p>
        </div>
        {hasMessages && (
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs text-muted hover:bg-panel-2 hover:text-fg"
          >
            <SquarePen className="size-3.5" />
            New chat
          </button>
        )}
      </div>

      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto">
        {hasMessages ? (
          <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} />
            ))}
          </div>
        ) : (
          <EmptyState onPick={ask} />
        )}
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pt-2 pb-4">
        <ChatInput onSend={ask} onStop={stop} busy={isBusy} />
        <p className="mt-2 text-center text-[11px] text-subtle">
          Demo data · answers may be incomplete — always check the cited source.
        </p>
      </div>
    </div>
  )
}
