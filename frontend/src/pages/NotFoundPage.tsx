import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="grid h-full place-items-center p-6 text-center">
      <div>
        <p className="font-mono text-sm text-accent">404</p>
        <h1 className="mt-2 text-xl font-semibold">Page not found</h1>
        <Link to="/" className="mt-4 inline-block text-sm text-muted underline hover:text-fg">
          Back to Ask
        </Link>
      </div>
    </div>
  )
}
