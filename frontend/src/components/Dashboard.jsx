import { useState } from 'react'
import { ArrowRight, Building2, CheckCircle2, Clock3, Plus, Receipt } from 'lucide-react'
import StatusBadge from './StatusBadge'
import { formatAud, formatBtc, formatBsb, formatDate } from '../format'

const TABS = [
  { id: 'bank_transfer', label: 'Bank transfers' },
  { id: 'bpay', label: 'BPAY bills' },
]

export default function Dashboard({ rate, bills, allBills, onOpenBill, onNew }) {
  const [tab, setTab] = useState('bank_transfer')

  const unpaid = allBills.filter((bill) => bill.status === 'UNPAID')
  const paid = allBills.filter((bill) => bill.status === 'PAID')
  const pendingAud = unpaid.reduce((total, bill) => total + bill.amount, 0)
  const settledAud = paid.reduce((total, bill) => total + bill.amount, 0)

  const visible = bills[tab]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Bitcoin price
          </p>
          <p className="mt-2 text-2xl font-semibold tabular">
            {rate ? formatAud(rate.amount) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            per BTC · {rate?.source === 'coinbase' ? 'live rate' : 'simulated rate'}
          </p>
        </div>

        <div className="card p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            <Clock3 size={12} /> Awaiting payment
          </p>
          <p className="mt-2 text-2xl font-semibold tabular">{unpaid.length}</p>
          <p className="mt-1 text-xs text-slate-500">{formatAud(pendingAud)} outstanding</p>
        </div>

        <div className="card p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            <CheckCircle2 size={12} /> Settled
          </p>
          <p className="mt-2 text-2xl font-semibold tabular">{paid.length}</p>
          <p className="mt-1 text-xs text-slate-500">{formatAud(settledAud)} paid</p>
        </div>

        <div className="card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Total bills
          </p>
          <p className="mt-2 text-2xl font-semibold tabular">{allBills.length}</p>
          <p className="mt-1 text-xs text-slate-500">across both payment rails</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                tab === item.id
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              {item.label}
              <span className="ml-2 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                {bills[item.id].length}
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => onNew(tab)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-bitcoin hover:bg-bitcoin/10"
          >
            <Plus size={15} /> New
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-300">No bills here yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Create your first {tab === 'bpay' ? 'BPAY bill' : 'bank transfer'} to get a bitcoin
              quote.
            </p>
            <button type="button" className="btn btn-primary mt-4" onClick={() => onNew(tab)}>
              <Plus size={16} /> New payment
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/5">
            {visible.map((bill) => (
              <li key={`${tab}-${bill.id}`}>
                <button
                  type="button"
                  onClick={() => onOpenBill(tab, bill.id)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-white/5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-slate-300">
                    {tab === 'bpay' ? <Receipt size={18} /> : <Building2 size={18} />}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-100">
                      {tab === 'bpay'
                        ? `BPAY biller ${bill.biller}`
                        : `${formatBsb(bill.bsb)} · ${bill.account_number}`}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {tab === 'bpay'
                        ? `Ref ${bill.ref}`
                        : bill.description || 'Bank transfer'}{' '}
                      · {formatDate(bill.created_at)}
                    </span>
                  </span>

                  <span className="hidden shrink-0 text-right sm:block">
                    <span className="block text-sm font-semibold tabular">
                      {formatAud(bill.amount)}
                    </span>
                    <span className="block text-xs text-slate-500 tabular">
                      {formatBtc(bill.bitcoin_payment_amount)}
                    </span>
                  </span>

                  <StatusBadge status={bill.status} />
                  <ArrowRight size={16} className="shrink-0 text-slate-600" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
