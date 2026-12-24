import { api, buildQuery } from "./api.js";

export const fetchPayments = (params = {}) =>
  api.get(`/payments${buildQuery(params)}`);

export const fetchPayment = (paymentId) =>
  api.get(`/payments/${paymentId}`);

export const createPayment = (payload) =>
  api.post("/payments", payload);

export const updatePaymentStatus = (paymentId, payload) => {
  const body = typeof payload === "string" ? { status: payload } : payload;
  return api.patch(`/payments/${paymentId}/status`, body);
};

export const fetchOrderPayments = (orderId) =>
  api.get(`/orders/${orderId}/payment`);
