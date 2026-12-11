<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import KitchenBrand from './KitchenBrand.vue'
import {
  Bell, Check, CheckCircle2, ChefHat, ChevronDown, Clock3, Expand,
  LayoutDashboard, LogOut, RefreshCw, Settings, Volume2, VolumeX,
} from '@lucide/vue'

const stations = ['All Stations', 'Hot Line / Grill', 'Sauté & Pasta', 'Garde Manger', 'Dessert & Bar']
const activeStation = ref('All Stations')
const soundEnabled = ref(true)
const now = ref(new Date())
const lastBumped = ref(null)
const completedToday = ref(124)
let clockInterval

const orders = ref([
  {
    id: 1088, table: 12, guests: 4, server: 'Marcus', elapsed: '22:18',
    station: 'Hot Line / Grill', status: 'delayed',
    allergy: 'Wild Mushroom Risotto: Gluten-Free & Zero Onion',
    items: [
      { quantity: 2, name: 'Ribeye Steak 12oz', detail: '1x Med-Rare, 1x Med • Truffle Butter', station: 'Grill' },
      { quantity: 1, name: 'Pan-Seared Salmon', detail: 'Asparagus, Lemon Beurre Blanc', station: 'Sauté' },
      { quantity: 1, name: 'Wild Mushroom Risotto', detail: 'GF stock only, zero shallot/onion', station: 'Sauté', allergy: true },
    ],
  },
  {
    id: 1091, table: 6, guests: 2, server: 'Elena', elapsed: '14:02',
    station: 'Sauté & Pasta', status: 'on-track',
    items: [
      { quantity: 1, name: 'Roasted Chicken Supreme', detail: 'Thyme jus, potato mousseline', station: 'Roast', done: true },
      { quantity: 1, name: 'Gnocchi Sorrentina', detail: 'San Marzano DOP, mozzarella, basil', station: 'Pasta' },
      { quantity: 2, name: 'Caesar Salad', detail: 'Dressing on side', station: 'Cold', done: true },
    ],
  },
  {
    id: 1095, table: 3, guests: 3, server: 'Carlos', elapsed: '03:15',
    station: 'Hot Line / Grill', status: 'new',
    items: [
      { quantity: 3, name: 'Wagyu Burger w/ Fries', detail: 'Brioche, aged gruyere, Medium', station: 'Grill' },
      { quantity: 1, name: 'Artisanal Cheese Board', detail: 'Honeycomb, almonds, sourdough', station: 'Cold' },
    ],
  },
  {
    id: 1085, table: 14, guests: 2, server: 'Marcus', elapsed: '01:12',
    station: 'Hot Line / Grill', status: 'ready',
    items: [
      { quantity: 2, name: 'Grilled Branzino Fillet', detail: 'Fennel purée, tapenade', station: 'Grill', done: true },
      { quantity: 1, name: 'Charred Broccolini', detail: 'Garlic chili crunch, lemon', station: 'Sauté', done: true },
    ],
  },
  {
    id: 1092, table: 21, guests: 4, server: 'Maya', elapsed: '11:45',
    station: 'Sauté & Pasta', status: 'on-track',
    items: [
      { quantity: 2, name: 'Hamachi Crudo', detail: 'Citrus ponzu, melon', station: 'Cold', done: true },
      { quantity: 2, name: 'Duck Breast Confit', detail: 'Parsnip velouté, spiced cherry', station: 'Grill' },
      { quantity: 2, name: 'Tagliatelle Al Ragù', detail: 'Slow-braised veal, reggiano', station: 'Pasta' },
    ],
  },
  {
    id: 1094, table: 8, guests: 2, server: 'Elena', elapsed: '06:40',
    station: 'Dessert & Bar', status: 'on-track',
    items: [
      { quantity: 1, name: 'Dark Chocolate Fondant', detail: 'Vanilla gelato, salted caramel', station: 'Pastry' },
      { quantity: 2, name: 'Espresso Double Ristretto', detail: 'Oat milk side jug', station: 'Bar', done: true },
    ],
  },
])

const visibleOrders = computed(() => activeStation.value === 'All Stations'
  ? orders.value
  : orders.value.filter((order) => order.station === activeStation.value))
const inProgressCount = computed(() => orders.value.filter((order) =>
  ['preparing', 'on-track', 'delayed'].includes(order.status)).length)
const delayedCount = computed(() => orders.value.filter((order) => order.status === 'delayed').length)
const timeLabel = computed(() => now.value.toLocaleTimeString([], {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
}))

function startPreparing(order) {
  order.status = 'preparing'
}

function toggleItem(item) {
  item.done = !item.done
}

function markReady(order) {
  order.status = 'ready'
  order.items.forEach((item) => { item.done = true })
}

function bumpOrder(order) {
  lastBumped.value = { ...order, items: order.items.map((item) => ({ ...item })) }
  orders.value = orders.value.filter((ticket) => ticket.id !== order.id)
  completedToday.value += 1
}

function recallLastBumped() {
  if (!lastBumped.value || orders.value.some((order) => order.id === lastBumped.value.id)) return
  orders.value.unshift({ ...lastBumped.value, status: 'ready' })
  completedToday.value = Math.max(0, completedToday.value - 1)
  lastBumped.value = null
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
    else await document.exitFullscreen()
  } catch (error) {
    console.error('Unable to toggle fullscreen mode:', error)
  }
}

onMounted(() => {
  clockInterval = window.setInterval(() => { now.value = new Date() }, 1000)
})
onUnmounted(() => window.clearInterval(clockInterval))
</script>

<template>
  <div class="kds-shell">
    <aside class="kds-sidebar">
      <KitchenBrand to="/kitchen" />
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
        <RouterLink to="/kitchen/settings" class="side-link" exact-active-class="active"><Settings :size="16" />Settings</RouterLink>
        <RouterLink to="/" class="side-link logout"><LogOut :size="16" />Logout</RouterLink>
      </nav>
      <div class="sidebar-footer"><span class="online-dot"></span><span>Pass Terminals (8/8)</span><RefreshCw :size="13" class="sync-icon" /></div>
    </aside>

    <main class="kds-main">
      <header class="topbar">
        <div class="breadcrumb"><span>Operations</span><span class="crumb-separator">›</span><strong>Overview</strong></div>
        <div class="topbar-actions">
          <span class="service-pill"><span></span>Lunch Service · Active</span>
          <span class="clock"><Clock3 :size="14" />{{ timeLabel }}</span>
          <button type="button" class="icon-button notification-button" aria-label="Notifications"><Bell :size="17" /><i></i></button>
          <div class="profile"><span class="avatar">MC</span><span><strong>Chef Marcus V.</strong><small>Head Maître D'</small></span><ChevronDown :size="13" /></div>
        </div>
      </header>

      <section class="display-content">
        <div class="toolbar">
          <div class="station-tabs" role="tablist" aria-label="Filter by kitchen station">
            <button
              v-for="station in stations"
              :key="station"
              type="button"
              role="tab"
              :aria-selected="activeStation === station"
              :class="{ selected: activeStation === station }"
              @click="activeStation = station"
            >{{ station }}</button>
          </div>
          <div class="toolbar-actions">
            <button type="button" class="recall-button" :disabled="!lastBumped" @click="recallLastBumped"><RefreshCw :size="13" />Recall Last Bumped</button>
            <button type="button" class="icon-button" :aria-label="soundEnabled ? 'Mute sound' : 'Enable sound'" @click="soundEnabled = !soundEnabled">
              <Volume2 v-if="soundEnabled" :size="17" /><VolumeX v-else :size="17" />
            </button>
            <button type="button" class="icon-button" aria-label="Toggle fullscreen" @click="toggleFullscreen"><Expand :size="16" /></button>
          </div>
        </div>

        <section class="ticket-grid" aria-label="Active kitchen orders">
          <article v-for="order in visibleOrders" :key="order.id" class="ticket-card">
            <header class="ticket-header">
              <div class="ticket-id-line"><h2>#{{ order.id }}</h2><div class="table-info">Table {{ order.table }} <span>• {{ order.guests }} Guests</span></div></div>
              <div class="elapsed" :class="order.status">
                <Clock3 :size="13" /><strong>{{ order.elapsed }}</strong>
                <small>{{ order.status === 'delayed' ? 'DELAYED' : order.status === 'new' ? 'NEW TICKET' : order.status === 'ready' ? 'READY AT PASS' : order.status === 'preparing' ? 'PREPARING' : 'ON TRACK' }}</small>
              </div>
              <p class="server">Server: {{ order.server }}</p>
            </header>
            <div v-if="order.allergy" class="allergy-alert"><span class="alert-icon">!</span><span><strong>Allergy Warning</strong><br />{{ order.allergy }}</span></div>
            <ul class="item-list">
              <li v-for="(item, index) in order.items" :key="`${order.id}-${index}`" class="ticket-item" :class="{ 'item-done': item.done, 'allergy-item': item.allergy }">
                <button type="button" class="item-check" :class="{ checked: item.done }" :aria-label="`${item.done ? 'Mark incomplete' : 'Mark complete'}: ${item.name}`" @click="toggleItem(item)">
                  <Check v-if="item.done" :size="12" />
                </button>
                <span class="item-copy"><span class="item-title"><strong>{{ item.quantity }}x</strong> {{ item.name }}</span><small>{{ item.detail }}</small></span>
                <span class="item-station">{{ item.station }}</span>
              </li>
            </ul>
            <footer class="ticket-footer">
              <button v-if="order.status === 'new'" type="button" class="ticket-action start-action" @click="startPreparing(order)"><ChefHat :size="14" />Start Preparing</button>
              <button v-else-if="order.status === 'ready'" type="button" class="ticket-action complete-action" @click="bumpOrder(order)"><CheckCircle2 :size="14" />Complete / Bump Order</button>
              <button v-else type="button" class="ticket-action ready-action" @click="markReady(order)"><Check :size="14" />Mark as Ready</button>
            </footer>
          </article>
          <div v-if="visibleOrders.length === 0" class="empty-state">No active tickets for {{ activeStation }}.</div>
        </section>

        <footer class="service-summary" aria-label="Kitchen service summary">
          <div class="summary-metrics">
            <div><small>Avg Prep</small><strong>14.2 min</strong><span class="target">(Target &lt;15m)</span></div>
            <div><small>In Progress</small><strong>{{ inProgressCount }} tickets</strong><span class="delayed-count">{{ delayedCount }} delayed</span></div>
            <div><small>Completed Today</small><strong>{{ completedToday }}</strong><span>99.2% on-time</span></div>
          </div>
          <p>Pass Station: <strong>Active</strong><span class="summary-dot"></span>Line Synced</p>
        </footer>
      </section>
    </main>
  </div>
</template>

<style scoped>
.kds-shell{--forest:#06291b;min-height:100vh;display:flex;color:#17231d;background:#f5f7f6;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:13px}
.kds-sidebar{position:fixed;inset:0 auto 0 0;z-index:2;display:flex;width:224px;flex-direction:column;border-right:1px solid #e6eae7;background:#fff;padding:21px 14px 0}
.brand{display:flex;align-items:center;gap:9px;padding:0 3px 27px;color:inherit;text-decoration:none}.brand-mark{display:grid;width:30px;height:30px;place-items:center;border-radius:8px;background:var(--forest);color:#fff}.brand-name{font-size:13px;font-weight:750;letter-spacing:-.3px}.brand-name small{margin-left:4px;border-radius:4px;background:#e6f5eb;padding:2px 4px;color:#217341;font-size:9px;font-weight:700}
.side-label{margin:0 0 9px 2px;color:#87918b;font-size:9px;font-weight:750;letter-spacing:.06em;text-transform:uppercase}.side-nav{display:grid;gap:4px}.side-link{display:flex;min-height:34px;align-items:center;gap:9px;border-radius:7px;padding:0 9px;color:#535e57;font-size:11px;font-weight:550;text-decoration:none}.side-link:hover{background:#f3f6f4}.side-link.active{background:var(--forest);color:white}.side-badge{margin-left:auto;border-radius:5px;background:#fbe4e0;padding:2px 5px;color:#bd5546;font-size:9px}.account-label{margin-top:24px}.side-link.logout{color:#c94d3c}
.avatar{display:grid;width:29px;height:29px;flex:0 0 auto;place-items:center;border-radius:50%;background:#ddd6ca;color:#514638;font-size:10px;font-weight:750}.mini-avatar{width:16px;height:16px;font-size:6px}.sidebar-footer{display:flex;align-items:center;gap:6px;margin:auto -14px 0;border-top:1px solid #edf0ee;padding:12px 16px;color:#647169;font-size:9px}.online-dot,.summary-dot{width:7px;height:7px;border-radius:50%;background:#55a775}.sync-icon{margin-left:auto}
.kds-main{width:calc(100% - 224px);min-width:0;margin-left:224px}.topbar{position:sticky;top:0;z-index:1;display:flex;height:62px;align-items:center;justify-content:space-between;border-bottom:1px solid #e8ece9;background:#fff;padding:0 27px}.breadcrumb{display:flex;align-items:center;gap:9px;font-size:11px}.breadcrumb span:first-child{color:#78827b}.breadcrumb strong{color:#34443a;font-weight:650}.crumb-separator{color:#9da69f;font-size:17px}.topbar-actions{display:flex;align-items:center;gap:15px}.service-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;background:#dff3e7;padding:6px 10px;color:#28643d;font-size:9px;font-weight:700}.service-pill span{width:6px;height:6px;border-radius:50%;background:#3d9b5b}.clock{display:flex;align-items:center;gap:5px;color:#56635a;font-size:10px;white-space:nowrap}
.icon-button{display:inline-grid;width:30px;height:30px;place-items:center;border:1px solid #e8ece9;border-radius:7px;background:#fff;color:#56625a;cursor:pointer}.icon-button:hover{border-color:#b7c8bc;background:#f8faf8}.notification-button{position:relative;border:0}.notification-button i{position:absolute;top:5px;right:6px;width:5px;height:5px;border:1px solid white;border-radius:50%;background:#e79c38}.profile{display:flex;align-items:center;gap:8px}.profile>span:nth-child(2){display:grid;gap:2px;white-space:nowrap}.profile strong{font-size:9px;font-weight:700}.profile small{color:#7d8880;font-size:8px}.profile>:last-child{color:#7f8982}
.display-content{max-width:1500px;margin:0 auto;padding:24px 26px 20px}.toolbar{display:flex;min-height:44px;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;border:1px solid #e9edeb;border-radius:10px;background:#fff;padding:6px 8px}.station-tabs,.toolbar-actions{display:flex;align-items:center;gap:5px}.station-tabs{overflow-x:auto}.station-tabs button{flex:0 0 auto;border:0;border-radius:6px;background:transparent;padding:8px 11px;color:#68736c;font-size:9px;font-weight:600;cursor:pointer}.station-tabs button:hover{background:#f3f6f4}.station-tabs button.selected{background:var(--forest);color:#fff}.toolbar-actions{flex:0 0 auto}.recall-button{display:flex;align-items:center;gap:5px;border:0;border-radius:6px;background:#fff6f3;padding:7px 9px;color:#c55d48;font-size:9px;font-weight:700;cursor:pointer}.recall-button:disabled{opacity:.8;cursor:not-allowed}
.ticket-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:14px}.ticket-card{display:flex;min-width:0;min-height:276px;flex-direction:column;border:1px solid #e7ece8;border-radius:10px;background:#fff;box-shadow:0 2px 5px #13281b0b;overflow:hidden}.ticket-header{position:relative;min-height:67px;padding:14px 13px 10px}.ticket-id-line{display:flex;align-items:baseline;gap:7px}.ticket-id-line h2{margin:0;color:#1b2620;font-size:18px;font-weight:800;letter-spacing:-.6px}.table-info{color:#727d75;font-size:9px}.table-info span{color:#8a938c}.server{margin:3px 0 0;color:#707c74;font-size:9px}.elapsed{position:absolute;top:13px;right:12px;display:grid;grid-template-columns:14px auto;align-items:center;color:#52966b}.elapsed svg{grid-row:span 2}.elapsed strong{font-size:12px;line-height:1}.elapsed small{margin-top:3px;font-size:8px;font-weight:750}.elapsed.delayed{color:#c95343}.elapsed.new{color:#c57d37}.elapsed.ready{color:#488c61}.elapsed.preparing{color:#bc8136}
.allergy-alert{display:flex;align-items:center;gap:7px;margin:0 12px 4px;border:1px solid #f1d7d2;border-radius:7px;background:#fff8f6;padding:7px;color:#41433f;font-size:8px;line-height:1.35}.allergy-alert strong{color:#bf5949;font-size:8px;text-transform:uppercase}.alert-icon{display:grid;width:14px;height:14px;flex:0 0 auto;place-items:center;border:1px solid #d76b5c;border-radius:50%;color:#c35243;font-size:9px;font-weight:800}.item-list{display:grid;align-content:start;gap:2px;margin:0;padding:5px 12px 9px;list-style:none}.ticket-item{display:flex;min-height:42px;align-items:flex-start;gap:7px;padding:7px 3px 5px}.ticket-item.item-done{border-radius:6px;background:#f0f3f1;padding-right:5px;padding-left:5px}.item-check{display:grid;width:14px;height:14px;flex:0 0 auto;place-items:center;margin-top:1px;border:1px solid #bdc5bf;border-radius:3px;background:#fff;color:white;cursor:pointer}.item-check.checked{border-color:var(--forest);background:var(--forest)}.item-copy{display:grid;min-width:0;gap:2px}.item-title{color:#374139;font-size:9px;line-height:1.3}.item-title strong{font-weight:800}.item-copy small{color:#858f87;font-size:8px;line-height:1.3}.item-station{margin-left:auto;color:#637067;font-size:8px;white-space:nowrap}.allergy-item .item-title{color:#bf5949;font-weight:650}.ticket-footer{margin-top:auto;border-top:1px solid #eef1ef;padding:7px}.ticket-action{display:flex;width:100%;min-height:30px;align-items:center;justify-content:center;gap:6px;border:0;border-radius:6px;color:#fff;font-size:9px;font-weight:700;cursor:pointer;transition:filter .15s ease,transform .15s ease}.ticket-action:hover{filter:brightness(1.12)}.ticket-action:active{transform:translateY(1px)}.ready-action,.complete-action{background:var(--forest)}.start-action{background:#e9a43d;color:#30230d}.empty-state{grid-column:1/-1;border:1px dashed #d9e1db;border-radius:10px;background:#fff;padding:48px 16px;color:#718078;text-align:center}
.service-summary{margin-top:18px;border:1px solid #e8ece9;border-radius:10px;background:#fff;padding:14px 18px 11px}.summary-metrics{display:flex;flex-wrap:wrap;align-items:center;gap:20px}.summary-metrics>div{display:flex;align-items:baseline;gap:6px}.summary-metrics small{color:#7e8981;font-size:8px;font-weight:750;text-transform:uppercase}.summary-metrics strong{color:#344039;font-size:12px}.summary-metrics span{color:#858f88;font-size:8px}.summary-metrics .target{color:#508863}.summary-metrics .delayed-count{color:#c45747}.service-summary>p{display:flex;align-items:center;gap:7px;margin:12px 0 0;color:#758078;font-size:9px}.service-summary>p strong{color:#4f865f}.summary-dot{width:5px;height:5px;margin-left:3px}
@media(min-width:1500px){.ticket-card{min-height:300px}.ticket-item{min-height:48px}}
@media(max-width:1050px){.kds-sidebar{width:190px}.kds-main{width:calc(100% - 190px);margin-left:190px}.display-content{padding-right:18px;padding-left:18px}.ticket-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.topbar{padding-right:18px;padding-left:18px}}
@media(max-width:700px){.kds-sidebar{position:static;width:54px;flex:0 0 54px;padding:15px 8px 0}.brand{justify-content:center;padding:0 0 22px}.brand-name,.side-label,.side-link:not(.active){display:none}.side-nav{gap:6px}.side-link{justify-content:center;padding:0;font-size:0}.side-link.active{width:38px;height:38px}.side-badge,.sidebar-footer,.account-label{display:none}.kds-main{width:calc(100% - 54px);margin-left:0}.topbar{height:56px;padding:0 12px}.topbar-actions{gap:8px}.service-pill{display:none}.profile>span:nth-child(2),.profile>:last-child{display:none}.display-content{padding:14px 10px}.toolbar{align-items:flex-start;flex-direction:column;padding:7px}.station-tabs{width:100%}.toolbar-actions{align-self:flex-end}.ticket-grid{grid-template-columns:minmax(0,1fr);gap:10px}.ticket-card{min-height:250px}.summary-metrics{align-items:flex-start;flex-direction:column;gap:9px}}
@media(max-width:700px){.side-link:not(.active){display:flex}.side-link{width:38px;height:38px}.side-link.active{width:38px;height:38px}}
.side-link:not(.active):hover{background:transparent}.side-link.logout.active{color:#c94d3c}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition-duration:.01ms!important}}
</style>