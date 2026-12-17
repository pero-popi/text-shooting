// Writes the extension's PNG icons from the SVGs in assets/icon/, and the
// Web Store's small promo tile from store/promo-tile.svg.
// Run with `npm run icons` after changing an SVG, and commit the PNGs.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const ICONS = [
  { size: 16, svg: 'icon-16.svg' },
  { size: 48, svg: 'icon.svg' },
  { size: 128, svg: 'icon.svg' }
]

for (const { size, svg } of ICONS) {
  const source = readFileSync(resolve(root, 'assets/icon', svg), 'utf8')
  const png = new Resvg(source, { fitTo: { mode: 'width', value: size } }).render().asPng()
  const out = resolve(root, 'src/public/icon', `${size}.png`)
  writeFileSync(out, png)
  console.log(`${out} (${size}x${size})`)
}

const promo = readFileSync(resolve(root, 'store/promo-tile.svg'), 'utf8')
const promoOut = resolve(root, 'store/promo-tile.png')
writeFileSync(promoOut, new Resvg(promo, { fitTo: { mode: 'width', value: 440 } }).render().asPng())
console.log(`${promoOut} (440x280)`)
