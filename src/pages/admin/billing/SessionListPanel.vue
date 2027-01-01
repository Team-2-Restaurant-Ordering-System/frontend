<script setup>
import { computed, ref, watch } from 'vue'
import { Plus, Search } from '@lucide/vue'
import { useBillingStore } from '../../../composables/useBillingStore'
import { useNow } from '../../../composables/useNow'
import { formatDuration, formatMoney } from '../../../utils/format'

const selectedId = defineModel('selectedId', { type: String, default: '' })
defineProps({ canCreate: { type: Boolean, default: true } })
const emit = defineEmits(['new'])

const store = useBillingStore()
const now = useNow()
const tab = ref('awaiting') // 'awaiting' | 'dining'
const search = ref('')

const open = computed(() => store.state.sessions.filter((s) => s.phase !== 'closed'))
const count = (phase) => open.value.filter((s) => s.phase === phase).length

const list = computed(() => {
  const q = search.value.trim().toLowerCase()
  return open.value
    .filter((s) => s.phase === tab.value)
    .filter((s) => !q || [s.table, s.server, s.id, `${s.guests} guests`].some((v) => v.toLowerCase().includes(q)))
})

watch(selectedId, (id) => {
  const s = store.getSession(id)
  if (s && s.phase !== 'closed') tab.value = s.phase
})

const pendingBills = computed(() => count('awaiting'))
const longWait = computed(
  () => open.value.filter((s) => s.phase === 'awaiting' && store.minutesSince(s.requestedAt || s.seatedAt, now.value) > 15).length,
)

const isFullyPaid = (s) => store.balanceFor(s) <= 0.005 && s.lines.length > 0
const settledPct = (s) => Math.round((store.paidFor(s) / (store.totalsFor(s).total || 1)) * 100)
const meta = (s) =>
  isFullyPaid(s)
    ? 'Paid in full · Ready to close'
    : s.payments.length
      ? `Partial pay: ${settledPct(s)}%`
      : `${s.guests} guest${s.guests === 1 ? '' : 's'} · ${formatDuration(store.minutesSince(s.seatedAt, now.value))}`
</script>

<template>
  <aside class="space-y-4">
    <div class="rounded-2xl border border-[#DFD7C1] bg-white p-3.5 shadow-2xs">
      <div class="flex gap-2">
        <div class="relative min-w-0 flex-1">
          <Search :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7A72]" />
          <input
            v-model="search"
            type="search"
            placeholder="Search table..."
            class="w-full rounded-xl border border-[#DFD7C1] bg-[#FAF7EE] py-2 pl-9 pr-2.5 text-xs font-medium text-[#1D4D3E] placeholder:text-[#7A8880] focus:border-[#1D4D3E] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          v-if="canCreate"
          type="button"
          class="btn-3d-primary !px-3"
          aria-label="Start new table session"
          @click="emit('new')"
        >
          <Plus :size="15" /> New
        </button>
      </div>

      <div class="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border border-[#EDE7D4] bg-[#FAF7EE] p-1">
        <button
          type="button"
          class="rounded-lg py-1.5 text-[11px] font-bold transition"
          :class="tab === 'awaiting' ? 'bg-[#1D4D3E] text-[#FAF7EE] shadow-2xs' : 'text-[#5A6B62] hover:text-[#1D4D3E]'"
          @click="tab = 'awaiting'"
        >
          Ready to Pay ({{ count('awaiting') }})
        </button>
        <button
          type="button"
          class="rounded-lg py-1.5 text-[11px] font-bold transition"
          :class="tab === 'dining' ? 'bg-[#1D4D3E] text-[#FAF7EE] shadow-2xs' : 'text-[#5A6B62] hover:text-[#1D4D3E]'"
          @click="tab = 'dining'"
        >
          Dining Now ({{ count('dining') }})
        </button>
      </div>
    </div>

    <ul class="space-y-2.5">
      <li v-for="s in list" :key="s.id">
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition"
          :class="
            selectedId === s.id
              ? 'border-2 border-[#1D4D3E] bg-[#FAF7EE] shadow-sm'
              : 'border-[#DFD7C1] bg-white hover:border-[#1D4D3E]/45 hover:bg-[#FCFBF7]'
          "
          @click="selectedId = s.id"
        >
          <div
            class="grid size-10 shrink-0 place-items-center rounded-xl font-display text-sm font-extrabold"
            :class="selectedId === s.id ? 'bg-[#1D4D3E] text-[#F2C94C]' : 'bg-[#EFEAD8] text-[#1D4D3E]'"
          >
            {{ store.tableNumber(s) }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-2">
              <p class="truncate text-sm font-bold text-[#1D4D3E]">
                {{ s.table }}
              </p>
              <span
                v-if="isFullyPaid(s)"
                class="shrink-0 rounded-full bg-[#F2C94C] px-2 py-0.5 text-[10px] font-extrabold text-[#1D4D3E]"
              >
                Settled
              </span>
              <span v-else class="shrink-0 text-sm font-extrabold text-[#1D4D3E] tabular-nums">
                {{ formatMoney(store.balanceFor(s)) }}
              </span>
            </div>
            <div class="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#5A6B62]">
              <span class="truncate">{{ meta(s) }}</span>
              <span class="shrink-0 font-mono text-[10px] text-[#7A8880]">#{{ s.id }}</span>
            </div>
          </div>
        </button>
      </li>
      <li v-if="list.length === 0" class="rounded-2xl border border-dashed border-[#DFD7C1] bg-[#FAF7EE] py-10 text-center text-xs text-[#6B7A72]">
        No table checks in this tab.
      </li>
    </ul>

    <div class="rounded-2xl border border-[#DFD7C1] bg-[#FAF7EE] p-4">
      <div class="mb-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#5A6B62]">
        <span>Floor Queue</span>
        <span class="font-semibold normal-case tracking-normal text-[#1D4D3E]">Live status</span>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl border border-[#EDE7D4] bg-white p-2.5">
          <p class="font-display text-lg font-extrabold text-[#1D4D3E] tabular-nums">{{ pendingBills }}</p>
          <p class="text-[10px] font-semibold text-[#5A6B62]">To Pay</p>
        </div>
        <div class="rounded-xl border border-[#EDE7D4] bg-white p-2.5">
          <p class="font-display text-lg font-extrabold text-amber-700 tabular-nums">{{ longWait }}</p>
          <p class="text-[10px] font-semibold text-[#5A6B62]">&gt;15m</p>
        </div>
        <div class="rounded-xl border border-[#EDE7D4] bg-white p-2.5">
          <p class="font-display text-lg font-extrabold text-[#1D4D3E] tabular-nums">{{ count('dining') }}</p>
          <p class="text-[10px] font-semibold text-[#5A6B62]">Dining</p>
        </div>
      </div>
    </div>
  </aside>
</template>
