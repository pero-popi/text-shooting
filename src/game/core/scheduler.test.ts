import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Scheduler } from './scheduler'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Scheduler', () => {
  test('timeouts run once and are then forgotten', () => {
    const scheduler = new Scheduler()
    const callback = vi.fn()
    scheduler.setTimeout(callback, 100)
    expect(scheduler.size).toBe(1)
    vi.advanceTimersByTime(100)
    expect(callback).toHaveBeenCalledTimes(1)
    expect(scheduler.size).toBe(0)
  })

  test('clearTimeout cancels a single timeout', () => {
    const scheduler = new Scheduler()
    const callback = vi.fn()
    const id = scheduler.setTimeout(callback, 100)
    scheduler.clearTimeout(id)
    vi.advanceTimersByTime(1000)
    expect(callback).not.toHaveBeenCalled()
    expect(scheduler.size).toBe(0)
  })

  test('animation frames run once and are then forgotten', () => {
    const scheduler = new Scheduler()
    const callback = vi.fn()
    scheduler.requestAnimationFrame(callback)
    vi.advanceTimersToNextFrame()
    expect(callback).toHaveBeenCalledTimes(1)
    expect(scheduler.size).toBe(0)
  })

  test('clear() stops timeouts, intervals, frames and listeners', () => {
    const scheduler = new Scheduler()
    const timeout = vi.fn()
    const interval = vi.fn()
    const frame = vi.fn()
    const listener = vi.fn()
    scheduler.setTimeout(timeout, 100)
    scheduler.setInterval(interval, 100)
    scheduler.requestAnimationFrame(frame)
    scheduler.addEventListener(document, 'keydown', listener)
    expect(scheduler.size).toBe(4)

    scheduler.clear()
    vi.advanceTimersByTime(1000)
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ' }))

    expect(timeout).not.toHaveBeenCalled()
    expect(interval).not.toHaveBeenCalled()
    expect(frame).not.toHaveBeenCalled()
    expect(listener).not.toHaveBeenCalled()
    expect(scheduler.size).toBe(0)
  })

  test('listeners receive events until cleared', () => {
    const scheduler = new Scheduler()
    const listener = vi.fn()
    scheduler.addEventListener(window, 'wheel', listener)
    window.dispatchEvent(new WheelEvent('wheel'))
    expect(listener).toHaveBeenCalledTimes(1)
    scheduler.clear()
    window.dispatchEvent(new WheelEvent('wheel'))
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
