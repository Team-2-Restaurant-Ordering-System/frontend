import { api } from "./api.js";

export const fetchOrders = (params = {}) => {
  const query = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, value]) => value))
  ).toString();
  return api.get(`/orders${query ? `?${query}` : ""}`);
};

export const updateOrderStatus = (orderId, status) =>
  api.patch(`/orders/${orderId}/status`, { status });
