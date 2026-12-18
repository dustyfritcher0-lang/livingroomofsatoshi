import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import StatusBadge from './StatusBadge'
import { formatAud, formatBtc, formatBsb, formatDate } from '../format'

function useCountdown(expiresAt) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!expiresAt) return { expired: true, label: '—' }

  const remaining = Math.max(0, new Date(expiresAt).getTime() - now)
  const minutes = Math.floor(remaining / 60000)
  const seconds = Math.floor((remaining % 60000) / 1000)

  return {
    expired: remaining <= 0,
    label: `${minutes}:${String(seconds).padStart(2, '0')}`,
  }
}

function Row({ label, value, mono }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/5 py-2.5 last:border-b-0">
      <span className="text-xs uppercase tracking-widest text-slate-500">{label}</span>
      <span className={`text-right text-sm text-slate-200 ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

export default function BillDetail({ bill, kind, onBack, onPay, onRefreshBill, onDelete }) {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState('')
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const { expired, label } = useCountdown(bill.quote_expires_at)

  useEffect(() => {
    let cancelled = false
    const uri = `bitcoin:${bill.bitcoin_payment_address}?amount=${bill.bitcoin_payment_amount}`
    QRCode.toDataURL(uri, {
      margin: 1,
      width: 360,
      color: { dark: '#0b0f14', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQr(url)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [bill.bitcoin_payment_address, bill.bitcoin_payment_amount])

  async function copy(value, key) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(key)
      setTimeout(() => setCopied(''), 1600)
    } catch {
      setMessage('Copying is blocked in this browser — select the text instead.')
    }
  }

  async function run(action, name) {
    setBusy(name)
    setMessage('')
    try {
      await action()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy('')
    }
  }

  const paid = bill.status === 'PAID'

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-slate-200"
      >
        <ArrowLeft size={15} /> Back to bills
      </button>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight">
          {kind === 'bpay' ? `BPAY biller ${bill.biller}` : `Bank transfer ${formatBsb(bill.bsb)}`}
        </h2>
        <StatusBadge status={bill.status} />
        <span className="text-sm text-slate-500">Bill #{bill.id}</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="card p-6">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Payment summary
          </p>

          <p className="mt-3 text-3xl font-semibold tabular">{formatAud(bill.amount)}</p>
          <p className="text-sm text-slate-400">
            paid as <span className="tabular text-bitcoin">{formatBtc(bill.bitcoin_payment_amount)}</span>
          </p>

          <div className="mt-5">
            {kind === 'bpay' ? (
              <>
                <Row label="Biller code" value={bill.biller} mono />
                <Row label="Reference" value={bill.ref} mono />
              </>
            ) : (
              <>
                <Row label="BSB" value={formatBsb(bill.bsb)} mono />
                <Row label="Account" value={bill.account_number} mono />
                <Row label="Description" value={bill.description || '—'} />
              </>
            )}
            <Row label="Receipt emails" value={bill.email || '—'} />
            <Row label="Created" value={formatDate(bill.created_at)} />
            <Row label="Settled" value={paid ? formatDate(bill.paid_at) : '—'} />
          </div>
        </div>

        <div className="card p-6">
          {paid ? (
            <div className="flex h-full flex-col items-center justify-center py-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                <CheckCircle2 size={28} />
              </span>
              <p className="mt-4 text-lg font-semibold">Bitcoin received</p>
              <p className="mt-1 max-w-xs text-sm text-slate-400">
                {formatBtc(bill.bitcoin_payment_amount)} settled this bill. The bank transfer is
                queued for the next banking day.
              </p>
              <p className="mt-4 font-mono text-xs break-all text-slate-500">
                {bill.bitcoin_payment_address}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Pay with bitcoin
                </p>
                <span
                  className={`tabular rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    expired
                      ? 'border-rose-400/30 bg-rose-400/10 text-rose-300'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  {expired ? 'quote expired' : `${label} left`}
                </span>
              </div>

              <div className="mt-4 flex justify-center">
                <div className="rounded-2xl bg-white p-3">
                  {qr ? (
                    <img src={qr} alt="Bitcoin payment QR code" width={180} height={180} />
                  ) : (
                    <div className="h-[180px] w-[180px] animate-pulse rounded-lg bg-slate-200" />
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => copy(bill.bitcoin_payment_address, 'address')}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-left"
                >
                  <span className="min-w-0">
                    <span className="block text-[10px] uppercase tracking-widest text-slate-500">
                      Address
                    </span>
                    <span className="block truncate font-mono text-xs text-slate-200">
                      {bill.bitcoin_payment_address}
                    </span>
                  </span>
                  {copied === 'address' ? (
                    <Check size={15} className="shrink-0 text-emerald-300" />
                  ) : (
                    <Copy size={15} className="shrink-0 text-slate-500" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => copy(String(bill.bitcoin_payment_amount), 'amount')}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-left"
                >
                  <span>
                    <span className="block text-[10px] uppercase tracking-widest text-slate-500">
                      Amount
                    </span>
                    <span className="block font-mono text-xs text-slate-200">
                      {formatBtc(bill.bitcoin_payment_amount)}
                    </span>
                  </span>
                  {copied === 'amount' ? (
                    <Check size={15} className="shrink-0 text-emerald-300" />
                  ) : (
                    <Copy size={15} className="shrink-0 text-slate-500" />
                  )}
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-primary flex-1"
                  disabled={busy !== ''}
                  onClick={() => run(() => onPay(kind, bill.id), 'pay')}
                >
                  {busy === 'pay' ? 'Confirming…' : 'Simulate payment received'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy !== ''}
                  onClick={() => run(() => onRefreshBill(kind, bill.id), 'refresh')}
                >
                  <RefreshCw size={15} /> Refresh quote
                </button>
              </div>

              <p className="mt-3 text-center text-[11px] text-slate-500">
                This demo app simulates the bitcoin leg — no real funds move.
              </p>
            </>
          )}
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {message}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
          disabled={busy !== ''}
          onClick={() => {
            if (window.confirm(`Delete bill #${bill.id}?`)) {
              run(() => onDelete(kind, bill.id), 'delete')
            }
          }}
        >
          <Trash2 size={13} /> Delete bill
        </button>
      </div>
    </div>
  )
}
