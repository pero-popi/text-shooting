import { describe, expect, test } from 'vitest'
import { FIGHTER_SKINS } from '../actors/fighter-skins'
import { FighterPicker } from './fighter-picker'

describe('FighterPicker', () => {
  test('has one named button per fighter, in order', () => {
    const picker = new FighterPicker()
    expect([...picker.node.children]).toEqual(picker.buttons)
    expect(picker.buttons.map((button) => button.dataset.fighter)).toEqual(FIGHTER_SKINS.map((skin) => skin.id))
    expect(picker.buttons.map((button) => button.textContent)).toEqual(FIGHTER_SKINS.map((skin) => skin.emoji))
    expect(picker.buttons[1]!.getAttribute('aria-label')).toBe('ロケット')
    expect(picker.buttons[1]!.title).toBe('ロケット')
  })

  test('marks only the chosen fighter', () => {
    const picker = new FighterPicker()
    const marked = () => picker.buttons.filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.dataset.fighter)
    picker.render('ufo')
    expect(marked()).toEqual(['ufo'])
    picker.render('fish')
    expect(marked()).toEqual(['fish'])
  })
})
