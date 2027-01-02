import { computed, onMounted, ref } from 'vue'
import { getInitials, isProtectedStaffAccount } from '../data/staffData'
import { useAuth } from './useAuth'
import {
  bulkDeleteStaffMembers,
  createStaffMember,
  deleteStaffMember,
  fetchStaff,
  resetExtraAdmins,
  updateStaffMember,
  updateStaffStatus,
} from '../services/staffService.js'
import { formatRelativeTime } from '../utils/servicePeriod.js'

const AVATAR_COLORS = [
  'bg-emerald-100 text-emerald-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-violet-100 text-violet-700',
  'bg-rose-100 text-rose-700',
]

function mapStaffRow(row, index = 0) {
  const name = row.name || 'Staff Member'
  const rawStatus = String(row.status || 'active').toLowerCase()
  return {
    id: row.id,
    roleId: row.role_id || row.role?.id || '',
    name,
    email: row.email || '',
    phone: row.phone || '',
    role: row.role?.name || 'waiter',
    department: row.department || 'Floor',
    status: rawStatus === 'inactive' ? 'Inactive' : 'Active',
    lastSeen: formatRelativeTime(row.updated_at || row.created_at),
    initials: getInitials(name),
    color: AVATAR_COLORS[index % AVATAR_COLORS.length],
  }
}

export function useStaff() {
  const { user: authUser } = useAuth()
  const staff = ref([])
  const search = ref('')
  const roleFilter = ref('All roles')
  const hideOtherAdmins = ref(false)
  const statusFilter = ref('All staff')
  const loading = ref(false)
  const error = ref('')

  async function loadStaff() {
    if (!localStorage.getItem('token')) return
    loading.value = true
    error.value = ''
    try {
      const firstPage = await fetchStaff({ per_page: 250, page: 1 })
      const firstList = Array.isArray(firstPage?.data)
        ? firstPage.data
        : Array.isArray(firstPage)
          ? firstPage
          : []
      const collected = [...firstList]
      const lastPage = Number(firstPage?.last_page || 1)
      for (let page = 2; page <= lastPage && page <= 10; page++) {
        const nextPage = await fetchStaff({ per_page: 250, page })
        const nextList = Array.isArray(nextPage?.data) ? nextPage.data : []
        collected.push(...nextList)
      }
      staff.value = collected.map((row, idx) => mapStaffRow(row, idx))
    } catch (err) {
      error.value = err.message || 'Unable to load staff accounts.'
    } finally {
      loading.value = false
    }
  }

  onMounted(loadStaff)

  const filteredStaff = computed(() => {
    const query = search.value.trim().toLowerCase()
    const myId = Number(authUser.value?.id || 0)

    return staff.value.filter((member) => {
      const roleLower = String(member.role || '').toLowerCase()
      if ((hideOtherAdmins.value || roleFilter.value === 'non_admin') && roleLower === 'admin' && Number(member.id) !== myId) {
        return false
      }
      const matchesSearch =
        !query ||
        [member.id, `#${member.id}`, member.name, member.email, member.role, member.department].some((value) =>
          String(value || '').toLowerCase().includes(query),
        )
      const matchesRole =
        roleFilter.value === 'All roles' ||
        roleFilter.value === 'non_admin' ||
        roleLower === String(roleFilter.value).toLowerCase()
      const matchesStatus =
        statusFilter.value === 'All staff' || member.status === statusFilter.value
      return matchesSearch && matchesRole && matchesStatus
    })
  })

  const activeStaffCount = computed(
    () => staff.value.filter((member) => member.status === 'Active').length,
  )

  async function addStaff(input, rolesList = []) {
    const name = String(input.name || '').trim()
    const email = String(input.email || '').trim()
    const password = String(input.password || '')
    if (!name || !email) return { error: 'Enter a name and email address.' }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' }
    if (password.length < 8) return { error: 'Password must be at least 8 characters.' }

    const matchedRole = rolesList.find(
      (r) => String(r.name).toLowerCase() === String(input.role || '').toLowerCase(),
    )
    const roleId = input.roleId || matchedRole?.id
    if (!roleId) return { error: 'Select a valid role.' }

    try {
      const res = await createStaffMember({
        role_id: Number(roleId),
        name,
        email,
        password,
        phone: input.phone?.trim() || null,
        department: input.department || 'Floor',
      })
      const member = mapStaffRow(res?.data || res, staff.value.length)
      staff.value.unshift(member)
      return { member }
    } catch (err) {
      return { error: err.message || 'Unable to create user account.' }
    }
  }

  async function updateStaff(id, input, rolesList = []) {
    const name = String(input.name || '').trim()
    const email = String(input.email || '').trim()
    if (!name || !email) return { error: 'Enter a name and email address.' }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' }

    const password = String(input.password || '').trim()
    if (password && password.length < 8) {
      return { error: 'New password must be at least 8 characters.' }
    }

    const existing = staff.value.find((item) => item.id === id)
    if (!existing) return { error: 'This user account no longer exists.' }

    const matchedRole = rolesList.find(
      (r) => String(r.name).toLowerCase() === String(input.role || '').toLowerCase(),
    )
    const payload = {
      name,
      email,
      department: input.department || existing.department,
      status: String(input.status || 'Active').toLowerCase() === 'inactive' ? 'inactive' : 'active',
    }
    if (matchedRole?.id) payload.role_id = Number(matchedRole.id)
    if (password) payload.password = password
    if (input.phone !== undefined) payload.phone = input.phone?.trim() || null

    try {
      const res = await updateStaffMember(id, payload)
      const mapped = mapStaffRow(res?.data || res)
      Object.assign(existing, mapped)
      return { member: existing }
    } catch (err) {
      return { error: err.message || 'Unable to update user account.' }
    }
  }

  async function deleteStaff(id) {
    const member = staff.value.find((item) => item.id === id)
    error.value = ''
    try {
      await deleteStaffMember(id)
      staff.value = staff.value.filter((item) => item.id !== id)
      return member
    } catch (err) {
      error.value = err.message || 'Unable to delete user account.'
      return null
    }
  }

  async function bulkDeleteStaff(ids = []) {
    const myId = Number(authUser.value?.id || 0)
    const protectedIds = new Set(
      staff.value
        .filter((item) => isProtectedStaffAccount(item, myId))
        .map((item) => Number(item.id)),
    )
    const targetIds = Array.from(
      new Set(ids.map(Number).filter((id) => Boolean(id) && !protectedIds.has(id))),
    )
    if (!targetIds.length) return null
    error.value = ''
    try {
      const res = await bulkDeleteStaffMembers(targetIds)
      const removedSet = new Set(targetIds)
      staff.value = staff.value.filter(
        (item) =>
          !removedSet.has(Number(item.id)) ||
          isProtectedStaffAccount(item, myId),
      )
      return res
    } catch (err) {
      if (err?.status === 405 || err?.status === 404) {
        let deleted = 0
        for (const id of targetIds) {
          try {
            await deleteStaffMember(id)
            deleted++
          } catch {
            // Skip protected or undeletable row cleanly
          }
        }
        await loadStaff()
        return { deleted_count: deleted, message: `Deleted ${deleted} user account(s).` }
      }
      error.value = err.message || 'Unable to delete selected user accounts.'
      return null
    }
  }

  async function toggleStaffStatus(member) {
    const nextBackend = member.status === 'Active' ? 'inactive' : 'active'
    const prevStatus = member.status
    error.value = ''
    member.status = nextBackend === 'active' ? 'Active' : 'Inactive'
    try {
      await updateStaffStatus(member.id, nextBackend)
      return member.status
    } catch (err) {
      member.status = prevStatus
      error.value = err.message || 'Unable to update user status.'
      return member.status
    }
  }

  async function resetAdmins() {
    error.value = ''
    try {
      const res = await resetExtraAdmins()
      await loadStaff()
      return res
    } catch (err) {
      if (err?.status === 405 || err?.status === 404) {
        error.value =
          'Backend server has not deployed POST /api/admin/staff/reset-admins yet. Push the latest backend commit to GitHub and deploy on Render first.'
      } else {
        error.value = err.message || 'Unable to reset extra admin accounts.'
      }
      return null
    }
  }

  return {
    staff,
    search,
    roleFilter,
    hideOtherAdmins,
    statusFilter,
    filteredStaff,
    activeStaffCount,
    loading,
    error,
    loadStaff,
    addStaff,
    updateStaff,
    deleteStaff,
    bulkDeleteStaff,
    resetAdmins,
    toggleStaffStatus,
  }
}
