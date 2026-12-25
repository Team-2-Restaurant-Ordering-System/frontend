
import { api } from './api.js'

// Fetch menu items from backend
export const fetchMenuItems = (page = 1) => {
  return api.get(`/menu-items?page=${page}`)
}

// Fetch restaurant tables
export const fetchRestaurantTables = (page = 1) => {
  return api.get(`/restaurant-tables?page=${page}`)
}

// Fetch dining sessions
export const fetchDiningSessions = (page = 1) => {
  return api.get(`/dining-sessions?page=${page}`)
}

// Fetch one dining session with table, orders and payments
export const fetchDiningSession = (id) => {
  return api.get(`/dining-sessions/${encodeURIComponent(id)}`)
}

// Create a new dining session
export const createDiningSession = (payload) => {
  return api.post('/dining-sessions', payload)
}

// Update dining session information
export const updateDiningSession = (id, payload) => {
  return api.put(
    `/dining-sessions/${encodeURIComponent(id)}`,
    payload
  )
}

// Close dining session
export const closeDiningSession = (id) => {
  return api.post(
    `/dining-sessions/${encodeURIComponent(id)}/close`
  )
}

// Fetch available menu items from backend
export const fetchAvailableMenuItems = () => {
  return api.get('/menu-items?status=available')
}

// Fetch active menu categories from backend
export const fetchCategories = () => {
  return api.get('/categories')
}