import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

/**
 * Width and height written in a PNG file's header
 */
function pngSize (path: string): [number, number] {
  const data = readFileSync(path)
  expect(data.subarray(1, 4).toString('ascii')).toBe('PNG')
  return [data.readUInt32BE(16), data.readUInt32BE(20)]
}

describe('icons', () => {
  test.each([16, 48, 128])('the %ipx icon is that size', (size) => {
    expect(pngSize(resolve(__dirname, `../public/icon/${size}.png`))).toEqual([size, size])
  })

  test('each PNG has its SVG source', () => {
    for (const name of ['icon.svg', 'icon-16.svg']) {
      expect(readFileSync(resolve(__dirname, '../../assets/icon', name), 'utf8')).toContain('<svg')
    }
  })
})

describe('store images', () => {
  test('the small promo tile is 440x280 and has its SVG source', () => {
    expect(pngSize(resolve(__dirname, '../../store/promo-tile.png'))).toEqual([440, 280])
    expect(readFileSync(resolve(__dirname, '../../store/promo-tile.svg'), 'utf8')).toContain('<svg')
  })
})
