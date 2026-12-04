<script setup>
import { computed } from 'vue'
import { Building2, Download, FileSpreadsheet, ShieldCheck, UserCheck, Users } from '@lucide/vue'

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
  <section class="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Team Members</span>
        <span class="grid size-7 place-items-center rounded-lg bg-slate-100 text-slate-600"><Users :size="14" /></span>
      </div>
      <p class="mt-2 text-2xl font-bold text-slate-900">{{ staff.length }}</p>
      <p class="mt-0.5 text-[11px] text-slate-400">Across all departments</p>
    </article>

    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Active Team</span>
        <span class="grid size-7 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><UserCheck :size="14" /></span>
      </div>
      <p class="mt-2 text-2xl font-bold text-emerald-700">{{ activeStaffCount }}</p>
      <p class="mt-0.5 text-[11px] text-slate-400">Currently active accounts</p>
    </article>

    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Departments</span>
        <span class="grid size-7 place-items-center rounded-lg bg-sky-50 text-sky-700"><Building2 :size="14" /></span>
      </div>
      <p class="mt-2 text-2xl font-bold text-slate-900">{{ departmentCount }}</p>
      <p class="mt-0.5 text-[11px] text-slate-400">Represented in your team</p>
    </article>

    <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div class="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Configured Roles</span>
        <span class="grid size-7 place-items-center rounded-lg bg-amber-50 text-amber-700"><ShieldCheck :size="14" /></span>
      </div>
      <p class="mt-2 text-2xl font-bold text-slate-900">{{ roles.length }}</p>
      <p class="mt-0.5 text-[11px] text-slate-400">Customizable permissions</p>
    </article>
  </section>

  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
    <div class="flex items-center justify-between border-b border-slate-100 p-5">
      <div>
        <h2 class="flex items-center gap-2 text-base font-bold text-slate-900">
          <FileSpreadsheet :size="17" class="text-emerald-700" />
          Exportable Staff Reports
        </h2>
        <p class="mt-0.5 text-xs text-slate-500">Download a CSV snapshot of your current team and access configuration.</p>
      </div>
    </div>

    <div class="divide-y divide-slate-100">
      <article
        v-for="report in reports"
        :key="report.title"
        class="flex flex-col gap-4 p-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
      >
        <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
          <component :is="report.icon" :size="18" />
        </span>
        <div class="flex-1">
          <h3 class="text-sm font-bold text-slate-900">{{ report.title }}</h3>
          <p class="mt-0.5 text-xs text-slate-500">{{ report.description }}</p>
        </div>
        <span class="inline-flex w-fit items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
          {{ report.period }}
        </span>
        <button
          type="button"
          class="btn-3d-secondary"
          @click="emit('export', report.period)"
        >
          <Download :size="14" />
          Export CSV
        </button>
      </article>
    </div>
  </section>
</template>
