// Bundles the room server into one file, so the local install can run it without the checkout.
import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: false,
  ssr: { noExternal: true },
  // ws has optional native helpers. They are not installed, and a bundle would stub them with
  // empty objects instead of failing to load them, so tell ws not to look.
  define: {
    'process.env.WS_NO_BUFFER_UTIL': 'true',
    'process.env.WS_NO_UTF_8_VALIDATE': 'true',
  },
  build: {
    ssr: 'server/rooms.js',
    outDir: 'dist-server',
    target: 'node22',
    rollupOptions: { output: { entryFileNames: 'rooms.mjs', inlineDynamicImports: true } },
  },
})
