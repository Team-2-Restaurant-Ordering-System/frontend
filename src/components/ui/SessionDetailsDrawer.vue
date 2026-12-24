<script setup>
import { computed, ref, watch } from 'vue'
import {
  Clock3,
  CreditCard,
  Edit3,
  MapPin,
  ReceiptText,
  UserCheck,
  Users,
  X
} from '@lucide/vue'
import {
  calculateSessionSubtotal,
  useTablesAndSessions
} from '../../composables/useTablesAndSessions'

const props = defineProps({
  session: {
    type: Object,
    default: null
  },
  isHistory: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'settled', 'updated'])

const {
  updateSessionDetails,
  closeSession: closeDiningSession
} = useTablesAndSessions()

const editingDetails = ref(false)
const settling = ref(false)
const saving = ref(false)
const actionError = ref('')

const editForm = ref({
  guestName: '',
  guests: 2,
  notes: ''
})

watch(
  () => props.session,
  (val) => {
    editingDetails.value = false
    settling.value = false
    actionError.value = ''
    if (val) {
      editForm.value = {
        guestName: val.guestName || '',
        guests: val.guests || 2,
        notes: val.notes || ''
      }
    }
  },
  { immediate: true }
)

const subtotal = computed(() => {
  if (!props.session) return 0
  return props.isHistory
    ? props.session.subtotal
    : calculateSessionSubtotal(props.session)
})

const tax = computed(() => {
  if (!props.session) return 0
  return props.isHistory
    ? props.session.tax
    : Number((subtotal.value * 0.08).toFixed(2))
})

const total = computed(() => {
  if (!props.session) return 0
  return props.isHistory
    ? props.session.total
    : Number((subtotal.value + tax.value).toFixed(2))
})

function sessionBadgeClass(status) {
  return {
    Ordering: 'bg-amber-50 text-amber-700 border-amber-200',
    Dining: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Bill Requested': 'bg-rose-50 text-rose-700 border-rose-200',
    Settled: 'bg-slate-100 text-slate-700 border-slate-200',
    Cancelled: 'bg-rose-50 text-rose-600 border-rose-200'
  }[status] || 'bg-slate-100 text-slate-700 border-slate-200'
}

function orderStatusClass(status) {
  return {
    Served: 'bg-emerald-50 text-emerald-700',
    'In Kitchen': 'bg-amber-50 text-amber-700',
    Pending: 'bg-slate-100 text-slate-600'
  }[status] || 'bg-slate-100 text-slate-600'
}

async function saveDetails() {
  saving.value = true
  actionError.value = ''
  try { await updateSessionDetails(props.session.id, editForm.value) }
  catch (err) { actionError.value = err.message; return }
  finally { saving.value = false }
  editingDetails.value = false
  emit('updated', 'Session details updated')
}

async function confirmSettle() {
  actionError.value = ''
  let archived
  try { archived = await closeDiningSession(props.session.id) }
  catch (err) { actionError.value = err.message; return }
  settling.value = false
  emit('settled', archived)
}
</script>

<template>
  <div
    v-if="session"
    class="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
    @click.self="emit('close')"
  >
    <aside class="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
      <!-- Drawer Header -->
      <div class="flex items-start justify-between border-b border-slate-200 px-6 py-4">
        <div>
          <div class="flex items-center gap-2.5">
            <span class="text-lg font-bold tracking-tight text-slate-900">
              {{ session.id }}
            </span>
            <span
              class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              :class="sessionBadgeClass(session.status)"
            >
              {{ session.status }}
            </span>
          </div>
          <p class="mt-1 flex items-center gap-2 text-xs text-slate-500">
            <span class="inline-flex items-center gap-1 font-semibold text-slate-700">
              <MapPin :size="13" class="text-emerald-700" />
              Table {{ session.tableCode }} · {{ session.zone }}
            </span>
            <span>•</span>
            <span v-if="isHistory">
              {{ session.date }} ({{ session.startedAt }} – {{ session.endedAt }})
            </span>
            <span v-else>
              Started {{ session.startedAt }} ({{ session.elapsedMinutes }}m ago)
            </span>
          </p>
        </div>

        <button
          type="button"
          class="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close session details"
          @click="emit('close')"
        >
          <X :size="18" />
        </button>
      </div>

      <!-- Drawer Body -->
      <div class="flex-1 space-y-5 overflow-y-auto p-6">
        <p v-if="actionError" role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{{ actionError }}</p>
        <!-- Party & Server Card -->
        <div class="rounded-xl border border-slate-200 bg-white p-4">
          <div class="mb-3 flex items-center justify-between">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">
              Guest & Service Details
            </h3>
            <div v-if="!isHistory" class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                @click="editingDetails = !editingDetails"
              >
                <Edit3 :size="13" />
                {{ editingDetails ? 'Cancel' : 'Edit' }}
              </button>
            </div>
          </div>

          <!-- Edit Form -->
          <div v-if="editingDetails" class="space-y-3 border-t border-slate-100 pt-3">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-600">Guest / Party Name</label>
                <input
                  v-model="editForm.guestName"
                  type="text"
                  class="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-600">Party Size</label>
                <input
                  v-model.number="editForm.guests"
                  type="number"
                  min="1"
                  max="20"
                  class="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate-600">Notes / Allergies</label>
              <textarea
                v-model="editForm.notes"
                rows="2"
                class="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
              ></textarea>
            </div>
            <div class="flex justify-end">
              <button
                type="button"
                class="rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                @click="saveDetails"
              >
                Save Changes
              </button>
            </div>
          </div>
          <!-- Read-only Info -->
          <div v-else class="grid grid-cols-2 gap-3 text-sm">
            <div class="flex items-center gap-2.5">
              <div class="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-600">
                <Users :size="15" />
              </div>
              <div>
                <p class="text-xs text-slate-500">Party</p>
                <p class="font-semibold text-slate-900">
                  {{ session.guestName }} · {{ session.guests }} guests
                </p>
              </div>
            </div>

            <div class="flex items-center gap-2.5">
              <div class="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-600">
                <UserCheck :size="15" />
              </div>
              <div>
                <p class="text-xs text-slate-500">Server</p>
                <p class="font-semibold text-slate-900">{{ session.server }}</p>
              </div>
            </div>

            <div class="flex items-center gap-2.5">
              <div class="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-600">
                <Clock3 :size="15" />
              </div>
              <div>
                <p class="text-xs text-slate-500">Duration</p>
                <p class="font-semibold text-slate-900">
                  {{ isHistory ? session.durationMinutes : session.elapsedMinutes }} min
                </p>
              </div>
            </div>

            <div v-if="isHistory" class="flex items-center gap-2.5">
              <div class="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-600">
                <CreditCard :size="15" />
              </div>
              <div>
                <p class="text-xs text-slate-500">Payment</p>
                <p class="font-semibold text-slate-900">{{ session.paymentMethod }}</p>
              </div>
            </div>

            <div
              v-if="session.notes"
              class="col-span-2 mt-1 rounded-lg border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs text-amber-900"
            >
              <span class="font-semibold">Note:</span> {{ session.notes }}
            </div>
          </div>
        </div>

        <!-- Orders & Itemized Breakdown -->
        <div class="rounded-xl border border-slate-200 bg-white">
          <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <ReceiptText :size="14" class="text-slate-400" />
              Session Orders ({{ session.orders?.length || 0 }})
            </h3>
          </div>

          <div v-if="!session.orders || session.orders.length === 0" class="p-6 text-center text-xs text-slate-400">
            No orders placed in this session yet.
          </div>

          <div v-else class="divide-y divide-slate-100">
            <div v-for="order in session.orders" :key="order.id" class="p-4">
              <div class="mb-2.5 flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-slate-800">{{ order.id }}</span>
                  <span class="text-[11px] text-slate-400">{{ order.time }}</span>
                </div>
                <span
                  class="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  :class="orderStatusClass(order.status)"
                >
                  {{ order.status }}
                </span>
              </div>

              <ul class="space-y-1.5 text-sm">
                <li
                  v-for="(item, idx) in order.items"
                  :key="idx"
                  class="flex items-center justify-between text-slate-700"
                >
                  <span>
                    <span class="font-semibold text-slate-900">{{ item.qty }}×</span>
                    {{ item.name }}
                  </span>
                  <span class="font-medium text-slate-800">
                    ${{ (item.price * item.qty).toFixed(2) }}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <!-- Totals Summary -->
          <div class="space-y-1.5 border-t border-slate-200 bg-slate-50/70 px-4 py-3.5 text-xs">
            <div class="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span class="font-medium text-slate-800">${{ subtotal.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-slate-600">
              <span>Tax (8%)</span>
              <span class="font-medium text-slate-800">${{ tax.toFixed(2) }}</span>
            </div>
            <div v-if="isHistory && session.tip > 0" class="flex justify-between text-slate-600">
              <span>Tip</span>
              <span class="font-medium text-slate-800">${{ session.tip.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
              <span>{{ isHistory ? 'Final Total' : 'Current Total' }}</span>
              <span>${{ total.toFixed(2) }}</span>
            </div>
          </div>
        </div>

        <!-- Close Session Confirmation -->
        <div v-if="!isHistory && settling" class="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <h4 class="text-sm font-bold text-emerald-950">Close dining session</h4>
          <p class="mt-2 text-xs text-slate-600">This closes the active session and updates the table through the restaurant API.</p>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600" @click="settling = false">Back</button>
            <button type="button" class="btn-3d-primary !px-3.5 !py-1.5" @click="confirmSettle">Confirm close</button>
          </div>
        </div>      </div>

      <!-- Drawer Footer -->
      <div
        v-if="!isHistory"
        class="flex items-center justify-end border-t border-slate-200 bg-white px-6 py-4"
      >
        <button
          v-if="!settling"
          type="button"
          class="btn-3d-primary"
          @click="settling = true"
        >
          <CreditCard :size="14" />
          Close Dining Session
        </button>
      </div>
    </aside>
  </div>
</template>


