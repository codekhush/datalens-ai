import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Field, Input } from '@/components/ui/Field'
import { api } from '@/lib/api'
import { setToken } from '@/lib/auth'
import { config } from '@/lib/config'
import { queryKeys } from '@/lib/queryClient'

export function LoginDialog({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const qc = useQueryClient()

  const login = useMutation({
    mutationFn: async () => {
      const { access_token } = await api.auth.login({ username, password })
      setToken(access_token)
      return api.auth.me() // confirm the token works and get the user
    },
    onSuccess: (user) => {
      qc.setQueryData(queryKeys.me, user)
      toast.success(`Logged in as ${user.username}`)
      onSuccess()
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (username && password) login.mutate()
  }

  return (
    <Dialog open onClose={onClose} title="Admin login" description="Visitors can browse and ask questions. Editing data needs an admin account.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Username" htmlFor="login-username">
          <Input id="login-username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        </Field>
        <Field label="Password" htmlFor="login-password">
          <Input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </Field>

        {login.isError && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-300">{login.error.message}</p>
        )}

        {config.useMocks && (
          <p className="text-xs text-subtle">
            Mock mode: the demo admin account is defined in <span className="font-mono">src/mocks/data/auth.ts</span>.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={login.isPending} disabled={!username || !password}>
            <Lock className="size-3.5" /> Log in
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
