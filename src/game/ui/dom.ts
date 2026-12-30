/**
 * Create an element with a class
 * @param tag Tag name
 * @param className Class name
 * @returns Element
 */
export function element (tag: 'div' | 'p' | 'section', className: string): HTMLElement {
  const node = document.createElement(tag)
  node.className = className
  return node
}

/**
 * Create a <span> with text
 * @param text Text
 * @returns Element
 */
export function textElement (text: string): HTMLElement {
  const node = document.createElement('span')
  node.textContent = text
  return node
}

/**
 * Create a button
 * @param name Name used by tests and styles
 * @param label Text, if any
 * @returns Button
 */
export function buttonElement (name: string, label = ''): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.dataset.name = name
  return button
}
