import { LogOut, Plus, Zap } from 'lucide-react'
import { formatAud } from '../format'

export default function Shell({ rate, children, onHome, onLogout, onNew }) {
  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(70%_45%_at_50%_0%,rgba(247,147,26,0.14),transparent_75%)]" />

      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070b10]/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-5 py-3">
          <button type="button" onClick={onHome} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-bitcoin text-ink">
              <Zap size={18} strokeWidth={2.6} />
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-sm font-semibold tracking-tight">
                Living Room of Satoshi
              </span>
              <span className="block text-[11px] text-slate-400">AUD ⇄ BTC bill payments</span>
            </span>
          </button>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {rate && (
              <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs md:flex">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    rate.source === 'coinbase' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span className="tabular text-slate-200">1 BTC = {formatAud(rate.amount)}</span>
                <span className="text-slate-500">
                  {rate.source === 'coinbase' ? 'live' : 'simulated'}
                </span>
              </div>
            )}

            <button type="button" className="btn btn-primary" onClick={onNew}>
              <Plus size={16} />
              <span className="hidden sm:inline">New payment</span>
            </button>

            <button type="button" className="btn btn-ghost" onClick={onLogout} title="Sign out">
              <LogOut size={16} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-5 py-8">{children}</main>
    </div>
  )
}
