import { afterEach, describe, expect, test, vi } from 'vitest'
import { useLanguage } from '../../test/setup-i18n'
import ControlBar, { CONTROL_BAR_TAG } from './control-bar'
import { createInitialState, startGame, type GameState } from './state'

afterEach(() => {
  document.documentElement.querySelectorAll(CONTROL_BAR_TAG).forEach((node) => node.remove())
})

const idle = createInitialState()
const playing = startGame(idle)

const text = (bar: ControlBar, selector: string) => bar.root.querySelector(selector)!.textContent

describe('ControlBar', () => {
  test('is placed on the page as one element, with its contents in a closed shadow root', () => {
    const bar = new ControlBar()
    bar.create()
    const hosts = document.querySelectorAll(CONTROL_BAR_TAG)
    expect(hosts).toHaveLength(1)
    expect(hosts[0]!.shadowRoot).toBeNull()
    expect(hosts[0]!.childNodes).toHaveLength(0)
    expect(bar.root.querySelectorAll('button')).toHaveLength(13)
  })

  test('has Start, Reset and End buttons', () => {
    const bar = new ControlBar()
    expect([bar.startButton, bar.resetButton, bar.endButton].map((button) => button.textContent)).toEqual(['開始', 'リセット', '終了'])
  })

  test('in English, the buttons are Start, Reset and End', () => {
    useLanguage('en')
    const bar = new ControlBar()
    expect([bar.startButton, bar.resetButton, bar.endButton].map((button) => button.textContent)).toEqual(['Start', 'Reset', 'End'])
    expect(bar.soundButton.getAttribute('aria-label')).toBe('Sound')
    expect(bar.soundButton.title).toBe('Sound on/off')
  })

  test('has its styles inside the shadow root', () => {
    const bar = new ControlBar()
    const styled = bar.root.adoptedStyleSheets.length > 0 || bar.root.querySelector('style') !== null
    expect(styled).toBe(true)
  })

  test('shows score, one gauge per life and one 💥 per bomb', () => {
    const bar = new ControlBar()
    bar.render({ ...playing, score: 1234, life: 7, bombs: 2 })
    expect(text(bar, '.score')).toBe('SCORE\u00a0\u00a01,234')
    expect(text(bar, '.life')).toBe('▃▃▃▃▃▃▃')
    expect(text(bar, '.bombs')).toBe('💥💥')
  })

  test('shows the starting values: score 0, 10 lives, 3 bombs', () => {
    const bar = new ControlBar()
    bar.render(playing)
    expect(text(bar, '.score span')).toBe('0')
    expect(text(bar, '.life')).toHaveLength(10)
    expect(text(bar, '.bombs')).toBe('💥💥💥')
  })

  test('stops updating very large scores', () => {
    const bar = new ControlBar()
    bar.render({ ...playing, score: 5 })
    bar.render({ ...playing, score: 99999999999 })
    expect(text(bar, '.score span')).toBe('5')
  })

  test.each<[GameState['phase'], boolean, boolean]>([
    ['idle', false, true],
    ['playing', true, false],
    ['gameover', true, false]
  ])('while %s, Start disabled: %s, Reset disabled: %s', (phase, startDisabled, resetDisabled) => {
    const bar = new ControlBar()
    bar.render({ ...idle, phase })
    expect(bar.startButton.disabled).toBe(startDisabled)
    expect(bar.resetButton.disabled).toBe(resetDisabled)
    expect(bar.endButton.disabled).toBe(false)
    expect(bar.soundButton.disabled).toBe(false)
  })

  test('the sound button shows 🔇 at first, and follows the setting', () => {
    const bar = new ControlBar()
    expect(bar.soundButton.dataset.name).toBe('sound')
    expect(bar.soundButton.getAttribute('aria-label')).toBe('サウンド')
    expect(bar.soundButton.textContent).toBe('🔇')
    expect(bar.soundButton.getAttribute('aria-pressed')).toBe('false')
    bar.renderSound(true)
    expect(bar.soundButton.textContent).toBe('🔊')
    expect(bar.soundButton.getAttribute('aria-pressed')).toBe('true')
    bar.renderSound(false)
    expect(bar.soundButton.textContent).toBe('🔇')
    expect(bar.soundButton.getAttribute('aria-pressed')).toBe('false')
  })

  test('rendering the game does not change the sound button', () => {
    const bar = new ControlBar()
    bar.renderSound(true)
    bar.render(playing)
    expect(bar.soundButton.textContent).toBe('🔊')
  })

  test('the fighter button shows the chosen emoji, and the list is closed at first', () => {
    const bar = new ControlBar()
    expect(bar.fighterButton.dataset.name).toBe('fighter')
    expect(bar.fighterButton.textContent).toBe('✈️')
    expect(bar.fighterButton.getAttribute('aria-label')).toBe('自機')
    expect(bar.fighterButton.title).toBe('自機の絵文字を選ぶ')
    expect(bar.fighterButton.getAttribute('aria-expanded')).toBe('false')
    expect(bar.pickerOpen).toBe(false)
    bar.renderFighter('dragon')
    expect(bar.fighterButton.textContent).toBe('🐉')
  })

  test('the list has the 8 emoji, and marks the chosen one', () => {
    const bar = new ControlBar()
    expect(bar.pickerButtons.map((button) => button.textContent)).toEqual(['✈️', '🚀', '🛸', '🛩️', '🚁', '🐉', '🦅', '🐟'])
    bar.renderFighter('ufo')
    expect(bar.pickerButtons.filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.dataset.fighter)).toEqual(['ufo'])
  })

  test('the list opens and closes', () => {
    const bar = new ControlBar()
    bar.openPicker()
    expect(bar.pickerOpen).toBe(true)
    expect(bar.fighterButton.getAttribute('aria-expanded')).toBe('true')
    bar.closePicker()
    expect(bar.pickerOpen).toBe(false)
    expect(bar.fighterButton.getAttribute('aria-expanded')).toBe('false')
  })

  test('in English, the fighter button is named Ship', () => {
    useLanguage('en')
    const bar = new ControlBar()
    expect(bar.fighterButton.getAttribute('aria-label')).toBe('Ship')
    expect(bar.fighterButton.title).toBe('Choose your ship')
  })

  test('the fighter button and the list can be pressed in every phase', () => {
    const bar = new ControlBar()
    bar.openPicker()
    for (const phase of ['idle', 'playing', 'gameover'] as const) {
      bar.render({ ...idle, phase })
      expect(bar.fighterButton.disabled).toBe(false)
      bar.pickerButtons.forEach((button) => expect(button.disabled).toBe(false))
    }
  })

  test('buttons can be listened to', () => {
    const bar = new ControlBar()
    const onEnd = vi.fn()
    bar.endButton.addEventListener('click', onEnd)
    bar.endButton.click()
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  test('remove() takes the bar off the page', () => {
    const bar = new ControlBar()
    bar.create()
    bar.remove()
    expect(document.querySelector(CONTROL_BAR_TAG)).toBeNull()
  })
})
