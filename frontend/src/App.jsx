import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, clearCredentials, getCredentials, setCredentials } from './api'
import BillDetail from './components/BillDetail'
import Dashboard from './components/Dashboard'
import Login from './components/Login'
import NewPayment from './components/NewPayment'
import Shell from './components/Shell'

const EMPTY_BILLS = { bank_transfer: [], bpay: [] }

export default function App() {
  const [credentials, setCreds] = useState(getCredentials())
  const [rate, setRate] = useState(null)
  const [bills, setBills] = useState(EMPTY_BILLS)
  const [error, setError] = useState('')
  const [view, setView] = useState({ name: 'dashboard' })

  const refresh = useCallback(async () => {
    try {
      const [rateData, transfers, bpayBills] = await Promise.all([
        api.rate(),
        api.listBills('bank_transfer'),
        api.listBills('bpay'),
      ])
      setRate(rateData)
      setBills({ bank_transfer: transfers, bpay: bpayBills })
      setError('')
    } catch (err) {
      if (err.status === 401) {
        clearCredentials()
        setCreds(null)
      }
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    if (credentials) refresh()
  }, [credentials, refresh])

  // The API re-prices every 30 seconds, so the header rate follows along.
  useEffect(() => {
    if (!credentials) return undefined
    const timer = setInterval(() => {
      api.rate().then(setRate).catch(() => {})
    }, 30000)
    return () => clearInterval(timer)
  }, [credentials])

  const allBills = useMemo(
    () => [...bills.bank_transfer, ...bills.bpay],
    [bills],
  )

  async function handleLogin(values) {
    setCredentials(values)
    try {
      await api.rate()
    } catch (err) {
      clearCredentials()
      throw err
    }
    setCreds(values)
  }

  function handleLogout() {
    clearCredentials()
    setCreds(null)
    setView({ name: 'dashboard' })
  }

  async function openBill(kind, id) {
    setView({ name: 'detail', kind, id })
    if (!bills[kind].some((bill) => bill.id === id)) {
      try {
        const bill = await api.getBill(kind, id)
        setBills((current) => ({ ...current, [kind]: [bill, ...current[kind]] }))
      } catch (err) {
        setError(err.message)
      }
    }
  }

  async function handleCreate(kind, payload) {
    const bill = await api.createBill(kind, payload)
    await refresh()
    setView({ name: 'detail', kind, id: bill.id })
    return bill
  }

  async function handlePay(kind, id) {
    await api.payBill(kind, id)
    await refresh()
  }

  async function handleRefreshBill(kind, id) {
    const bill = await api.getBill(kind, id)
    setBills((current) => ({
      ...current,
      [kind]: current[kind].map((item) => (item.id === id ? bill : item)),
    }))
    return bill
  }

  async function handleDelete(kind, id) {
    await api.deleteBill(kind, id)
    await refresh()
    setView({ name: 'dashboard' })
  }

  if (!credentials) {
    return <Login onLogin={handleLogin} />
  }

  const activeBill =
    view.name === 'detail'
      ? bills[view.kind].find((bill) => bill.id === view.id) || null
      : null

  return (
    <Shell
      rate={rate}
      onHome={() => setView({ name: 'dashboard' })}
      onLogout={handleLogout}
      onNew={() => setView({ name: 'new', kind: 'bank_transfer' })}
    >
      {error && (
        <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {view.name === 'dashboard' && (
        <Dashboard
          rate={rate}
          bills={bills}
          allBills={allBills}
          onOpenBill={openBill}
          onNew={(kind) => setView({ name: 'new', kind })}
        />
      )}

      {view.name === 'new' && (
        <NewPayment
          initialKind={view.kind}
          onCancel={() => setView({ name: 'dashboard' })}
          onCreate={handleCreate}
        />
      )}

      {view.name === 'detail' && activeBill && (
        <BillDetail
          bill={activeBill}
          kind={view.kind}
          onBack={() => setView({ name: 'dashboard' })}
          onPay={handlePay}
          onRefreshBill={handleRefreshBill}
          onDelete={handleDelete}
        />
      )}

      {view.name === 'detail' && !activeBill && (
        <div className="card p-8 text-center text-sm text-slate-400">Loading bill…</div>
      )}
    </Shell>
  )
}
