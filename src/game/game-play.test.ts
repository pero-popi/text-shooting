import { describe, expect, test, vi } from 'vitest'
import {
  advance,
  barText,
  createGame,
  enemyShotsHit,
  FAR_AWAY,
  key,
  layout,
  setupGameTests,
  sound
} from './game-test-helpers'

setupGameTests()

describe('playing', () => {
  test('a hit lowers life and shot level, and plays the damage sound', () => {
    const game = createGame()
    game.start()
    enemyShotsHit()
    advance(520)
    expect(game.state.life).toBe(9)
    expect(game.state.shotLevel).toBe(0)
    expect(barText('.count')).toBe('9/10')
    expect(sound.played).toContain('hit')
  })

  test('a hidden fighter takes no damage', () => {
    const game = createGame()
    game.start()
    document.dispatchEvent(new MouseEvent('mouseout'))
    enemyShotsHit()
    advance(2000)
    expect(game.state.life).toBe(10)
  })

  test('a bomb destroys the enemies on screen without adding to the score', () => {
    const game = createGame(5)
    game.start()
    key('keydown', 'KeyX')
    expect(game.state.bombs).toBe(2)
    expect(game.state.score).toBe(0)
    expect(document.querySelectorAll('ts-char.ts-hide')).toHaveLength(5)
    expect(document.body.classList.contains('ts-bombing')).toBe(true)
    expect(sound.played).toContain('bomb')
    advance(500)
    expect(document.body.classList.contains('ts-bombing')).toBe(false)
  })

  test('a bomb removes the enemy shots on screen', () => {
    const game = createGame()
    game.start()
    layout['ts-enemy-shot'] = [100, 100, 20]
    advance(520)
    expect(document.querySelectorAll('ts-enemy-shot')).toHaveLength(1)
    key('keydown', 'KeyX')
    vi.advanceTimersToNextFrame()
    expect(document.querySelectorAll('ts-enemy-shot')).toHaveLength(0)
    expect(game.state.life).toBe(10)
  })

  test('without bombs, X does nothing', () => {
    const game = createGame()
    game.start()
    key('keydown', 'KeyX')
    key('keydown', 'KeyX')
    key('keydown', 'KeyX')
    key('keydown', 'KeyX')
    expect(game.state.bombs).toBe(0)
    expect(sound.played.filter((name) => name === 'bomb')).toHaveLength(3)
  })

  test('the fighter fires every 100ms while Z is held', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    vi.advanceTimersByTime(250)
    key('keyup', 'KeyZ')
    vi.advanceTimersByTime(1000)
    expect(sound.played.filter((name) => name === 'shot')).toHaveLength(3)
  })
})

describe('keys while playing', () => {
  /**
   * Press a key on a target and report whether the page could see it
   */
  function press (target: EventTarget, code: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...init })
    target.dispatchEvent(event)
    return event
  }

  test('starting takes the focus off a search field', () => {
    const game = createGame(300)
    document.body.insertAdjacentHTML('beforeend', '<input id="search">')
    const input = document.querySelector<HTMLInputElement>('#search')!
    input.focus()
    expect(document.activeElement).toBe(input)
    game.start()
    expect(document.activeElement).not.toBe(input)
  })

  test('Z in a focused input fires a shot, and the input never sees the key', () => {
    const game = createGame(300)
    document.body.insertAdjacentHTML('beforeend', '<input id="search">')
    const input = document.querySelector<HTMLInputElement>('#search')!
    const seenByPage = vi.fn()
    input.addEventListener('keydown', seenByPage)
    game.start()
    input.focus()
    const event = press(input, 'KeyZ')
    expect(event.defaultPrevented).toBe(true)
    expect(seenByPage).not.toHaveBeenCalled()
    expect(sound.played).toContain('shot')
  })

  test('X in a focused input uses a bomb, and the input never sees the key', () => {
    const game = createGame()
    document.body.insertAdjacentHTML('beforeend', '<input id="search">')
    const input = document.querySelector<HTMLInputElement>('#search')!
    game.start()
    input.focus()
    expect(press(input, 'KeyX').defaultPrevented).toBe(true)
    expect(game.state.bombs).toBe(2)
  })

  test.each(['ctrlKey', 'metaKey', 'altKey'] as const)('Z with %s is left to the page', (modifier) => {
    const game = createGame(300)
    game.start()
    const event = press(document.body, 'KeyZ', { [modifier]: true })
    expect(event.defaultPrevented).toBe(false)
    expect(sound.played).not.toContain('shot')
  })

  test('other keys are left to the page', () => {
    const game = createGame()
    game.start()
    expect(press(document.body, 'KeyS', { shiftKey: true }).defaultPrevented).toBe(false)
    expect(game.state.phase).toBe('playing')
  })

  test('while waiting, Z, X, Shift+S and Shift+R are left to the page', () => {
    const game = createGame()
    for (const [code, shiftKey] of [['KeyZ', false], ['KeyX', false], ['KeyS', true], ['KeyR', true]] as const) {
      expect(press(document.body, code, { shiftKey }).defaultPrevented).toBe(false)
    }
    expect(game.state.phase).toBe('idle')
  })

  test('after game over, Z and X are left to the page', () => {
    const game = createGame()
    game.start()
    enemyShotsHit()
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    expect(press(document.body, 'KeyZ').defaultPrevented).toBe(false)
    expect(press(document.body, 'KeyX').defaultPrevented).toBe(false)
  })

  test('after End, Z and X are left to the page', () => {
    const game = createGame()
    game.start()
    game.end()
    expect(press(document.body, 'KeyZ').defaultPrevented).toBe(false)
    expect(press(document.body, 'KeyX').defaultPrevented).toBe(false)
  })
})

describe('the mouse over the control bar', () => {
  const move = (target: EventTarget, type = 'mousemove') =>
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 50, clientY: 60 }))

  test('hides the fighter, and it comes back outside the bar', () => {
    const game = createGame(300)
    game.start()
    const fighter = document.querySelector('ts-fighter')!
    move(game.bar.host, 'mouseover')
    move(game.bar.host)
    expect(fighter.classList.contains('ts-hide')).toBe(true)
    move(document.querySelector('p')!, 'mouseover')
    expect(fighter.classList.contains('ts-hide')).toBe(false)
  })

  test('the fighter neither fires nor takes damage while hidden over the bar', () => {
    const game = createGame(300)
    game.start()
    move(game.bar.host)
    key('keydown', 'KeyZ')
    expect(sound.played).not.toContain('shot')
    enemyShotsHit()
    advance(2000)
    expect(game.state.life).toBe(10)
  })

  test('the bar buttons still work while playing', () => {
    const game = createGame()
    game.start()
    move(game.bar.host)
    game.bar.resetButton.click()
    expect(game.state.phase).toBe('idle')
  })
})

describe('holding Z', () => {
  const move = (target: EventTarget) =>
    target.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 50, clientY: 60 }))

  const shots = () => sound.played.filter((name) => name === 'shot').length

  test('stops firing over the bar and goes on after coming back', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    vi.advanceTimersByTime(250)
    expect(shots()).toBe(3)
    move(game.bar.host)
    vi.advanceTimersByTime(300)
    expect(shots()).toBe(3)
    move(document.querySelector('p')!)
    vi.advanceTimersByTime(200)
    expect(shots()).toBe(5)
  })

  test('a short visit to the bar does not double the fire rate', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    vi.advanceTimersByTime(50)
    move(game.bar.host)
    move(document.querySelector('p')!)
    vi.advanceTimersByTime(200)
    expect(shots()).toBe(3)
  })

  test('letting go of Z over the bar stops firing', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    move(game.bar.host)
    key('keyup', 'KeyZ')
    move(document.querySelector('p')!)
    vi.advanceTimersByTime(500)
    expect(shots()).toBe(1)
  })

  test('stops when the window loses the focus, and Z fires again afterwards', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    window.dispatchEvent(new Event('blur'))
    vi.advanceTimersByTime(500)
    expect(shots()).toBe(1)
    key('keydown', 'KeyZ')
    expect(shots()).toBe(2)
  })

  test.each(['ctrlKey', 'metaKey', 'altKey'] as const)('letting go of Z with %s stops firing, and the page sees the key', (modifier) => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    const event = new KeyboardEvent('keyup', { code: 'KeyZ', bubbles: true, cancelable: true, [modifier]: true })
    document.body.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    vi.advanceTimersByTime(500)
    expect(shots()).toBe(1)
  })
})

describe('measuring the targets for shots', () => {
  /**
   * Hold Z long enough for the given number of fire rounds
   */
  const fireRounds = (rounds: number) => {
    key('keydown', 'KeyZ')
    vi.advanceTimersByTime(100 * rounds - 50)
    key('keyup', 'KeyZ')
  }

  test('fire rounds share one measurement while nothing moves', () => {
    const game = createGame(50)
    game.start()
    fireRounds(5)
    expect(sound.played.filter((name) => name === 'shot')).toHaveLength(5)
    expect(game.snapshotsTaken).toBe(1)
  })

  test('the page scrolling makes the next round measure again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    document.dispatchEvent(new Event('scroll'))
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('a part of the page scrolling makes the next round measure again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    document.querySelector('p')!.dispatchEvent(new Event('scroll'))
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('resizing the window makes the next round measure again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    window.dispatchEvent(new Event('resize'))
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('updating the targets makes the next round measure again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    game.refreshTargets()
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('a new game measures again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    game.reset()
    game.start()
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('after scrolling, shots hit the characters where they are now', () => {
    const game = createGame(1)
    game.start()
    // The character is off the shot's path at first
    layout['ts-char'] = FAR_AWAY
    fireRounds(1)
    advance(2000)
    expect(document.querySelector('ts-char')!.classList.contains('ts-hide')).toBe(false)
    // It scrolls into the shot's path
    layout['ts-char'] = [100, 100, 10]
    document.dispatchEvent(new Event('scroll'))
    fireRounds(1)
    advance(2000)
    expect(document.querySelector('ts-char')!.classList.contains('ts-hide')).toBe(true)
  })
})

describe('reading the layout', () => {
  test('holding Z on a long page reads each character once, and moving things never', () => {
    const reads: Record<string, number> = {}
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const tag = this.tagName.toLowerCase()
      reads[tag] = (reads[tag] ?? 0) + 1
      const [left, top, size] = layout[tag] ?? [0, 0, 0]
      return new DOMRect(left, top, size, size)
    })
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    advance(2000)
    key('keyup', 'KeyZ')
    expect(sound.played.filter((name) => name === 'shot').length).toBeGreaterThanOrEqual(19)
    // One measurement of the 300 targets. Besides that, each enemy attack
    // (every 300ms) reads its character once to warn, and once more when it
    // fires. v1.1.0 read all 300 for every shot: 3 shots x 20 rounds x 300.
    const attacks = Math.ceil(2000 / 300) + 1
    expect(reads['ts-char']).toBeGreaterThanOrEqual(300)
    expect(reads['ts-char']).toBeLessThanOrEqual(300 + 2 * attacks)
    // The fighter and its shots are measured once per game
    expect(reads['ts-fighter']).toBe(1)
    expect(reads['ts-fighter-shot']).toBe(1)
  })
})

describe('fighter shots', () => {
  const shotGlyphs = () => [...document.querySelectorAll('ts-fighter-shot')].map((shot) => shot.textContent)

  test('the airplane fires ●, and the dragon fires 🔥', () => {
    const game = createGame(0)
    game.start()
    key('keydown', 'KeyZ')
    expect(shotGlyphs()).toEqual(['●', '●', '●'])
    expect(document.querySelectorAll('ts-fighter-shot.ts-emoji')).toHaveLength(0)
    key('keyup', 'KeyZ')
    game.reset()
    game.chooseFighter('dragon')
    game.start()
    key('keydown', 'KeyZ')
    expect(shotGlyphs()).toEqual(['🔥', '🔥', '🔥'])
    // Emoji are drawn smaller to look as large as ●
    expect(document.querySelectorAll('ts-fighter-shot.ts-emoji')).toHaveLength(3)
  })

  test('choosing another fighter while playing changes only the shots fired after it', () => {
    const game = createGame(0)
    game.start()
    key('keydown', 'KeyZ')
    game.chooseFighter('fish')
    advance(100)
    key('keyup', 'KeyZ')
    expect(shotGlyphs()).toEqual(['●', '●', '●', '🫧', '🫧', '🫧'])
  })

  test('shots are measured once per game, even when the fighter changes', () => {
    const reads = vi.fn()
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const tag = this.tagName.toLowerCase()
      if (tag === 'ts-fighter-shot') {
        reads()
      }
      const [left, top, size] = layout[tag] ?? [0, 0, 0]
      return new DOMRect(left, top, size, size)
    })
    const game = createGame(0)
    game.start()
    for (const id of ['fish', 'airplane', 'fish', 'airplane'] as const) {
      key('keydown', 'KeyZ')
      key('keyup', 'KeyZ')
      game.chooseFighter(id)
      advance(200)
    }
    expect(reads).toHaveBeenCalledTimes(1)
  })
})
