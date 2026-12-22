import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const source = (file) => fileURLToPath(new URL('./src/' + file, import.meta.url))

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    // Let the browser cache the renderer, model code and match logic independently.
    // The venue, movement and action data imports still load on demand.
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          athletes: [source('athletes/model.js')],
          motion: [source('animation/frame.js')],
          simulation: [source('match/session.js')],
        },
      },
    },
    chunkSizeWarningLimit: 2000,
  },
  worker: { format: 'es' },
})
