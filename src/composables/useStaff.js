import { computed, ref } from 'vue'
import { getInitials, initialStaff } from '../data/staffData'

export function useStaff() {
  const staff = ref(initialStaff.map((member) => ({ ...member })))
  const search = ref('')
  const statusFilter = ref('All staff')

  const filteredStaff = computed(() => {
    const query = search.value.trim().toLowerCase()
    return staff.value.filter((member) => {
      const matchesSearch = !query || [member.name, member.email, member.role, member.department].some((value) => value.toLowerCase().includes(query))
      const matchesStatus = statusFilter.value === 'All staff' || member.status === statusFilter.value
      return matchesSearch && matchesStatus
    })
  })
  const activeStaffCount = computed(() => staff.value.filter((member) => member.status === 'Active').length)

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

  function addStaff(input) {
    const validation = validateStaff(input)
    if (validation.error) return validation
    const member = {
      id: Date.now(),
      name: validation.name,
      email: validation.email,
      role: input.role,
      department: input.department,
      status: 'Active',
      lastSeen: 'Invitation pending',
      initials: getInitials(validation.name),
      color: 'bg-teal-100 text-teal-700',
    }
    staff.value.unshift(member)
    return { member }
  }

  function updateStaff(id, input) {
    const validation = validateStaff(input, id)
    if (validation.error) return validation
    const member = staff.value.find((item) => item.id === id)
    if (!member) return { error: 'This staff member no longer exists.' }
    Object.assign(member, {
      name: validation.name,
      email: validation.email,
      role: input.role,
      department: input.department,
      status: input.status,
      initials: getInitials(validation.name),
    })
    return { member }
  }

  function deleteStaff(id) {
    const member = staff.value.find((item) => item.id === id)
    staff.value = staff.value.filter((item) => item.id !== id)
    return member
  }

  function toggleStaffStatus(member) {
    member.status = member.status === 'Active' ? 'Inactive' : 'Active'
    return member.status
  }

  return { staff, search, statusFilter, filteredStaff, activeStaffCount, addStaff, updateStaff, deleteStaff, toggleStaffStatus }
}