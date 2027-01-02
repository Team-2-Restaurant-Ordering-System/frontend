import { api, API_URL } from './api.js'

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

export const login = (email, password) => post('/login', { email, password })
export const register = (user) => post('/auth/register', user)
export const resetPassword = (email, password) => post('/auth/reset-password', { email, password })
export const updateOwnProfile = (payload) => api.put('/user/profile', payload)
export const updateOwnPassword = (payload) => api.put('/user/password', payload)
export const deleteOwnAccount = (password) => api.delete('/user', { body: { password } })
