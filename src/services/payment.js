
import { api } from './api.js'

// Build query string without changing api.js
const buildQuery = (params = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ).toString()

  return query ? `?${query}` : ''
}

// Fetch all payments with pagination and filters
export const fetchPayments = (params = {}) => {
  return api.get(`/payments${buildQuery(params)}`)
}

// Fetch payment details
export const fetchPayment = (id) => {
  return api.get(`/payments/${encodeURIComponent(id)}`)
}

// Create payment
export const createPayment = (payload) => {
  return api.post('/payments', payload)
}

// Update payment status
export const updatePaymentStatus = (id, payload) => {
  const body = typeof payload === 'string'
    ? { status: payload }
    : payload

  return api.patch(
    `/payments/${encodeURIComponent(id)}/status`,
    body
  )
}

// Fetch payments for one order
export const fetchOrderPayments = (orderId) => {
  return api.get(
    `/orders/${encodeURIComponent(orderId)}/payment`
  )
}
