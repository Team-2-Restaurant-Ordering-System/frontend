import { api } from './api'

export const roleService = {
  getRoles: () => api.get('/admin/roles'),
  createRole: (payload) => api.post('/admin/roles', payload),
  updateRole: (roleId, payload) => api.put(`/admin/roles/${roleId}`, payload),
  syncPermissions: (roleId, permissionIds) =>
    api.put(`/admin/roles/${roleId}/permissions`, { permission_ids: permissionIds }),
  deleteRole: (roleId) => api.delete(`/admin/roles/${roleId}`),
}
