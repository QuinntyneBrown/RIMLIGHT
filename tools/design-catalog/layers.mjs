// Publish only the distinct canvas layers referenced by captured screens.
// Preserve alpha rounding on 2D overlays by using PNG for these small sprites.
import { readdir, readFile, copyFile, mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const source = '.cache/design'
const output = 'docs/design-catalog/stages'
await mkdir(output, { recursive: true })
const assets = new Map()
for (const file of await readdir(source + '/states')) {
  const state = JSON.parse(await readFile(source + '/states/' + file))
  for (const [index, id] of state.drawings) assets.set(id + (index ? '.png' : '.webp'), id)
}
for (const [name, id] of assets) {
  const image = source + '/stages/' + id + '.webp'
  if (name.endsWith('.png'))
    await sharp(image)
      .png()
      .toFile(output + '/' + name)
  else await copyFile(image, output + '/' + name)
}
console.log(assets.size + ' layers')
const unused = (await readdir(output)).filter((file) => !assets.has(file))
if (unused.length) console.log('Unreferenced layers: ' + unused.join(' '))
