import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor'
          }
          if (id.includes('node_modules/three')) {
            return 'three-vendor'
          }
          if (
            id.includes('src/atlas/data.json') ||
            id.includes('src/atlas/towns.json') ||
            id.includes('src/atlas/connections.json') ||
            id.includes('src/atlas/registry.json') ||
            id.includes('src/atlas/divisions.json')
          ) {
            return 'atlas-data'
          }
        },
      },
    },
  },
})
