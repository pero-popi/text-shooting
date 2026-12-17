import { beforeEach } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import en from '../public/_locales/en/messages.json'
import ja from '../public/_locales/ja/messages.json'

/**
 * The fake browser used in tests has no i18n, so give it the real texts.
 * Tests run in Japanese unless they switch with useLanguage('en').
 */
const MESSAGES: Record<string, Record<string, { message: string }>> = { ja, en }

let language = 'ja'

/**
 * Switch the display language for the current test
 * @param next 'ja' or 'en'
 */
export function useLanguage (next: 'ja' | 'en'): void {
  language = next
}

beforeEach(() => {
  language = 'ja'
  // fakeBrowser.reset() in tests keeps these, since they are plain properties
  Object.assign(fakeBrowser.i18n, {
    getMessage: (key: string) => MESSAGES[language]![key]?.message ?? '',
    getUILanguage: () => language
  })
})
