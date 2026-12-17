import type messages from '../public/_locales/en/messages.json'

/**
 * Key of a text in src/public/_locales/<language>/messages.json
 */
export type MessageKey = keyof typeof messages

/**
 * Text in the browser's display language (Japanese, or English otherwise).
 * Falls back to the key, so a missing text shows up instead of vanishing.
 * @param key Key of the text
 * @returns Text
 */
export function t (key: MessageKey): string {
  return browser.i18n.getMessage(key) || key
}

/**
 * The browser's display language, for <html lang>
 * @returns Language tag such as "ja" or "en-US"
 */
export function uiLanguage (): string {
  return browser.i18n.getUILanguage()
}
