import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { mockApiPlugin } from './mock-api/server.js'

export default defineConfig({
  plugins: [vue(), tailwindcss(), mockApiPlugin()],
  server: {
    open: '/login', // opens the browser on the login page
  },
})