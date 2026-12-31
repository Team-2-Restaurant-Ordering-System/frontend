import { api } from "./api.js";

const publicOpts = { skipAuthRedirect: true };

export const fetchPublicTables = () =>
  api.get("/public/tables", publicOpts);

export const resolveTableQr = (qrToken) =>
  api.get(`/public/tables/${encodeURIComponent(qrToken)}`, publicOpts);

export const submitQrOrder = (payload) =>
  api.post("/public/orders", payload, publicOpts);

export const fetchPublicOrder = (orderNumber) =>
  api.get(`/public/orders/${encodeURIComponent(orderNumber)}`, publicOpts);
