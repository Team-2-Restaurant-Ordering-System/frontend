import { onMounted, ref } from 'vue'
import { roleService } from '../services/roleService'

export function useRoles(onPermissionChange = () => {}) {
  const roles = ref([])
  const permissionList = ref([])
  const permissionIdByName = ref({})
  const loading = ref(false)
  const syncing = ref(false)
  const error = ref('')

  function mapRoleRow(r) {
    const grantedNames = new Set((r.permissions || []).map((p) => p.name))
    const permMap = {}
    for (const pName of permissionList.value) {
      permMap[pName] = grantedNames.has(pName)
    }
    return {
      id: r.id,
      name: r.name,
      summary: r.description || `${r.name} role access`,
      description: r.description || '',
      members: r.users_count ?? 0,
      permissions: permMap,
    }
  }

  async function loadRoles() {
    if (!localStorage.getItem('token')) return
    loading.value = true
    error.value = ''
    try {
      const res = await roleService.getRoles()
      const apiPermissions = res.permissions || []
      const apiRoles = res.roles || []

      permissionList.value = apiPermissions.map((p) => p.name)
      const idMap = {}
      for (const p of apiPermissions) {
        idMap[p.name] = p.id
      }
      permissionIdByName.value = idMap

      roles.value = apiRoles.map(mapRoleRow)
    } catch (e) {
      error.value = e.message || 'Unable to load roles from API.'
    } finally {
      loading.value = false
    }
  }

  async function createRole(input) {
    const name = String(input?.name || '').trim().toLowerCase()
    const description = String(input?.description || '').trim()
    if (!name) return { error: 'Enter a role name.' }

    syncing.value = true
    error.value = ''
    try {
      const res = await roleService.createRole({
        name,
        description: description || null,
      })
      const created = mapRoleRow(res?.data || res)
      roles.value.push(created)
      return { role: created }
    } catch (e) {
      return { error: e.message || 'Unable to create role.' }
    } finally {
      syncing.value = false
    }
  }

  async function updateRole(roleId, input) {
    const name = String(input?.name || '').trim().toLowerCase()
    const description = String(input?.description || '').trim()
    if (!name) return { error: 'Enter a role name.' }

    syncing.value = true
    error.value = ''
    try {
      const res = await roleService.updateRole(roleId, {
        name,
        description: description || null,
      })
      const updated = mapRoleRow(res?.data || res)
      const idx = roles.value.findIndex((r) => r.id === roleId)
      if (idx >= 0) {
        roles.value.splice(idx, 1, updated)
      }
      return { role: updated }
    } catch (e) {
      return { error: e.message || 'Unable to update role.' }
    } finally {
      syncing.value = false
    }
  }

  async function deleteRole(roleId) {
    syncing.value = true
    error.value = ''
    try {
      await roleService.deleteRole(roleId)
      roles.value = roles.value.filter((r) => r.id !== roleId)
      return true
    } catch (e) {
      error.value = e.message || 'Unable to delete role.'
      return false
    } finally {
      syncing.value = false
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
    createRole,
    updateRole,
    deleteRole,
    togglePermission,
  }
}
