import { useState } from 'react'
import { ArrowLeft, Building2, Receipt } from 'lucide-react'
import { ApiError } from '../api'

const KINDS = [
  { id: 'bank_transfer', label: 'Bank transfer', hint: 'Any Australian bank account', icon: Building2 },
  { id: 'bpay', label: 'BPAY bill', hint: 'Biller code and reference', icon: Receipt },
]

const EMPTY = {
  amount: '',
  bsb: '',
  account_number: '',
  description: '',
  biller: '',
  ref: '',
  email: '',
}

function Field({ label, error, hint, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-rose-300">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}

export default function NewPayment({ initialKind = 'bank_transfer', onCancel, onCreate }) {
  const [kind, setKind] = useState(initialKind)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  function update(field) {
    return (event) => setValues((current) => ({ ...current, [field]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')

    const payload =
      kind === 'bank_transfer'
        ? {
            amount: Number(values.amount),
            bsb: values.bsb,
            account_number: values.account_number,
            description: values.description,
            email: values.email,
          }
        : {
            amount: Number(values.amount),
            biller: values.biller,
            ref: values.ref,
            email: values.email,
          }

    try {
      await onCreate(kind, payload)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields || {})
        setMessage(err.message)
      } else {
        setMessage('Something went wrong. Try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-slate-200"
      >
        <ArrowLeft size={15} /> Back to bills
      </button>

      <div className="card p-6">
        <h2 className="text-lg font-semibold tracking-tight">New payment</h2>
        <p className="mt-1 text-sm text-slate-400">
          We quote a bitcoin amount valid for 15 minutes.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {KINDS.map((item) => {
            const Icon = item.icon
            const active = kind === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setKind(item.id)
                  setErrors({})
                  setMessage('')
                }}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                  active
                    ? 'border-bitcoin/60 bg-bitcoin/10'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
              >
                <Icon size={18} className={active ? 'text-bitcoin' : 'text-slate-400'} />
                <span>
                  <span className="block text-sm font-medium">{item.label}</span>
                  <span className="block text-xs text-slate-500">{item.hint}</span>
                </span>
              </button>
            )
          })}
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field
            label="Amount (AUD)"
            error={errors.amount}
            hint="How much you want paid out, in Australian dollars."
          >
            <input
              className={`field-input ${errors.amount ? 'is-invalid' : ''}`}
              inputMode="decimal"
              placeholder="246.40"
              value={values.amount}
              onChange={update('amount')}
            />
          </Field>

          {kind === 'bank_transfer' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="BSB" error={errors.bsb} hint="e.g. 306-460">
                <input
                  className={`field-input ${errors.bsb ? 'is-invalid' : ''}`}
                  inputMode="numeric"
                  placeholder="306-460"
                  value={values.bsb}
                  onChange={update('bsb')}
                />
              </Field>

              <Field label="Account number" error={errors.account_number}>
                <input
                  className={`field-input ${errors.account_number ? 'is-invalid' : ''}`}
                  inputMode="numeric"
                  placeholder="944733829"
                  value={values.account_number}
                  onChange={update('account_number')}
                />
              </Field>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Biller code" error={errors.biller} hint="e.g. 23796">
                <input
                  className={`field-input ${errors.biller ? 'is-invalid' : ''}`}
                  inputMode="numeric"
                  placeholder="23796"
                  value={values.biller}
                  onChange={update('biller')}
                />
              </Field>

              <Field label="Reference" error={errors.ref}>
                <input
                  className={`field-input ${errors.ref ? 'is-invalid' : ''}`}
                  inputMode="numeric"
                  placeholder="1000023451"
                  value={values.ref}
                  onChange={update('ref')}
                />
              </Field>
            </div>
          )}

          {kind === 'bank_transfer' && (
            <Field
              label="Description"
              error={errors.description}
              hint="Appears on the payee's statement · max 18 characters."
            >
              <input
                className={`field-input ${errors.description ? 'is-invalid' : ''}`}
                maxLength={18}
                placeholder="For Invoice 12345"
                value={values.description}
                onChange={update('description')}
              />
            </Field>
          )}

          <Field
            label="Receipt emails (optional)"
            error={errors.email}
            hint="Comma separated, e.g. one@example.com,two@example.com"
          >
            <input
              className={`field-input ${errors.email ? 'is-invalid' : ''}`}
              placeholder="one@example.com"
              value={values.email}
              onChange={update('email')}
            />
          </Field>

          {message && <p className="text-sm text-rose-300">{message}</p>}

          <div className="flex items-center gap-3 pt-1">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Creating…' : 'Create payment'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
