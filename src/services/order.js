import { api } from './api.js'

// 1. Fetch all orders
export const fetchAllOrders = (page = 1) => {
  return api.get(`/orders?page=${page}`)
}

// 2. Fetch order details by ID
export const fetchOrder = (id) => {
  return api.get(`/orders/${encodeURIComponent(id)}`)
}

// 3. Create a new order
export const createOrder = (payload) => {
  return api.post('/orders', payload)
}

// 4. Update order information
export const updateOrder = (id, payload) => {
  return api.put(`/orders/${encodeURIComponent(id)}`, payload)
}

// 5. Update order status
export const updateOrderStatus = (id, status) => {
  return api.patch(`/orders/${encodeURIComponent(id)}/status`, {
    status,
  })
}

export const cancelOrder = (id, cancellationReason) => {
  return api.delete(`/orders/${encodeURIComponent(id)}`, {
    body: {
      cancellation_reason: cancellationReason,
    },
  })
}