import { useState } from 'react'
import { Zap } from 'lucide-react'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onLogin({ username: username.trim(), password })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-5">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(247,147,26,0.18),transparent_70%)]" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-bitcoin text-ink">
            <Zap size={28} strokeWidth={2.4} />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">Living Room of Satoshi</h1>
          <p className="mt-1 text-sm text-slate-400">Pay any Australian bill with bitcoin.</p>
        </div>

        <form onSubmit={submit} className="card space-y-4 p-6">
          <div>
            <label className="field-label" htmlFor="username">
              API username
            </label>
            <input
              id="username"
              className="field-input"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              placeholder="demo"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="password">
              API password
            </label>
            <input
              id="password"
              type="password"
              className="field-input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-sm text-rose-300">{error}</p>}

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={busy || !username || !password}
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <p className="text-center text-xs text-slate-500">
            Development credentials: <span className="text-slate-300">demo / satoshi</span>
          </p>
        </form>
      </div>
    </div>
  )
}
