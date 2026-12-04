<script setup>
import { Activity, Clock3 } from '@lucide/vue'

defineProps({ events: { type: Array, required: true } })
</script>

<template>
  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 class="font-bold text-slate-900">Audit logs</h2><p class="mt-1 text-xs text-slate-500">A timeline of important staff and administration activity.</p></div><span class="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{{ events.length }} events</span></div>
    <ol class="divide-y divide-slate-100">
      <li v-for="event in events" :key="event.id" class="flex gap-3 p-4 sm:gap-4 sm:px-5">
        <span class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600"><Activity :size="16" /></span>
        <div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-x-2 gap-y-1"><p class="text-xs font-semibold text-slate-800">{{ event.actor }}</p><span class="text-xs text-slate-500">{{ event.action }}</span></div><p class="mt-1 truncate text-[11px] text-slate-500">Target: {{ event.target }}</p></div>
        <div class="shrink-0 text-right"><span class="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{{ event.category }}</span><p class="mt-2 inline-flex items-center gap-1 text-[10px] text-slate-400"><Clock3 :size="11" />{{ event.time }}</p></div>
      </li>
    </ol>
    <p v-if="events.length === 0" class="p-10 text-center text-xs text-slate-500">No activity recorded yet.</p>
  </section>
</template>