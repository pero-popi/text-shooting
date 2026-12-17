import Game from '../scripts/game/game'

declare global {
  interface Window {
    _wpemojiSettings?: unknown
    twemoji?: unknown
  }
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
 * Create the game and connect it to the page: Shift+S / Shift+R,
 * scrolling and URL changes
 */
function setup (): void {
  // WordPress replaces emoji with images, which would break the game's emoji
  if (window._wpemojiSettings) {
    window.twemoji = null
    window._wpemojiSettings = null
  }
  let url = location.href
  let wheelTimer: ReturnType<typeof setTimeout> | undefined
  const game = new Game({
    onStart: () => {
      url = location.href
    }
  })
  const page = game.page

  page.addEventListener(document, 'keydown', (event) => {
    if (event.shiftKey) {
      if (event.code === 'KeyS') {
        game.start()
      } else if (event.code === 'KeyR') {
        game.reset()
      }
    }
  })
  page.addEventListener(document, 'wheel', () => {
    page.clearTimeout(wheelTimer)
    wheelTimer = page.setTimeout(() => game.refreshTargets(), WHEEL_DELAY)
  })
  page.setInterval(() => {
    if (game.state.phase !== 'idle' && url !== location.href) {
      game.reset()
    }
  }, URL_CHECK_INTERVAL)
}

export default defineUnlistedScript(() => {
  window.addEventListener('load', setup)
})
