<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import AdminLayout from '../../../layouts/AdminLayout.vue'
import { fetchOrder, updateOrder } from '../../../services/order.js'
import { fetchDiningSessions } from '../../../services/restaurantService.js'
import { ArrowLeft, Save, LoaderCircle } from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const orderId = computed(() => String(route.params.orderId || ''))
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const success = ref('')
const sessions = ref([])
const form = ref({ session_id: '', order_type: 'dine_in',note: '',})
function extractData(response) {
  return response?.data?.data ?? response?.data ?? response
}

async function loadOrder() {
  loading.value = true
  error.value = ''

  try {
    const [orderResponse, sessionResponse] = await Promise.all([
      fetchOrder(orderId.value),
      fetchDiningSessions(1),
    ])

    const order = extractData(orderResponse)
    const sessionData = extractData(sessionResponse)

    if (!order || !order.id) {
      throw new Error('Order not found.')
    }

    sessions.value = Array.isArray(sessionData)
      ? sessionData
      : sessionData?.data || []

    // Keep the current session available even if it is no longer active.
    if (
      order.session_id &&
      !sessions.value.some(
        session => String(session.id) === String(order.session_id)
      )
    ) {
      sessions.value.unshift({
        id: order.session_id,
        status: 'current',
        table: null,
      })
    }

    form.value = {
      session_id: order.session_id ?? '',
      order_type: order.order_type || 'dine_in',
      note: order.note || '',
    }
  } catch (err) {
    error.value = err.message || 'Failed to load order.'
  } finally {
    loading.value = false
  }
}

async function handleUpdate() {
  error.value = ''
  success.value = ''

  saving.value = true

  try {
    const payload = {
      session_id: form.value.session_id
        ? Number(form.value.session_id)
        : null,
      order_type: form.value.order_type,
      note: form.value.note.trim() || null,
    }

    await updateOrder(orderId.value, payload)

    success.value = 'Order updated successfully.'

    router.push(`/admin/orders/${orderId.value}`)
  } catch (err) {
    error.value = err.message || 'Failed to update order.'
  } finally {
    saving.value = false
  }
}

onMounted(loadOrder)
</script>

<template>
  <AdminLayout section="Operations" title="Edit Order">
    <div class="mx-auto max-w-3xl space-y-6">

      <div>
        <RouterLink
          :to="`/admin/orders/${orderId}`"
          class="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900" >
          <ArrowLeft :size="16" />
          Back to Order Details
        </RouterLink>

        <h1 class="mt-4 text-2xl font-bold text-slate-900">
          Edit Order
        </h1>
        <p class="mt-1 text-sm text-slate-500">
          Update the dining session, order type, and note.
        </p>
      </div>

      <div
        v-if="loading"
        class="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-slate-500" >
        <LoaderCircle :size="20" class="mr-2 animate-spin" />
        Loading order...
      </div>

      <div
        v-else-if="error && !form.order_type"
        class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" >
        {{ error }}
      </div>

      <form
        v-else
        @submit.prevent="handleUpdate"
        class="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div v-if="error" class="rounded-lg bg-red-50 p-3 text-sm text-red-700"> {{ error }} </div>
        <div v-if="success" class="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{{ success }}</div>
        <div>
          <label class="mb-2 block text-sm font-semibold text-slate-700"> Dining Session</label>
          <select
            v-model="form.session_id"
            class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600">
            <option value="">No dining session</option>
            <option v-for="session in sessions":key="session.id":value="String(session.id)">Session #{{ session.id }}
              <template v-if="session.status">- {{ session.status }}</template>
            </option>
          </select>
        </div>

        <div>
          <label class="mb-2 block text-sm font-semibold text-slate-700">Order Type</label>
          <select
            v-model="form.order_type"
            required
            class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600">
            <option value="dine_in">Dine In</option>
            <option value="takeaway">Takeaway</option>
            <option value="delivery">Delivery</option>
          </select>
        </div>
        <div>
          <label class="mb-2 block text-sm font-semibold text-slate-700"> Order Note</label>
          <textarea
            v-model="form.note"
            rows="4"
            placeholder="Enter order note..."
            class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600"/>
        </div>
        <div class="flex justify-end gap-3 border-t border-slate-100 pt-5">
          <RouterLink
            :to="`/admin/orders/${orderId}`"
            class="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Cancel
          </RouterLink>
          <button
            type="submit"
            :disabled="saving"
            class="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60" >
            <LoaderCircle v-if="saving":size="16" class="animate-spin"/>
            <Save v-else :size="16" /> {{ saving ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </form>
    </div>
  </AdminLayout>
</template>
