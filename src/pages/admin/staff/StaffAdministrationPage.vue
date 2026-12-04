<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StaffTab from '../../../components/admin/staff/StaffTab.vue'
import RolesTab from '../../../components/admin/staff/RolesTab.vue'
import ReportsTab from '../../../components/admin/staff/ReportsTab.vue'
import AuditTab from '../../../components/admin/staff/AuditTab.vue'
import NotificationsTab from '../../../components/admin/staff/NotificationsTab.vue'
import ProfileTab from '../../../components/admin/staff/ProfileTab.vue'
import EditStaffModal from '../../../components/admin/staff/EditStaffModal.vue'
import ConfirmDialog from '../../../components/admin/staff/ConfirmDialog.vue'
import { useStaff } from '../../../composables/useStaff'
import { useRoles } from '../../../composables/useRoles'
import { useNotifications } from '../../../composables/useNotifications'
import { useProfile } from '../../../composables/useProfile'
import { useReports } from '../../../composables/useReports'

const route = useRoute()
const router = useRouter()
const validTabs = ['staff', 'roles', 'reports', 'audit', 'notifications', 'profile']
const tabs = [
  { id: 'staff', label: 'Staff' },
  { id: 'roles', label: 'Roles' },
  { id: 'reports', label: 'Reports' },
  { id: 'audit', label: 'Audit log' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'profile', label: 'Profile' },
]
const activeTab = ref(validTabs.includes(route.query.tab) ? route.query.tab : 'staff')

const {
  notifications,
  auditEvents,
  unreadCount,
  addNotification,
  addAuditEvent,
  markAllRead,
  markRead,
} = useNotifications()
const { profile, profileChanged, saveProfile } = useProfile((savedProfile) => {
  addAuditEvent({ actor: savedProfile.name, action: 'Updated admin profile', target: savedProfile.email, category: 'Profile' })
})
const { staff, search, statusFilter, filteredStaff, activeStaffCount, addStaff, updateStaff, deleteStaff, toggleStaffStatus } = useStaff()
const { roles, permissionNames, togglePermission } = useRoles((role, permission, granted) => {
  addAuditEvent({
    actor: profile.value.name,
    action: `${granted ? 'Granted' : 'Removed'} ${permission.toLowerCase()} permission`,
    target: role.name,
    category: 'Permissions',
  })
})
const { reports, exportReport } = useReports((period) => {
  addAuditEvent({ actor: profile.value.name, action: 'Exported a staff report', target: period, category: 'Reports' })
})

const showAddForm = ref(false)
const formError = ref('')
const staffForm = ref({ name: '', email: '', role: 'Server', department: 'Floor' })
const showEditForm = ref(false)
const editFormError = ref('')
const editingMemberId = ref(null)
const editForm = ref({ name: '', email: '', role: 'Server', department: 'Floor', status: 'Active' })
const confirmDialog = ref(null)

watch(() => route.query.tab, (tab) => {
  activeTab.value = validTabs.includes(tab) ? tab : 'staff'
})

function selectTab(tab) {
  activeTab.value = tab
  router.push({ path: '/admin/staff', query: { tab } })
}

function submitNewStaff() {
  const result = addStaff(staffForm.value)
  if (result.error) {
    formError.value = result.error
    return
  }
  const member = result.member
  addAuditEvent({ actor: profile.value.name, action: 'Added a staff member', target: member.name, category: 'Staff' })
  addNotification({ title: 'Staff member added', body: `${member.name} was added to the team.`, kind: 'Staff' })
  staffForm.value = { name: '', email: '', role: 'Server', department: 'Floor' }
  formError.value = ''
  showAddForm.value = false
}

function openEditForm(member) {
  editingMemberId.value = member.id
  editForm.value = {
    name: member.name,
    email: member.email,
    role: member.role,
    department: member.department,
    status: member.status,
  }
  editFormError.value = ''
  showEditForm.value = true
}

function closeEditForm() {
  showEditForm.value = false
  editingMemberId.value = null
  editFormError.value = ''
}

function saveEditedStaff() {
  const result = updateStaff(editingMemberId.value, editForm.value)
  if (result.error) {
    editFormError.value = result.error
    return
  }
  addAuditEvent({ actor: profile.value.name, action: 'Updated a staff member', target: result.member.name, category: 'Staff' })
  closeEditForm()
}

function askConfirm({ title, message, confirmLabel = 'Confirm', tone = 'emerald', action }) {
  confirmDialog.value = { title, message, confirmLabel, tone, action }
}

function runConfirmedAction() {
  const action = confirmDialog.value?.action
  confirmDialog.value = null
  action?.()
}

function requestDeleteStaff(member) {
  askConfirm({
    title: 'Delete staff member?',
    message: `Delete ${member.name}'s staff account? This action cannot be undone.`,
    confirmLabel: 'Delete staff',
    tone: 'rose',
    action: () => {
      deleteStaff(member.id)
      addAuditEvent({ actor: profile.value.name, action: 'Deleted a staff member', target: member.name, category: 'Staff' })
      addNotification({ title: 'Staff member deleted', body: `${member.name} was removed from the team.`, kind: 'Staff' })
    },
  })
}

function requestStatusChange(member) {
  const nextStatus = member.status === 'Active' ? 'Inactive' : 'Active'
  askConfirm({
    title: nextStatus === 'Active' ? 'Activate staff account?' : 'Deactivate staff account?',
    message: `${nextStatus === 'Active' ? 'Restore' : 'Remove'} access for ${member.name}?`,
    confirmLabel: nextStatus === 'Active' ? 'Activate' : 'Deactivate',
    tone: nextStatus === 'Active' ? 'emerald' : 'amber',
    action: () => {
      const status = toggleStaffStatus(member)
      addAuditEvent({ actor: profile.value.name, action: `${status === 'Active' ? 'Activated' : 'Deactivated'} a staff account`, target: member.name, category: 'Staff' })
    },
  })
}

function changePermission(role, permission) {
  togglePermission(role, permission)
}

function downloadReport(period) {
  exportReport(period, staff.value, activeStaffCount.value, roles.value)
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <section class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="mb-1 text-xs font-semibold uppercase tracking-widest text-emerald-700">People & access</p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Staff & administration</h1>
        <p class="mt-1 text-sm text-slate-500">Manage your team, access, and restaurant activity.</p>
      </div>
      <div class="flex items-center gap-2 text-xs text-slate-500"><span class="size-2 rounded-full bg-emerald-500"></span>{{ activeStaffCount }} team members active</div>
    </section>

    <nav class="mb-5 flex overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm" aria-label="Staff administration tabs" role="tablist">
      <button v-for="tab in tabs" :key="tab.id" type="button" role="tab" :aria-selected="activeTab === tab.id" class="whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition" :class="activeTab === tab.id ? 'bg-emerald-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'" @click="selectTab(tab.id)">
        {{ tab.label }}<span v-if="tab.id === 'notifications' && unreadCount" class="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] text-white">{{ unreadCount }}</span>
      </button>
    </nav>

    <StaffTab
      v-if="activeTab === 'staff'"
      :staff="filteredStaff"
      :total-staff="staff.length"
      :active-staff-count="activeStaffCount"
      :roles="roles"
      :search="search"
      :status-filter="statusFilter"
      :show-add-form="showAddForm"
      :staff-form="staffForm"
      :form-error="formError"
      @update:search="search = $event"
      @update:status-filter="statusFilter = $event"
      @update:staff-form="staffForm = $event"
      @toggle-add="showAddForm = !showAddForm; formError = ''"
      @add="submitNewStaff"
      @cancel-add="showAddForm = false; formError = ''"
      @edit="openEditForm"
      @status-change="requestStatusChange"
      @delete="requestDeleteStaff"
    />
    <RolesTab v-else-if="activeTab === 'roles'" :roles="roles" :permission-names="permissionNames" @toggle-permission="changePermission" />
    <ReportsTab v-else-if="activeTab === 'reports'" :staff="staff" :active-staff-count="activeStaffCount" :roles="roles" :reports="reports" @export="downloadReport" />
    <AuditTab v-else-if="activeTab === 'audit'" :events="auditEvents" />
    <NotificationsTab v-else-if="activeTab === 'notifications'" :notifications="notifications" :unread-count="unreadCount" @mark-all-read="markAllRead" @mark-read="markRead" />
    <ProfileTab v-else :profile="profile" :changed="profileChanged" @update:profile="profile = $event" @save="saveProfile" />

    <EditStaffModal v-if="showEditForm" v-model="editForm" :roles="roles" :error="editFormError" @save="saveEditedStaff" @close="closeEditForm" />
    <ConfirmDialog v-if="confirmDialog" :dialog="confirmDialog" @confirm="runConfirmedAction" @cancel="confirmDialog = null" />

    <footer class="mt-8 flex items-center justify-between border-t border-slate-200 pt-4 text-[10px] text-slate-400"><span>Staff & Administration · RestaurantOS</span><span>Changes are recorded in the audit log</span></footer>
  </div>
</template>
