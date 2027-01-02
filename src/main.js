import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
import { initInspectGuard } from './utils/inspectGuard'
import { loadSettings } from './composables/useSettings'

initInspectGuard()
loadSettings()

const app = createApp(App)
app.use(router)
app.mount('#app')
