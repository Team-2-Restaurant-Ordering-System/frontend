<script setup>
import { computed } from 'vue'
import { Download } from '@lucide/vue'

const props = defineProps({
  staff: { type: Array, required: true },
  activeStaffCount: { type: Number, required: true },
  roles: { type: Array, required: true },
  reports: { type: Array, required: true },
})
const emit = defineEmits(['export'])
const departmentCount = computed(() => new Set(props.staff.map((member) => member.department)).size)
</script>

<template>
  <section class="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs text-slate-500">Team members</p><p class="mt-2 text-2xl font-bold">{{ staff.length }}</p><p class="mt-1 text-[11px] text-slate-500">Across all departments</p></article>
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs text-slate-500">Active team</p><p class="mt-2 text-2xl font-bold text-emerald-700">{{ activeStaffCount }}</p><p class="mt-1 text-[11px] text-slate-500">Currently active accounts</p></article>
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs text-slate-500">Departments</p><p class="mt-2 text-2xl font-bold">{{ departmentCount }}</p><p class="mt-1 text-[11px] text-slate-500">Represented in your team</p></article>
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p class="text-xs text-slate-500">Configured roles</p><p class="mt-2 text-2xl font-bold">{{ roles.length }}</p><p class="mt-1 text-[11px] text-slate-500">With customizable permissions</p></article>
  </section>
  <section class="rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="border-b border-slate-100 p-5"><h2 class="font-bold text-slate-900">Staff reports</h2><p class="mt-1 text-xs text-slate-500">Download a snapshot of your current team and access configuration.</p></div>
    <div class="divide-y divide-slate-100">
      <article v-for="report in reports" :key="report.title" class="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><component :is="report.icon" :size="18" /></span>
        <div class="flex-1"><h3 class="text-sm font-semibold text-slate-800">{{ report.title }}</h3><p class="mt-1 text-xs text-slate-500">{{ report.description }}</p></div>
        <span class="text-[11px] text-slate-500">{{ report.period }}</span>
        <button type="button" class="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800" @click="emit('export', report.period)"><Download :size="14" /> Export CSV</button>
      </article>
    </div>
  </section>
</template>