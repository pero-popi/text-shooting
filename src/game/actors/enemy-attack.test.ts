import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { TAGS } from '../ui/tags'
import { EnemyAttack } from './enemy-attack'

/**
 * A character placed at the given height on screen
 */
function charAt (top: number): HTMLElement {
  const node = document.body.appendChild(document.createElement(TAGS.char))
  node.getBoundingClientRect = () => new DOMRect(0, top, 10, 20)
  return node
}

beforeEach(() => {
  vi.useFakeTimers()
  document.body.innerHTML = ''
})

afterEach(() => {
  vi.useRealTimers()
})

describe('enemy attack', () => {
  test('a character inside the viewport warns, then fires after 500ms', () => {
    const enemy = charAt(100)
    const fire = vi.fn()
    const attack = new EnemyAttack({ interval: 300, targets: () => [enemy], random: () => 0, fire, viewportHeight: () => 400 })
    attack.start()
    expect(enemy.classList.contains('ts-fire')).toBe(true)
    vi.advanceTimersByTime(499)
    expect(fire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fire).toHaveBeenCalledWith(enemy)
    attack.dispose()
  })

  test('a character below the viewport does not attack', () => {
    const enemy = charAt(390)
    const fire = vi.fn()
    // 390 + 20 is past the bottom of a 400px viewport
    const attack = new EnemyAttack({ interval: 300, targets: () => [enemy], random: () => 0, fire, viewportHeight: () => 400 })
    attack.start()
    vi.advanceTimersByTime(1000)
    expect(enemy.classList.contains('ts-fire')).toBe(false)
    expect(fire).not.toHaveBeenCalled()
    attack.dispose()
  })

  test('the same character attacks once the viewport is tall enough', () => {
    const enemy = charAt(390)
    const fire = vi.fn()
    let height = 400
    const attack = new EnemyAttack({ interval: 300, targets: () => [enemy], random: () => 0, fire, viewportHeight: () => height })
    attack.start()
    height = 800
    vi.advanceTimersByTime(300 + 500)
    expect(fire).toHaveBeenCalledWith(enemy)
    attack.dispose()
  })

  test('a character that attacks again warns again', () => {
    const enemy = charAt(100)
    const fire = vi.fn()
    const attack = new EnemyAttack({ interval: 300, targets: () => [enemy], random: () => 0, fire, viewportHeight: () => 400 })
    attack.start()
    for (let round = 0; round < 3; round++) {
      expect(enemy.classList.contains('ts-fire')).toBe(true)
      // The flash is over before the next attack, so the class can start it again
      vi.advanceTimersByTime(299)
      expect(enemy.classList.contains('ts-fire')).toBe(false)
      vi.advanceTimersByTime(1)
    }
    expect(fire).toHaveBeenCalledTimes(2)
    attack.dispose()
    expect(attack.activeTasks).toBe(0)
  })
})
