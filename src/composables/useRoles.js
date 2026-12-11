import { onMounted, ref } from 'vue'
import { initialRoles, permissionNames as fallbackPermissionNames } from '../data/roleData'
import { roleService } from '../services/roleService'

export function useRoles(onPermissionChange = () => {}) {
  const roles = ref(initialRoles.map((role) => ({ ...role, permissions: { ...role.permissions } })))
  const permissionList = ref([...fallbackPermissionNames])
  const permissionIdByName = ref({})
  const loading = ref(false)
  const syncing = ref(false)
  const error = ref('')

  async function loadRoles() {
    if (!localStorage.getItem('token')) return
    loading.value = true
    error.value = ''
    try {
      const res = await roleService.getRoles()
      const apiPermissions = res.permissions || []
      const apiRoles = res.roles || []

      if (apiPermissions.length > 0) {
        permissionList.value = apiPermissions.map((p) => p.name)
        const idMap = {}
        for (const p of apiPermissions) {
          idMap[p.name] = p.id
        }
        permissionIdByName.value = idMap
      }

      if (apiRoles.length > 0) {
        roles.value = apiRoles.map((r) => {
          const grantedNames = new Set((r.permissions || []).map((p) => p.name))
          const permMap = {}
          for (const pName of permissionList.value) {
            permMap[pName] = grantedNames.has(pName)
          }
          return {
            id: r.id,
            name: r.name,
            summary: r.description || `${r.name} role access`,
            members: r.users_count ?? 0,
            permissions: permMap,
          }
        })
      }
    } catch (e) {
      error.value = e.message || 'Unable to load roles from API.'
    } finally {
      loading.value = false
    }
  }

  async function togglePermission(role, permission) {
    const previous = role.permissions[permission]
    role.permissions[permission] = !previous
    onPermissionChange(role, permission, role.permissions[permission])

    if (!role.id || !Object.keys(permissionIdByName.value).length) {
      return
    }

    const permissionIds = Object.entries(role.permissions)
      .filter(([, granted]) => Boolean(granted))
      .map(([name]) => permissionIdByName.value[name])
      .filter(Boolean)

    syncing.value = true
    error.value = ''
    try {
      await roleService.syncPermissions(role.id, permissionIds)
    } catch (e) {
      role.permissions[permission] = previous
      error.value = e.message || 'Failed to update permission.'
    } finally {
      syncing.value = false
    }
  }

  onMounted(loadRoles)

  return {
    roles,
    permissionNames: permissionList,
    loading,
    syncing,
    error,
    loadRoles,
    togglePermission,
  }
}
