import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: ['test.gigxmatch.com', '.gigxmatch.com', 'localhost'],
    hmr: {
      host: 'test.gigxmatch.com',
      protocol: 'ws',
      clientPort: 5173,
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: ['test.gigxmatch.com', '.gigxmatch.com', 'localhost'],
  },
})
