<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import KitchenBrand from './KitchenBrand.vue'
import {
  Bell, CheckCircle2, ChefHat, ChevronDown, ChevronRight, Clock3,
  LayoutDashboard, LogOut, Printer, RefreshCw, Save, Settings as SettingsIcon,
} from '@lucide/vue'

const storageKey = 'culinaryos.kitchen.settings'
const stations = ['Hot Line / Grill', 'Sauté & Pasta', 'Garde Manger', 'Dessert & Bar']
const defaults = {
  station: stations[0],
  prepTargetMinutes: 15,
  delayedAlertMinutes: 20,
  soundAlerts: true,
  autoAcceptTickets: false,
  autoPrintTickets: true,
  showCompletedItems: true,
  compactTicketCards: false,
  acceptingOrders: true,
}

const settings = ref({ ...defaults })
const loadError = ref('')
const saveError = ref('')
const saved = ref(false)
const now = ref(new Date())
let clockInterval
let savedTimeout

const timeLabel = computed(() => now.value.toLocaleTimeString([], {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
}))

function loadSettings() {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return { ...defaults }

    const stored = JSON.parse(raw)
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
      throw new TypeError('Saved kitchen settings must be an object.')
    }

    return {
      station: stations.includes(stored.station) ? stored.station : defaults.station,
      prepTargetMinutes: Number.isInteger(stored.prepTargetMinutes) ? stored.prepTargetMinutes : defaults.prepTargetMinutes,
      delayedAlertMinutes: Number.isInteger(stored.delayedAlertMinutes) ? stored.delayedAlertMinutes : defaults.delayedAlertMinutes,
      soundAlerts: typeof stored.soundAlerts === 'boolean' ? stored.soundAlerts : defaults.soundAlerts,
      autoAcceptTickets: typeof stored.autoAcceptTickets === 'boolean' ? stored.autoAcceptTickets : defaults.autoAcceptTickets,
      autoPrintTickets: typeof stored.autoPrintTickets === 'boolean' ? stored.autoPrintTickets : defaults.autoPrintTickets,
      showCompletedItems: typeof stored.showCompletedItems === 'boolean' ? stored.showCompletedItems : defaults.showCompletedItems,
      compactTicketCards: typeof stored.compactTicketCards === 'boolean' ? stored.compactTicketCards : defaults.compactTicketCards,
      acceptingOrders: typeof stored.acceptingOrders === 'boolean' ? stored.acceptingOrders : defaults.acceptingOrders,
    }
  } catch (error) {
    console.error('Unable to load kitchen settings:', error)
    loadError.value = 'Saved settings could not be loaded. Default settings are shown.'
    return { ...defaults }
  }
}

function saveSettings() {
  saveError.value = ''
  saved.value = false

  if (!Number.isInteger(settings.value.prepTargetMinutes)
    || settings.value.prepTargetMinutes < 1
    || settings.value.prepTargetMinutes > 120) {
    saveError.value = 'Prep target must be a whole number between 1 and 120 minutes.'
    return
  }

  if (!Number.isInteger(settings.value.delayedAlertMinutes)
    || settings.value.delayedAlertMinutes <= settings.value.prepTargetMinutes
    || settings.value.delayedAlertMinutes > 240) {
    saveError.value = 'Delay alert must be greater than the prep target and no more than 240 minutes.'
    return
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(settings.value))
    saved.value = true
    window.clearTimeout(savedTimeout)
    savedTimeout = window.setTimeout(() => { saved.value = false }, 2500)
  } catch (error) {
    console.error('Unable to save kitchen settings:', error)
    saveError.value = 'Settings could not be saved in this browser. Check storage permissions and try again.'
  }
}

function resetSettings() {
  settings.value = { ...defaults }
  saveError.value = ''
  saved.value = false
}

onMounted(() => {
  settings.value = loadSettings()
  clockInterval = window.setInterval(() => { now.value = new Date() }, 30_000)
})

onUnmounted(() => {
  window.clearInterval(clockInterval)
  window.clearTimeout(savedTimeout)
})
</script>

<template>
  <div class="kitchen-settings">
    <aside class="settings-sidebar">
      <KitchenBrand to="/kitchen/dashboard" />

      <p class="side-label">Kitchen Operations</p>
      <nav class="side-nav" aria-label="Kitchen operations">
        <RouterLink to="/kitchen/dashboard" class="side-link" exact-active-class="active"><LayoutDashboard :size="16" />Kitchen Dashboard</RouterLink>
        <RouterLink to="/kitchen" class="side-link" exact-active-class="active"><ChefHat :size="16" />Kitchen Display (KDS)</RouterLink>
        <RouterLink to="/kitchen/lists" class="side-link" exact-active-class="active"><Clock3 :size="16" />86 List <span class="side-badge">86</span></RouterLink>
        <RouterLink to="/kitchen/order-history" class="side-link" exact-active-class="active"><RefreshCw :size="16" />Order History</RouterLink>
      </nav>

      <p class="side-label account-label">Account</p>
      <nav class="side-nav" aria-label="Account">
        <RouterLink to="/kitchen/profile" class="side-link" exact-active-class="active"><span class="avatar mini-avatar">MC</span>My Profile</RouterLink>
        <RouterLink to="/kitchen/settings" class="side-link" exact-active-class="active"><SettingsIcon :size="16" />Settings</RouterLink>
        <RouterLink to="/" class="side-link logout"><LogOut :size="16" />Logout</RouterLink>
      </nav>

      <div class="sidebar-footer">
        <span class="online-dot"></span><span>Pass Terminals (8/8)</span><RefreshCw :size="13" class="sync-icon" />
      </div>
    </aside>

    <main class="settings-main">
      <header class="topbar">
        <div class="breadcrumb"><span>Kitchen Operations</span><ChevronRight :size="13" /><strong>Settings</strong></div>
        <div class="topbar-actions">
          <span class="service-pill"><span></span>Lunch Service · Active</span>
          <span class="clock"><Clock3 :size="14" />{{ timeLabel }}</span>
          <button type="button" class="icon-button" aria-label="Notifications"><Bell :size="17" /></button>
          <div class="profile">
            <span class="avatar">MC</span>
            <span><strong>Chef Marcus V.</strong><small>Kitchen Manager</small></span>
            <ChevronDown :size="13" />
          </div>
        </div>
      </header>

      <div class="settings-content">
        <section class="page-heading">
          <div>
            <p class="eyebrow">Kitchen Operations</p>
            <h1>Kitchen Settings</h1>
            <p class="heading-copy">Configure your station, ticket timing, and kitchen display preferences.</p>
          </div>
          <div class="heading-actions">
            <button type="button" class="reset-button" @click="resetSettings"><RefreshCw :size="14" />Reset changes</button>
            <button type="button" class="save-button" @click="saveSettings"><Save :size="14" />Save settings</button>
          </div>
        </section>

        <div v-if="saved" class="notice success-notice" role="status"><CheckCircle2 :size="16" />Kitchen settings saved on this device.</div>
        <div v-if="loadError" class="notice error-notice" role="alert">{{ loadError }}</div>
        <div v-if="saveError" class="notice error-notice" role="alert">{{ saveError }}</div>

        <div class="settings-grid">
          <section class="settings-card">
            <header class="card-heading">
              <span class="card-icon green"><ChefHat :size="17" /></span>
              <div><h2>Kitchen station</h2><p>Set the default station for this kitchen terminal.</p></div>
            </header>
            <label class="field-label" for="station">Default station</label>
            <select id="station" v-model="settings.station" class="field-control">
              <option v-for="station in stations" :key="station" :value="station">{{ station }}</option>
            </select>
            <label class="toggle-row">
              <span><strong>Accept new tickets</strong><small>Pause incoming tickets when this kitchen is unavailable.</small></span>
              <input v-model="settings.acceptingOrders" type="checkbox" class="switch-input" />
            </label>
          </section>

          <section class="settings-card">
            <header class="card-heading">
              <span class="card-icon amber"><Clock3 :size="17" /></span>
              <div><h2>Ticket timing</h2><p>Set prep targets and when tickets are marked delayed.</p></div>
            </header>
            <div class="number-fields">
              <label class="field-label" for="prep-target">Prep target <span>(minutes)</span>
                <input id="prep-target" v-model.number="settings.prepTargetMinutes" type="number" min="1" max="120" class="field-control" />
              </label>
              <label class="field-label" for="delay-alert">Delay alert <span>(minutes)</span>
                <input id="delay-alert" v-model.number="settings.delayedAlertMinutes" type="number" min="2" max="240" class="field-control" />
              </label>
            </div>
            <p class="field-hint">The delay alert must be greater than the prep target.</p>
          </section>

          <section class="settings-card">
            <header class="card-heading">
              <span class="card-icon blue"><Bell :size="17" /></span>
              <div><h2>Ticket handling</h2><p>Choose how incoming kitchen tickets are handled.</p></div>
            </header>
            <label class="toggle-row">
              <span><strong>Sound alerts</strong><small>Play an alert when a new ticket arrives.</small></span>
              <input v-model="settings.soundAlerts" type="checkbox" class="switch-input" />
            </label>
            <label class="toggle-row">
              <span><strong>Automatically accept tickets</strong><small>Start preparing new tickets as soon as they arrive.</small></span>
              <input v-model="settings.autoAcceptTickets" type="checkbox" class="switch-input" />
            </label>
            <label class="toggle-row">
              <span><strong>Print incoming tickets</strong><small>Send accepted tickets to the configured kitchen printer.</small></span>
              <input v-model="settings.autoPrintTickets" type="checkbox" class="switch-input" />
            </label>
          </section>

          <section class="settings-card">
            <header class="card-heading">
              <span class="card-icon purple"><Printer :size="17" /></span>
              <div><h2>Kitchen display</h2><p>Adjust how ticket cards appear on this terminal.</p></div>
            </header>
            <label class="toggle-row">
              <span><strong>Show completed items</strong><small>Keep completed dishes visible on active tickets.</small></span>
              <input v-model="settings.showCompletedItems" type="checkbox" class="switch-input" />
            </label>
            <label class="toggle-row">
              <span><strong>Compact ticket cards</strong><small>Fit more tickets on screen with reduced spacing.</small></span>
              <input v-model="settings.compactTicketCards" type="checkbox" class="switch-input" />
            </label>
          </section>
        </div>

        <p class="storage-note">Settings are stored locally in this browser. They do not update other kitchen terminals.</p>
      </div>
    </main>
  </div>
</template>

<style scoped>
.kitchen-settings{--forest:#06291b;min-height:100vh;display:flex;background:#f5f7f6;color:#17231d;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:13px}
.settings-sidebar{position:fixed;inset:0 auto 0 0;z-index:2;display:flex;width:224px;flex-direction:column;border-right:1px solid #e6eae7;background:#fff;padding:21px 14px 0}
.brand{display:flex;align-items:center;gap:9px;padding:0 3px 27px;color:inherit;text-decoration:none}.brand-mark{display:grid;width:30px;height:30px;place-items:center;border-radius:8px;background:var(--forest);color:#fff}.brand-name{font-size:13px;font-weight:750;letter-spacing:-.3px}.brand-name small{margin-left:4px;border-radius:4px;background:#e6f5eb;padding:2px 4px;color:#217341;font-size:9px;font-weight:700}
.side-label{margin:0 0 9px 2px;color:#87918b;font-size:9px;font-weight:750;letter-spacing:.06em;text-transform:uppercase}.side-nav{display:grid;gap:4px}.side-link{display:flex;min-height:35px;align-items:center;gap:9px;border-radius:7px;padding:0 9px;color:#535e57;font-size:11px;font-weight:550;text-decoration:none}.side-link:hover{background:#f3f6f4}.side-link.active{background:var(--forest);color:white}.side-badge{margin-left:auto;border-radius:5px;background:#fbe4e0;padding:2px 5px;color:#bd5546;font-size:9px}.account-label{margin-top:24px}.side-link.logout{color:#c94d3c}
.avatar{display:grid;width:29px;height:29px;flex:0 0 auto;place-items:center;border-radius:50%;background:#ddd6ca;color:#514638;font-size:10px;font-weight:750}.mini-avatar{width:16px;height:16px;font-size:6px}.sidebar-footer{display:flex;align-items:center;gap:6px;margin:auto -14px 0;border-top:1px solid #edf0ee;padding:12px 16px;color:#647169;font-size:9px}.online-dot{width:7px;height:7px;flex:0 0 auto;border-radius:50%;background:#55a775}.sync-icon{margin-left:auto}
.settings-main{width:calc(100% - 224px);min-width:0;margin-left:224px}.topbar{position:sticky;top:0;z-index:1;display:flex;height:62px;align-items:center;justify-content:space-between;border-bottom:1px solid #e8ece9;background:#fff;padding:0 27px}.breadcrumb{display:flex;align-items:center;gap:8px;color:#78827b;font-size:11px}.breadcrumb strong{color:#34443a;font-weight:650}.topbar-actions{display:flex;align-items:center;gap:15px}.service-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;background:#dff3e7;padding:6px 10px;color:#28643d;font-size:9px;font-weight:700}.service-pill>span{width:6px;height:6px;border-radius:50%;background:#3d9b5b}.clock{display:flex;align-items:center;gap:5px;color:#56635a;font-size:10px;white-space:nowrap}.icon-button{display:grid;width:30px;height:30px;place-items:center;border:0;border-radius:7px;background:#fff;color:#56625a}.profile{display:flex;align-items:center;gap:8px}.profile>span:nth-child(2){display:grid;gap:2px;white-space:nowrap}.profile strong{font-size:9px;font-weight:700}.profile small{color:#7d8880;font-size:8px}
.settings-content{max-width:1300px;margin:0 auto;padding:25px 26px 20px}.page-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px}.eyebrow{margin:0 0 4px;color:#528164;font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.page-heading h1{margin:0;color:#17231d;font-size:25px;font-weight:750;letter-spacing:-.7px}.heading-copy{margin:5px 0 0;color:#738078;font-size:11px}.heading-actions{display:flex;gap:8px}.reset-button,.save-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;border-radius:7px;padding:9px 12px;font-size:10px;font-weight:700;cursor:pointer}.reset-button{border:1px solid #dfe6e1;background:#fff;color:#526058}.reset-button:hover{background:#f7f9f7}.save-button{border:1px solid var(--forest);background:var(--forest);color:#fff}.save-button:hover{background:#0b422d}
.notice{display:flex;align-items:center;gap:8px;margin-bottom:13px;border-radius:8px;padding:10px 12px;font-size:10px}.success-notice{border:1px solid #cce5d2;background:#f0f8f2;color:#34764a}.error-notice{border:1px solid #f1d2cc;background:#fff6f4;color:#b24c3d}
.settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.settings-card{min-width:0;border:1px solid #e7ece8;border-radius:10px;background:#fff;padding:17px;box-shadow:0 2px 5px #13281b08}.card-heading{display:flex;align-items:center;gap:10px;margin-bottom:17px;padding-bottom:13px;border-bottom:1px solid #edf0ee}.card-icon{display:grid;width:32px;height:32px;flex:0 0 auto;place-items:center;border-radius:8px}.card-icon.green{background:#e8f4eb;color:#368154}.card-icon.amber{background:#fff3dc;color:#b8791d}.card-icon.blue{background:#edf3ff;color:#5075bf}.card-icon.purple{background:#f3eefe;color:#8061b0}.card-heading h2{margin:0;color:#2d3931;font-size:12px;font-weight:750}.card-heading p{margin:4px 0 0;color:#87918a;font-size:9px}.field-label{display:grid;gap:6px;color:#526058;font-size:10px;font-weight:700}.field-label>span{display:inline;color:#87918a;font-size:9px;font-weight:500}.field-control{width:100%;min-height:37px;border:1px solid #dfe6e1;border-radius:6px;background:#fff;padding:8px 10px;color:#344039;font:inherit;font-size:11px;outline:none}.field-control:focus{border-color:#46815a;box-shadow:0 0 0 3px #46815a1a}.number-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.field-hint{margin:9px 0 0;color:#87918a;font-size:9px}
.toggle-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 0;border-bottom:1px solid #f0f2f1;cursor:pointer}.toggle-row:last-child{border-bottom:0;padding-bottom:0}.toggle-row:first-of-type{padding-top:0}.toggle-row span{display:grid;gap:4px}.toggle-row strong{color:#46534a;font-size:10px;font-weight:700}.toggle-row small{color:#87918a;font-size:9px;line-height:1.4}.switch-input{position:relative;width:34px;height:19px;flex:0 0 auto;appearance:none;border:0;border-radius:99px;background:#cbd3cd;cursor:pointer;transition:background .15s ease}.switch-input::after{position:absolute;top:3px;left:3px;width:13px;height:13px;border-radius:50%;background:#fff;content:"";transition:transform .15s ease}.switch-input:checked{background:#167545}.switch-input:checked::after{transform:translateX(15px)}.switch-input:focus-visible{outline:3px solid #16754555;outline-offset:2px}.storage-note{margin:13px 0 0;color:#89938c;font-size:9px}
@media(max-width:1000px){.topbar{padding:0 17px}.settings-content{padding-right:17px;padding-left:17px}}
@media(max-width:700px){.settings-sidebar{position:static;width:54px;flex:0 0 54px;padding:15px 8px 0}.brand{justify-content:center;padding:0 0 22px}.brand-name,.side-label{display:none}.side-nav{gap:6px}.side-link{width:38px;height:38px;justify-content:center;padding:0;font-size:0}.side-badge,.sidebar-footer,.account-label{display:none}.settings-main{width:calc(100% - 54px);margin-left:0}.topbar{height:56px;padding:0 12px}.topbar-actions{gap:8px}.service-pill{display:none}.profile>span:nth-child(2),.profile>:last-child{display:none}.settings-content{padding:16px 11px}.page-heading{align-items:flex-start;flex-direction:column}.page-heading h1{font-size:21px}.heading-actions{width:100%}.heading-actions button{flex:1}.settings-grid{grid-template-columns:1fr}.settings-card{padding:13px}.number-fields{gap:8px}}
.side-link:not(.active):hover{background:transparent}.side-link.logout.active{color:#c94d3c}.settings-content{max-width:1500px}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition-duration:.01ms!important}}
</style>