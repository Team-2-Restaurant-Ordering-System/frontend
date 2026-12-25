
<script setup>
import { computed, ref } from 'vue'
import { Plus, Search } from '@lucide/vue'

const selectedId = defineModel('selectedId', {type: String, default: '',})
const props = defineProps({ sessions: {type: Array, default: () => [], },
  loading: {type: Boolean, default: false,},
  error: { type: String,default: '',},})

const emit = defineEmits(['new', 'refresh'])
const tab = ref('dining')
const search = ref('')
const open = computed(() => props.sessions.filter( (session) => session.status === 'active'))
const awaitingSessions = computed(() => [])
const diningSessions = computed(() => open.value)

const count = (phase) => phase === 'awaiting'? awaitingSessions.value.length : diningSessions.value.length
const pendingBills = computed( () => awaitingSessions.value.length)

const list = computed(() => {
  const q = search.value.trim().toLowerCase()

  const source =
    tab.value === 'awaiting'
      ? awaitingSessions.value
      : diningSessions.value

  return source.filter((session) => {
    const searchable = [
      session.table?.table_number,
      session.table?.name,
      session.guest_name,
      session.session_code,
      String(session.id),
      String(session.guest_count),
    ]

    return !q || searchable.some((value) =>
      String(value ?? '').toLowerCase().includes(q)
    )
  })
})

const longWait = computed(() =>
  awaitingSessions.value.filter((session) => {
    const start = new Date(session.started_at).getTime()

    return Number.isFinite(start) &&
      Date.now() - start > 15 * 60 * 1000
  }).length
)

const sessionGuestLabel = (session) => {
  const guests = Number(session.guest_count || 0)

  return `${guests} guest${guests === 1 ? '' : 's'}`
}

const sessionTableLabel = (session) => session.table?.table_number || `Table ${session.table_id}`
const sessionName = (session) => session.guest_name || 'Walk-in Guest'
const sessionElapsed = (session) => { const start = new Date(session.started_at).getTime()
  if (!Number.isFinite(start)) return ''
  const minutes = Math.max( 0, Math.floor((Date.now() - start) / 60000) )
  return `${minutes}m`
}
const meta = (session) => `${sessionGuestLabel(session)} • ${sessionElapsed(session)}`

</script>



<template>
  <div class="space-y-4">
    <div class="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
      <div class="flex gap-2">
        <div class="relative flex-1">
          <Search :size="15" class="absolute left-3 top-2.5 text-slate-400" />
          <input
            v-model="search"
            type="search"
            placeholder="Search table #, guest, or bill ID..."
            class="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs placeholder-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none"
          />
        </div>
        <button type="button" class="btn-3d-primary grid size-9 shrink-0 place-items-center rounded-lg text-white" aria-label="New session" title="New session" @click="emit('new')">
          <Plus :size="16" />
        </button>
      </div>

      <div class="mt-3 flex gap-2">
        <button
          type="button"
          class="rounded-full px-3 py-1 text-[11px] font-bold transition"
          :class="tab === 'awaiting' ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          @click="tab = 'awaiting'"
        >
          Awaiting Payment ({{ count('awaiting') }})
        </button>
        <button
          type="button"
          class="rounded-full px-3 py-1 text-[11px] font-bold transition"
          :class="tab === 'dining' ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          @click="tab = 'dining'"
        >
          Active Dining ({{ count('dining') }})
        </button>
      </div>
    </div>

    <ul class="space-y-3">
      <li v-for="s in list" :key="s.id">
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left shadow-sm transition hover:shadow-md"
          :class="selectedId === s.id ? 'border-2 border-emerald-800' : 'border-slate-200/80'"
          @click="selectedId = s.id" >
          <div
            class="grid size-10 shrink-0 place-items-center rounded-lg text-sm font-bold"
            :class="selectedId === s.id ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-700'" >
            <span>{{ sessionTableLabel(s) }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-2">
              <p class="truncate text-sm font-bold text-slate-900">
               {{ sessionTableLabel(s) }}
              <span class="ml-1 text-[11px] font-normal text-slate-400">{{ sessionName(s) }}</span>
              </p>
              <span class="shrink-0 text-sm font-bold" :class="s.payments.length ? 'text-rose-600' : 'text-slate-900'">
                {{ s.session_code }}
              </span>
            </div>
            <div class="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
             <span>{{ meta(s) }}</span>
             <span>#{{ s.id }}</span>
            </div>
          </div>
        </button>
      </li>

    <li v-if="list.length === 0">
     <div class="rounded-2xl border border-dashed border-slate-300 bg-white py-8 text-center text-xs text-slate-400">
        <p v-if="loading">Loading sessions...</p>
        <p v-else-if="error">{{ error }}</p>
        <p v-else>No sessions here.</p>
        <button type="button"class="mt-3 rounded-lg bg-emerald-800 px-3 py-2 text-white" @click="emit('refresh')">Refresh</button>
       </div>
    </li>

    </ul>

    <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
      <div class="mb-3 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
        <span>Pass Queue Stats</span>
        <span class="font-semibold normal-case tracking-normal">Active Floor</span>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-lg bg-white p-3 shadow-sm">
          <p class="text-xl font-bold text-slate-900">{{ pendingBills }}</p>
          <p class="text-[10px] font-semibold text-slate-500">Pending Bills</p>
        </div>
        <div class="rounded-lg bg-white p-3 shadow-sm">
          <p class="text-xl font-bold text-rose-600">{{ longWait }}</p>
          <p class="text-[10px] font-semibold text-slate-500">&gt;15m Wait</p>
        </div>
        <div class="rounded-lg bg-white p-3 shadow-sm">
          <p class="text-xl font-bold text-slate-900">98.2%</p>
          <p class="text-[10px] font-semibold text-slate-500">Accuracy</p>
        </div>
      </div>
    </div>
  </div>
</template>
