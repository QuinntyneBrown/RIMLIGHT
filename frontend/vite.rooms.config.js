// Bundles the room server into one file, so the local install can run it without the checkout.
import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: false,
  ssr: { noExternal: true },
  build: {
    ssr: 'server/rooms.js',
    outDir: 'dist-server',
    target: 'node22',
    rollupOptions: { output: { entryFileNames: 'rooms.mjs', inlineDynamicImports: true } },
  },
})
