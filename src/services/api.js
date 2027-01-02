const rawApiUrl = String(import.meta.env?.VITE_API_URL || '/api').trim().replace(/\/+$/, '')
const envApiUrl = rawApiUrl || '/api'

function resolveApiUrl() {
  if (typeof window === 'undefined') return envApiUrl
  const { hostname, port } = window.location
  const isViteServer = Boolean(import.meta.env?.DEV) || port === '4173'
  const usesHostedProxy =
    /\.(vercel\.app|netlify\.app|pages\.dev)$/i.test(hostname)

  if (
    (isViteServer || usesHostedProxy) &&
    /^https:\/\/ros-backend-agkp\.onrender\.com\/api$/i.test(envApiUrl)
  ) {
    return '/api'
  }
  return envApiUrl
}

export const API_URL = resolveApiUrl()

export function buildQuery(params = {}) {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
  )
  const query = new URLSearchParams(clean).toString()
  return query ? `?${query}` : ''
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('token')
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    body: options.body && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body,
  })

  if (res.status === 401 && !options.skipAuthRedirect) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.href = '/login'
    }
  }

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`)
    err.status = res.status
    err.data = data
    throw err
  }

  return data
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
}
