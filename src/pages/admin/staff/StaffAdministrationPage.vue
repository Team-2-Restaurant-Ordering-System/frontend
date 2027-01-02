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
import { useAuth } from '../../../composables/useAuth'
import { useSettings } from '../../../composables/useSettings'

const route = useRoute()
const router = useRouter()
const { user: currentAuthUser } = useAuth()
const { restaurantName } = useSettings()
const validTabs = ['staff', 'roles', 'reports', 'audit', 'notifications', 'profile']
const pageMeta = {
  staff: { eyebrow: 'People & Access', title: 'Staff & User Management' },
  roles: { eyebrow: 'People & Access', title: 'Roles & Permissions' },
  reports: { eyebrow: 'People & Access', title: 'Staff Reports' },
  audit: { eyebrow: 'People & Access', title: 'Audit Logs' },
  notifications: { eyebrow: 'Account', title: 'Notifications' },
  profile: { eyebrow: 'Account', title: 'My Profile' },
}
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
const {
  profile,
  profileChanged,
  savingProfile,
  profileError,
  profileSaved,
  saveProfile,
  changePassword,
} = useProfile((savedProfile) => {
  addAuditEvent({ actor: savedProfile.name, action: 'Updated admin profile', target: savedProfile.email, category: 'Profile' })
})
const { staff, search, roleFilter, hideOtherAdmins, statusFilter, filteredStaff, activeStaffCount, error: staffError, addStaff, updateStaff, deleteStaff, bulkDeleteStaff, resetAdmins, toggleStaffStatus } = useStaff()
if (route.query.role) {
  roleFilter.value = String(route.query.role)
}
const selectedUserIds = ref([])
const { roles, permissionNames, error: roleError, loadRoles, createRole, updateRole, deleteRole, togglePermission } = useRoles((role, permission, granted) => {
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
const staffForm = ref({ name: '', email: '', password: '', role: 'waiter', department: 'Floor' })
const showEditForm = ref(false)
const editFormError = ref('')
const editingMemberId = ref(null)
const editForm = ref({ name: '', email: '', role: 'waiter', department: 'Floor', status: 'Active' })
const confirmDialog = ref(null)

watch([() => route.query.tab, () => route.query.role], ([tab, role]) => {
  activeTab.value = validTabs.includes(tab) ? tab : 'staff'
  if (role) {
    roleFilter.value = String(role)
  }
})

async function submitNewStaff() {
  formError.value = ''
  const result = await addStaff(staffForm.value, roles.value)
  if (result.error) {
    formError.value = result.error
    return
  }
  const member = result.member
  addAuditEvent({ actor: profile.value.name, action: 'Added a staff member', target: member.name, category: 'Staff' })
  addNotification({ title: 'Staff member added', body: `${member.name} was added to the team.`, kind: 'Staff' })
  staffForm.value = { name: '', email: '', password: '', role: 'waiter', department: 'Floor' }
  formError.value = ''
  showAddForm.value = false
  loadRoles()
}

function openEditForm(member) {
  editingMemberId.value = member.id
  editForm.value = {
    name: member.name,
    email: member.email,
    role: member.role,
    department: member.department,
    status: member.status,
    password: '',
  }
  editFormError.value = ''
  showEditForm.value = true
}

function closeEditForm() {
  showEditForm.value = false
  editingMemberId.value = null
  editFormError.value = ''
}

async function saveEditedStaff() {
  const result = await updateStaff(editingMemberId.value, editForm.value, roles.value)
  if (result.error) {
    editFormError.value = result.error
    return
  }
  addAuditEvent({ actor: profile.value.name, action: 'Updated a user account', target: result.member.name, category: 'Staff' })
  closeEditForm()
  loadRoles()
}

function askConfirm({ title, message, confirmLabel = 'Confirm', tone = 'emerald', action }) {
  confirmDialog.value = { title, message, confirmLabel, tone, action }
}

async function runConfirmedAction() {
  const action = confirmDialog.value?.action
  confirmDialog.value = null
  await action?.()
}

function requestDeleteStaff(member) {
  askConfirm({
    title: 'Delete user account?',
    message: `Delete ${member.name}'s account (${member.email})? This action cannot be undone.`,
    confirmLabel: 'Delete account',
    tone: 'rose',
    action: async () => {
      const removed = await deleteStaff(member.id)
      if (!removed) return
      selectedUserIds.value = selectedUserIds.value.filter((id) => id !== member.id)
      addAuditEvent({ actor: profile.value.name, action: 'Deleted a user account', target: member.name, category: 'Staff' })
      addNotification({ title: 'User account deleted', body: `${member.name} was removed.`, kind: 'Staff' })
      loadRoles()
    },
  })
}

function requestBulkDeleteStaff() {
  const count = selectedUserIds.value.length
  if (!count) return
  askConfirm({
    title: `Delete ${count} selected account(s)?`,
    message: `Permanently delete ${count} selected user account(s)? Your own account and the 4 core accounts (admin, waiter, kitchen, cashier) remain protected.`,
    confirmLabel: `Delete ${count} accounts`,
    tone: 'rose',
    action: async () => {
      const res = await bulkDeleteStaff(selectedUserIds.value)
      if (!res) return
      selectedUserIds.value = []
      addAuditEvent({ actor: profile.value.name, action: 'Bulk deleted user accounts', target: `${res.deleted_count ?? count} accounts`, category: 'Staff' })
      addNotification({ title: 'Accounts deleted', body: res.message || `Deleted ${res.deleted_count ?? count} accounts.`, kind: 'Staff' })
      loadRoles()
    },
  })
}

function requestStatusChange(member) {
  const nextStatus = member.status === 'Active' ? 'Inactive' : 'Active'
  askConfirm({
    title: nextStatus === 'Active' ? 'Activate user account?' : 'Deactivate user account?',
    message: `${nextStatus === 'Active' ? 'Restore' : 'Remove'} access for ${member.name}?`,
    confirmLabel: nextStatus === 'Active' ? 'Activate' : 'Deactivate',
    tone: nextStatus === 'Active' ? 'emerald' : 'amber',
    action: async () => {
      const status = await toggleStaffStatus(member)
      addAuditEvent({ actor: profile.value.name, action: `${status === 'Active' ? 'Activated' : 'Deactivated'} a user account`, target: member.name, category: 'Staff' })
    },
  })
}

function changePermission(role, permission) {
  togglePermission(role, permission)
}

async function handleCreateRole({ name, description, onDone }) {
  const res = await createRole({ name, description })
  if (res.error) {
    roleError.value = res.error
    return
  }
  addAuditEvent({ actor: profile.value.name, action: 'Created a role', target: res.role.name, category: 'Permissions' })
  onDone?.()
}

async function handleUpdateRole({ id, name, description, onDone }) {
  const res = await updateRole(id, { name, description })
  if (res.error) {
    roleError.value = res.error
    return
  }
  addAuditEvent({ actor: profile.value.name, action: 'Updated a role', target: res.role.name, category: 'Permissions' })
  onDone?.()
}

function requestDeleteRole(role) {
  askConfirm({
    title: 'Delete role?',
    message: `Delete the "${role.name}" role? This action cannot be undone.`,
    confirmLabel: 'Delete role',
    tone: 'rose',
    action: async () => {
      const deleted = await deleteRole(role.id)
      if (!deleted) return
      addAuditEvent({ actor: profile.value.name, action: 'Deleted a role', target: role.name, category: 'Permissions' })
    },
  })
}

function requestResetAdmins(role) {
  askConfirm({
    title: 'Reset extra admin accounts?',
    message: `Remove ${Math.max(0, Number(role?.members || 1) - 1)} extra admin test account(s) and keep only your active session & admin@ros.com? This action cannot be undone.`,
    confirmLabel: 'Reset to primary admin',
    tone: 'amber',
    action: async () => {
      const res = await resetAdmins()
      if (!res) return
      await loadRoles()
      addAuditEvent({
        actor: profile.value.name,
        action: 'Reset extra admin accounts',
        target: `${res.deleted_count ?? 0} removed`,
        category: 'Staff',
      })
      addNotification({
        title: 'Admin accounts cleaned',
        body: res.message || 'Extra admin accounts were removed.',
        kind: 'Staff',
      })
    },
  })
}

function downloadReport(period) {
  exportReport(period, staff.value, activeStaffCount.value, roles.value)
}
</script>

<template>
  <div>
    <section class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <span>{{ pageMeta[activeTab]?.eyebrow || 'People & Access' }}</span>
          <span>·</span>
          <span class="font-semibold text-emerald-700">{{ activeStaffCount }} Active Members</span>
        </div>
        <h1 class="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
          {{ pageMeta[activeTab]?.title || 'Staff & Administration' }}
        </h1>
      </div>

      <div class="flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-800 sm:self-auto">
        <span class="relative flex size-2">
          <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex size-2 rounded-full bg-emerald-600"></span>
        </span>
        {{ staff.length }} Total Accounts · {{ roles.length }} Roles
      </div>
    </section>

    <p v-if="staffError" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
      {{ staffError }}
    </p>

    <StaffTab
      v-if="activeTab === 'staff'"
      :staff="filteredStaff"
      :total-staff="staff.length"
      :active-staff-count="activeStaffCount"
      :roles="roles"
      :current-user-id="currentAuthUser?.id"
      :selected-ids="selectedUserIds"
      :search="search"
      :role-filter="roleFilter"
      :hide-other-admins="hideOtherAdmins"
      :status-filter="statusFilter"
      :show-add-form="showAddForm"
      :staff-form="staffForm"
      :form-error="formError"
      @update:search="search = $event"
      @update:role-filter="roleFilter = $event"
      @update:hide-other-admins="hideOtherAdmins = $event"
      @update:status-filter="statusFilter = $event"
      @update:selected-ids="selectedUserIds = $event"
      @update:staff-form="staffForm = $event"
      @toggle-add="showAddForm = !showAddForm; formError = ''"
      @add="submitNewStaff"
      @cancel-add="showAddForm = false; formError = ''"
      @edit="openEditForm"
      @status-change="requestStatusChange"
      @delete="requestDeleteStaff"
      @bulk-delete="requestBulkDeleteStaff"
    />
    <RolesTab
      v-else-if="activeTab === 'roles'"
      :roles="roles"
      :permission-names="permissionNames"
      :error="roleError"
      @toggle-permission="changePermission"
      @create-role="handleCreateRole"
      @update-role="handleUpdateRole"
      @delete-role="requestDeleteRole"
      @reset-admins="requestResetAdmins"
    />
    <ReportsTab v-else-if="activeTab === 'reports'" :staff="staff" :active-staff-count="activeStaffCount" :roles="roles" :reports="reports" @export="downloadReport" />
    <AuditTab v-else-if="activeTab === 'audit'" :events="auditEvents" />
    <NotificationsTab v-else-if="activeTab === 'notifications'" :notifications="notifications" :unread-count="unreadCount" @mark-all-read="markAllRead" @mark-read="markRead" />
    <ProfileTab
      v-else
      :profile="profile"
      :changed="profileChanged"
      :saving="savingProfile"
      :saved="profileSaved"
      :error="profileError"
      :on-change-password="changePassword"
      @update:profile="profile = $event"
      @save="saveProfile"
    />

    <EditStaffModal v-if="showEditForm" v-model="editForm" :roles="roles" :error="editFormError" @save="saveEditedStaff" @close="closeEditForm" />
    <ConfirmDialog v-if="confirmDialog" :dialog="confirmDialog" @confirm="runConfirmedAction" @cancel="confirmDialog = null" />

    <footer class="mt-8 flex items-center justify-between border-t border-slate-200 pt-4 text-[10px] text-slate-400"><span>Staff &amp; Administration · {{ restaurantName }}</span><span>Changes are recorded in the audit log</span></footer>
  </div>
</template>
