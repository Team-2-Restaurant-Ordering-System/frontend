import { api } from './api.js'

export const fetchAdminDashboard = () => api.get('/admin/dashboard')
