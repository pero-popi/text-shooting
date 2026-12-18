/**
 * Mode of the game's shadow roots. Closed, so pages cannot reach inside;
 * open only in the build for the browser tests (npm run build:e2e), so
 * Playwright can read the score and press the buttons. The build replaces
 * import.meta.env.MODE with a fixed string.
 */
export const SHADOW_MODE: ShadowRootMode = import.meta.env.MODE === 'e2e' ? 'open' : 'closed'

/**
 * Add styles to a shadow root. Constructed style sheets are tried first
 * because a page's Content Security Policy may block <style> elements.
 * @param root Shadow root
 * @param styles CSS text
 */
export function applyShadowStyles (root: ShadowRoot, styles: string): void {
  try {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(styles)
    root.adoptedStyleSheets = [sheet]
  } catch {
    const style = document.createElement('style')
    style.textContent = styles
    root.appendChild(style)
  }
}
