import { describe, expect, test } from 'vitest'
import { intersects, toRect, type Rect } from './rect'

const box = (left: number, top: number, size = 10): Rect => ({ left, top, right: left + size, bottom: top + size })

describe('intersects', () => {
  test('overlapping rectangles intersect', () => {
    expect(intersects(box(0, 0), box(5, 5))).toBe(true)
  })

  test('a rectangle inside another intersects', () => {
    expect(intersects(box(0, 0, 100), box(10, 10))).toBe(true)
  })

  test('separate rectangles do not intersect', () => {
    expect(intersects(box(0, 0), box(20, 0))).toBe(false)
    expect(intersects(box(0, 0), box(0, 20))).toBe(false)
  })

  test('rectangles that only touch do not intersect', () => {
    expect(intersects(box(0, 0), box(10, 0))).toBe(false)
    expect(intersects(box(0, 0), box(0, 10))).toBe(false)
  })

  test('empty rectangles never intersect', () => {
    expect(intersects(box(0, 0, 0), box(0, 0, 0))).toBe(false)
  })
})

describe('toRect', () => {
  test('converts width and height into right and bottom', () => {
    expect(toRect(new DOMRect(5, 10, 20, 30))).toEqual({ left: 5, top: 10, right: 25, bottom: 40 })
  })
})
