import { api, buildQuery } from "./api.js";

export const fetchMenuItems = (params = {}) =>
  api.get(`/menu-items${buildQuery(params)}`);

export const fetchMenuItem = (menuItemId) =>
  api.get(`/menu-items/${menuItemId}`);

export const createMenuItem = (payload) =>
  api.post("/menu-items", payload);

export const updateMenuItem = (menuItemId, payload) =>
  api.put(`/menu-items/${menuItemId}`, payload);

export const updateMenuItemAvailability = (menuItemId, status) =>
  api.patch(`/menu-items/${menuItemId}/availability`, { status });

export const deleteMenuItem = (menuItemId) =>
  api.delete(`/menu-items/${menuItemId}`);
