import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The sandbox preview reaches this dev server through a proxy on a rotating
// hostname, so the allowlist is extended only when BASE44_PREVIEW_MODE is
// exactly "1". Unset (or any other value) keeps the normal Vite behaviour.
const allowedHosts = ['localhost', '127.0.0.1']
if (process.env.BASE44_PREVIEW_MODE === '1') {
  const publicSuffix = process.env.BASE44_PUBLIC_HOST_SUFFIX
  const sandboxDomain = process.env.BASE44_SANDBOX_HOST_DOMAIN
  if (publicSuffix) allowedHosts.push(`3000-${publicSuffix}`)
  if (sandboxDomain) allowedHosts.push(`.${sandboxDomain}`)
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts,
    proxy: {
      // Same-origin wiring: the browser only ever talks to port 3000.
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000',
        changeOrigin: false,
        ws: true,
      },
    },
  },
})
