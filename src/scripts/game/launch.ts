import Game, { type GameOptions } from './game'
import { loadFighter, loadSoundEnabled } from './settings'

declare global {
  // Set while a game is running in this tab (in the extension's isolated world)
  var textShootingRunning: boolean | undefined
}

/**
 * Time to wait after scrolling before updating the targets, in milliseconds
 */
const WHEEL_DELAY = 300

/**
 * How often to check whether the URL changed, in milliseconds
 */
const URL_CHECK_INTERVAL = 1000

/**
 * Load the game into this tab: place the style sheet, create the game and
 * connect it to scrolling and URL changes. Does nothing if a game is
 * already running here. The End button removes everything again.
 * @param options Parts that tests replace
 * @returns The game, or undefined if one was already running
 */
export function launch (options: Omit<GameOptions, 'onStart' | 'onEnd'> = {}): Game | undefined {
  if (globalThis.textShootingRunning) {
    return undefined
  }
  globalThis.textShootingRunning = true

  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = browser.runtime.getURL('/style.css')
  document.head.appendChild(link)

  let url = location.href
  let wheelTimer: ReturnType<typeof setTimeout> | undefined
  const game = new Game({
    soundEnabled: loadSoundEnabled(),
    fighter: loadFighter(),
    ...options,
    onStart: () => {
      url = location.href
    },
    onEnd: () => {
      link.remove()
      globalThis.textShootingRunning = false
    }
  })
  const page = game.page

  page.addEventListener(document, 'wheel', () => {
    page.clearTimeout(wheelTimer)
    wheelTimer = page.setTimeout(() => game.refreshTargets(), WHEEL_DELAY)
  })
  page.setInterval(() => {
    if (game.state.phase !== 'idle' && url !== location.href) {
      game.reset()
    }
  }, URL_CHECK_INTERVAL)
  return game
}
