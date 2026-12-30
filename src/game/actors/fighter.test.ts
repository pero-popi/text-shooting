import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Fighter } from './fighter'
import { fighterSkin } from './fighter-skins'
import { Sound, type SoundName } from '../sound'

class SilentSound extends Sound {
  override play (_name: SoundName): void {}
}

/**
 * Make the fighter behave like in Chrome: a 30 x 30 box at its style
 * position; empty when hidden
 */
function chromeLikeLayout () {
  const reads = vi.fn()
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('ts-hide') ? 0 : 30
  })
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('ts-hide') ? 0 : 30
  })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    reads()
    const element = this as HTMLElement
    if (element.classList.contains('ts-hide')) {
      return new DOMRect(0, 0, 0, 0)
    }
    return new DOMRect(parseFloat(element.style.left), parseFloat(element.style.top), 30, 30)
  })
  return reads
}

const move = (x: number, y: number) => document.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: y }))

let fighter: Fighter

beforeEach(() => {
  fighter = new Fighter(new SilentSound(), { fire: () => {}, bomb: () => {} }, 100, 200)
})

afterEach(() => {
  fighter.remove()
  vi.restoreAllMocks()
})

describe('Fighter', () => {
  test('is placed with its center on the mouse, as before', () => {
    chromeLikeLayout()
    fighter.start()
    expect(fighter.node.style.top).toBe('185px')
    expect(fighter.node.style.left).toBe('85px')
    expect(fighter.position).toEqual({ top: 185, left: 85 })
  })

  test('its box matches getBoundingClientRect while following the mouse', () => {
    chromeLikeLayout()
    fighter.start()
    for (const [x, y] of [[300, 120], [12.5, 640], [799, 1]] as const) {
      move(x, y)
      fighter.update()
      const real = fighter.node.getBoundingClientRect()
      const rect = fighter.rect
      expect(rect.left).toBeCloseTo(real.left, 6)
      expect(rect.top).toBeCloseTo(real.top, 6)
      expect(rect.right).toBeCloseTo(real.right, 6)
      expect(rect.bottom).toBeCloseTo(real.bottom, 6)
    }
  })

  test('reads the layout only at start, never while following the mouse', () => {
    const reads = chromeLikeLayout()
    fighter.start()
    expect(reads).toHaveBeenCalledTimes(1)
    reads.mockClear()
    for (let i = 0; i < 10; i++) {
      move(i * 10, i * 5)
      fighter.update()
      expect(fighter.rect.right).toBeGreaterThan(fighter.rect.left)
    }
    expect(reads).not.toHaveBeenCalled()
  })

  test('when hidden, it has no size and an empty box, as in the DOM', () => {
    chromeLikeLayout()
    fighter.start()
    document.dispatchEvent(new MouseEvent('mouseout'))
    fighter.update()
    expect(fighter.size).toEqual({ width: 0, height: 0 })
    expect(fighter.rect).toEqual({ left: 0, top: 0, right: 0, bottom: 0 })
    // Like v1.1.0, a hidden fighter is placed without the size offset
    expect(fighter.node.style.top).toBe('200px')
  })
})

describe('over the game\'s own panels', () => {
  test.each(['ts-bar', 'ts-center'])('hides over <%s>, and comes back over the page', (tag) => {
    chromeLikeLayout()
    fighter.start()
    const panel = document.createElement(tag)
    document.body.appendChild(panel)
    panel.dispatchEvent(new MouseEvent('mousemove', { clientX: 10, clientY: 10, bubbles: true }))
    expect(fighter.hidden).toBe(true)
    move(50, 60)
    expect(fighter.hidden).toBe(false)
    panel.remove()
  })
})

describe('choosing the emoji', () => {
  test('the airplane is used by default, without turning it', () => {
    expect(fighter.node.dataset.emoji).toBe('✈️')
    expect(fighter.node.style.transform).toBe('')
  })

  test('a fighter can be made with another emoji', () => {
    fighter.remove()
    fighter = new Fighter(new SilentSound(), { fire: () => {}, bomb: () => {} }, 100, 200, fighterSkin('ufo'))
    expect(fighter.node.dataset.emoji).toBe('🛸')
  })

  test('changing the emoji while playing changes how it looks, and reads no layout', () => {
    const reads = chromeLikeLayout()
    fighter.start()
    reads.mockClear()
    fighter.setSkin(fighterSkin('helicopter'))
    expect(fighter.node.dataset.emoji).toBe('🚁')
    move(250, 260)
    fighter.update()
    expect(reads).not.toHaveBeenCalled()
    const real = fighter.node.getBoundingClientRect()
    expect(fighter.rect).toEqual({ left: real.left, top: real.top, right: real.right, bottom: real.bottom })
  })
})
