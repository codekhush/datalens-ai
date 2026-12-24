import { cn } from '@/lib/cn'
import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  /** "center" = modal box, "right" = slide-over panel (used for detail views). */
  placement?: 'center' | 'right'
  className?: string
}

/**
 * Modal built on the browser's native <dialog> element.
 * showModal() gives us for free: focus trapping, Esc to close, a backdrop,
 * and everything behind it becoming inert — no library needed.
 */
export function Dialog({ open, onClose, title, description, children, placement = 'center', className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  // Sync React's `open` prop with the imperative showModal()/close() API.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      // showModal() focuses the first focusable element — our ✕ button. For forms, the first
      // field is more useful, so move focus there (falls back to the default if there's none).
      el.querySelector<HTMLElement>('form input:not([type=file]), form textarea, form select')?.focus()
    }
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose} // fires on Esc
      // Clicking the backdrop: the click target is the <dialog> itself, not its content.
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        'm-0 max-h-none max-w-none bg-transparent p-0 text-fg backdrop:bg-black/60 backdrop:backdrop-blur-[2px]',
        placement === 'center' && 'top-1/2 left-1/2 w-[calc(100%-2rem)] max-w-lg -translate-1/2',
        placement === 'right' && 'top-0 right-0 left-auto h-full w-full max-w-xl',
      )}
    >
      {open && (
        <div
          className={cn(
            'flex flex-col border-line bg-panel shadow-2xl',
            placement === 'center' && 'max-h-[85vh] rounded-xl border',
            placement === 'right' && 'h-full border-l',
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-subtle hover:bg-panel-2 hover:text-fg"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        </div>
      )}
    </dialog>
  )
}
