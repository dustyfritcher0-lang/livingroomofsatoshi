const STYLES = {
  PAID: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  UNPAID: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  ERROR: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
        STYLES[status] || STYLES.UNPAID
      }`}
    >
      {status}
    </span>
  )
}
