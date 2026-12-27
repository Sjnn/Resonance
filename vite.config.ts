import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'url'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\')) {
              return 'vendor-react'
            }
            if (id.includes('lucide-react') || id.includes('@radix-ui') || id.includes('zustand')) {
              return 'vendor-ui'
            }
          }
          if (
            id.includes('/src/engine/adapters/wuwa/') ||
            id.includes('\\src\\engine\\adapters\\wuwa\\')
          ) {
            if (
              /[/\\](characters|weapons|bosses|echoes|builds)\.ts$/.test(id)
            ) {
              return 'wuwa-data'
            }
          }
        },
      },
    },
  },
})
