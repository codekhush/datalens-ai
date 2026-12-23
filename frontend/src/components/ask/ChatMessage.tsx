import { AlertTriangle, CircleStop, ScanSearch } from 'lucide-react'
import { useState } from 'react'
import type { AssistantMessage, ChatMessage as Msg } from '@/hooks/useChat'
import { AgentTrace } from './AgentTrace'
import { AnswerMeta } from './AnswerMeta'
import { Citations } from './Citations'
import { Markdown } from './Markdown'

export function ChatMessage({ message }: { message: Msg }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-panel-2 px-4 py-2.5 text-sm whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    )
  }
  return <AssistantBubble message={message} />
}

function AssistantBubble({ message }: { message: AssistantMessage }) {
  // Lives here (not in <Citations>) so both chips and inline [n] markers can open a citation.
  const [selectedCitation, setSelectedCitation] = useState<number | null>(null)
  const live = message.status === 'thinking' || message.status === 'streaming'

  return (
    <div className="flex gap-3">
      <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
        <ScanSearch className="size-4" />
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <AgentTrace steps={message.steps} live={message.status === 'thinking'} />

        {message.content && (
          <div>
            <Markdown text={message.content} onCite={setSelectedCitation} />
            {message.status === 'streaming' && (
              <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-accent align-middle" />
            )}
          </div>
        )}

        {message.status === 'error' && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            {message.error ?? 'Something went wrong.'}
          </div>
        )}

        {message.status === 'stopped' && (
          <div className="flex items-center gap-1.5 text-xs text-subtle">
            <CircleStop className="size-3.5" /> Stopped
          </div>
        )}

        {message.answer && (
          <Citations
            citations={message.answer.citations}
            selected={selectedCitation}
            onSelect={setSelectedCitation}
          />
        )}

        {message.answer && message.metrics && !live && <AnswerMeta answer={message.answer} metrics={message.metrics} />}
      </div>
    </div>
  )
}
