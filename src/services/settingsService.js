import { api } from './api.js'

export const fetchSettings = () =>
  api.get('/settings', { skipAuthRedirect: true })

export const updateSettings = (payload) =>
  api.put('/admin/settings', payload)
