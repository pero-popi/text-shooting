import { describe, expect, test } from 'vitest'
import { DEFAULT_FIGHTER, FIGHTER_SKINS, fighterSkin, isFighterId } from './fighter-skins'

describe('fighter skins', () => {
  test('there are 8, in the order shown, with different ids', () => {
    expect(FIGHTER_SKINS.map((skin) => skin.emoji)).toEqual(['✈️', '🚀', '🛸', '🛩️', '🚁', '🐉', '🦅', '🐟'])
    expect(new Set(FIGHTER_SKINS.map((skin) => skin.id)).size).toBe(8)
  })

  test('the default is the airplane', () => {
    expect(fighterSkin(DEFAULT_FIGHTER)).toEqual({ id: 'airplane', emoji: '✈️', nameKey: 'fighterAirplane' })
  })

  test.each([['rocket', true], ['submarine', false], [1, false], [undefined, false]] as const)('%j is an id: %s', (value, expected) => {
    expect(isFighterId(value)).toBe(expected)
  })
})
