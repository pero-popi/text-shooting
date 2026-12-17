import { t, uiLanguage, type MessageKey } from '../i18n'

/**
 * Fill every element that has a data-i18n attribute with the text it
 * names, in the browser's display language, and set <html lang> to match.
 * Texts are put in as text, never as HTML.
 * @param root Document of the popup
 */
export function localize (root: Document): void {
  root.documentElement.lang = uiLanguage()
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n as MessageKey)
  })
}
