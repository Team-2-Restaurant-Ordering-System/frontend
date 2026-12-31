import { api, buildQuery } from './api.js'

export const fetchNotifications = (params = {}) =>
  api.get(`/admin/notifications${buildQuery(params)}`)

export const markNotificationRead = (notificationId) =>
  api.patch(`/admin/notifications/${notificationId}/read`, {})

export const markAllNotificationsRead = () =>
  api.patch('/admin/notifications/read-all', {})

export const fetchAuditLogs = (params = {}) =>
  api.get(`/admin/audit-logs${buildQuery(params)}`)

export const createAuditLog = (payload) =>
  api.post('/admin/audit-logs', payload)
