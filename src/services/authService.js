// Uses the local test API by default. Set VITE_API_URL in .env.local for the real backend.
const API_URL = import.meta.env?.VITE_API_URL || '/api'

async function post(path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`)
  return data
}

export const login = (email, password) => post('/auth/login', { email, password })
export const register = (user) => post('/auth/register', user)
export const resetPassword = (email, password) => post('/auth/reset-password', { email, password })
