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
    expect(seen).toEqual([{ width: 800, height: 600, step: 1 }, { width: 800, height: 600, step: 1 }])
  })
})

describe('speed on different screens', () => {
  /**
   * Run a loop whose frames come at the given times
   * @param times Time of each frame, in milliseconds
   * @returns The steps an actor was given, without the one when it was added
   */
  function stepsAt (times: number[]): number[] {
    let next: FrameRequestCallback = () => {}
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      next = callback
      return 1
    })
    const loop = new GameLoop(new Scheduler())
    const steps: number[] = []
    loop.add({
      update (frame) {
        steps.push(frame.step)
        return true
      },
      remove () {}
    })
    steps.length = 0
    loop.start()
    times.forEach((time) => next(time))
    vi.unstubAllGlobals()
    return steps
  }

  const sum = (steps: number[]) => steps.reduce((total, step) => total + step, 0)

  test.each([30, 45, 60, 65, 75, 120, 144, 240])('at %i frames a second, one second moves as much as 60 frames at 60Hz', (rate) => {
    // The first frame has no frame before it and always moves 1
    const times = Array.from({ length: rate + 1 }, (_, i) => 5000 + i * 1000 / rate)
    const steps = stepsAt(times)
    // Up to a tenth of a frame may still be waiting for the next frame
    expect(Math.abs(sum(steps) - 1 - 60)).toBeLessThanOrEqual(0.1 + 1e-6)
    expect(Math.max(...steps)).toBeLessThanOrEqual(1)
  })

  test('frames that come very unevenly do not change the speed', () => {
    const times = [0]
    for (let i = 0; i < 300; i++) times.push(times.at(-1)! + [18, 3, 4, 17.8, 2][i % 5]!)
    expect(Math.abs(sum(stepsAt(times)) - 1 - times.at(-1)! * 60 / 1000)).toBeLessThanOrEqual(0.1 + 1e-6)
  })

  test('at 60Hz, frames that come a little early or late move exactly 1', () => {
    expect(stepsAt([100, 116, 133.4, 149.2, 166.7])).toEqual([1, 1, 1, 1, 1])
  })

  test('at 30 frames a second, actors move twice instead of twice as far', () => {
    expect(stepsAt([100, 133.3, 166.7])).toEqual([1, 1, 1, 1, 1])
  })

  test('after the page froze for a second, actors move no more than 2 frames', () => {
    expect(sum(stepsAt([100, 1100]))).toBe(1 + 2)
  })

  test('an actor that finishes in the first half of a frame is not moved again', () => {
    let next: FrameRequestCallback = () => {}
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      next = callback
      return 1
    })
    const loop = new GameLoop(new Scheduler())
    const a = actor(3)
    loop.add(a)
    loop.start()
    next(100)
    next(133.3)
    vi.unstubAllGlobals()
    expect(a.updates).toBe(3)
    expect(a.removed).toBe(true)
  })
})
