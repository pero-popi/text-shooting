import { describe, expect, test } from 'vitest'
import { intersects, type Rect } from '../core/rect'
import { TargetSnapshot } from './target-snapshot'

/**
 * Small random number generator, so failures can be reproduced
 */
function random (seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

const box = (left: number, top: number, width: number, height: number): Rect =>
  ({ left, top, right: left + width, bottom: top + height })

/**
 * Create targets at the given places
 */
function targets (rects: Rect[]): { nodes: HTMLElement[], rects: Map<HTMLElement, Rect> } {
  const nodes = rects.map(() => document.body.appendChild(document.createElement('ts-char')))
  return { nodes, rects: new Map(nodes.map((node, i) => [node, rects[i]!])) }
}

/**
 * The way v1.1.0 finds the target: the first one in the list that is not
 * destroyed and overlaps the shot
 */
function bruteForce (nodes: HTMLElement[], rects: Map<HTMLElement, Rect>, shot: Rect): HTMLElement | undefined {
  return nodes.find((node) => !node.classList.contains('ts-hide') && intersects(shot, rects.get(node)!))
}

describe('TargetSnapshot', () => {
  test('finds the same target as checking every target in order, for random layouts', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const next = random(seed)
      const layout = Array.from({ length: 400 }, () =>
        box(next() * 1300 - 100, next() * 900 - 100, 4 + next() * 30, 4 + next() * 30))
      const { nodes, rects } = targets(layout)
      nodes.forEach((node) => {
        if (next() < 0.3) node.classList.add('ts-hide')
      })
      const snapshot = new TargetSnapshot(nodes, (node) => rects.get(node)!)
      for (let i = 0; i < 300; i++) {
        // Shots are often 0px high, like the real ones
        const shot = box(next() * 1300 - 100, next() * 900 - 100, next() * 20, next() < 0.5 ? 0 : next() * 20)
        expect(snapshot.hit(shot)).toBe(bruteForce(nodes, rects, shot))
      }
    }
  })

  test('when a shot overlaps several targets, the first one in the list is hit', () => {
    const { nodes, rects } = targets([box(100, 100, 10, 10), box(0, 0, 200, 200), box(105, 105, 10, 10)])
    const snapshot = new TargetSnapshot(nodes, (node) => rects.get(node)!)
    expect(snapshot.hit(box(106, 106, 2, 2))).toBe(nodes[0])
    nodes[0]!.classList.add('ts-hide')
    expect(snapshot.hit(box(106, 106, 2, 2))).toBe(nodes[1])
  })

  test('targets that only touch the shot are not hit', () => {
    const { nodes, rects } = targets([box(64, 64, 10, 10)])
    const snapshot = new TargetSnapshot(nodes, (node) => rects.get(node)!)
    expect(snapshot.hit(box(54, 64, 10, 10))).toBeUndefined()
    expect(snapshot.hit(box(55, 64, 10, 10))).toBe(nodes[0])
  })

  test('keeps the positions from when it was taken', () => {
    const { nodes, rects } = targets([box(10, 10, 10, 10)])
    const snapshot = new TargetSnapshot(nodes, (node) => rects.get(node)!)
    rects.set(nodes[0]!, box(500, 500, 10, 10))
    expect(snapshot.hit(box(12, 12, 2, 2))).toBe(nodes[0])
    expect(snapshot.hit(box(502, 502, 2, 2))).toBeUndefined()
  })

  test('characters the page has removed are not hit', () => {
    const { nodes, rects } = targets([box(0, 0, 20, 20), box(0, 0, 20, 20)])
    const snapshot = new TargetSnapshot(nodes, (node) => rects.get(node)!)
    nodes[0]!.remove()
    expect(snapshot.hit(box(5, 5, 2, 2))).toBe(nodes[1])
  })

  test('measures each target once', () => {
    const { nodes, rects } = targets([box(0, 0, 5, 5), box(10, 10, 5, 5)])
    let reads = 0
    const snapshot = new TargetSnapshot(nodes, (node) => {
      reads++
      return rects.get(node)!
    })
    for (let i = 0; i < 50; i++) snapshot.hit(box(i, i, 3, 0))
    expect(reads).toBe(2)
    expect(snapshot.size).toBe(2)
  })
})
