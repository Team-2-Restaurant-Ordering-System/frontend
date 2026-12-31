import { api } from "./api.js";

export const fetchCategories = () => api.get("/categories");
export const createCategory = (payload) => api.post("/categories", payload);
export const updateCategory = (categoryId, payload) =>
  api.put(`/categories/${categoryId}`, payload);
export const deleteCategory = (categoryId) =>
  api.delete(`/categories/${categoryId}`);