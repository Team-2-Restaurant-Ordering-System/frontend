import { api } from "./api.js";

export const fetchCategories = ()=> api.get("/categories");
export const addCategories = ()=> api.post("/categories");