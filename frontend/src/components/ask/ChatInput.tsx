import { ArrowUp, Square } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { MAX_QUESTION_LENGTH } from '@/hooks/useChat'

interface ChatInputProps {
  onSend: (question: string) => void
  onStop: () => void
  busy: boolean
}

export function ChatInput({ onSend, onStop, busy }: ChatInputProps) {
  const [value, setValue] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)

  // Auto-grow the textarea with its content (up to a max height set in CSS).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (!value.trim() || busy) return
    onSend(value)
    setValue('')
  }

  // Enter sends, Shift+Enter adds a new line.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
  }

  const nearLimit = value.length > MAX_QUESTION_LENGTH * 0.8

  return (
    <form
      onSubmit={submit}
      className="flex items-end gap-2 rounded-2xl border border-line bg-panel p-2 focus-within:border-accent/50"
    >
      <textarea
        ref={ref}
        rows={1}
        value={value}
        maxLength={MAX_QUESTION_LENGTH}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Ask about Infosys, TCS or HDFC Bank (FY22–FY24)…"
        className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-subtle"
        aria-label="Question"
      />
      {nearLimit && (
        <span className="self-center font-mono text-[10px] text-subtle">
          {value.length}/{MAX_QUESTION_LENGTH}
        </span>
      )}
      {busy ? (
        <button
          type="button"
          onClick={onStop}
          className="grid size-9 place-items-center rounded-xl bg-panel-2 text-fg hover:bg-line"
          aria-label="Stop generating"
        >
          <Square className="size-3.5 fill-current" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={!value.trim()}
          className="grid size-9 place-items-center rounded-xl bg-accent text-bg transition-opacity hover:bg-accent-strong disabled:opacity-30"
          aria-label="Send"
        >
          <ArrowUp className="size-4" />
        </button>
      )}
    </form>
  )
}
