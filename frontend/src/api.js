const STORAGE_KEY = 'lros.credentials'

export function getCredentials() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setCredentials(credentials) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(credentials))
}

export function clearCredentials() {
  sessionStorage.removeItem(STORAGE_KEY)
}

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields || {}
  }
}

function authHeader() {
  const credentials = getCredentials()
  if (!credentials) return {}
  return { Authorization: `Basic ${btoa(`${credentials.username}:${credentials.password}`)}` }
}

async function request(path, options = {}) {
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
      ...(options.headers || {}),
    },
  })

  if (response.status === 204) return null

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 401) {
      throw new ApiError('Those API credentials were rejected.', 401)
    }

    const fields = {}
    if (Array.isArray(payload)) {
      payload.forEach((error) => {
        if (error && error.field) fields[error.field] = error.message
      })
    }

    const message = Array.isArray(payload)
      ? payload[0]?.message || 'The request could not be completed.'
      : payload?.detail || 'The request could not be completed.'

    throw new ApiError(message, response.status, fields)
  }

  return payload
}

export const api = {
  rate: () => request('/current_rate'),
  listBills: (kind) => request(`/bills/${kind}`),
  getBill: (kind, id) => request(`/bills/${kind}/${id}`),
  createBill: (kind, body) =>
    request(`/bills/${kind}`, { method: 'POST', body: JSON.stringify(body) }),
  payBill: (kind, id) => request(`/bills/${kind}/${id}/pay`, { method: 'POST' }),
  deleteBill: (kind, id) => request(`/bills/${kind}/${id}`, { method: 'DELETE' }),
  bsb: (value) => request(`/bsb/${encodeURIComponent(value)}`),
}
