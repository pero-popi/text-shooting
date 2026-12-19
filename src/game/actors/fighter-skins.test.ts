import { describe, expect, test } from 'vitest'
import { DEFAULT_FIGHTER, FIGHTER_SKINS, fighterSkin, isFighterId } from './fighter-skins'
import { ITEM_ICONS } from './item'

describe('fighter skins', () => {
  test('there are 8, in the order shown, with different ids', () => {
    expect(FIGHTER_SKINS.map((skin) => skin.emoji)).toEqual(['✈️', '🚀', '🛸', '🛩️', '🚁', '🐉', '🦅', '🐟'])
    expect(new Set(FIGHTER_SKINS.map((skin) => skin.id)).size).toBe(8)
  })

  test('the default is the airplane', () => {
    expect(fighterSkin(DEFAULT_FIGHTER)).toEqual({ id: 'airplane', emoji: '✈️', shot: '●', shotX: 0, nameKey: 'fighterAirplane' })
  })

  test('each fighter has its own shot', () => {
    expect(FIGHTER_SKINS.map((skin) => [skin.emoji, skin.shot])).toEqual([
      ['✈️', '●'],
      ['🚀', '⭐'],
      ['🛸', '💫'],
      ['🛩️', '🔸'],
      ['🚁', '🌪️'],
      ['🐉', '🔥'],
      ['🦅', '🪶'],
      ['🐟', '🫧']
    ])
    expect(new Set(FIGHTER_SKINS.map((skin) => skin.shot)).size).toBe(8)
  })

  test('no shot looks like an item', () => {
    const items = Object.values(ITEM_ICONS)
    for (const skin of FIGHTER_SKINS) {
      expect(items).not.toContain(skin.shot)
    }
  })

  test.each([['rocket', true], ['submarine', false], [1, false], [undefined, false]] as const)('%j is an id: %s', (value, expected) => {
    expect(isFighterId(value)).toBe(expected)
  })
})
