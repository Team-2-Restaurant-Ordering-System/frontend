import { ref } from 'vue'
import { initialRoles, permissionNames } from '../data/roleData'

export function useRoles(onPermissionChange = () => {}) {
  const roles = ref(initialRoles.map((role) => ({ ...role, permissions: { ...role.permissions } })))

  function togglePermission(role, permission) {
    role.permissions[permission] = !role.permissions[permission]
    onPermissionChange(role, permission, role.permissions[permission])
  }

  return { roles, permissionNames, togglePermission }
}