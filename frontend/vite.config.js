import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const source = (file) => fileURLToPath(new URL('./src/' + file, import.meta.url))

// Write sw.js with the list of files that make the game work offline. Issue 134.
// The version is a hash of their content, so an unchanged build changes nothing for the player.
// Music is 24 MB. The worker keeps each track after its first play instead.
function offlineWorker() {
  let publicDir
  return {
    name: 'rimlight-offline-worker',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const contents = new Map(Object.values(bundle).map((file) => [file.fileName, file.code ?? file.source]))
        for (const entry of readdirSync(publicDir, { recursive: true, withFileTypes: true })) {
          if (entry.isFile()) {
            const path = entry.parentPath + '/' + entry.name
            contents.set(path.slice(publicDir.length + 1).replaceAll('\\', '/'), readFileSync(path))
          }
        }
        const names = [...contents.keys()].sort()
        const music = names.filter((name) => name.startsWith('music/'))
        // The worker stores the page under its folder address, which is what the player opens.
        const files = names.filter((name) => !music.includes(name) && name !== 'index.html')
        const worker = readFileSync(source('pwa/service-worker.js'), 'utf8')
        const hash = createHash('sha256').update(worker)
        for (const name of names) hash.update(name).update(contents.get(name))
        const precache = JSON.stringify({ version: hash.digest('hex').slice(0, 16), files, music })
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: `self.PRECACHE = ${precache};\n${worker}` })
      },
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [offlineWorker()],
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
