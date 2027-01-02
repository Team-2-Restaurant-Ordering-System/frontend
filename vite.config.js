import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const devProxyTarget = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000'
  const previewProxyTarget = env.VITE_API_PROXY_TARGET || 'https://ros-backend-agkp.onrender.com'

  return {
    plugins: [vue(), tailwindcss()],
    build: {
      sourcemap: false,
    },
    server: {
      host: true,
      proxy: {
        '/api': {
          target: devProxyTarget,
          changeOrigin: true,
        },
      },
    },
    preview: {
      host: true,
      proxy: {
        '/api': {
          target: previewProxyTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
