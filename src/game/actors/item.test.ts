import { afterEach, describe, expect, test, vi } from 'vitest'
import { Item } from './item'
import type { Rect } from '../core/rect'

/**
 * Make items behave like in Chrome: 28 x 28, with the box 2px left of the
 * style position
 */
function chromeLikeLayout () {
  const reads = vi.fn()
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(28)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    reads()
    const element = this as HTMLElement
    return new DOMRect(parseFloat(element.style.left) - 2, parseFloat(element.style.top), 28, 28)
  })
  return reads
}

const frame = { width: 300, height: 200 }
const far: Rect = { left: -1000, top: -1000, right: -990, bottom: -990 }

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('Item', () => {
  test('bounces like before, and its box matches the element every frame', () => {
    chromeLikeLayout()
    const item = new Item('life', () => far, () => {})
    const node = document.querySelector<HTMLElement>('ts-item')!
    const positions: string[] = []
    for (let i = 0; i < 400; i++) {
      item.update(frame)
      const real = node.getBoundingClientRect()
      expect(item.rect).toEqual({ left: real.left, top: real.top, right: real.right, bottom: real.bottom })
      positions.push(`${node.style.left},${node.style.top}`)
    }
    // Starts at (100, 50) and moves (2, 1) a frame
    expect(positions[0]).toBe('102px,51px')
    // Bounces off the right edge: x passes 300 - 14 and turns back
    const xs = positions.map((p) => parseFloat(p))
    expect(Math.max(...xs)).toBeLessThanOrEqual(288)
    expect(xs.some((x, i) => i > 0 && x < xs[i - 1]!)).toBe(true)
  })

  test('reads the layout only when it appears', () => {
    const reads = chromeLikeLayout()
    const item = new Item('bomb', () => far, () => {})
    expect(reads).toHaveBeenCalledTimes(1)
    reads.mockClear()
    for (let i = 0; i < 50; i++) item.update(frame)
    expect(reads).not.toHaveBeenCalled()
  })

  test('is picked up when it touches the fighter', () => {
    chromeLikeLayout()
    const onPick = vi.fn()
    const item = new Item('power', () => ({ left: 105, top: 50, right: 135, bottom: 80 }), onPick)
    expect(item.update(frame)).toBe(false)
    expect(onPick).toHaveBeenCalledWith('power')
  })
})
