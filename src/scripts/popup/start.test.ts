import { afterEach, describe, expect, test, vi } from 'vitest'
import { useLanguage } from '../../test/setup-i18n'
import { disableWordPressEmoji, setupPopup, startGameInTab, type Injector } from './start'

afterEach(() => {
  document.body.innerHTML = ''
})

/**
 * Injector that records what it was asked to do
 */
function injector (overrides: Partial<Injector> = {}): Injector & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    activeTabId: async () => 7,
    runInPage: async (tabId, func) => {
      calls.push(`page:${tabId}:${func.name}`)
    },
    runFile: async (tabId, file) => {
      calls.push(`file:${tabId}:${file}`)
    },
    ...overrides
  }
}

/**
 * Place the popup's elements
 */
function popup (): { button: HTMLButtonElement, message: HTMLElement } {
  document.body.innerHTML = '<button id="start">開始</button><p id="message" hidden></p>'
  return {
    button: document.querySelector('button')!,
    message: document.querySelector('#message')!
  }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('startGameInTab', () => {
  test('runs the emoji fix in the page, then the game, in the active tab', async () => {
    const api = injector()
    expect(await startGameInTab(api)).toBe(true)
    expect(api.calls).toEqual(['page:7:disableWordPressEmoji', 'file:7:/game.js'])
  })

  test('fails when the page does not allow scripts', async () => {
    const api = injector({
      runInPage: async () => {
        throw new Error('Cannot access a chrome:// URL')
      }
    })
    expect(await startGameInTab(api)).toBe(false)
    expect(api.calls).toEqual([])
  })

  test('fails when there is no active tab', async () => {
    expect(await startGameInTab(injector({ activeTabId: async () => undefined }))).toBe(false)
  })
})

describe('setupPopup', () => {
  test('the Start button has focus, so Enter starts the game', () => {
    const { button } = popup()
    setupPopup(document, injector(), () => {})
    expect(document.activeElement).toBe(button)
  })

  test('starting closes the popup', async () => {
    const { button, message } = popup()
    const close = vi.fn()
    setupPopup(document, injector(), close)
    button.click()
    await settle()
    expect(close).toHaveBeenCalledTimes(1)
    expect(message.hidden).toBe(true)
  })

  test('on a page that does not allow scripts, the popup stays open, says so and the button cannot be pressed', async () => {
    const { button, message } = popup()
    const close = vi.fn()
    setupPopup(document, injector({
      runFile: async () => {
        throw new Error('Cannot access contents of the page')
      }
    }), close)
    button.click()
    await settle()
    expect(close).not.toHaveBeenCalled()
    expect(message.hidden).toBe(false)
    expect(message.textContent).toBe('このページでは遊べません')
    expect(button.disabled).toBe(true)
  })

  test('in English, it says so in English', async () => {
    useLanguage('en')
    const { button, message } = popup()
    const close = vi.fn()
    setupPopup(document, injector({
      runFile: async () => {
        throw new Error('Cannot access contents of the page')
      }
    }), close)
    button.click()
    await settle()
    expect(close).not.toHaveBeenCalled()
    expect(message.hidden).toBe(false)
    expect(message.textContent).toBe("You can't play on this page")
    expect(button.disabled).toBe(true)
  })
})

describe('disableWordPressEmoji', () => {
  test('removes the WordPress emoji settings when they exist', () => {
    const page = window as Window & { _wpemojiSettings?: unknown, twemoji?: unknown }
    page._wpemojiSettings = {}
    page.twemoji = {}
    disableWordPressEmoji()
    expect(page._wpemojiSettings).toBeNull()
    expect(page.twemoji).toBeNull()
    delete page._wpemojiSettings
    delete page.twemoji
  })
})
