/**
 * Axis-aligned rectangle in viewport coordinates
 */
export type Rect = {
  top: number
  left: number
  right: number
  bottom: number
}

/**
 * The box of an element that is not displayed
 */
export const EMPTY_RECT: Rect = Object.freeze({ top: 0, left: 0, right: 0, bottom: 0 })

/**
 * Convert a DOMRect into a Rect
 * @param rect Bounding client rect
 * @returns Rect
 */
export function toRect (rect: DOMRect): Rect {
  return {
    top: rect.top,
    left: rect.left,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height
  }
}

/**
 * Get the Rect of an element
 * @param element Element
 * @returns Rect
 */
export function rectOf (element: Element): Rect {
  return toRect(element.getBoundingClientRect())
}

/**
 * Whether two rectangles overlap. Rectangles that only touch do not overlap.
 * @param a Rect
 * @param b Rect
 * @returns True if a and b overlap
 */
export function intersects (a: Rect, b: Rect): boolean {
  return a.left < b.right && a.top < b.bottom && a.right > b.left && a.bottom > b.top
}
