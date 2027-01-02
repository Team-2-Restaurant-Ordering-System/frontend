import { api, buildQuery } from './api.js'

export const fetchStaff = (params = {}) =>
  api.get(`/admin/staff${buildQuery(params)}`)

export const createStaffMember = (payload) =>
  api.post('/admin/staff', payload)

export const updateStaffMember = (staffId, payload) =>
  api.put(`/admin/staff/${staffId}`, payload)

export const updateStaffStatus = (staffId, status) =>
  api.patch(`/admin/staff/${staffId}/status`, { status })

export const deleteStaffMember = (staffId) =>
  api.delete(`/admin/staff/${staffId}`)

export const bulkDeleteStaffMembers = (ids) =>
  api.post('/admin/staff/bulk-delete', { ids })

export const resetExtraAdmins = () =>
  api.post('/admin/staff/reset-admins', {})
