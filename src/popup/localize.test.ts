import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { fromRoot } from '@/test/paths'
import { useLanguage } from '@/test/setup-i18n'
import { localize } from './localize'

/**
 * The popup's real HTML, without its script
 */
const POPUP = readFileSync(fromRoot('src/entrypoints/popup/index.html'), 'utf8')
const BODY = ((): string => {
  const doc = new DOMParser().parseFromString(POPUP, 'text/html')
  doc.querySelectorAll('script').forEach((script) => script.remove())
  return doc.body.innerHTML
})()

beforeEach(() => {
  document.body.innerHTML = BODY
})

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.lang = ''
})

const text = (selector: string) => document.querySelector(selector)!.textContent

describe('localize', () => {
  test('fills every marked element, leaving none empty', () => {
    localize(document)
    const marked = Array.from(document.querySelectorAll<HTMLElement>('[data-i18n]'))
    expect(marked.length).toBeGreaterThan(40)
    marked.forEach((element) => {
      expect(element.textContent, element.dataset.i18n).not.toBe('')
      expect(element.textContent, element.dataset.i18n).not.toBe(element.dataset.i18n)
    })
  })

  test('shows Japanese in a Japanese browser', () => {
    localize(document)
    expect(document.documentElement.lang).toBe('ja')
    expect(text('h1')).toBe('テキストシューティング')
    expect(text('#start')).toBe('このページで遊ぶEnter')
  })

  test('shows English in any other browser', () => {
    useLanguage('en')
    localize(document)
    expect(document.documentElement.lang).toBe('en')
    expect(text('h1')).toBe('Text Shooting')
    expect(text('#start')).toBe('Play on this pageEnter')
    expect(document.body.textContent).not.toMatch(/[ぁ-んァ-ヶ一-龠]/)
  })

  test('the items are shown with the same emoji as in the game', () => {
    expect(Array.from(document.querySelectorAll('li .icon'), (node) => node.textContent)).toEqual(['❤️', '💥', '⚡'])
  })

  test('uses the same colors and fonts as the control bar and the panel in the middle of the screen', () => {
    const theme = readFileSync(fromRoot('src/game/ui/theme.css'), 'utf8')
    const variables = (css: string) => Object.fromEntries(Array.from(css.matchAll(/(--ts-[\w-]+):\s*([^;]+);/g), (match) => [match[1], match[2]!.replace(/\s+/g, ' ').trim()]))
    const expected = variables(theme)
    expect(Object.keys(expected).length).toBeGreaterThan(5)
    expect(variables(POPUP)).toEqual(expected)
  })

  test('puts texts in as text, not as HTML', () => {
    localize(document)
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      expect(element.children).toHaveLength(0)
    })
  })
})
