import { afterEach, describe, expect, test } from 'vitest'
import { useLanguage } from '../../test/setup-i18n'
import CenterScreen, { CENTER_SCREEN_TAG } from './center-screen'

afterEach(() => {
  document.documentElement.querySelectorAll(CENTER_SCREEN_TAG).forEach((node) => node.remove())
})

/**
 * A screen on the page
 */
function created (): CenterScreen {
  const screen = new CenterScreen()
  screen.create()
  return screen
}

const panel = (screen: CenterScreen, name: 'start' | 'over') => screen.root.querySelector<HTMLElement>(`.${name}`)!
const text = (screen: CenterScreen, selector: string) => screen.root.querySelector(selector)!.textContent

describe('CenterScreen', () => {
  test('is placed on the page as one element, with its contents in a closed shadow root and its own styles', () => {
    const screen = created()
    const hosts = document.querySelectorAll(CENTER_SCREEN_TAG)
    expect(hosts).toHaveLength(1)
    expect(hosts[0]!.shadowRoot).toBeNull()
    expect(hosts[0]!.childNodes).toHaveLength(0)
    expect(screen.root.adoptedStyleSheets.length > 0 || screen.root.querySelector('style') !== null).toBe(true)
  })

  test('shows nothing until asked', () => {
    const screen = created()
    expect(screen.mode).toBe('hidden')
    expect(screen.host.dataset.mode).toBe('hidden')
    expect(panel(screen, 'start').hidden).toBe(true)
    expect(panel(screen, 'over').hidden).toBe(true)
  })

  describe('start screen', () => {
    test('shows the name, the tagline, Start game and the keys, and moves the focus to Start game', () => {
      const screen = created()
      screen.showStart(false)
      expect(screen.mode).toBe('start')
      expect(screen.host.dataset.mode).toBe('start')
      expect(panel(screen, 'start').hidden).toBe(false)
      expect(panel(screen, 'over').hidden).toBe(true)
      expect(text(screen, '.title')).toBe('TEXT SHOOTING')
      expect(text(screen, '.start .tagline')).toBe('このページの文字が敵になります')
      expect(screen.startButton.textContent).toBe('ゲーム開始Enter')
      expect(text(screen, '.keys')).toBe('Z ショットX ボムマウスで移動')
      expect(screen.root.activeElement).toBe(screen.startButton)
    })

    test('shows the list of emoji only when asked', () => {
      const screen = created()
      screen.showStart(false)
      expect(screen.choosing).toBe(false)
      screen.showStart(true)
      expect(screen.choosing).toBe(true)
      expect(text(screen, '.choose-title')).toBe('自機を選んでください')
      expect(text(screen, '.choose .note')).toBe('あとからコントロールバーで選び直せます。')
      screen.setChoosing(false)
      expect(screen.choosing).toBe(false)
    })

    test('the list has the 8 emoji with their names, and marks the chosen one', () => {
      const screen = created()
      expect(screen.pickerButtons.map((button) => button.textContent)).toEqual(['✈️', '🚀', '🛸', '🛩️', '🚁', '🐉', '🦅', '🐟'])
      expect(screen.pickerButtons.map((button) => button.getAttribute('aria-label'))).toEqual(['飛行機', 'ロケット', 'UFO', '小型機', 'ヘリコプター', 'ドラゴン', 'ワシ', '魚'])
      screen.renderFighter('dragon')
      expect(screen.pickerButtons.filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.dataset.fighter)).toEqual(['dragon'])
    })
  })

  describe('game over panel', () => {
    test('shows GAME OVER, the final score with separators and Play again, and moves the focus to Play again', () => {
      const screen = created()
      screen.showStart(false)
      screen.showGameOver(3902)
      expect(screen.mode).toBe('gameover')
      expect(panel(screen, 'start').hidden).toBe(true)
      expect(panel(screen, 'over').hidden).toBe(false)
      expect(text(screen, '.over-title')).toBe('GAME OVER')
      expect(text(screen, '.over .tagline')).toBe('自機のライフがなくなりました')
      expect(text(screen, '.score-label')).toBe('SCORE')
      expect(text(screen, '.score')).toBe('3,902')
      expect(text(screen, '.destroyed')).toBe('文字を破壊しました')
      expect(screen.againButton.textContent).toBe('もう一度遊ぶEnter')
      expect(text(screen, '.over .note')).toBe('ページの文字を元に戻して、開始画面に戻ります。')
      expect(screen.root.activeElement).toBe(screen.againButton)
    })

    test('hide() hides it', () => {
      const screen = created()
      screen.showGameOver(1)
      screen.hide()
      expect(screen.mode).toBe('hidden')
      expect(panel(screen, 'over').hidden).toBe(true)
    })
  })

  test('in English', () => {
    useLanguage('en')
    const screen = created()
    screen.showStart(true)
    expect(text(screen, '.start .tagline')).toBe('The text on this page becomes your enemy')
    expect(screen.startButton.textContent).toBe('Start gameEnter')
    expect(text(screen, '.keys')).toBe('Z ShotX BombMove with the mouse')
    expect(screen.pickerButtons[3]!.getAttribute('aria-label')).toBe('Small plane')
    screen.showGameOver(12)
    expect(text(screen, '.over-title')).toBe('GAME OVER')
    expect(text(screen, '.score-label')).toBe('SCORE')
    expect(screen.againButton.textContent).toBe('Play againEnter')
  })

  test('the veil lets the page be used; only the panel takes the mouse', async () => {
    const { readFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const css = readFileSync(resolve(__dirname, 'center-screen.css'), 'utf8')
    expect(css).toMatch(/:host \{[^}]*pointer-events: none;/)
    expect(css).toMatch(/\.panel \{[^}]*pointer-events: auto;/)
  })
})
