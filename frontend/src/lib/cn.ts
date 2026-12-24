import clsx, { type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Combine class names, letting later Tailwind classes override earlier ones.
 *
 *   clsx('w-full', 'w-auto')  → "w-full w-auto"  (both apply; CSS order decides — often the wrong one wins)
 *   cn('w-full', 'w-auto')    → "w-auto"          (tailwind-merge drops the conflicting earlier class)
 *
 * Use cn() in reusable components that accept a `className` override.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
