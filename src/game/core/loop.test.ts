import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { GameLoop, type Actor } from './loop'
import { Scheduler } from './scheduler'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

/**
 * Actor that lives for a number of frames and records what happened
 */
function actor (frames: number, log: string[] = [], name = 'a'): Actor & { updates: number, removed: boolean } {
  return {
    updates: 0,
    removed: false,
    update () {
      this.updates++
      log.push(name)
      return this.updates < frames
    },
    remove () {
      this.removed = true
    }
  }
}

describe('GameLoop', () => {
  test('an added actor moves its first frame immediately', () => {
    const loop = new GameLoop(new Scheduler())
    const a = actor(10)
    loop.add(a)
    expect(a.updates).toBe(1)
    expect(loop.size).toBe(1)
    expect(loop.actors).toEqual([a])
  })

  test('actors are updated once per frame, in the order they were added', () => {
    const loop = new GameLoop(new Scheduler())
    const log: string[] = []
    loop.add(actor(10, log, 'first'))
    loop.add(actor(10, log, 'second'))
    log.length = 0
    loop.start()
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(log).toEqual(['first', 'second', 'first', 'second'])
  })

  test('finished actors are removed', () => {
    const loop = new GameLoop(new Scheduler())
    const a = actor(2)
    loop.add(a)
    loop.start()
    vi.advanceTimersToNextFrame()
    expect(a.removed).toBe(true)
    expect(loop.size).toBe(0)
  })

  test('an actor that finishes on its first frame is removed at once', () => {
    const loop = new GameLoop(new Scheduler())
    const a = actor(1)
    loop.add(a)
    expect(a.removed).toBe(true)
    expect(loop.size).toBe(0)
  })

  test('clear() stops the loop and removes every actor', () => {
    const scheduler = new Scheduler()
    const loop = new GameLoop(scheduler)
    const a = actor(100)
    loop.add(a)
    loop.start()
    vi.advanceTimersToNextFrame()
    loop.clear()
    const updates = a.updates
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    expect(a.updates).toBe(updates)
    expect(a.removed).toBe(true)
    expect(loop.size).toBe(0)
  })

  test('clearing the scheduler stops the loop', () => {
    const scheduler = new Scheduler()
    const loop = new GameLoop(scheduler)
    const a = actor(100)
    loop.add(a)
    loop.start()
    scheduler.clear()
    vi.advanceTimersToNextFrame()
    expect(a.updates).toBe(1)
    expect(scheduler.size).toBe(0)
  })
})

describe('frames', () => {
  test('the viewport is read once per frame and given to every actor', () => {
    const viewport = vi.fn(() => ({ width: 800, height: 600 }))
    const loop = new GameLoop(new Scheduler(), viewport)
    const seen: unknown[] = []
    const watcher = (): Actor => ({
      update (frame) {
        seen.push(frame)
        return true
      },
      remove () {}
    })
    loop.add(watcher())
    loop.add(watcher())
    viewport.mockClear()
    seen.length = 0
    loop.start()
    vi.advanceTimersToNextFrame()
    expect(viewport).toHaveBeenCalledTimes(1)
    expect(seen).toEqual([{ width: 800, height: 600 }, { width: 800, height: 600 }])
  })
})
