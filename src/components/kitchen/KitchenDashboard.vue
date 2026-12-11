<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import KitchenBrand from './KitchenBrand.vue'
import {
  Bell, Check, CheckCircle2, ChefHat, ChevronDown, ChevronRight,
  CircleAlert, Clock3, CookingPot, LayoutDashboard, LogOut,
  RefreshCw, Settings, UtensilsCrossed,
} from '@lucide/vue'

const now = ref(new Date())
let clockInterval

const stations = [
  { name: 'Hot Line / Grill', active: 3, ready: 1, total: 4, color: 'green' },
  { name: 'Sauté & Pasta', active: 2, ready: 0, total: 2, color: 'blue' },
  { name: 'Garde Manger', active: 1, ready: 0, total: 1, color: 'purple' },
  { name: 'Dessert & Bar', active: 1, ready: 0, total: 1, color: 'amber' },
]

const activeTickets = [
  { id: 1088, table: 12, station: 'Hot Line / Grill', items: 3, elapsed: '22:18', status: 'Delayed' },
  { id: 1091, table: 6, station: 'Sauté & Pasta', items: 3, elapsed: '14:02', status: 'On track' },
  { id: 1092, table: 21, station: 'Sauté & Pasta', items: 3, elapsed: '11:45', status: 'On track' },
  { id: 1094, table: 8, station: 'Dessert & Bar', items: 2, elapsed: '06:40', status: 'On track' },
]

const timeLabel = computed(() => now.value.toLocaleTimeString([], {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
}))

const totalStationTickets = computed(() => stations.reduce((total, station) => total + station.total, 0))

onMounted(() => {
  clockInterval = window.setInterval(() => { now.value = new Date() }, 30_000)
})

onUnmounted(() => window.clearInterval(clockInterval))
</script>

<template>
  <div class="kitchen-layout">
    <aside class="kitchen-sidebar">
      <KitchenBrand to="/kitchen/dashboard" />

      <p class="side-label">Kitchen Operations</p>
      <nav class="side-nav" aria-label="Kitchen operations">
        <RouterLink to="/kitchen/dashboard" class="side-link" exact-active-class="active"><LayoutDashboard :size="16" />Kitchen Dashboard</RouterLink>
        <RouterLink to="/kitchen" class="side-link" exact-active-class="active"><ChefHat :size="16" />Kitchen Display (KDS)</RouterLink>
        <RouterLink to="/kitchen/lists" class="side-link" exact-active-class="active"><CircleAlert :size="16" />86 List <span class="side-badge">86</span></RouterLink>
        <RouterLink to="/kitchen/order-history" class="side-link" exact-active-class="active"><RefreshCw :size="16" />Order History</RouterLink>
      </nav>

      <p class="side-label account-label">Account</p>
      <nav class="side-nav" aria-label="Account">
        <RouterLink to="/kitchen/profile" class="side-link" exact-active-class="active"><span class="avatar mini-avatar">MC</span>My Profile</RouterLink>
        <RouterLink to="/kitchen/settings" class="side-link" exact-active-class="active"><Settings :size="16" />Settings</RouterLink>
        <RouterLink to="/" class="side-link logout"><LogOut :size="16" />Logout</RouterLink>
      </nav>

      <div class="sidebar-footer">
        <span class="online-dot"></span>
        <span>Pass Terminals (8/8)</span>
        <RefreshCw :size="13" class="sync-icon" />
      </div>
    </aside>

    <main class="kitchen-main">
      <header class="topbar">
        <div class="breadcrumb"><span>Kitchen Operations</span><ChevronRight :size="13" /><strong>Dashboard</strong></div>
        <div class="topbar-actions">
          <span class="service-pill"><span></span>Lunch Service · Active</span>
          <span class="clock"><Clock3 :size="14" />{{ timeLabel }}</span>
          <button type="button" class="icon-button notification-button" aria-label="Notifications"><Bell :size="17" /><i></i></button>
          <div class="profile">
            <span class="avatar">MC</span>
            <span><strong>Chef Marcus V.</strong><small>Kitchen Manager</small></span>
            <ChevronDown :size="13" />
          </div>
        </div>
      </header>

      <div class="dashboard-content">
        <section class="page-heading">
          <div>
            <p class="eyebrow">Kitchen Operations</p>
            <h1>Kitchen Dashboard</h1>
            <p class="heading-copy">Monitor tickets, station activity, and today’s service at a glance.</p>
          </div>
          <RouterLink to="/kitchen" class="primary-link"><ChefHat :size="15" />Open Kitchen Display</RouterLink>
        </section>

        <section class="metric-grid" aria-label="Kitchen service summary">
          <article class="metric-card">
            <span class="metric-icon green"><CookingPot :size="17" /></span>
            <p>Active tickets</p>
            <strong>8</strong>
            <small>Across {{ stations.length }} kitchen stations</small>
          </article>
          <article class="metric-card">
            <span class="metric-icon amber"><Clock3 :size="17" /></span>
            <p>Average prep time</p>
            <strong>14.2 <small>min</small></strong>
            <small class="good-text"><Check :size="12" /> Within 15-minute target</small>
          </article>
          <article class="metric-card">
            <span class="metric-icon red"><CircleAlert :size="17" /></span>
            <p>Delayed tickets</p>
            <strong>1</strong>
            <small class="alert-text">Ticket #1088 needs attention</small>
          </article>
          <article class="metric-card">
            <span class="metric-icon blue"><CheckCircle2 :size="17" /></span>
            <p>Completed today</p>
            <strong>124</strong>
            <small>99.2% completed on time</small>
          </article>
        </section>

        <section id="station-overview" class="panel station-panel">
          <div class="panel-heading">
            <div><h2>Station overview</h2><p>Ticket load by kitchen station</p></div>
            <span class="small-status"><span class="online-dot"></span>All stations online</span>
          </div>
          <div class="station-grid">
            <article v-for="station in stations" :key="station.name" class="station-card">
              <div class="station-card-heading">
                <span class="station-icon" :class="station.color"><UtensilsCrossed :size="16" /></span>
                <span class="station-state"><span class="online-dot"></span>Active</span>
              </div>
              <h3>{{ station.name }}</h3>
              <p><strong>{{ station.active }}</strong> active <span>·</span> {{ station.ready }} ready</p>
              <div class="load-track" role="progressbar" :aria-valuenow="station.total" :aria-valuemin="0" :aria-valuemax="5" :aria-label="`${station.name} ticket load`">
                <span :class="station.color" :style="{ width: `${Math.min(station.total / 5 * 100, 100)}%` }"></span>
              </div>
              <small>{{ station.total }} tickets in queue</small>
            </article>
          </div>
        </section>

        <div class="lower-grid">
          <section id="active-tickets" class="panel tickets-panel">
            <div class="panel-heading">
              <div><h2>Active tickets</h2><p>Orders currently in the kitchen</p></div>
              <RouterLink to="/kitchen" class="text-link">View KDS <ChevronRight :size="14" /></RouterLink>
            </div>
            <div class="ticket-table-wrap">
              <table class="ticket-table">
                <thead><tr><th>Ticket</th><th>Station</th><th>Items</th><th>Elapsed</th><th>Status</th></tr></thead>
                <tbody>
                  <tr v-for="ticket in activeTickets" :key="ticket.id">
                    <td><strong>#{{ ticket.id }}</strong><small>Table {{ ticket.table }}</small></td>
                    <td>{{ ticket.station }}</td>
                    <td>{{ ticket.items }}</td>
                    <td :class="{ delayed: ticket.status === 'Delayed' }">{{ ticket.elapsed }}</td>
                    <td><span class="ticket-status" :class="{ delayed: ticket.status === 'Delayed' }">{{ ticket.status }}</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="panel attention-panel">
            <div class="panel-heading">
              <div><h2>Needs attention</h2><p>Items requiring kitchen follow-up</p></div>
              <span class="attention-count">1</span>
            </div>
            <article class="attention-item">
              <span class="attention-icon"><CircleAlert :size="16" /></span>
              <div><strong>Ticket #1088 is delayed</strong><p>Table 12 · Hot Line / Grill · 22 minutes</p><small>Allergy note: gluten-free, no onion</small></div>
            </article>
            <div class="pass-status"><span class="online-dot"></span><span><strong>Pass station synced</strong><small>All 8 terminals connected</small></span><CheckCircle2 :size="17" /></div>
            <RouterLink to="/kitchen" class="attention-link">Review in Kitchen Display <ChevronRight :size="14" /></RouterLink>
          </section>
        </div>

        <footer class="dashboard-footer">
          <span>Kitchen service is active</span>
          <span>Showing {{ totalStationTickets }} queued tickets across {{ stations.length }} stations</span>
        </footer>
      </div>
    </main>
  </div>
</template>

<style scoped>
.kitchen-layout{--forest:#06291b;min-height:100vh;display:flex;background:#f5f7f6;color:#17231d;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:13px}
.kitchen-sidebar{position:fixed;inset:0 auto 0 0;z-index:2;display:flex;width:224px;flex-direction:column;border-right:1px solid #e6eae7;background:#fff;padding:21px 14px 0}
.brand{display:flex;align-items:center;gap:9px;padding:0 3px 27px;color:inherit;text-decoration:none}.brand-mark{display:grid;width:30px;height:30px;place-items:center;border-radius:8px;background:var(--forest);color:#fff}.brand-name{font-size:13px;font-weight:750;letter-spacing:-.3px}.brand-name small{margin-left:4px;border-radius:4px;background:#e6f5eb;padding:2px 4px;color:#217341;font-size:9px;font-weight:700}
.side-label{margin:0 0 9px 2px;color:#87918b;font-size:9px;font-weight:750;letter-spacing:.06em;text-transform:uppercase}.side-nav{display:grid;gap:4px}.side-link{display:flex;min-height:35px;align-items:center;gap:9px;border-radius:7px;padding:0 9px;color:#535e57;font-size:11px;font-weight:550;text-decoration:none}.side-link:hover{background:#f3f6f4}.side-link.active{background:var(--forest);color:white}.side-badge{margin-left:auto;border-radius:5px;background:#fbe4e0;padding:2px 5px;color:#bd5546;font-size:9px}.account-label{margin-top:24px}.side-link.logout{color:#c94d3c}
.avatar{display:grid;width:29px;height:29px;flex:0 0 auto;place-items:center;border-radius:50%;background:#ddd6ca;color:#514638;font-size:10px;font-weight:750}.mini-avatar{width:16px;height:16px;font-size:6px}.sidebar-footer{display:flex;align-items:center;gap:6px;margin:auto -14px 0;border-top:1px solid #edf0ee;padding:12px 16px;color:#647169;font-size:9px}.online-dot{width:7px;height:7px;flex:0 0 auto;border-radius:50%;background:#55a775}.sync-icon{margin-left:auto}
.kitchen-main{width:calc(100% - 224px);min-width:0;margin-left:224px}.topbar{position:sticky;top:0;z-index:1;display:flex;height:62px;align-items:center;justify-content:space-between;border-bottom:1px solid #e8ece9;background:#fff;padding:0 27px}.breadcrumb{display:flex;align-items:center;gap:8px;color:#78827b;font-size:11px}.breadcrumb strong{color:#34443a;font-weight:650}.topbar-actions{display:flex;align-items:center;gap:15px}.service-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;background:#dff3e7;padding:6px 10px;color:#28643d;font-size:9px;font-weight:700}.service-pill>span{width:6px;height:6px;border-radius:50%;background:#3d9b5b}.clock{display:flex;align-items:center;gap:5px;color:#56635a;font-size:10px;white-space:nowrap}.icon-button{display:grid;width:30px;height:30px;place-items:center;border:0;border-radius:7px;background:#fff;color:#56625a}.notification-button{position:relative}.notification-button i{position:absolute;top:5px;right:6px;width:5px;height:5px;border:1px solid white;border-radius:50%;background:#e79c38}.profile{display:flex;align-items:center;gap:8px}.profile>span:nth-child(2){display:grid;gap:2px;white-space:nowrap}.profile strong{font-size:9px;font-weight:700}.profile small{color:#7d8880;font-size:8px}
.dashboard-content{max-width:1500px;margin:0 auto;padding:25px 26px 18px}.page-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px}.eyebrow{margin:0 0 4px;color:#528164;font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.page-heading h1{margin:0;color:#17231d;font-size:25px;font-weight:750;letter-spacing:-.7px}.heading-copy{margin:5px 0 0;color:#738078;font-size:11px}.primary-link{display:inline-flex;align-items:center;gap:7px;border-radius:7px;background:var(--forest);padding:10px 13px;color:#fff;font-size:10px;font-weight:700;text-decoration:none;white-space:nowrap}.primary-link:hover{background:#0b422d}
.metric-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin-bottom:17px}.metric-card{position:relative;min-height:131px;border:1px solid #e7ece8;border-radius:10px;background:#fff;padding:15px;box-shadow:0 2px 5px #13281b08}.metric-icon{display:grid;width:31px;height:31px;place-items:center;border-radius:8px}.metric-icon.green{background:#e8f4eb;color:#368154}.metric-icon.amber{background:#fff3dc;color:#b8791d}.metric-icon.red{background:#fff0ed;color:#c45c4d}.metric-icon.blue{background:#edf3ff;color:#5075bf}.metric-card>p{position:absolute;top:18px;left:57px;margin:0;color:#727e76;font-size:10px;font-weight:600}.metric-card>strong{display:block;margin-top:12px;color:#243128;font-size:23px;font-weight:750;line-height:1}.metric-card>strong small{font-size:11px;font-weight:600}.metric-card>small{display:flex;align-items:center;gap:4px;margin-top:9px;color:#87918a;font-size:9px}.metric-card>small.good-text{color:#47885e}.metric-card>small.alert-text{color:#bd5d4c}
.panel{min-width:0;border:1px solid #e7ece8;border-radius:10px;background:#fff;box-shadow:0 2px 5px #13281b08}.station-panel{margin-bottom:17px;padding:16px}.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.panel-heading h2{margin:0;color:#253229;font-size:13px;font-weight:750}.panel-heading p{margin:4px 0 0;color:#87918a;font-size:9px}.small-status{display:flex;align-items:center;gap:6px;color:#60806a;font-size:9px}.station-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.station-card{border:1px solid #edf0ee;border-radius:8px;padding:12px}.station-card-heading{display:flex;align-items:center;justify-content:space-between}.station-icon{display:grid;width:28px;height:28px;place-items:center;border-radius:7px}.station-icon.green{background:#e8f4eb;color:#368154}.station-icon.blue{background:#edf3ff;color:#5075bf}.station-icon.purple{background:#f3eefe;color:#8061b0}.station-icon.amber{background:#fff3dc;color:#b8791d}.station-state{display:flex;align-items:center;gap:4px;color:#66836c;font-size:8px}.station-state .online-dot{width:5px;height:5px}.station-card h3{margin:10px 0 5px;color:#303c34;font-size:10px;font-weight:700}.station-card>p{margin:0;color:#858f88;font-size:9px}.station-card>p strong{color:#354139;font-size:12px}.station-card>p span{padding:0 3px;color:#c2c9c4}.load-track{height:5px;margin:10px 0 6px;border-radius:4px;background:#eef1ef;overflow:hidden}.load-track span{display:block;height:100%;border-radius:4px}.load-track span.green{background:#4b9b67}.load-track span.blue{background:#5b83d0}.load-track span.purple{background:#8c6abd}.load-track span.amber{background:#d59a3d}.station-card>small{color:#909a93;font-size:8px}
.lower-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(260px,1fr);gap:15px}.tickets-panel,.attention-panel{padding:16px}.text-link{display:inline-flex;align-items:center;gap:2px;color:#357b4d;font-size:9px;font-weight:700;text-decoration:none}.ticket-table-wrap{overflow-x:auto}.ticket-table{width:100%;border-collapse:collapse;text-align:left;white-space:nowrap}.ticket-table th{border-bottom:1px solid #edf0ee;padding:8px 9px;color:#89938c;font-size:8px;font-weight:700;text-transform:uppercase}.ticket-table td{border-bottom:1px solid #f0f2f1;padding:9px;color:#58645c;font-size:9px}.ticket-table tbody tr:last-child td{border-bottom:0}.ticket-table td:first-child strong{display:block;color:#344039;font-size:10px}.ticket-table td:first-child small{display:block;margin-top:2px;color:#8b958e;font-size:8px}.ticket-table td.delayed{color:#c55545;font-weight:700}.ticket-status{border-radius:99px;background:#eaf5ed;padding:4px 7px;color:#4b855c;font-size:8px;font-weight:650}.ticket-status.delayed{background:#fff0ed;color:#bc594b}
.attention-count{display:grid;width:22px;height:22px;place-items:center;border-radius:50%;background:#fff0ed;color:#bc594b;font-size:9px;font-weight:750}.attention-item{display:flex;gap:9px;border:1px solid #f2e0dc;border-radius:8px;background:#fff9f7;padding:11px 9px}.attention-icon{display:grid;width:25px;height:25px;flex:0 0 auto;place-items:center;border-radius:7px;background:#fbe7e2;color:#c45c4d}.attention-item strong{color:#58403b;font-size:9px}.attention-item p{margin:4px 0;color:#7f7772;font-size:8px}.attention-item small{color:#bb6254;font-size:8px}.pass-status{display:flex;align-items:center;gap:8px;margin-top:12px;border-top:1px solid #edf0ee;padding:11px 1px 5px;color:#4c895d}.pass-status>span:nth-child(2){display:grid;gap:3px;flex:1}.pass-status strong{color:#435b49;font-size:9px}.pass-status small{color:#89938c;font-size:8px}.attention-link{display:flex;align-items:center;justify-content:space-between;margin-top:8px;border-radius:6px;background:#f4f8f5;padding:8px 9px;color:#35794b;font-size:9px;font-weight:700;text-decoration:none}.dashboard-footer{display:flex;justify-content:space-between;gap:10px;margin-top:14px;color:#87918a;font-size:8px}
@media(max-width:1100px){.metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.station-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.lower-grid{grid-template-columns:1fr}}
@media(max-width:700px){.kitchen-sidebar{position:static;width:54px;flex:0 0 54px;padding:15px 8px 0}.brand{justify-content:center;padding:0 0 22px}.brand-name,.side-label,.side-link:not(.active){display:none}.side-nav{gap:6px}.side-link{justify-content:center;padding:0;font-size:0}.side-link.active{width:38px;height:38px}.side-badge,.sidebar-footer,.account-label{display:none}.kitchen-main{width:calc(100% - 54px);margin-left:0}.topbar{height:56px;padding:0 12px}.topbar-actions{gap:8px}.service-pill{display:none}.profile>span:nth-child(2),.profile>:last-child{display:none}.dashboard-content{padding:16px 11px}.page-heading{align-items:flex-start;flex-direction:column}.page-heading h1{font-size:21px}.metric-grid{gap:8px}.metric-card{min-height:125px;padding:11px}.metric-card>p{left:50px;font-size:9px}.station-panel,.tickets-panel,.attention-panel{padding:12px}.station-grid{grid-template-columns:1fr}.dashboard-footer{flex-direction:column}.ticket-table th,.ticket-table td{padding-right:7px;padding-left:7px}}
@media(max-width:700px){.side-link:not(.active){display:flex}.side-link{width:38px;height:38px}.side-link.active{width:38px;height:38px}}
.side-link:not(.active):hover{background:transparent}.side-link.logout.active{color:#c94d3c}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition-duration:.01ms!important}}
</style>