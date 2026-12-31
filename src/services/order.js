import { api, buildQuery } from "./api.js";

export const fetchOrders = (params = {}) =>
  api.get(`/orders${buildQuery(params)}`);

export const fetchOrder = (orderId) =>
  api.get(`/orders/${orderId}`);

export const fetchOrderById = fetchOrder;

export const createOrder = (payload) =>
  api.post("/orders", payload);

export const updateOrder = (orderId, payload) =>
  api.put(`/orders/${orderId}`, payload);

export const addOrderItem = (orderId, payload) =>
  api.post(`/orders/${orderId}/items`, payload);

export const removeOrderItem = (orderId, itemId) =>
  api.delete(`/orders/${orderId}/items/${itemId}`);

export const updateOrderStatus = (orderId, status, extra = {}) =>
  api.patch(`/orders/${orderId}/status`, { status, ...extra });

export const cancelOrder = (orderId, payload) =>
  api.post(`/orders/${orderId}/cancel`, payload);

export const fetchOrderCancellations = (params = {}) =>
  api.get(`/orders/cancellations${buildQuery(params)}`);
export const deleteOrder = (orderId) =>
  api.delete(`/orders/${orderId}`);
