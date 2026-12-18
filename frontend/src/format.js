const audFormatter = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
})

export function formatAud(value) {
  return audFormatter.format(Number(value || 0))
}

export function formatBtc(value) {
  return `${Number(value || 0).toFixed(8)} BTC`
}

export function formatBsb(bsb) {
  const digits = String(bsb || '')
  return digits.length === 6 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits
}

export function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-AU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
