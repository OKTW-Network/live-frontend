import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

const proxyTarget = process.env.OKTW_LAN_PROXY_TARGET
const createProxyOptions = () => ({
  target: proxyTarget,
  changeOrigin: true,
  followRedirects: true
})

// https://vite.dev/config/
export default defineConfig({
  base: '',
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    target: 'es2022'
  },
  server: proxyTarget
    ? {
        proxy: {
          '/live': createProxyOptions(),
          '/record': createProxyOptions()
        }
      }
    : undefined
})
