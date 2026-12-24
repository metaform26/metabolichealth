import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': `${__dirname}src`,
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // Stands in for api/video-thumbnail.js, which only runs on Vercel.
      '/api/video-thumbnail': {
        target: 'https://i.ytimg.com',
        changeOrigin: true,
        rewrite: (path) => `/vi/${new URLSearchParams(path.split('?')[1]).get('id')}/hqdefault.jpg`,
      },
    },
  },
})
