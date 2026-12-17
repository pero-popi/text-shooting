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
const gauge = (bar: ControlBar) => bar.root.querySelector<HTMLElement>('.fill')!

describe('ControlBar', () => {
  test('is placed on the page as one element, with its contents in a closed shadow root', () => {
    const bar = new ControlBar()
    bar.create()
    const hosts = document.querySelectorAll(CONTROL_BAR_TAG)
    expect(hosts).toHaveLength(1)
    expect(hosts[0]!.shadowRoot).toBeNull()
    expect(hosts[0]!.childNodes).toHaveLength(0)
    expect(bar.root.querySelectorAll('button')).toHaveLength(12)
  })

  test('has Reset, sound and End buttons with an icon and text, and no Start button', () => {
    const bar = new ControlBar()
    const names = Array.from(bar.root.querySelectorAll<HTMLButtonElement>('.buttons button'), (button) => button.dataset.name)
    expect(names).toEqual(['reset', 'sound', 'end'])
    expect([bar.resetButton, bar.soundButton, bar.endButton].map((button) => button.textContent)).toEqual(['リセット', '音 OFF', '終了'])
    for (const button of [bar.resetButton, bar.soundButton, bar.endButton]) {
      expect(button.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
    }
    expect(bar.root.querySelector('[data-name="start"]')).toBeNull()
    expect('startButton' in bar).toBe(false)
  })

  test('in English, the buttons are Reset, Sound off and End', () => {
    useLanguage('en')
    const bar = new ControlBar()
    expect([bar.resetButton, bar.soundButton, bar.endButton].map((button) => button.textContent)).toEqual(['Reset', 'Sound off', 'End'])
    bar.renderSound(true)
    expect(bar.soundButton.textContent).toBe('Sound on')
    expect(bar.soundButton.title).toBe('Sound on/off')
    bar.render(createInitialState())
    expect(text(bar, '.hint')).toBe('Press Start game in the middle of the screen.')
    expect(text(bar, '.life .label')).toBe('Life')
  })

  test('has its styles inside the shadow root', () => {
    const bar = new ControlBar()
    const styled = bar.root.adoptedStyleSheets.length > 0 || bar.root.querySelector('style') !== null
    expect(styled).toBe(true)
  })

  test('shows score, a life gauge with a count, and one 💥 per bomb', () => {
    const bar = new ControlBar()
    bar.render({ ...playing, score: 1234, life: 7, bombs: 2 })
    expect(text(bar, '.score')).toBe('SCORE1,234')
    expect(gauge(bar).style.width).toBe('70%')
    expect(text(bar, '.count')).toBe('7/10')
    expect(text(bar, '.bombs')).toBe('💥💥')
  })

  test('shows the starting values: score 0, 10/10 lives, 3 bombs', () => {
    const bar = new ControlBar()
    bar.render(playing)
    expect(text(bar, '.score span')).toBe('0')
    expect(gauge(bar).style.width).toBe('100%')
    expect(text(bar, '.count')).toBe('10/10')
    expect(text(bar, '.bombs')).toBe('💥💥💥')
  })

  test.each([[10, false], [4, false], [3, true], [1, true], [0, true]])('with %i lives, the gauge is red: %s', (life, low) => {
    const bar = new ControlBar()
    bar.render({ ...playing, life })
    expect(gauge(bar).classList.contains('is-low')).toBe(low)
    expect(text(bar, '.count')).toBe(`${life}/10`)
  })

  test('with no bombs, shows なし', () => {
    const bar = new ControlBar()
    bar.render({ ...playing, bombs: 0 })
    expect(text(bar, '.bombs')).toBe('なし')
  })

  test.each<[GameState['phase'], string | null]>([
    ['idle', '画面中央の［ゲーム開始］で始まります。'],
    ['playing', null],
    ['gameover', 'もう一度遊ぶには［リセット］を押します。']
  ])('while %s, the hint is %s', (phase, hint) => {
    const bar = new ControlBar()
    bar.render({ ...idle, phase })
    const node = bar.root.querySelector<HTMLElement>('.hint')!
    expect(node.hidden).toBe(hint === null)
    if (hint !== null) {
      expect(node.textContent).toBe(hint)
    }
  })

  test('stops updating very large scores', () => {
    const bar = new ControlBar()
    bar.render({ ...playing, score: 5 })
    bar.render({ ...playing, score: 99999999999 })
    expect(text(bar, '.score span')).toBe('5')
  })

  test.each<[GameState['phase'], boolean]>([
    ['idle', true],
    ['playing', false],
    ['gameover', false]
  ])('while %s, Reset disabled: %s', (phase, resetDisabled) => {
    const bar = new ControlBar()
    bar.render({ ...idle, phase })
    expect(bar.resetButton.disabled).toBe(resetDisabled)
    expect(bar.endButton.disabled).toBe(false)
    expect(bar.soundButton.disabled).toBe(false)
  })

  test('the sound button shows 音 OFF at first, and follows the setting', () => {
    const bar = new ControlBar()
    expect(bar.soundButton.dataset.name).toBe('sound')
    expect(bar.soundButton.title).toBe('サウンド ON/OFF')
    expect(bar.soundButton.textContent).toBe('音 OFF')
    expect(bar.soundButton.getAttribute('aria-pressed')).toBe('false')
    bar.renderSound(true)
    expect(bar.soundButton.textContent).toBe('音 ON')
    expect(bar.soundButton.getAttribute('aria-pressed')).toBe('true')
    bar.renderSound(false)
    expect(bar.soundButton.textContent).toBe('音 OFF')
    expect(bar.soundButton.getAttribute('aria-pressed')).toBe('false')
  })

  test('rendering the game does not change the sound button', () => {
    const bar = new ControlBar()
    bar.renderSound(true)
    bar.render(playing)
    expect(bar.soundButton.textContent).toBe('音 ON')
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
    expect(bar.pickerButtons[4]!.getAttribute('aria-label')).toBe('ヘリコプター')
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
