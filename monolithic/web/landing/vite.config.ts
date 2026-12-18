import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig(({ mode, command }) => {
  const { VITE_DASHBOARD_URL } = loadEnv(mode, process.cwd(), 'VITE_DASHBOARD_URL')
  const dashboardUrl = VITE_DASHBOARD_URL?.trim() || 'http://localhost:5173'
  const url = new URL(dashboardUrl)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Set VITE_DASHBOARD_URL to an HTTP(S) base URL without credentials, query or hash.')
  }
  if (command === 'build' && ['localhost', '127.0.0.1'].includes(url.hostname)) {
    console.warn('Dashboard links point to localhost. Set VITE_DASHBOARD_URL before deploying.')
  }

  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5175 },
    define: { 'import.meta.env.VITE_DASHBOARD_URL': JSON.stringify(url.href) },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  }
})
