<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Printer,
  QrCode,
  RefreshCw,
} from '@lucide/vue'
import QrCodeMatrix from '../../components/QrCodeMatrix.vue'
import { fetchPublicTables } from '../../services/publicQr.js'
import {
  SEEDED_QR_TABLES,
  buildTableScanUrl,
  defaultBaseOrigin,
  downloadTableQrPng,
} from '../../utils/qrCode.js'

const router = useRouter()

const tables = ref([...SEEDED_QR_TABLES])
const loading = ref(true)
const baseOrigin = ref(defaultBaseOrigin())
const filterMode = ref('featured') // 'featured' | 'all'
const toastMessage = ref('')
let toastTimer = null

function showToast(msg) {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toastMessage.value = ''
  }, 2400)
}

const featuredTables = computed(() => {
  const byToken = tables.value.filter((t) =>
    ['ROS-T01-MAIN', 'ROS-T02-MAIN'].includes(String(t.qr_token || '').toUpperCase())
  )
  if (byToken.length) return byToken
  return tables.value.slice(0, 2)
})

const displayedTables = computed(() =>
  filterMode.value === 'featured' ? featuredTables.value : tables.value
)

function scanUrlFor(table) {
  return buildTableScanUrl(table?.qr_token, baseOrigin.value)
}

async function copyUrl(table) {
  const url = scanUrlFor(table)
  try {
    await navigator.clipboard.writeText(url)
    showToast(`Copied QR link for Table ${table.table_number}`)
  } catch {
    showToast(url)
  }
}

async function handleDownload(table) {
  await downloadTableQrPng(table, scanUrlFor(table))
  showToast(`Downloaded QR PNG for Table ${table.table_number}`)
}

function resetOrigin() {
  baseOrigin.value = defaultBaseOrigin()
  showToast('Reset host URL to current browser origin')
}

function printSheet() {
  window.print()
}

onMounted(async () => {
  try {
    const res = await fetchPublicTables()
    const payload = Array.isArray(res.data) ? res.data : res.data?.data || []
    if (payload.length) {
      tables.value = payload
    }
  } catch {
    // Keep SEEDED_QR_TABLES fallback when API /public/tables is offline or undeployed
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="min-h-screen w-full overflow-x-clip bg-[#F6F8F6] px-4 py-6 font-sans text-slate-900 sm:px-6 sm:py-8">
    <div class="mx-auto w-full max-w-4xl">
      <!-- Top Controls Bar (hidden when printing) -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition hover:bg-emerald-50 hover:text-emerald-800"
          @click="router.push('/home')"
        >
          <ArrowLeft :size="15" /> Back to Menu
        </button>

        <div class="flex flex-wrap items-center gap-2">
          <div class="flex rounded-full border border-slate-200/80 bg-white p-1 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
              :class="filterMode === 'featured' ? 'bg-emerald-800 text-white' : 'text-slate-600 hover:text-slate-900'"
              @click="filterMode = 'featured'"
            >
              Table 01 &amp; 02
            </button>
            <button
              type="button"
              class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
              :class="filterMode === 'all' ? 'bg-emerald-800 text-white' : 'text-slate-600 hover:text-slate-900'"
              @click="filterMode = 'all'"
            >
              All Tables ({{ tables.length }})
            </button>
          </div>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-900"
            @click="printSheet"
          >
            <Printer :size="14" /> Print Cards
          </button>
        </div>
      </div>

      <!-- Heading & Scan Host Config -->
      <header class="mb-6 rounded-[28px] border border-slate-200/70 bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.04)] sm:p-6 print:hidden">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200/70">
              <QrCode :size="12" /> Scannable Dine-In QR Generator
            </div>
            <h1 class="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Table QR Tent Cards
            </h1>
            <p class="mt-1 text-xs text-slate-500">
              Scan with your phone camera or print cleanly. Links automatically open the table menu at <code class="font-mono text-emerald-800">/qr/&lt;token&gt;</code>.
            </p>
          </div>

          <div class="w-full sm:w-80">
            <label class="block text-[11px] font-semibold text-slate-500">
              QR Scan Host URL (set your LAN IP for real phones)
              <div class="mt-1.5 flex items-center gap-1.5">
                <input
                  v-model="baseOrigin"
                  type="url"
                  placeholder="http://192.168.1.4:5173"
                  class="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  title="Use current browser URL"
                  class="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                  @click="resetOrigin"
                >
                  <RefreshCw :size="13" />
                </button>
              </div>
            </label>
          </div>
        </div>
      </header>

      <!-- Scannable Table Cards Grid -->
      <section class="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <article
          v-for="(table, idx) in displayedTables"
          :key="table.id || table.qr_token"
          class="flex flex-col items-center rounded-[28px] border border-slate-200/60 p-6 text-center shadow-[0_6px_22px_rgba(15,23,42,0.04)] break-inside-avoid print:border print:border-slate-200 print:shadow-none"
          :class="idx % 2 === 0 ? 'bg-[#EAF3EC]' : 'bg-[#F1F5F3]'"
        >
          <span class="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800 shadow-2xs">
            {{ table.zone || 'Main Dining' }} · {{ table.capacity || 4 }} Seats
          </span>

          <h2 class="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
            Table {{ table.table_number }}
          </h2>
          <p class="text-xs font-medium text-slate-600">
            {{ table.name || 'Dine-In QR Table' }}
          </p>

          <div class="mt-5">
            <QrCodeMatrix
              :value="scanUrlFor(table)"
              :size="200"
              :label="`QR Code for Table ${table.table_number}`"
            />
          </div>

          <p class="mt-4 font-mono text-xs font-bold tracking-wide text-emerald-900">
            {{ table.qr_token }}
          </p>
          <p class="mt-1 max-w-full truncate px-2 font-mono text-[10px] text-slate-500">
            {{ scanUrlFor(table) }}
          </p>

          <div class="mt-5 flex w-full flex-wrap items-center justify-center gap-2 print:hidden">
            <router-link
              :to="`/qr/${encodeURIComponent(table.qr_token)}`"
              class="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-900"
            >
              <ExternalLink :size="13" /> Open Menu
            </router-link>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-emerald-50 hover:text-emerald-800"
              @click="handleDownload(table)"
            >
              <Download :size="13" /> PNG
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-emerald-50 hover:text-emerald-800"
              @click="copyUrl(table)"
            >
              <Copy :size="13" /> Copy
            </button>
          </div>
        </article>
      </section>

      <p v-if="loading" class="mt-4 text-center text-xs text-slate-500">
        Checking live restaurant table list...
      </p>
    </div>

    <!-- Clean Toast -->
    <div v-if="toastMessage" class="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center print:hidden">
      <div
        role="status"
        class="flex items-center gap-2 rounded-full bg-emerald-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
      >
        <CheckCircle2 :size="15" class="text-emerald-300" />
        <span>{{ toastMessage }}</span>
      </div>
    </div>
  </div>
</template>
