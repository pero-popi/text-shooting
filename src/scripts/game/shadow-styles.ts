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
