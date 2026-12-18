import { afterEach, describe, expect, test, vi } from 'vitest'
import { EnemyShot } from './enemy-shot'
import type { Rect } from '../core/rect'

/**
 * Make elements behave like in Chrome: a shot's box is its style position
 * and a 10 x 10 size; the enemy character sits at (200, 100)
 */
function chromeLikeLayout () {
  const reads = vi.fn()
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    reads()
    const element = this as HTMLElement
    if (element.localName === 'ts-char') {
      return new DOMRect(200, 100, 16, 20)
    }
    return new DOMRect(parseFloat(element.style.left), parseFloat(element.style.top), 10, 10)
  })
  return reads
}

const frame = { width: 800, height: 600 }
const box = (left: number, top: number, size: number): Rect => ({ left, top, right: left + size, bottom: top + size })

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('EnemyShot', () => {
  test('moves 5px a frame towards where the fighter was, and its box matches the element', () => {
    chromeLikeLayout()
    const enemy = document.createElement('ts-char')
    const shot = new EnemyShot(enemy, () => box(498, 398, 30), () => {})
    const node = document.querySelector<HTMLElement>('ts-enemy-shot')!
    // Starts 2px up and left of the character
    expect(node.style.top).toBe('98px')
    expect(node.style.left).toBe('198px')
    for (let i = 1; i <= 20; i++) {
      shot.update(frame)
      const real = node.getBoundingClientRect()
      expect(shot.rect.top).toBeCloseTo(real.top, 6)
      expect(shot.rect.left).toBeCloseTo(real.left, 6)
      // The fighter was 300px right and 300px down: 45 degrees
      expect(shot.rect.left).toBeCloseTo(198 + i * 5 * Math.SQRT1_2, 6)
    }
  })

  test('reads the layout only when fired', () => {
    const reads = chromeLikeLayout()
    const shot = new EnemyShot(document.createElement('ts-char'), () => box(498, 398, 30), () => {})
    expect(reads).toHaveBeenCalledTimes(2)
    reads.mockClear()
    for (let i = 0; i < 20; i++) shot.update(frame)
    expect(reads).not.toHaveBeenCalled()
  })

  test('hits the fighter and reports it', () => {
    chromeLikeLayout()
    const onHit = vi.fn()
    const shot = new EnemyShot(document.createElement('ts-char'), () => box(240, 98, 30), onHit)
    let frames = 0
    while (shot.update(frame)) frames++
    expect(onHit).toHaveBeenCalledTimes(1)
    // From left 198 at 5px a frame to the right, the 10px shot reaches 240 at 198 + 5 * 7 = 233
    expect(frames + 1).toBe(7)
  })

  test('is not placed when the character is no longer on the page', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const element = this as HTMLElement
      return element.localName === 'ts-char'
        ? new DOMRect(0, 0, 0, 0)
        : new DOMRect(parseFloat(element.style.left), parseFloat(element.style.top), 0, 0)
    })
    const shot = new EnemyShot(document.createElement('ts-char'), () => box(400, 400, 30), () => {})
    expect(shot.update(frame)).toBe(false)
  })
})
