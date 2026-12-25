
import { api } from './api.js'

const buildQuery = (params = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ).toString()

  return query ? `?${query}` : ''
}

// Fetch dining sessions
export const fetchDiningSessions = (params = {}) => {
  return api.get(`/dining-sessions${buildQuery(params)}`)
}

// Fetch one dining session
export const fetchDiningSession = (id) => {
  return api.get(`/dining-sessions/${encodeURIComponent(id)}`)
}

// Create dining session
export const createDiningSession = (payload) => {
  return api.post('/dining-sessions', payload)
}

// Update dining session
export const updateDiningSession = (id, payload) => {
  return api.put(`/dining-sessions/${encodeURIComponent(id)}`, payload)
}

// Close dining session
export const closeDiningSession = (id) => {
  return api.post(`/dining-sessions/${encodeURIComponent(id)}/close`, {})
}
