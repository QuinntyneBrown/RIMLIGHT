import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    // Team animation clips and the renderer are loaded as separate modules.
    chunkSizeWarningLimit: 2000,
  },
  worker: { format: 'es' },
})
