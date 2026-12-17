import { t } from '../i18n'

/**
 * What the popup needs from the browser. main.ts builds this from the
 * extension API; tests replace it.
 */
export type Injector = {
  /** ID of the tab the popup was opened on */
  activeTabId: () => Promise<number | undefined>
  /** Run a function in the page's own world (MAIN) */
  runInPage: (tabId: number, func: () => void) => Promise<void>
  /** Run a script file in the extension's isolated world */
  runFile: (tabId: number, file: '/game.js') => Promise<void>
}

/**
 * WordPress replaces emoji with images, which would break the game's emoji.
 * Runs in the page's own world, so it must not use anything outside itself.
 */
export function disableWordPressEmoji (): void {
  const page = window as Window & { _wpemojiSettings?: unknown, twemoji?: unknown }
  if (page._wpemojiSettings) {
    page.twemoji = null
    page._wpemojiSettings = null
  }
}

/**
 * Load the game into the tab the popup was opened on
 * @param injector What the popup needs from the browser
 * @returns True if the game was loaded
 */
export async function startGameInTab (injector: Injector): Promise<boolean> {
  try {
    const tabId = await injector.activeTabId()
    if (tabId === undefined) {
      return false
    }
    await injector.runInPage(tabId, disableWordPressEmoji)
    await injector.runFile(tabId, '/game.js')
    return true
  } catch {
    // Pages such as chrome:// and the Chrome Web Store do not allow scripts
    return false
  }
}

/**
 * Connect the popup's Play on this page button
 * @param root Popup document
 * @param injector What the popup needs from the browser
 * @param close Closes the popup
 */
export function setupPopup (root: Document, injector: Injector, close: () => void): void {
  const button = root.querySelector<HTMLButtonElement>('#start')
  const message = root.querySelector<HTMLElement>('#message')
  if (!button || !message) {
    return
  }
  button.addEventListener('click', async () => {
    button.disabled = true
    if (await startGameInTab(injector)) {
      close()
      return
    }
    // The page will not allow it however often it is pressed
    message.textContent = t('cannotPlay')
    message.hidden = false
  })
  button.focus()
}
