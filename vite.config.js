import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

function resolveProxyTarget(env, fallback) {
  if (env.VITE_API_PROXY_TARGET) return env.VITE_API_PROXY_TARGET
  const apiUrl = String(env.VITE_API_URL || '').trim()
  if (/^https?:\/\//i.test(apiUrl)) {
    return apiUrl.replace(/\/api\/?$/i, '')
  }
  return fallback
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const devProxyTarget = resolveProxyTarget(env, 'http://127.0.0.1:8000')
  const previewProxyTarget = resolveProxyTarget(env, 'https://ros-backend-agkp.onrender.com')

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
