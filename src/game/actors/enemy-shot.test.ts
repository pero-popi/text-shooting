import { afterEach, describe, expect, test, vi } from 'vitest'
import { EnemyShot } from './enemy-shot'
import type { Rect } from '../core/rect'

/**
 * Make elements behave like in Chrome: a shot's box is as large as its font
 * (in Chrome, 0.43 of it) and sits 1px right of and 3px above its style
 * position (0 in Chrome; any offset must still work); the enemy character's
 * box is 16 x 20 at (200, 100)
 */
function chromeLikeLayout () {
  const reads = vi.fn()
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    reads()
    const element = this as HTMLElement
    if (element.localName === 'ts-char') {
      return new DOMRect(200, 100, 16, 20)
    }
    const size = parseFloat(element.style.fontSize)
    return new DOMRect(parseFloat(element.style.left) + 1, parseFloat(element.style.top) - 3, size, size)
  })
  return reads
}

/**
 * An enemy character on the page with the given font size
 */
function enemy (fontSize = '16px'): HTMLElement {
  const node = document.createElement('ts-char')
  node.style.fontSize = fontSize
  document.body.appendChild(node)
  return node
}

const frame = { width: 800, height: 600, step: 1 }
const box = (left: number, top: number, size: number): Rect => ({ left, top, right: left + size, bottom: top + size })

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('EnemyShot', () => {
  test('moves 5px a frame towards where the fighter was, and its box matches the element', () => {
    chromeLikeLayout()
    const shot = new EnemyShot(enemy(), () => box(498, 400, 30), () => {})
    const node = document.querySelector<HTMLElement>('ts-enemy-shot')!
    // The 20px box starts with its centre on the character's centre (208, 110)
    expect(shot.rect).toEqual(box(198, 100, 20))
    for (let i = 1; i <= 20; i++) {
      shot.update(frame)
      const real = node.getBoundingClientRect()
      expect(shot.rect.top).toBeCloseTo(real.top, 6)
      expect(shot.rect.left).toBeCloseTo(real.left, 6)
      // The fighter was 300px right and 300px down: 45 degrees
      expect(shot.rect.left).toBeCloseTo(198 + i * 5 * Math.SQRT1_2, 6)
    }
  })

  test('moves in proportion to the step', () => {
    chromeLikeLayout()
    const shot = new EnemyShot(enemy(), () => box(498, 400, 30), () => {})
    shot.update({ ...frame, step: 0.5 })
    shot.update({ ...frame, step: 0.5 })
    expect(shot.rect.left).toBeCloseTo(198 + 5 * Math.SQRT1_2, 6)
  })

  test.each([['16px', 20], ['20px', 20], ['48px', 48]])('a character of %s fires a %ipx shot from its centre', (fontSize, size) => {
    chromeLikeLayout()
    const shot = new EnemyShot(enemy(fontSize), () => box(498, 398, 30), () => {})
    const node = document.querySelector<HTMLElement>('ts-enemy-shot')!
    expect(node.style.fontSize).toBe(`${size}px`)
    const real = node.getBoundingClientRect()
    expect(shot.rect).toEqual({ left: real.left, top: real.top, right: real.right, bottom: real.bottom })
    expect((shot.rect.left + shot.rect.right) / 2).toBe(208)
    expect((shot.rect.top + shot.rect.bottom) / 2).toBe(110)
  })

  test('reads the layout only when fired', () => {
    const reads = chromeLikeLayout()
    const shot = new EnemyShot(enemy(), () => box(498, 398, 30), () => {})
    expect(reads).toHaveBeenCalledTimes(2)
    reads.mockClear()
    for (let i = 0; i < 20; i++) shot.update(frame)
    expect(reads).not.toHaveBeenCalled()
  })

  test('hits the fighter and reports it', () => {
    chromeLikeLayout()
    const onHit = vi.fn()
    const shot = new EnemyShot(enemy(), () => box(240, 100, 30), onHit)
    let frames = 0
    while (shot.update(frame)) frames++
    expect(onHit).toHaveBeenCalledTimes(1)
    // From left 198 at 5px a frame to the right, the 20px shot reaches 240 at 198 + 5 * 5 + 20 = 243
    expect(frames + 1).toBe(5)
  })

  test('is not placed when the character is no longer on the page', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const element = this as HTMLElement
      return element.localName === 'ts-char'
        ? new DOMRect(0, 0, 0, 0)
        : new DOMRect(parseFloat(element.style.left), parseFloat(element.style.top), 20, 20)
    })
    const shot = new EnemyShot(enemy(), () => box(400, 400, 30), () => {})
    expect(shot.update(frame)).toBe(false)
  })

  test('a large shot hits where its round dot is, not the corners of its box', () => {
    chromeLikeLayout()
    const onHit = vi.fn()
    // Aimed straight up, then the fighter is checked against the shot
    let fighter = box(184, -1000, 30)
    const shot = new EnemyShot(enemy('48px'), () => fighter, onHit)
    expect(shot.rect).toEqual(box(184, 86, 48))
    // After one frame the dot is a circle of radius 24 centred on (208, 105).
    // A fighter at (228, 125) is in the box's corner, 28 from the centre.
    fighter = box(228, 125, 30)
    expect(shot.update(frame)).toBe(true)
    expect(onHit).not.toHaveBeenCalled()
    // One frame later the centre is (208, 100); (222, 119) is 23.6 from it: inside the dot
    fighter = box(222, 119, 30)
    expect(shot.update(frame)).toBe(false)
    expect(onHit).toHaveBeenCalledTimes(1)
  })
})
