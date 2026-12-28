import { computed, ref } from 'vue'
import { getInitials } from '../data/staffData'
import * as api from '../services/adminApi'

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)

function toMember(item) {
  const name = item.name ?? ''
  return {
    id: item.id,
    name,
    email: item.email ?? '',
    role: item.role?.name ?? '',
    department: item.department ?? '',
    status: capital(item.status ?? 'active'),
    lastSeen: '',
    initials: getInitials(name),
    color: 'bg-teal-100 text-teal-700',
  }
}

export function useStaff() {
  const staff = ref([])
  const search = ref('')
  const statusFilter = ref('All staff')
  const loading = ref(false)
  const error = ref('')
  let roleList = []

  async function roleId(name) {
    if (!roleList.length) roleList = await api.getRoles()
    const role = roleList.find((item) => item.name === name)
    if (!role) throw new Error(`Please choose a role (${name || 'none'} is not available).`)
    return role.id
  }

  const filteredStaff = computed(() => {
    const query = search.value.trim().toLowerCase()
    return staff.value.filter((member) => {
      const matchesSearch = !query || [member.name, member.email, member.role, member.department].some((value) => String(value).toLowerCase().includes(query))
      const matchesStatus = statusFilter.value === 'All staff' || member.status === statusFilter.value
      return matchesSearch && matchesStatus
    })
  })
  const activeStaffCount = computed(() => staff.value.filter((member) => member.status === 'Active').length)

  async function loadStaff() {
    loading.value = true
    error.value = ''
    try {
      staff.value = (await api.getStaff()).map(toMember)
    } catch (e) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  function validateStaff(input, exceptId) {
    const name = input.name.trim()
    const email = input.email.trim()
    if (!name || !email) return { error: 'Enter a staff name and email address.' }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' }
    if (staff.value.some((member) => member.id !== exceptId && member.email.toLowerCase() === email.toLowerCase())) {
      return { error: 'A staff member with this email already exists.' }
    }
    return { name, email }
  }

  async function addStaff(input) {
    const validation = validateStaff(input)
    if (validation.error) return validation
    if (!input.password || input.password.length < 8) return { error: 'Password needs at least 8 characters.' }
    let created
    try {
      const res = await api.createStaff({
        ...validation,
        role_id: await roleId(input.role),
        password: input.password,
        department: input.department,
      })
      created = toMember(res.data)
    } catch (e) {
      return { error: e.message }
    }
    await loadStaff()
    return { member: created }
  }

  async function updateStaff(id, input) {
    const validation = validateStaff(input, id)
    if (validation.error) return validation
    try {
      await api.updateStaff(id, {
        ...validation,
        role_id: await roleId(input.role),
        department: input.department,
        status: input.status.toLowerCase(),
      })
    } catch (e) {
      return { error: e.message }
    }
    await loadStaff()
    return { member: staff.value.find((item) => item.id === id) ?? { id, ...validation } }
  }

  // returns the deleted member, or null if it failed (see error)
  async function deleteStaff(id) {
    const member = staff.value.find((item) => item.id === id)
    error.value = ''
    try {
      await api.deleteStaff(id)
    } catch (e) {
      error.value = e.message
      return null
    }
    staff.value = staff.value.filter((item) => item.id !== id)
    return member
  }

  // returns the new status, or null if it failed (see error)
  async function toggleStaffStatus(member) {
    const status = member.status === 'Active' ? 'Inactive' : 'Active'
    error.value = ''
    try {
      await api.setStaffStatus(member.id, status.toLowerCase())
    } catch (e) {
      error.value = e.message
      return null
    }
    member.status = status
    return status
  }

  loadStaff()

  return { staff, search, statusFilter, filteredStaff, activeStaffCount, loading, error, loadStaff, addStaff, updateStaff, deleteStaff, toggleStaffStatus }
}
