import { describe, expect, test } from 'vitest'
import { circleIntersects, intersects, toRect, type Rect } from './rect'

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

describe('circleIntersects', () => {
  // A circle of radius 10 centred on (10, 10), and a 10px square
  const circle = box(0, 0, 20)

  test('a rectangle over the circle overlaps it', () => {
    expect(circleIntersects(circle, box(15, 5))).toBe(true)
    expect(circleIntersects(circle, box(5, 5))).toBe(true)
  })

  test('a rectangle in the corner of the box, outside the circle, does not', () => {
    // The nearest point (18, 18) is 8 * sqrt(2) = 11.3 from the centre
    expect(circleIntersects(circle, box(18, 18))).toBe(false)
  })

  test('a rectangle that reaches into the circle from the corner does', () => {
    // The nearest point (16, 16) is 8.5 from the centre
    expect(circleIntersects(circle, box(16, 16))).toBe(true)
  })

  test('a rectangle that only touches the circle does not', () => {
    expect(circleIntersects(circle, box(20, 5))).toBe(false)
  })

  test('a rectangle around the whole circle overlaps it', () => {
    expect(circleIntersects(circle, box(-10, -10, 100))).toBe(true)
  })
})
