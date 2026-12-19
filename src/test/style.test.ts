import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { BODY_CLASSES, STATE_CLASSES, TAGS } from '@/game/ui/tags'
import { fromRoot } from './paths'

const css = readFileSync(fromRoot('src/public/style.css'), 'utf8')

/**
 * Selectors of the rules at the top level of a style sheet, such as
 * "ts-char" or "ts-char::after". Comments, at-rules (@keyframes) and the
 * rules nested inside other rules are left out; selectors listed with commas
 * come out one by one.
 * @param source Style sheet
 * @returns Selectors
 */
function topLevelSelectorsOf (source: string): string[] {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '')
  const selectors: string[] = []
  let depth = 0
  let prelude = ''
  for (const char of text) {
    if (char === '{') {
      if (depth === 0 && !prelude.trim().startsWith('@')) {
        selectors.push(...prelude.split(',').map((part) => part.trim()))
      }
      depth++
      prelude = ''
    } else if (char === '}') {
      depth--
      prelude = ''
    } else if (char === ';' && depth === 0) {
      prelude = ''
    } else if (depth === 0) {
      prelude += char
    }
  }
  return selectors
}

/**
 * Whether a selector aims only at the game's own elements, the page's body
 * (for the body classes) or :root (for the --ts- variables)
 * @param selector Selector
 * @returns True if it is allowed
 */
function isGameSelector (selector: string): boolean {
  return [...Object.values(TAGS), 'body', ':root'].some((name) => new RegExp(`^${name}(?![\\w-])`).test(selector))
}

const topLevelSelectors = topLevelSelectorsOf(css)

describe('style.css (loaded into the page)', () => {
  test('styles only the game\'s own elements, the page\'s body and :root', () => {
    expect(topLevelSelectors.length).toBeGreaterThan(0)
    for (const selector of topLevelSelectors) {
      expect(selector, selector).toSatisfy(isGameSelector)
    }
  })

  test('the check above finds rules for anything else, however they are written', () => {
    const sample = [
      '/* ts-char { } */',
      ':root { --ts-a: 1px; }',
      'ts-char, ts-item::after { color: red; &.ts-hide { opacity: 0; } }',
      '@keyframes ts-x { from { opacity: 0; } }',
      '.is-hide { opacity: 0; }',
      'div, ts-fighter { color: red; }',
      '* { margin: 0; }',
      'ts-chars { color: red; }'
    ].join('\n')
    const selectors = topLevelSelectorsOf(sample)
    expect(selectors).toEqual([':root', 'ts-char', 'ts-item::after', '.is-hide', 'div', 'ts-fighter', '*', 'ts-chars'])
    expect(selectors.filter((selector) => !isGameSelector(selector))).toEqual(['.is-hide', 'div', '*', 'ts-chars'])
  })

  test('styles each element that is drawn on the page', () => {
    for (const tag of [TAGS.char, TAGS.fighter, TAGS.fighterShot, TAGS.enemyShot, TAGS.item]) {
      expect(topLevelSelectors).toContain(tag)
    }
  })

  test('uses the body classes from tags.ts', () => {
    for (const name of Object.values(BODY_CLASSES)) {
      expect(css).toContain(`&.${name} {`)
    }
  })

  test('uses only the classes from tags.ts, and all of the state classes', () => {
    const classes = new Set([...css.matchAll(/&\.([\w-]+)/g)].map((match) => match[1]))
    const known: string[] = [...Object.values(BODY_CLASSES), ...Object.values(STATE_CLASSES)]
    expect(classes.size).toBeGreaterThan(0)
    for (const name of classes) {
      expect(known).toContain(name)
    }
    for (const name of Object.values(STATE_CLASSES)) {
      expect(classes).toContain(name)
    }
  })

  test('its custom properties and animations start with ts-, so they do not meet the page\'s own', () => {
    const properties = [...css.matchAll(/(--[\w-]+):/g)].map((match) => match[1])
    const animations = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1])
    expect(properties.length).toBeGreaterThan(0)
    for (const name of [...properties, ...animations]) {
      expect(name).toMatch(/^(--)?ts-/)
    }
  })
})
