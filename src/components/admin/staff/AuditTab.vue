<script setup>
import { computed, ref } from 'vue'
import { Activity, Clock3, Search } from '@lucide/vue'

const props = defineProps({ events: { type: Array, required: true } })

const search = ref('')
const categoryFilter = ref('All')

const categories = computed(() => {
  const unique = new Set(props.events.map((e) => e.category).filter(Boolean))
  return ['All', ...unique]
})

const filteredEvents = computed(() => {
  const q = search.value.trim().toLowerCase()
  return props.events.filter((e) => {
    const matchesCategory = categoryFilter.value === 'All' || e.category === categoryFilter.value
    const matchesQuery =
      !q ||
      [e.actor, e.action, e.target, e.category].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    return matchesCategory && matchesQuery
  })
})

function categoryBadgeClass(category) {
  return {
    Staff: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Permissions: 'bg-amber-50 text-amber-700 border-amber-200',
    Reports: 'bg-sky-50 text-sky-700 border-sky-200',
    Profile: 'bg-purple-50 text-purple-700 border-purple-200',
  }[category] || 'bg-slate-100 text-slate-600 border-slate-200'
}
</script>

<template>
  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
    <div class="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-base font-bold text-slate-900">Audit Logs</h2>
          <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
            {{ filteredEvents.length }} events
          </span>
        </div>
        <p class="mt-0.5 text-xs text-slate-500">Chronological record of staff, permission, and admin changes.</p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="relative min-w-[200px]">
          <Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            v-model="search"
            type="text"
            placeholder="Search actor, action, target..."
            class="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>

        <select
          v-model="categoryFilter"
          class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
        >
          <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>
    </div>

    <ol v-if="filteredEvents.length > 0" class="divide-y divide-slate-100">
      <li
        v-for="event in filteredEvents"
        :key="event.id"
        class="flex items-start gap-3 p-4 transition hover:bg-slate-50/70 sm:gap-4 sm:px-5"
      >
        <span class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
          <Activity :size="16" />
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p class="text-xs font-bold text-slate-900">{{ event.actor }}</p>
            <span class="text-xs text-slate-600">{{ event.action }}</span>
          </div>
          <p class="mt-1 truncate text-[11px] text-slate-500">
            Target: <span class="font-medium text-slate-700">{{ event.target }}</span>
          </p>
        </div>

        <div class="shrink-0 text-right">
          <span
            class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold"
            :class="categoryBadgeClass(event.category)"
          >
            {{ event.category }}
          </span>
          <p class="mt-1.5 flex items-center justify-end gap-1 text-[11px] text-slate-400">
            <Clock3 :size="11" />
            {{ event.time }}
          </p>
        </div>
      </li>
    </ol>

    <div v-else class="py-12 text-center text-xs text-slate-400">
      <Activity :size="24" class="mx-auto mb-2 text-slate-300" />
      No audit events match your filter.
    </div>
  </section>
</template>
