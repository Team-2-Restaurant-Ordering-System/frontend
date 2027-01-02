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
  normalizeTableLabel,
} from '../../utils/qrCode.js'

const router = useRouter()

const tables = ref([...SEEDED_QR_TABLES])
const loading = ref(true)
const baseOrigin = ref(defaultBaseOrigin())
const toastMessage = ref('')
let toastTimer = null

const isStaff = computed(() => Boolean(localStorage.getItem('token')))

function showToast(msg) {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toastMessage.value = ''
  }, 2400)
}

const CORE_LABELS = ['T1', 'T2', 'T3']

const displayedTables = computed(() => {
  const matched = tables.value
    .filter((t) => CORE_LABELS.includes(normalizeTableLabel(t)))
    .sort((a, b) => CORE_LABELS.indexOf(normalizeTableLabel(a)) - CORE_LABELS.indexOf(normalizeTableLabel(b)))

  return matched.length ? matched : SEEDED_QR_TABLES
})

function scanUrlFor(table) {
  return buildTableScanUrl(table?.qr_token, baseOrigin.value)
}

async function copyUrl(table) {
  const url = scanUrlFor(table)
  const label = normalizeTableLabel(table)
  try {
    await navigator.clipboard.writeText(url)
    showToast(`Copied QR link for Table ${label}`)
  } catch {
    showToast(url)
  }
}

async function handleDownload(table) {
  const label = normalizeTableLabel(table)
  await downloadTableQrPng(table, scanUrlFor(table))
  showToast(`Downloaded QR PNG for Table ${label}`)
}

function resetOrigin() {
  baseOrigin.value = defaultBaseOrigin()
  showToast('Reset host URL to current browser origin')
}

function printSheet() {
  window.print()
}

function goBack() {
  router.push(isStaff.value ? '/admin/tables' : '/home')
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
  <div class="min-h-screen w-full overflow-x-clip bg-[#EFEAD8] px-4 py-6 font-sans text-[#1D3B30] sm:px-6 sm:py-8 print:bg-white print:p-4">
    <div class="mx-auto w-full max-w-5xl">
      <!-- Top Controls Bar (hidden when printing) -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-4 py-2 text-xs font-semibold text-[#1D4D3E] shadow-2xs transition hover:bg-white"
          @click="goBack"
        >
          <ArrowLeft :size="15" /> {{ isStaff ? 'Back to Tables' : 'Back to Menu' }}
        </button>

        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full border border-[#DFD7C1] bg-[#FAF7EE] px-3.5 py-2 text-xs font-semibold text-[#1D4D3E]">
            Tables T1 – T3 ({{ displayedTables.length }})
          </span>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full bg-[#1D4D3E] px-4 py-2 text-xs font-semibold text-[#FAF7EE] transition hover:bg-[#14372C]"
            @click="printSheet"
          >
            <Printer :size="14" /> Print Plaques
          </button>
        </div>
      </div>

      <!-- Heading & Scan Host Config -->
      <header class="mb-6 rounded-[28px] border border-[#DFD7C1] bg-[#FAF7EE] p-5 shadow-2xs sm:p-6 print:hidden">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div class="inline-flex items-center gap-1.5 rounded-full bg-[#F2C94C]/40 px-3 py-1 text-[11px] font-bold text-[#1D4D3E]">
              <QrCode :size="12" /> Tabletop QR Plaques (T1 – T3)
            </div>
            <h1 class="mt-2.5 text-2xl font-extrabold tracking-tight text-[#1D4D3E] sm:text-3xl">
              Print Table QR Cards
            </h1>
            <p class="mt-1 text-xs text-[#5A6B62]">
              Print and place each plaque right beside its table (<strong class="text-[#1D4D3E]">T1, T2, T3</strong>). Guests scan to open <code class="font-mono text-[#1D4D3E]">/qr/&lt;token&gt;</code> directly.
            </p>
          </div>

          <div class="w-full sm:w-80">
            <label class="block text-[11px] font-semibold text-[#5A6B62]">
              QR Scan Host URL (set your LAN IP or live URL for phones)
              <div class="mt-1.5 flex items-center gap-1.5">
                <input
                  v-model="baseOrigin"
                  type="url"
                  placeholder="http://192.168.1.4:5173"
                  class="min-w-0 flex-1 rounded-full border border-[#DFD7C1] bg-white px-3.5 py-2.5 text-base text-[#1D4D3E] focus:border-[#1D4D3E] focus:outline-none sm:py-2 sm:text-xs"
                />
                <button
                  type="button"
                  title="Use current browser URL"
                  class="grid size-8 shrink-0 place-items-center rounded-full bg-[#EFEAD8] text-[#1D4D3E] hover:bg-[#F2C94C]/45"
                  @click="resetOrigin"
                >
                  <RefreshCw :size="13" />
                </button>
              </div>
            </label>
          </div>
        </div>
      </header>

      <!-- Scannable Tabletop Plaques Grid (T1, T2, T3) -->
      <section class="grid grid-cols-1 gap-5 sm:grid-cols-3 print:grid-cols-3 print:gap-4">
        <article
          v-for="table in displayedTables"
          :key="table.id || table.qr_token"
          class="flex flex-col items-center rounded-[26px] border-2 border-[#E2DEC9] bg-white px-6 py-7 text-center shadow-sm break-inside-avoid print:rounded-2xl print:border print:border-slate-300 print:px-4 print:py-5 print:shadow-none"
        >
          <span class="rounded-full bg-[#FAF7EE] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1D4D3E] print:hidden">
            {{ table.zone || 'Main Dining Room' }} · {{ table.capacity || 4 }} Seats
          </span>

          <div class="mt-4 print:mt-1">
            <QrCodeMatrix
              :value="scanUrlFor(table)"
              :size="196"
              :label="`QR Code for Table ${normalizeTableLabel(table)}`"
              class="!border-0 !p-0 !shadow-none"
            />
          </div>

          <h2 class="mt-5 font-serif text-2xl font-black tracking-wide text-slate-900">
            TABLE {{ normalizeTableLabel(table) }}
          </h2>
          <p class="mt-1 font-serif text-xs font-bold tracking-[0.22em] text-[#1D4D3E]">
            SCAN TO ORDER
          </p>

          <p class="mt-2 max-w-full truncate font-mono text-[10px] text-slate-400 print:hidden">
            {{ table.qr_token }}
          </p>

          <div class="mt-5 flex w-full flex-wrap items-center justify-center gap-1.5 print:hidden">
            <router-link
              :to="`/qr/${encodeURIComponent(table.qr_token)}`"
              class="inline-flex items-center gap-1 rounded-full bg-[#1D4D3E] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-[#14372C]"
            >
              <ExternalLink :size="12" /> Preview
            </router-link>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#FAF7EE] px-3 py-2 text-[11px] font-semibold text-slate-800 transition hover:border-[#1D4D3E]/40 hover:bg-white"
              @click="handleDownload(table)"
            >
              <Download :size="12" /> PNG
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#FAF7EE] px-3 py-2 text-[11px] font-semibold text-slate-800 transition hover:border-[#1D4D3E]/40 hover:bg-white"
              @click="copyUrl(table)"
            >
              <Copy :size="12" /> Copy
            </button>
          </div>
        </article>
      </section>

      <p v-if="loading" class="mt-4 text-center text-xs text-[#5A6B62] print:hidden">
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
