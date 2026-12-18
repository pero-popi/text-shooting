import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import en from '@/public/_locales/en/messages.json'
import ja from '@/public/_locales/ja/messages.json'
import { fromRoot } from './paths'

const SRC = fromRoot('src')

/**
 * Every source file (not tests) and the manifest config
 */
function sources (dir = SRC): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      return name === 'public' || name === 'test' ? [] : sources(path)
    }
    return /\.(ts|html)$/.test(name) && !name.endsWith('.test.ts') ? [path] : []
  })
}

const code = [...sources(), fromRoot('wxt.config.ts')].map((path) => readFileSync(path, 'utf8')).join('\n')

/**
 * Keys the code uses: t('key'), data-i18n="key", __MSG_key__ and the
 * fighters' nameKey: 'key'
 */
const used = new Set([
  ...Array.from(code.matchAll(/\bnameKey: '(\w+)'/g), (match) => match[1]!),
  ...Array.from(code.matchAll(/\bt\('(\w+)'\)/g), (match) => match[1]!),
  ...Array.from(code.matchAll(/data-i18n="(\w+)"/g), (match) => match[1]!),
  ...Array.from(code.matchAll(/__MSG_(\w+)__/g), (match) => match[1]!)
])

describe('messages', () => {
  test('Japanese and English have the same keys', () => {
    expect(Object.keys(ja).sort()).toEqual(Object.keys(en).sort())
  })

  test.each([['ja', ja], ['en', en]] as const)('no %s text is empty or uses $, which Chrome treats specially', (_language, messages) => {
    for (const [key, { message }] of Object.entries(messages)) {
      expect(message.trim(), key).not.toBe('')
      expect(message, key).not.toContain('$')
    }
  })

  test('English texts have no Japanese characters', () => {
    for (const [key, { message }] of Object.entries(en)) {
      expect(message, key).not.toMatch(/[ぁ-んァ-ヶ一-龠（）［］]/)
    }
  })

  test('every key the code uses has a text', () => {
    expect(used.size).toBeGreaterThan(40)
    for (const key of used) {
      expect(Object.keys(en), key).toContain(key)
    }
  })

  test('every text is used somewhere', () => {
    for (const key of Object.keys(en)) {
      expect(used, key).toContain(key)
    }
  })
})
