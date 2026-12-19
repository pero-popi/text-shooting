import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { BODY_CLASSES, STATE_CLASSES, TAGS } from '@/game/ui/tags'
import { fromRoot } from './paths'

const css = readFileSync(fromRoot('src/public/style.css'), 'utf8')

/**
 * Selectors written at the top level of style.css, such as "ts-char"
 */
const topLevelSelectors = [...css.matchAll(/^([a-z][\w-]*) \{/gm)].map((match) => match[1])

describe('style.css (loaded into the page)', () => {
  test('styles only the game\'s own elements and the page\'s body', () => {
    const allowed: string[] = [...Object.values(TAGS), 'body']
    expect(topLevelSelectors.length).toBeGreaterThan(0)
    for (const selector of topLevelSelectors) {
      expect(allowed).toContain(selector)
    }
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
