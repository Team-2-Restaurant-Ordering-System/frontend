import { api } from "./api.js";

export const fetchMenuItems = (params = {}) => {
  const query = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, value]) => value))
  ).toString();
  return api.get(`/menu-items${query ? `?${query}` : ""}`);
};

export const createMenuItem = (payload) =>
  api.post("/menu-items", payload);

export const updateMenuItem = (menuItemId, payload) =>
  api.put(`/menu-items/${menuItemId}`, payload);

export const deleteMenuItem = (menuItemId) =>
  api.delete(`/menu-items/${menuItemId}`);
