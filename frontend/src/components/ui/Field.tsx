import { cn } from '@/lib/cn'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

/** Shared look for text inputs and selects. */
export const inputClass =
  'h-9 w-full rounded-lg border border-line bg-bg px-3 text-sm text-fg outline-none placeholder:text-subtle focus:border-accent/60 disabled:opacity-50'

interface FieldProps {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  children: ReactNode
}

/** Label + control + hint/error, stacked. */
export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-medium text-muted">
        {label}
      </label>
      {children}
      {error ? <p className="text-xs text-red-400">{error}</p> : hint && <p className="text-xs text-subtle">{hint}</p>}
    </div>
  )
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClass, className)} {...props} />
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputClass, 'appearance-auto', className)} {...props}>
      {children}
    </select>
  )
}
