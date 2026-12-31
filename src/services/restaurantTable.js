import { api } from './api.js'

export const fetchRestaurantTables = () =>
  api.get('/restaurant-tables')

export const createRestaurantTable = (payload) =>
  api.post('/restaurant-tables', payload)

export const updateRestaurantTable = (tableId, payload) =>
  api.put(`/restaurant-tables/${tableId}`, payload)

export const deleteRestaurantTable = (tableId) =>
  api.delete(`/restaurant-tables/${tableId}`)
